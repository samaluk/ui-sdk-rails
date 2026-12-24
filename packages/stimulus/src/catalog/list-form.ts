import type { PrimitiveInstance } from "@ui-sdk/core"
import { claimInvalidFocus } from "@ui-sdk/core/internal/foundation/forms/form"
import { isMorphDisposing, onMorphRefresh } from "../morph-state"
import type { PrimitiveContext } from "../registry"

type SelectionFormApi = {
  internal: {
    selection: { keys(): string[] }
    options(): { multiple?: boolean; name?: string; form?: string }
  }
}

export function mountListForm(context: PrimitiveContext, instance: PrimitiveInstance) {
  const root = context.element
  const api = instance.api as SelectionFormApi
  const owned = new Map<string, HTMLInputElement>()
  const server = new Map<HTMLInputElement, HTMLInputElement>()
  const captureServerInputs = () => {
    owned.clear()
    server.clear()
    for (const element of context.partElements("value-input")) {
      if (element instanceof HTMLInputElement && element.isConnected) {
        owned.set(element.value, element)
        server.set(element, element.cloneNode(true) as HTMLInputElement)
      }
    }
  }
  captureServerInputs()

  const update = () => {
    const { multiple, name, form } = api.internal.options()
    const state = instance.get() as { disabled?: boolean; formDisabled?: boolean }
    const keys = multiple && name ? api.internal.selection.keys() : []
    const wanted = new Set(keys)
    for (const [key, input] of owned) {
      if (!wanted.has(key)) {
        input.remove()
        owned.delete(key)
      }
    }
    for (const value of keys) {
      let input = owned.get(value)
      if (!input) {
        input = root.ownerDocument.createElement("input")
        input.type = "hidden"
        input.dataset.uiPart = "value-input"
        input.dataset.uiProps = JSON.stringify({ value })
        input.value = value
        root.append(input)
        owned.set(value, input)
      }
      input.name = name ?? ""
      if (form) {
        input.setAttribute("form", form)
      } else {
        input.removeAttribute("form")
      }
      input.disabled = !!(state.disabled || state.formDisabled)
    }
  }

  const stop = instance.subscribe(update)
  const stopMorph = onMorphRefresh(root, () => {
    captureServerInputs()
    update()
  })
  update()
  return () => {
    stop()
    stopMorph()
    if (isMorphDisposing(root)) return
    for (const input of owned.values()) input.remove()
    root.append(...server.values())
  }
}

// The browser can place its validation bubble over options when the anchor is
// the clipped form mirror. Keep native constraints and show its error beside
// the visible listbox instead.
export function mountListboxValidation(context: PrimitiveContext, instance: PrimitiveInstance) {
  const root = context.element
  const input = context.partElements("form-input")[0]
  if (!(input instanceof HTMLTextAreaElement || input instanceof HTMLInputElement)) return

  let message: HTMLElement | undefined
  let previousInvalid: string | null = null

  const clear = () => {
    if (!message) return
    if (root.getAttribute("aria-invalid") === "true") {
      if (previousInvalid === null) root.removeAttribute("aria-invalid")
      else root.setAttribute("aria-invalid", previousInvalid)
    }
    if (root.getAttribute("aria-errormessage") === message.id) {
      root.removeAttribute("aria-errormessage")
    }
    message.remove()
    message = undefined
  }

  const invalid = (event: Event) => {
    // An enclosing Field may already be rendering and focusing its own error.
    if (event.defaultPrevented) return
    event.preventDefault()
    if (!message) {
      previousInvalid = root.getAttribute("aria-invalid")
      message = root.ownerDocument.createElement("div")
      message.id = `${context.id}-validation-error`
      message.setAttribute("role", "alert")
      message.setAttribute("data-ui-validation-message", "")
      root.after(message)
      root.setAttribute("aria-invalid", "true")
      if (!root.hasAttribute("aria-errormessage")) {
        root.setAttribute("aria-errormessage", message.id)
      }
    }
    message.textContent = input.validationMessage
    claimInvalidFocus(input, input.form)
  }

  const reset = (event: Event) => {
    if (event.target === input.form) {
      queueMicrotask(() => {
        if (!event.defaultPrevented) clear()
      })
    }
  }

  input.addEventListener("invalid", invalid)
  root.ownerDocument.addEventListener("reset", reset)
  const stop = instance.subscribe(() => {
    if (message && input.validity.valid) clear()
  })
  return () => {
    stop()
    input.removeEventListener("invalid", invalid)
    root.ownerDocument.removeEventListener("reset", reset)
    clear()
  }
}
