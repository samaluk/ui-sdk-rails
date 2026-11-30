import type { PrimitiveInstance } from "@ui-sdk/core"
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
  for (const element of context.partElements("value-input")) {
    if (element instanceof HTMLInputElement) {
      owned.set(element.value, element)
      server.set(element, element.cloneNode(true) as HTMLInputElement)
    }
  }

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
  update()
  return () => {
    stop()
    for (const input of owned.values()) input.remove()
    root.append(...server.values())
  }
}
