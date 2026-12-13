import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createReorder,
  definePrimitive,
  type ReorderDraft,
} from "@samaluk/ui-sdk-rails-stimulus/core"
import { keyedParts, renderOrder } from "./layout"

const queue = definePrimitive({
  name: "workshop-reorder",
  options: { initialOrder: "list" },
  state: ({ initialOrder }: { initialOrder?: string[] }) => ({
    order: initialOrder ?? [],
    draft: null as ReorderDraft | null,
  }),
  api(context) {
    const reorder = createReorder(context, {
      slot: "item",
      key: "order",
      draft: "draft",
      preview: true,
      createAutoScroll: { edge: 36, speed: 12 },
      set(order) {
        context.store.set({ order })
        return true
      },
    })
    return { reorder, order: () => reorder.order(context.store.get()) }
  },
  slots: (slot) => ({
    root: slot({}),
    item: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        "data-moving": api.reorder.moving(state, key) ? "" : undefined,
        "data-dragging": api.reorder.dragging(state, key) ? "" : undefined,
      }),
      bind: (el, { api, key, props }) => api.reorder.bind(el, { key, props }),
      on: {
        keydown: (event, { api, key }) => api.reorder.keydown(event, key),
        pointerdown: (event, { api, key }) => api.reorder.pointerdown(event, key),
      },
    }),
  }),
})

registerPrimitive("workshop-reorder", queue, {
  mount({ element, partElements }, instance) {
    const api = instance.api as ReturnType<typeof queue>["api"]
    const list = element.querySelector<HTMLElement>("[data-queue]")!
    const items = keyedParts(partElements("item").map((item) => item.parentElement!))
    const show = () => renderOrder(list, items, api.order())
    return instance.subscribe(show)
  },
})
