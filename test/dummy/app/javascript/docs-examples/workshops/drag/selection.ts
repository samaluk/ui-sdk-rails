import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createLasso,
  createSelection,
  definePrimitive,
  elements,
  live,
  type LassoDraft,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const fileSelection = definePrimitive({
  name: "workshop-selection",
  state: () => ({ selected: [] as string[], draft: null as LassoDraft | null }),
  live: ["draft"],
  api(context) {
    const set = (selected: string[]) => {
      context.store.set({ selected })
      return true
    }
    const selection = createSelection(context, {
      key: "selected",
      order: () => elements(context, "item").map(({ key }) => key),
      multiple: () => true,
      set,
    })
    const lasso = createLasso(context, {
      slot: "item",
      draft: "draft",
      selected: () => context.store.get().selected,
      set,
    })
    return { selection, lasso }
  },
  slots: (slot) => ({
    surface: slot({
      on: {
        pointerdown(event, { el, api }) {
          // Background presses draw a rectangle. Each button also works on its own.
          if (el && event.target === el) api.lasso.pointerdown(event, el)
        },
        keydown(event, { api }) {
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") {
            event.preventDefault()
            api.selection.toggleAll({ reason: "keyboard", event })
          }
        },
      },
    }),
    item: slot<{ value: string }>({
      props: { value: "string" },
      attrs: ({ selected }, { key }) => ({ "aria-pressed": String(selected.includes(key)) }),
      live: live((state, { api, key }) => ({
        "data-lasso-hit": api.lasso.touches(state, key) ? "" : undefined,
      })),
      on: {
        click(event, { api, key }) {
          if (event.shiftKey) api.selection.extend(key, { reason: "press", event })
          else api.selection.toggle(key, { reason: "press", event })
        },
        keydown(event, { api, key }) {
          // Native keyboard clicks can lose Shift in Firefox.
          if (!event.shiftKey || (event.key !== " " && event.key !== "Enter")) return
          event.preventDefault()
          if (!event.repeat) api.selection.extend(key, { reason: "keyboard", event })
        },
      },
    }),
    rectangle: slot({ live: live((state, { api }) => ({ style: api.lasso.style(state) })) }),
    count: slot({
      attrs: ({ selected }) => ({ "data-count": String(selected.length) }),
    }),
  }),
})

registerPrimitive("workshop-selection", fileSelection, {
  rootPart: "surface",
  render(element, part) {
    if (part.slot !== "count") return
    const text = `${element.dataset.count ?? 0} selected`
    if (element.textContent !== text) element.textContent = text
  },
})
