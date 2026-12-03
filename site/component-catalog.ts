import { schemaOf } from "@ui-sdk/core/renderer"
import type { PropSpec } from "@ui-sdk/core"
import type { Application } from "@hotwired/stimulus"
import { registerUI } from "../packages/stimulus/src/index"
import { eventCallbacks } from "../packages/stimulus/src/options"
import { definitionFor } from "../packages/stimulus/src/registry"
import { registerEmployeePicker } from "../test/dummy/app/javascript/employee-picker"

registerUI({ register() {} } as unknown as Application)
registerEmployeePicker()

function kindOf(spec: PropSpec) {
  if (typeof spec === "function") return "custom"
  return typeof spec === "object" ? spec.kind : spec
}

export function describePrimitive(name: string) {
  const definition = definitionFor(name)
  if (!definition) throw new Error(`No adapter definition for ${name}`)

  const eventOverrides = definition.events
  const schema = schemaOf(definition.primitive)
  const slots = { ...schema.slots }
  for (const feature of definition.features ?? []) {
    for (const [slot, spec] of Object.entries(feature.slots)) {
      slots[slot] = { ...slots[slot], ...spec.props }
    }
  }

  function eventNames(props: typeof schema.options) {
    const names = new Set<string>()
    const element = {
      dispatchEvent(event: CustomEvent) {
        names.add(event.type)
        return true
      },
    }
    const callbacks = eventCallbacks(element as unknown as HTMLElement, props, eventOverrides)
    for (const callback of Object.values(callbacks)) {
      if (typeof callback === "function") callback()
    }
    return [...names].sort()
  }

  const options = Object.entries(schema.options)
    .map(([key, spec]) => ({ key, kind: kindOf(spec) }))
    .filter(({ key, kind }) => key !== "debug" && kind !== "callback" && kind !== "action")
    .sort((a, b) => a.key.localeCompare(b.key, "en"))

  const events = [
    ...eventNames(schema.options).map((event) => ({ event, slot: null })),
    ...Object.entries(slots).flatMap(([slot, props]) =>
      definition.renderOnly?.includes(slot)
        ? []
        : eventNames(props).map((event) => ({ event, slot })),
    ),
  ]

  return {
    options,
    defaults: definition.defaults ?? {},
    events,
  }
}
