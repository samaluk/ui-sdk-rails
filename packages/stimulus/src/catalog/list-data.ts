import type { PrimitiveInstance } from "@ui-sdk/core"
import type { ListData } from "@ui-sdk/core/listbox"
import { itemKey, pageItems } from "@ui-sdk/core/renderer"
import type { Attributes, PartContext, PrimitiveContext } from "../registry"

type ListApi = {
  internal: {
    keyOf?(value: unknown): string
    options(): { items?: ListData<unknown>; emptyItems?: ListData<unknown> }
    listbox: { visibleData?(): { list: ListData<unknown> } | undefined }
  }
}

const slotSelector = (slot: string) => `[data-ui-part="${slot}"]`

function readDataProps(element: HTMLElement): Attributes {
  return JSON.parse(element.dataset.uiProps || "{}") as Attributes
}

export function listPartProps(context: PartContext, props: Readonly<Attributes>) {
  const keyFor = (value: unknown) => {
    const api = context.getPrimitive(context.element)?.api as ListApi | undefined
    return api?.internal.keyOf?.(value) ?? itemKey(value)
  }
  if (
    context.slot === "item" &&
    props.id === undefined &&
    props.value != null &&
    typeof props.value !== "string"
  ) {
    return { ...props, id: keyFor(props.value) }
  }
  if (
    (context.slot === "item-indicator" || context.slot === "item-icon") &&
    props.item != null &&
    typeof props.item !== "string"
  ) {
    return { ...props, item: keyFor(props.item) }
  }
  if (context.slot === "item-text") {
    return {
      text: context.partElement.textContent || context.parentProps("item")?.label || "",
      write: true,
      ...props,
    }
  }
  if (context.slot === "empty") {
    return { stash: true, ...props }
  }
  return props
}

function makePart(root: HTMLElement, slot: string, fallback = "div", deep = true) {
  const template = root.querySelector<HTMLTemplateElement>(
    ":scope > template[data-ui-list-template]",
  )
  const model = template?.content.querySelector<HTMLElement>(slotSelector(slot))
  const element = model
    ? (model.cloneNode(deep) as HTMLElement)
    : root.ownerDocument.createElement(fallback)
  element.dataset.uiPart = slot
  return element
}

function setPartText(element: HTMLElement, label: string) {
  const text = element.querySelector<HTMLElement>(slotSelector("item-text"))
  if (text) {
    text.textContent = label
  } else {
    element.prepend(label)
  }
}

type ListProjectionOptions = {
  slot?: string
  data?(instance: PrimitiveInstance): ListData<unknown> | undefined
}

