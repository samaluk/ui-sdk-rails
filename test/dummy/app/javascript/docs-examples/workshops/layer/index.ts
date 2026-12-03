import { registerPrimitive } from "@ui-sdk-rails/stimulus"
import { bindLayer, definePrimitive, position } from "@ui-sdk-rails/stimulus/core"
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
        const stopPositioning = position(api.trigger, panel, { sideOffset: 8 })
        const focus = requestAnimationFrame(() => panel.focus({ preventScroll: true }))
        return () => {
          cancelAnimationFrame(focus)
          stopPositioning()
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
