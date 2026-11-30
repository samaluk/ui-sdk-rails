import type { PropSpec } from "@ui-sdk/core"
import { canceledAction } from "@ui-sdk/core/renderer"
import type { Attributes, PrimitiveConfiguration } from "./registry"

export function kebab(name: string) {
  return name.replace(/[A-Z]/g, (char) => "-" + char.toLowerCase())
}

export function readJSON(el: HTMLElement, name: string): Attributes {
  const text = el.getAttribute(name)
  if (!text) return {}
  const value: unknown = JSON.parse(text)
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${name} must be a JSON object`)
  }
  return value as Attributes
}

export function readAttribute(spec: PropSpec, name: string, value: string | null) {
  if (value === null) return undefined
  const type = typeof spec === "object" ? spec.kind : spec
  if (typeof type === "function") return type(value)
  switch (type) {
    case "boolean":
      return name === "disabled" || name === "required" || value !== "false"
    case "number":
      return value.trim() && Number.isFinite(Number(value)) ? Number(value) : undefined
    case "list":
      return value
        .split(",")
        .map((key) => key.trim())
        .filter(Boolean)
    case "callback":
    case "action":
    case "value":
      return undefined
    default:
      return value
  }
}

type EventDetails = Record<string, unknown> & { cancel?: () => void }

export function eventCallbacks(
  target: HTMLElement,
  schema: Record<string, PropSpec>,
  events: PrimitiveConfiguration["events"],
  bubbles: boolean,
) {
  const callbacks: Attributes = {}
  for (const [key, spec] of Object.entries(schema)) {
    if (spec !== "callback" && spec !== "action") continue
    const name = events?.[key] ?? key.replace(/^on/, "").toLowerCase()
    if (name === false) continue
    callbacks[key] = (value: unknown, details?: EventDetails) => {
      const onlyDetails =
        details === undefined &&
        value !== null &&
        typeof value === "object" &&
        "reason" in value &&
        !(value instanceof Event)
      const {
        cancel,
        canceled: _canceled,
        ...rest
      } = (onlyDetails ? value : (details ?? {})) as EventDetails
      const detail: Attributes = onlyDetails ? rest : { ...rest, value }
      const pending: Promise<unknown>[] = []
      let dispatching = true
      if (spec === "action") {
        detail.waitUntil = (result: Promise<unknown>) => {
          if (!dispatching) throw new DOMException("Action dispatch has ended", "InvalidStateError")
          pending.push(Promise.resolve(result))
        }
      }
      const originalEvent = value instanceof Event ? value : undefined
      const accepted = target.dispatchEvent(
        new CustomEvent(name, {
          detail,
          bubbles,
          composed: true,
          cancelable: typeof cancel === "function" || !!originalEvent || spec === "action",
        }),
      )
      dispatching = false
      if (!accepted) {
        cancel?.()
        originalEvent?.preventDefault()
        if (pending.length) void Promise.allSettled(pending)
        if (spec === "action") return canceledAction
        return
      }
      if (pending.length) return Promise.all(pending).then((values) => values.at(-1))
    }
  }
  return callbacks
}

export function sameOptions(left: Attributes, right: Attributes) {
  const keys = Object.keys(left)
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => {
      const a = left[key]
      const b = right[key]
      if (Object.is(a, b)) return true
      if (Array.isArray(a) && Array.isArray(b)) {
        return a.length === b.length && a.every((value, index) => Object.is(value, b[index]))
      }
      return false
    })
  )
}
