import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  bindHold,
  createSwipeActions,
  definePrimitive,
  partState,
  type SwipeOpen,
  type SwipeDraft,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const message = "proof"
const inbox = definePrimitive({
  name: "workshop-inbox",
  state: () => ({
    swiped: null as SwipeOpen | null,
    draft: null as SwipeDraft | null,
    archived: false,
    snooze: 0,
  }),
  api: (context) => ({
    swipe: createSwipeActions(context, { key: "swiped", draft: "draft" }),
    toggleArchive() {
      context.store.set({ archived: !context.store.get().archived })
    },
    snooze() {
      const { snooze } = context.store.get()
      if (snooze >= 60) return false
      context.store.set({ snooze: snooze + 5 })
      return true
    },
  }),
  slots: (slot) => ({
    row: slot({
      bind: (el, { api }) => api.swipe.bindRow(el, message),
      on: {
        pointerdown: (event, { api, el }) => el && api.swipe.pointerdown(event, message, el),
        keydown: (event, { api }) => api.swipe.keydown(event, message),
      },
    }),
    content: slot({ attrs: (state, { api }) => api.swipe.contentAttrs(state, message) }),
    actions: slot({
      attrs: (state, { api }) => api.swipe.actionsAttrs(state, message, "end"),
      bind: (el, { api }) => api.swipe.bindActions(el, message, "end"),
    }),
    reveal: slot({
      on: { click: (_event, { api }) => api.swipe.show(message, "end", { focus: true }) },
    }),
    "archive-toggle": slot({
      state: (state) => ({ text: state.archived ? "Restore" : "Archive" }),
      on: { click: (_event, { api }) => api.toggleArchive() },
    }),
    snooze: slot({
      bind: (el, { api }) => bindHold(el, { delay: 360, repeat: 140, onHold: api.snooze }),
      on: { click: (_event, { api }) => api.snooze() },
    }),
    readout: slot({ state: (state) => ({ text: `${state.snooze} min` }) }),
  }),
})
registerPrimitive("workshop-inbox", inbox, {
  rootPart: false,
  render(element, part) {
    if (part.slot !== "readout" && part.slot !== "archive-toggle") return
    const { text } = partState(part) as { text: string }
    if (element.textContent !== text) element.textContent = text
  },
})
