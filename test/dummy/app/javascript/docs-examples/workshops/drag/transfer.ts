import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createTransfer,
  definePrimitive,
  type TransferDraft,
  type TransferLists,
} from "@samaluk/ui-sdk-rails-stimulus/core"
import { keyedParts, renderOrder } from "./layout"

const board = definePrimitive({
  name: "workshop-transfer",
  options: { initialLists: "value" },
  state: ({ initialLists }: { initialLists?: TransferLists }) => ({
    lists: initialLists ?? {},
    draft: null as TransferDraft | null,
  }),
  api(context) {
    const transfer = createTransfer(context, {
      key: "lists",
      draft: "draft",
      listLabel: (name) => ({ planned: "Planned", review: "In review" })[name],
      createAutoScroll: { edge: 36, speed: 12 },
      set(lists) {
        context.store.set({ lists })
        return true
      },
    })
    return { transfer, lists: () => transfer.lists(context.store.get()) }
  },
  slots: (slot) => ({
    root: slot({}),
    list: slot<{ value: string }>({
      props: { value: "string" },
      bind: (el, { api, key }) => api.transfer.bindList(el, key),
    }),
    item: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        "data-moving": api.transfer.moving(state, key) ? "" : undefined,
        "data-dragging": api.transfer.dragging(state, key) ? "" : undefined,
      }),
      bind: (el, { api, key }) => api.transfer.bindItem(el, key),
      on: {
        keydown: (event, { api, key }) => api.transfer.keydown(event, key),
        pointerdown: (event, { api, key }) => api.transfer.pointerdown(event, key),
      },
    }),
  }),
})

registerPrimitive("workshop-transfer", board, {
  mount({ partElements, element }, instance) {
    const api = instance.api as ReturnType<typeof board>["api"]
    const lists = keyedParts(partElements("list"))
    const items = keyedParts(partElements("item").map((item) => item.parentElement!))
    return instance.subscribe(() => {
      const focused = element.ownerDocument.activeElement
      for (const [list, order] of Object.entries(api.lists())) {
        const column = lists.get(list)
        if (column) renderOrder(column, items, order)
      }
      if (
        focused instanceof HTMLElement &&
        element.contains(focused) &&
        element.ownerDocument.activeElement !== focused
      ) {
        focused.focus({ preventScroll: true })
      }
    })
  },
})
