import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createFocusRecovery,
  createRovingFocus,
  definePrimitive,
  elements,
  keepFocus,
  spatialMove,
} from "@samaluk/ui-sdk-rails-stimulus/core"

export function registerSpatialToolbar() {
  const toolbar = definePrimitive({
    name: "spatial-toolbar",
    state: () => ({ focused: null as string | null }),
    api: (context) => ({
      roving: createRovingFocus(context, {
        slot: "action",
        key: "focused",
        move: spatialMove(),
      }),
      recovery: createFocusRecovery({
        fallback: () => elements(context, "action")[0]?.el,
      }),
    }),
    slots: (slot) => ({
      action: slot<{ value: string }>({
        props: { value: "string" },
        attrs: (state, part) => ({ tabindex: part.api.roving.tabIndex(state, part) }),
        bind(el, part) {
          const unbindRoving = part.api.roving.bind(el, part)
          const unbindRecovery = part.api.recovery.bind(el, part)
          return () => {
            unbindRecovery()
            unbindRoving()
          }
        },
        on: {
          keydown(event, { el, api }) {
            if (!el) return
            if (event.key === "Delete" && el.parentElement?.childElementCount !== 1) {
              event.preventDefault()
              el.remove()
            } else if (event.key === "m" && !event.ctrlKey && !event.metaKey && !event.altKey) {
              event.preventDefault()
              el.parentElement?.append(el)
              keepFocus(() => (el.isConnected ? el : undefined))
            } else {
              api.roving.keydown(event, el)
            }
          },
        },
      }),
    }),
  })
  registerPrimitive("spatial-toolbar", toolbar)
}
