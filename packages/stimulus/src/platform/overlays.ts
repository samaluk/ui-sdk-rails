import { Controller } from "@hotwired/stimulus"
import type { ConfirmEntry } from "@ui-sdk/core/dialog"
import { overlays as sharedOverlays, type OverlayEntry, type Overlays } from "@ui-sdk/core/overlays"
import { toasterInternals } from "@ui-sdk/core/renderer"
import type { Toaster } from "@ui-sdk/core/toast"
import { updateOptions } from "../adapter"
import { configureToastRegion } from "./toast"

export interface OverlayHostSettings {
  overlays?: Overlays
  toast?: {
    options?: Record<string, unknown>
    attributes?: Record<string, string>
    template?: HTMLTemplateElement
  }
}

const settings = new WeakMap<HTMLElement, OverlayHostSettings>()

/** Supply browser-only overlay options before attaching the host. */
export function configureOverlayHost(host: HTMLElement, options: OverlayHostSettings): void {
  settings.set(host, options)
}

function primitive(document: Document, name: string, slot: string): HTMLElement {
  const element = document.createElement("div")
  element.dataset.controller = "ui"
  element.dataset.uiPrimitiveValue = name
  element.dataset.uiPart = slot
  return element
}

function part(document: Document, name: string, tag: string, text?: string): HTMLElement {
  const element = document.createElement(tag)
  element.dataset.uiPart = name
  if (text != null) element.textContent = text
  return element
}

function toastRegion(
  host: HTMLElement,
  toaster: Toaster,
  options: OverlayHostSettings["toast"],
): () => void {
  const region = primitive(host.ownerDocument, "toast-region", "region")
  for (const [name, value] of Object.entries(options?.attributes ?? {})) {
    region.setAttribute(name, value)
  }
  if (options?.template) region.append(options.template.cloneNode(true))
  if (options?.options) updateOptions(region, options.options)
  configureToastRegion(region, { toaster, hosted: true })
  const internals = toasterInternals(toaster)
  const update = () => {
    const placed = internals.hasPlacedRegion()
    if (placed && region.parentElement === host) region.remove()
    if (!placed && region.parentElement !== host) host.append(region)
  }
  const stop = toaster.subscribe(update)
  update()
  return () => {
    stop()
    region.remove()
  }
}

function confirmDialog(host: HTMLElement, entry: ConfirmEntry): () => void {
  const document = host.ownerDocument
  const question = entry.payload ?? { title: "Confirm" }
  const dialog = primitive(document, "alert-dialog", "")
  const content = part(document, "content", "div")
  // The overlay host is headless. This token also makes the default content
  // identifiable in author styles before its primitive connects.
  content.dataset.slot = "alert-dialog-content"
  content.hidden = true
  content.append(part(document, "title", "h2", question.title))
  if (question.description) content.append(part(document, "description", "p", question.description))
  const actions = document.createElement("div")
  const cancel = part(document, "close", "button", question.cancelLabel ?? "Cancel")
  const agree = part(document, "close", "button", question.confirmLabel ?? "Continue")
  cancel.setAttribute("type", "button")
  agree.setAttribute("type", "button")
  agree.dataset.uiProps = JSON.stringify({ value: "confirm" })
  actions.append(cancel, agree)
  content.append(actions)
  dialog.append(content)

  updateOptions(dialog, {
    controller: entry.controller,
    onOpenChangeComplete: (open: boolean) => {
      if (!open) entry.done()
    },
  })
  host.append(dialog)
  const frame = document.defaultView?.requestAnimationFrame(() => entry.open())
  return () => {
    if (frame !== undefined) document.defaultView?.cancelAnimationFrame(frame)
    dialog.remove()
    entry.done()
  }
}

export class OverlayHostController extends Controller<HTMLElement> {
  static values = { toastOptions: Object }
  declare toastOptionsValue: Record<string, unknown>

  private cleanup: (() => void) | undefined
  private lifecycle: AbortController | undefined

  connect(): void {
    this.lifecycle = new AbortController()
    const { signal } = this.lifecycle
    const document = this.element.ownerDocument
    document.addEventListener("turbo:before-cache", this.teardown, { signal })
    document.addEventListener("turbo:load", this.start, { signal })
    this.start()
  }

  private start = (): void => {
    if (this.cleanup || !this.element.isConnected) return
    const configuration = settings.get(this.element)
    const overlays = configuration?.overlays ?? sharedOverlays
    const release = overlays.attachHost()
    const rendered = new Map<OverlayEntry, () => void>()
    const template = this.element.querySelector<HTMLTemplateElement>(":scope > template")
    const toastOptions = {
      options: this.toastOptionsValue,
      ...(template ? { template } : {}),
      ...configuration?.toast,
    }

    const sync = () => {
      const entries = overlays.entries()
      for (const [entry, remove] of rendered) {
        if (!entries.includes(entry)) {
          rendered.delete(entry)
          remove()
        }
      }
      for (const entry of entries) {
        if (rendered.has(entry)) continue
        if (entry.type === "toaster") {
          const { toaster } = entry.data as { toaster: Toaster }
          rendered.set(entry, toastRegion(this.element, toaster, toastOptions))
        } else if (entry.type === "confirm") {
          rendered.set(entry, confirmDialog(this.element, entry.data as ConfirmEntry))
        }
      }
    }
    const unsubscribe = overlays.subscribe(sync)
    sync()
    this.cleanup = () => {
      unsubscribe()
      release()
      for (const remove of rendered.values()) remove()
      rendered.clear()
    }
  }

  disconnect(): void {
    this.lifecycle?.abort()
    this.lifecycle = undefined
    this.teardown()
  }

  private teardown = (): void => {
    this.cleanup?.()
    this.cleanup = undefined
  }
}
