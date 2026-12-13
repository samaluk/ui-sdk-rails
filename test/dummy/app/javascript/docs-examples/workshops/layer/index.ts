import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  bindLayer,
  definePrimitive,
  matchesSheet,
  position,
} from "@samaluk/ui-sdk-rails-stimulus/core"
import "./layer.css"

const inspector = definePrimitive({
  name: "workshop-layer",
  state: () => ({ open: false }),
  api: ({ element, store }) => ({
    trigger: () => element("trigger"),
    toggle: () => store.set({ open: !store.get().open }),
    close: (restoreFocus: boolean) => {
      store.set({ open: false })
      if (restoreFocus) element("trigger")?.focus()
    },
  }),
  slots: (slot) => ({
    trigger: slot({
      attrs: ({ open }, { id }) => ({
        "aria-expanded": String(open),
        "aria-controls": `${id}-panel`,
      }),
      press: ({ api }) => api.toggle(),
    }),
    panel: slot({
      present: ({ open }) => open,
      bind(panel, { api }) {
        const unbindLayer = bindLayer(panel, {
          contains: (target) => !!api.trigger()?.contains(target),
          onDismiss: (reason) => api.close(reason === "escape-key"),
        })
        const docked = matchesSheet()
        panel.toggleAttribute("data-docked", docked)
        const initialStyle = panel.style.cssText
        const stopPositioning = docked ? undefined : position(api.trigger, panel, { sideOffset: 8 })
        const focus = requestAnimationFrame(() => panel.focus({ preventScroll: true }))
        return () => {
          cancelAnimationFrame(focus)
          stopPositioning?.()
          if (stopPositioning) {
            panel.removeAttribute("data-side")
            panel.removeAttribute("data-align")
          }
          panel.style.cssText = initialStyle
          panel.removeAttribute("data-docked")
          unbindLayer()
        }
      },
    }),
    close: slot({
      press: ({ api }) => api.close(true),
    }),
  }),
})

registerPrimitive("workshop-layer", inspector, { rootPart: false, presence: "hidden" })
