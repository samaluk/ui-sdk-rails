import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import { definePrimitive } from "@samaluk/ui-sdk-rails-stimulus/core"
import "./mute.css"

const muteButton = definePrimitive({
  name: "mute-button",
  options: { defaultMuted: "boolean" },
  state: (options: { defaultMuted?: boolean }) => ({
    muted: options.defaultMuted ?? false,
  }),
  api: ({ store }) => ({
    toggle: () => store.set({ muted: !store.get().muted }),
  }),
  slots: (slot) => ({
    root: slot({
      attrs: ({ muted }) => ({
        type: "button",
        "aria-pressed": String(muted),
      }),
      press: ({ api }) => api.toggle(),
    }),
  }),
})

if (document.querySelector('[data-ui-primitive-value="mute-button"]')) {
  registerPrimitive("mute-button", muteButton)
}