export function mountListData(
  context: PrimitiveContext,
  instance: PrimitiveInstance,
  options: ListProjectionOptions = {},
) {
  const { element: root } = context
  const { internal } = instance.api as ListApi
  const entries = new Map<string, { signature: string; node: HTMLElement }>()
  const generated = new WeakSet<Element>()
  let previous: ListData<unknown> | undefined
  let pending = false
  let active = true
  let target: HTMLElement | undefined
  let viewport: HTMLElement | undefined
  let previousRange = ""
  let previousHighlight: unknown
  let originalHeight: string | undefined

  function create(entry: ListData<unknown>[number], groupIndex: string): HTMLElement {
    if (typeof entry === "object" && "type" in entry) {
      if (entry.type === "separator") return makePart(root, "separator")
      const group = makePart(root, "group", "div", false)
      // The core uses a group's index in data as the group ID.
      group.dataset.uiProps = JSON.stringify({ ...readDataProps(group), id: `group-${groupIndex}` })
      if (entry.label) {
        const label = makePart(root, "group-label")
        label.textContent = entry.label
        group.append(label)
      }
      group.append(...entry.items.map((item, index) => create(item, `${groupIndex}-${index}`)))
      return group
    }

    const itemData = typeof entry === "string" ? { value: entry, label: entry } : entry
    const { value, label, keywords, disabled } = itemData
    const item = makePart(root, "item")
    const shortcut = (itemData as { shortcut?: string }).shortcut
    if (!shortcut) item.querySelector(slotSelector("shortcut"))?.remove()
    item.dataset.uiProps = JSON.stringify({
      ...readDataProps(item),
      value: options.slot === "root" ? value : instance.name === "command" ? itemKey(value) : value,
      label,
      keywords,
      disabled,
      shortcut,
      ...(instance.name === "command" && { data: true }),
    })
    setPartText(item, label)
    return item
  }

  function apply() {
    if (!active) return
    target ??= options.slot === "root" ? root : context.partElements(options.slot ?? "list")[0]
    if (!target) return
    const owner = target.closest("[data-ui-primitive-value]")
    const authored = Array.from(target.querySelectorAll(slotSelector("item"))).some(
      (item) => !generated.has(item) && item.closest("[data-ui-primitive-value]") === owner,
    )
    const data = authored
      ? undefined
      : options.data
        ? options.data(instance)
        : (internal.listbox.visibleData?.()?.list ?? internal.options().items)
    const rowHeight = Number(target.dataset.uiVirtualRows)
    const virtual = Number.isFinite(rowHeight) && rowHeight > 0
    let start = 0
    let end = data?.length ?? 0
    if (virtual && target.parentElement) {
      if (viewport !== target.parentElement) {
        viewport?.removeEventListener("scroll", schedule)
        viewport = target.parentElement
        viewport.addEventListener("scroll", schedule, { passive: true })
      }
      originalHeight ??= target.style.height
      target.style.height = `${end * rowHeight}px`
      const height =
        viewport.clientHeight || Number.parseFloat(viewport.style.height) || rowHeight * 8
      const { highlighted } = instance.get() as { highlighted?: string }
      if (highlighted !== previousHighlight && data) {
        previousHighlight = highlighted
        const index = data.findIndex((entry) => {
          const value =
            typeof entry === "string" ? entry : !("type" in entry) ? entry.value : undefined
          return (internal.keyOf ?? itemKey)(value) === highlighted
        })
        if (index >= 0) {
          const top = index * rowHeight
          if (top < viewport.scrollTop) viewport.scrollTop = top
          if (top + rowHeight > viewport.scrollTop + height)
            viewport.scrollTop = top + rowHeight - height
        }
      }
      start = Math.max(0, Math.floor(viewport.scrollTop / rowHeight) - 2)
      end = Math.min(end, Math.ceil((viewport.scrollTop + height) / rowHeight) + 2)
    }
    const range = virtual ? `${start}:${end}` : ""
    if (previous === data && previousRange === range) return
    previous = data
    previousRange = range
    const next = new Map<string, { signature: string; node: HTMLElement }>()
    data?.slice(start, end).forEach((entry, offset) => {
      const index = offset + start
      const structured = typeof entry === "object" && "type" in entry
      const value = typeof entry === "string" ? entry : !("type" in entry) ? entry.value : undefined
      const key = structured
        ? `${entry.type}:${index}`
        : `item:${(internal.keyOf ?? itemKey)(value)}`
      const signature = JSON.stringify(virtual ? [entry, index] : entry)
      const cached = entries.get(key)
      const node = cached?.signature === signature ? cached.node : create(entry, String(index))
      if (virtual && node !== cached?.node) {
        node.dataset.uiProps = JSON.stringify({ ...readDataProps(node), index })
        Object.assign(node.style, {
          position: "absolute",
          top: `${index * rowHeight}px`,
          left: "0",
          right: "0",
          height: `${rowHeight}px`,
        })
      }
      generated.add(node)
      node.querySelectorAll(slotSelector("item")).forEach((item) => generated.add(item))
      next.set(key, { signature, node })
    })
    for (const [key, { node }] of entries) {
      if (next.get(key)?.node !== node) node.remove()
    }
    const firstGenerated = target.querySelector(":scope > [data-ui-part='select-all']")
    let anchor = firstGenerated ? firstGenerated.nextSibling : target.firstChild
    for (const [key, entry] of next) {
      if (entry.node !== anchor) target.insertBefore(entry.node, anchor)
      anchor = entry.node.nextSibling
      entries.set(key, entry)
    }
    for (const key of entries.keys()) {
      if (!next.has(key)) entries.delete(key)
    }
  }

  function schedule() {
    if (pending) return
    pending = true
    queueMicrotask(() => {
      pending = false
      apply()
    })
  }

  const stop = instance.subscribe(schedule)
  schedule()
  return () => {
    active = false
    stop()
    viewport?.removeEventListener("scroll", schedule)
    if (target && originalHeight !== undefined) target.style.height = originalHeight
    for (const { node } of entries.values()) node.remove()
    entries.clear()
  }
}

export function commandListData(instance: PrimitiveInstance): ListData<unknown> | undefined {
  const api = instance.api as ListApi
  const items = api.internal.options().items
  const state = instance.get() as { pages: string[] }
  return (
    items &&
    (api.internal.listbox.visibleData?.()?.list ??
      pageItems(items as Parameters<typeof pageItems>[0], state.pages))
  )
}

export function listTemplatePart(root: HTMLElement, name: string, tag: string) {
  return makePart(root, name, tag)
}
