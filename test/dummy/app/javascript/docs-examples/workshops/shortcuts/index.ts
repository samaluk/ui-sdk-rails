import {
  ariaKeyshortcuts,
  formatShortcut,
  registerPrimitive,
  registerShortcut,
} from "@samaluk/ui-sdk-rails-stimulus"
import { definePrimitive } from "@samaluk/ui-sdk-rails-stimulus/core"

const keys = "mod+alt+m mod+alt+p"
const shortcut = definePrimitive({
  name: "workshop-shortcut",
  state: () => ({ pinned: false }),
  api: ({ store }) => ({
    toggle: () => store.set({ pinned: !store.get().pinned }),
  }),
  slots: (slot) => ({
    root: slot({
      attrs: ({ pinned }) => ({
        "aria-pressed": String(pinned),
        "aria-keyshortcuts": ariaKeyshortcuts(keys),
      }),
      press: ({ api }) => api.toggle(),
      bind: (element) => {
        if (!(element instanceof HTMLButtonElement)) return
        const hint = element.querySelector("[data-shortcut-hint]")
        if (hint) hint.textContent = formatShortcut(keys)
        return registerShortcut(keys, () => element.click(), {
          description: "Pin note",
          allowInInput: false,
          when: () => !element.disabled,
        })
      },
    }),
  }),
})

registerPrimitive("workshop-shortcut", shortcut)
