import { createCookieStorage, type PrimitiveInstance } from "@ui-sdk/core"
import { carousel } from "@ui-sdk/core/carousel"
import { pagination, type PaginationRangeItem } from "@ui-sdk/core/pagination"
import { partState } from "@ui-sdk/core/renderer"
import { resizable } from "@ui-sdk/core/resizable"
import { scrollArea } from "@ui-sdk/core/scroll-area"
import { timeline } from "@ui-sdk/core/timeline"
import { tree, type TreeApi, type TreeItemData } from "@ui-sdk/core/tree"
import {
  waterfall,
  type WaterfallApi,
  type WaterfallAxisState,
  type WaterfallTimeState,
} from "@ui-sdk/core/waterfall"
import type { PrimitiveCatalog, PrimitiveContext } from "../registry"

const resizableCookieStorage = {
  getItem: (key: string) => createCookieStorage(key).get(),
  setItem: (key: string, value: string) => createCookieStorage(key).set(value),
}

function observeScrollAreaContent(context: PrimitiveContext, instance: PrimitiveInstance) {
  const api = instance.api as ReturnType<typeof scrollArea>["api"]
  // WebKit can miss a ResizeObserver notification after viewport descendants
  // change. Remeasure through core so it applies its usual follow rules.
  const observer = new MutationObserver((records) => {
    const viewports = context.partElements("viewport")
    if (records.some(({ target }) => viewports.some((viewport) => viewport.contains(target)))) {
      api.internal.refresh()
    }
  })
  observer.observe(context.element, { childList: true, characterData: true, subtree: true })
  return () => observer.disconnect()
}

function nativePart(document: Document, tag: string, slot: string, props = {}) {
  const node = document.createElement(tag)
  node.dataset.uiPart = slot
  node.dataset.uiProps = JSON.stringify(props)
  return node
}

function renderTree(context: PrimitiveContext, instance: PrimitiveInstance) {
  const { element } = context
  const api = instance.api as TreeApi
  const generate = (items: readonly TreeItemData[], checkable: boolean): HTMLElement[] =>
    items.map((item) => {
      const document = element.ownerDocument
      const row = nativePart(document, "div", "item", {
        value: item.value,
        branch: !!item.children,
        disabled: !!item.disabled,
        label: item.label,
      })
      if (item.children) {
        const indicator = nativePart(document, "span", "indicator")
        indicator.textContent = "▸"
        row.append(indicator)
      }
      if (checkable) row.append(nativePart(document, "span", "checkbox"))
      const label = nativePart(document, item.href ? "a" : "span", "label")
      if (item.href && safeHref(item.href, document)) label.setAttribute("href", item.href)
      label.textContent = item.label
      row.append(label)
      if (item.children) {
        const group = nativePart(document, "div", "group")
        group.append(...generate(item.children, checkable))
        row.append(group)
      }
      return row
    })

  let previous: ReturnType<TreeApi["internal"]["items"]>
  let previousCheckable: boolean | undefined
  let generated: HTMLElement[] = []
  const update = () => {
    const items = api.internal.items()
    const checkable = !!(instance.get() as { checkable?: boolean }).checkable
    if (items === previous && checkable === previousCheckable) return
    previous = items
    previousCheckable = checkable
    const focus = element.ownerDocument.activeElement
    const focused = generated.find((node) => node.contains(focus))
    const value = focused && focus?.closest<HTMLElement>('[data-ui-part="item"]')?.dataset.uiProps
    generated.forEach((node) => node.remove())
    generated = []
    if (!items || element.querySelector(':scope > [data-ui-part="item"]')) return
    generated = generate(items, checkable)
    element.append(...generated)
    if (value) queueMicrotask(() => api.focus(JSON.parse(value).value))
  }
  update()
  const unsubscribe = instance.subscribe(update)
  return () => {
    unsubscribe()
    generated.forEach((node) => node.remove())
  }
}

