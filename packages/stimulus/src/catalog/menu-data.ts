import type { PrimitiveInstance } from "@ui-sdk/core"
import type { MenuApi, MenuData } from "@ui-sdk/core/menu"
import type { Attributes, PrimitiveContext } from "../registry"

type Entry = MenuData[number]

export function mountMenuData(context: PrimitiveContext, instance: PrimitiveInstance) {
  const { element } = context
  const api = instance.api as MenuApi
  const content = context.partElements("content")[0]
  if (!content || content.querySelector("[data-ui-part]")) return

  const document = element.ownerDocument
  const model = element.querySelector<HTMLTemplateElement>(
    ":scope > template[data-ui-menu-template]",
  )
  const parts = new Map<string, HTMLElement>()
  const makePart = (slot: string, props: Attributes = {}, text = "") => {
    const from = model?.content.querySelector<HTMLElement>(`[data-ui-part="${slot}"]`)
    const node = from ? (from.cloneNode(true) as HTMLElement) : document.createElement("div")
    node.dataset.uiPart = slot
    node.dataset.uiProps = JSON.stringify(props)
    if (text) node.prepend(text)
    return node
  }

  const append = (entries: MenuData, parent: HTMLElement, path: string) => {
    for (const [index, entry] of entries.entries()) {
      const key = `${path}-${index}`
      parent.append(create(entry, key))
    }
  }

  function create(entry: Entry, key: string): HTMLElement {
    if (typeof entry === "string") {
      return makePart("item", { value: entry, label: entry }, entry)
    }
    switch (entry.type) {
      case "separator":
        return makePart("separator")
      case "group":
      case "radio-group": {
        const { items, label, type, ...props } = entry
        const id = type === "radio-group" && "name" in props ? (props.name ?? key) : key
        const group = makePart(type, { id, name: id, ...props })
        if (label) group.append(makePart("group-label", { group: id }, label))
        if (type === "radio-group") {
          for (const item of items) {
            if (typeof item === "object" && "value" in item) {
              group.append(makePart("radio-item", { ...item, group: id }, item.label))
            }
          }
        } else {
          append(items as MenuData, group, key)
        }
        return group
      }
      case "submenu": {
        const nested = document.createElement("div")
        nested.dataset.controller = "ui"
        nested.dataset.uiPrimitiveValue = "menu"
        nested.dataset.uiOptionsValue = JSON.stringify({ submenu: true })
        nested.setAttribute("role", "none")
        const child = makePart("content")
        child.dataset.uiPresence = "detach"
        append(entry.items, child, key)
        nested.append(makePart("trigger", { disabled: entry.disabled }, entry.label), child)
        return nested
      }
      default: {
        const { type, ...props } = entry
        return makePart(type === "checkbox" ? "checkbox-item" : "item", props, entry.label)
      }
    }
  }

  let seen: MenuData | undefined
  function update() {
    const data = api.root().options().items
    if (data === seen) return
    seen = data
    const next = new Map<string, HTMLElement>()
    for (const [index, entry] of (data ?? []).entries()) {
      const key = `${index}:${JSON.stringify(entry)}`
      const part = parts.get(key) ?? create(entry, index.toString())
      next.set(key, part)
      content?.append(part)
    }
    for (const [key, part] of parts) if (!next.has(key)) part.remove()
    parts.clear()
    for (const [key, part] of next) parts.set(key, part)
  }
  const stop = instance.subscribe(update)
  update()
  return () => {
    stop()
    for (const part of parts.values()) part.remove()
  }
}
