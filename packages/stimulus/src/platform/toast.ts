import {
  type Toast,
  type ToastActionDetails,
  type ToastItem,
  type ToastRegionOptions,
  toastRegion,
} from "@ui-sdk/core/toast"

export type ToastContent = string | Node
type VisibleToast = Toast<ToastContent>
type Region = ReturnType<typeof toastRegion>

export interface ToastRegionSettings {
  toaster?: NonNullable<ToastRegionOptions["toaster"]>
  renderToast?: (toast: VisibleToast, element: HTMLElement) => void
  /** A region inside an overlay host yields to a region explicitly placed by the application. */
  hosted?: boolean
}

const settings = new WeakMap<HTMLElement, ToastRegionSettings>()
const active = new WeakMap<HTMLElement, () => void>()
const labels = new WeakMap<HTMLElement, string | undefined>()
const cancelActions = new WeakMap<
  HTMLElement,
  (event: Event | undefined, details: ToastActionDetails) => unknown
>()

/**
 * Set the queue and initial placement before Stimulus connects. A new render
 * callback can be installed while connected and receives any currently visible toasts.
 */
export function configureToastRegion(region: HTMLElement, options: ToastRegionSettings): void {
  settings.set(region, { ...settings.get(region), ...options })
  active.get(region)?.()
}

export function toastRegionOptions(element: HTMLElement) {
  if (!labels.has(element)) {
    labels.set(element, element.getAttribute("aria-label") ?? undefined)
  }
  const configuration = settings.get(element)
  return {
    ...(configuration?.toaster ? { toaster: configuration.toaster } : {}),
    placed: !configuration?.hosted,
    ...(labels.get(element) !== undefined ? { label: labels.get(element) } : {}),
  }
}

function createPart(document: Document, slot: string, tag = "div"): HTMLElement {
  const element = document.createElement(tag)
  element.dataset.uiPart = slot
  if (tag === "button") element.setAttribute("type", "button")
  return element
}

function defaultToast(document: Document): HTMLElement {
  const element = createPart(document, "root", "li")
  const body = document.createElement("div")
  body.append(createPart(document, "title"), createPart(document, "description"))
  element.append(
    body,
    createPart(document, "action", "button"),
    createPart(document, "close", "button"),
  )
  return element
}

function newToast(region: HTMLElement): HTMLElement {
  const template = region.querySelector<HTMLTemplateElement>(":scope > template")
  if (!template) return defaultToast(region.ownerDocument)
  const element = template.content.querySelector<HTMLElement>('[data-ui-part="root"]')
  if (!element) throw new Error("The toast template requires a data-ui-part=root element.")
  return element.cloneNode(true) as HTMLElement
}

type RenderedToast = {
  element: HTMLElement
  dataParts: Map<HTMLElement, (toast: VisibleToast) => ToastContent | undefined>
  actionTags: Map<HTMLElement, "a" | "button">
  current?: VisibleToast
}

function renderPart(id: string, region: HTMLElement): RenderedToast {
  const element = newToast(region)
  element.dataset.uiProps = JSON.stringify({ id })
  element.setAttribute("role", "listitem")
  const dataParts = new Map<HTMLElement, (toast: VisibleToast) => ToastContent | undefined>()
  const contents = {
    title: (toast: VisibleToast) => toast.title,
    description: (toast: VisibleToast) => toast.description,
    action: (toast: VisibleToast) => toast.action?.label,
    close: (toast: VisibleToast) => toast.cancel?.label,
  }
  for (const slot of Object.keys(contents) as (keyof typeof contents)[]) {
    for (const part of element.querySelectorAll<HTMLElement>(`[data-ui-part="${slot}"]`)) {
      if (
        part.childElementCount ||
        part.textContent?.trim() ||
        (slot === "close" &&
          ["aria-label", "aria-labelledby", "title"].some((name) => part.hasAttribute(name)))
      )
        continue
      dataParts.set(part, contents[slot])
    }
  }
  const actionTags: RenderedToast["actionTags"] = new Map()
  const rendered: RenderedToast = { element, dataParts, actionTags }
  for (const part of dataParts.keys()) {
    if (part.dataset.uiPart === "close") {
      cancelActions.set(part, (event, details) =>
        rendered.current?.cancel?.onCancel?.(event, details),
      )
    } else if (part.dataset.uiPart === "action" && !part.hasAttribute("href")) {
      const tag = part.localName
      if (tag === "button" || tag === "a") actionTags.set(part, tag)
    }
  }
  return rendered
}

function actionHref(document: Document, href: string | undefined) {
  if (href === undefined) return undefined
  try {
    const { protocol } = new URL(href, document.baseURI)
    if (["http:", "https:", "mailto:", "tel:"].includes(protocol)) return href
  } catch {
    // Invalid destinations leave the action as a button.
  }
  return undefined
}

function updateActionLinks(row: RenderedToast, toast: VisibleToast) {
  const document = row.element.ownerDocument
  const href = actionHref(document, toast.action?.href)
  for (const [action, originalTag] of [...row.actionTags]) {
    const nextTag = href === undefined ? originalTag : "a"
    let target = action
    if (action.localName !== nextTag) {
      target = document.createElement(nextTag)
      for (const { name, value } of action.attributes) target.setAttribute(name, value)
      target.append(...action.childNodes)
      target.removeAttribute("type")
      if (nextTag === "button") target.setAttribute("type", "button")
      row.actionTags.delete(action)
      row.actionTags.set(target, originalTag)
      row.dataParts.set(target, row.dataParts.get(action)!)
      row.dataParts.delete(action)
      action.replaceWith(target)
    }
    if (href === undefined) target.removeAttribute("href")
    else if (target.getAttribute("href") !== href) target.setAttribute("href", href)
  }
}

export function toastPartProps(element: HTMLElement, slot: string) {
  if (slot !== "close") return {}
  const action = cancelActions.get(element)
  return action ? { action } : {}
}

export function mountToastRegion(element: HTMLElement, instance: Region): () => void {
  const list = createPart(element.ownerDocument, "list", "ol")
  list.setAttribute("role", "list")
  element.append(list)
  const rendered = new Map<string, RenderedToast>()
  let stopped = false

  const sync = (rerender = false) => {
    const items = instance.get().items as readonly ToastItem<ToastContent>[]
    const ids = new Set(items.map(({ toast }) => toast.id))
    for (const [id, row] of rendered) {
      if (!ids.has(id)) {
        rendered.delete(id)
        row.element.remove()
      }
    }
    let next = list.firstElementChild
    for (const { toast } of items) {
      let row = rendered.get(toast.id)
      if (!row) {
        row = renderPart(toast.id, element)
        rendered.set(toast.id, row)
      }
      if (rerender || row.current !== toast) {
        const previous = row.current
        row.current = toast
        updateActionLinks(row, toast)
        for (const [part, read] of row.dataParts) {
          const content = read(toast)
          if (previous && Object.is(read(previous), content)) continue
          part.hidden = content == null
          part.replaceChildren(...(content == null ? [] : [content]))
        }
        settings.get(element)?.renderToast?.(toast, row.element)
        instance.api.internal.label(toast.id)
      }
      if (next !== row.element) list.insertBefore(row.element, next)
      next = row.element.nextElementSibling
    }
  }

  active.set(element, () => sync(true))
  const stop = instance.subscribe(() => {
    if (!stopped) sync()
  })
  sync()
  return () => {
    stopped = true
    stop()
    active.delete(element)
    list.remove()
    rendered.clear()
  }
}