function safeHref(value: string, document: Document) {
  try {
    const protocol = new URL(value, document.baseURI).protocol
    return protocol === "https:" || protocol === "http:"
  } catch {
    return false
  }
}

function renderPagination(context: PrimitiveContext, instance: PrimitiveInstance) {
  const { element } = context
  const api = instance.api as { internal: { items(): PaginationRangeItem[] } }
  const store = new Map<
    HTMLElement,
    {
      anchor: HTMLTemplateElement
      initial: HTMLElement[]
      entries: Map<PaginationRangeItem, Element>
    }
  >()
  let previous: PaginationRangeItem[] | undefined

  function update() {
    const items = api.internal.items()
    if (items === previous) return
    previous = items
    for (const list of element.querySelectorAll<HTMLElement>("[data-ui-pagination-range]")) {
      if (list.closest('[data-controller~="ui"]') !== element) continue
      const template = list.querySelector<HTMLTemplateElement>(
        ":scope > template[data-ui-page-template]",
      )
      const ellipsis = list.querySelector<HTMLTemplateElement>(
        ":scope > template[data-ui-ellipsis-template]",
      )
      if (!template) continue

      const anchor = ellipsis ?? template
      let projection = store.get(list)
      if (projection?.anchor !== anchor) {
        const initial = [...list.querySelectorAll<HTMLElement>(":scope > [data-ui-range-page]")]
        const entries = new Map(initial.map((child) => [Number(child.dataset.uiRangePage), child]))
        projection = { anchor, initial, entries }
        store.set(list, projection)
      }
      const { entries } = projection
      for (const [key, child] of entries) {
        if (!items.includes(key)) {
          entries.delete(key)
          child.remove()
        }
      }

      // Leave nodes already in order where they are, preserving keyboard focus
      // when edge pages and ellipses move around the current page.
      let previousChild: Element = anchor
      for (const page of items) {
        let entry = entries.get(page)
        if (!entry) {
          const isPage = typeof page === "number"
          entry = (isPage ? template : ellipsis)?.content.firstElementChild?.cloneNode(true) as
            Element | undefined
          if (!entry && !isPage) {
            entry = nativePart(element.ownerDocument, "li", "item")
            const gap = nativePart(element.ownerDocument, "span", "ellipsis")
            gap.textContent = "…"
            entry.append(gap)
          }
          if (!entry) continue
          if (isPage) {
            const link = entry.querySelector<HTMLElement>('[data-ui-part="link"]')
            if (link) {
              link.dataset.uiProps = JSON.stringify({ page })
              if (!link.textContent?.trim()) link.textContent = String(page)
            }
          }
          entries.set(page, entry)
        }
        if (previousChild.nextElementSibling !== entry) previousChild.after(entry)
        previousChild = entry
      }
    }
  }

  update()
  const unsubscribe = instance.subscribe(update)
  return () => {
    unsubscribe()
    for (const [list, { anchor, initial, entries }] of store) {
      if (!element.contains(list) || anchor.parentElement !== list) continue
      for (const entry of entries.values()) entry.remove()
      anchor.after(...initial)
    }
  }
}

function renderWaterfall(context: PrimitiveContext, instance: PrimitiveInstance) {
  const { element } = context
  const api = instance.api as WaterfallApi
  const document = element.ownerDocument
  const generatedRows = new Set<Element>()
  const generatedTicks = new Map<HTMLElement, { signature: string; nodes: HTMLElement[] }>()
  const labeledTicks = new WeakSet<HTMLElement>()
  let items: unknown
  let range: unknown
  let locale: string | null | undefined
  let format: unknown

  const update = () => {
    const nextItems = api.internal.items()
    const state = instance.get() as {
      range?: unknown
      locale?: string
      pageLocale?: string
      format?: unknown
    }
    const nextLocale = state.locale ?? state.pageLocale
    if (items !== nextItems) {
      items = nextItems
      generatedRows.forEach((row) => row.remove())
      generatedRows.clear()
      if (!element.querySelector(':scope > [data-ui-part="row"]')) {
        for (const item of api.internal.all()) {
          const row = nativePart(document, "div", "row", { value: item.value })
          const header = nativePart(document, "div", "row-header")
          if (item.children) header.append(nativePart(document, "span", "indicator"))
          header.append(item.label)
          row.append(header, nativePart(document, "div", "bar"))
          generatedRows.add(row)
          element.append(row)
        }
      }
    } else if (range === state.range && locale === nextLocale && format === state.format) {
      return
    }
    range = state.range
    locale = nextLocale
    format = state.format
    for (const axis of context.partElements("axis")) {
      const previous = generatedTicks.get(axis)
      if (axis.children.length && !previous) continue
      const maxTicks =
        Number(axis.getAttribute("data-ui-max-ticks") ?? axis.getAttribute("max-ticks")) ||
        undefined
      const props = JSON.parse(axis.dataset.uiProps || "{}") as { maxTicks?: number }
      const { ticks } = partState(
        instance.part("axis", { maxTicks: props.maxTicks ?? maxTicks }, true),
      ) as WaterfallAxisState
      const signature = JSON.stringify(ticks)
      if (previous?.signature === signature) continue
      const nodes = ticks.map(({ time, label }) => {
        const tick = nativePart(document, "span", "tick", { time })
        tick.textContent = label
        return tick
      })
      previous?.nodes.forEach((node) => node.remove())
      axis.append(...nodes)
      generatedTicks.set(axis, { signature, nodes })
    }
    for (const tick of context.partElements("tick")) {
      if (tick.textContent?.trim() && !labeledTicks.has(tick)) continue
      labeledTicks.add(tick)
      const props = JSON.parse(tick.dataset.uiProps || "{}") as { time?: number }
      const { label } = partState(
        instance.part("tick", { time: props.time }, true),
      ) as WaterfallTimeState
      if (tick.textContent !== label) tick.textContent = label
    }
  }
  update()
  const unsubscribe = instance.subscribe(update)
  return () => {
    unsubscribe()
    generatedRows.forEach((row) => row.remove())
    generatedTicks.forEach(({ nodes }) => nodes.forEach((node) => node.remove()))
  }
}

const paginationLinks = new WeakMap<
  HTMLElement,
  { template: string; getHref: (page: number) => string }
>()

export const collections = {
  carousel: { primitive: carousel, defaults: { drag: true } },
  pagination: {
    primitive: pagination,
    mount: renderPagination,
    options({ element }) {
      const template = element.dataset.uiHrefTemplate
      if (!template?.includes("{page}") || !safeHref(template, element.ownerDocument)) return {}
      let links = paginationLinks.get(element)
      if (links?.template !== template) {
        links = { template, getHref: (page) => template.replaceAll("{page}", String(page)) }
        paginationLinks.set(element, links)
      }
      return { getHref: links.getHref }
    },
    props({ slot }, props) {
      if (slot === "link" && props.page !== undefined && props.id === undefined) {
        return { id: String(props.page) }
      }
      return {}
    },
  },
  resizable: {
    primitive: resizable,
    options: (_context, options) =>
      options.storage === "cookie" ? { storage: resizableCookieStorage } : {},
  },
  "scroll-area": {
    primitive: scrollArea,
    mount: observeScrollAreaContent,
    props({ slot, parentProps }, props) {
      if (slot !== "scrollbar" && slot !== "thumb") return { ...props }
      const orientation = props.orientation ?? parentProps("scrollbar")?.orientation ?? "vertical"
      return { ...props, orientation, id: String(orientation) }
    },
  },
  timeline: { primitive: timeline, defaults: { loop: true } },
  tree: {
    primitive: tree,
    mount: renderTree,
    props({ slot, partElement }, props) {
      if (slot !== "item" || props.branch !== undefined) return { ...props }
      return { ...props, branch: !!partElement.querySelector(':scope > [data-ui-part="group"]') }
    },
  },
  waterfall: { primitive: waterfall, mount: renderWaterfall },
} satisfies PrimitiveCatalog
