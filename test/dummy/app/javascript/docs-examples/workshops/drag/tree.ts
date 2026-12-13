import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createTreeReorder,
  definePrimitive,
  type TreeReorderDraft,
  type TreeReorderRow,
} from "@samaluk/ui-sdk-rails-stimulus/core"
import { keyedParts, renderOrder } from "./layout"

const outline = definePrimitive({
  name: "workshop-tree-reorder",
  options: { initialRows: "value" },
  state: ({ initialRows }: { initialRows?: TreeReorderRow[] }) => ({
    rows: initialRows ?? [],
    draft: null as TreeReorderDraft | null,
  }),
  api(context) {
    const tree = createTreeReorder(context, {
      key: "rows",
      draft: "draft",
      maxDepth: () => 2,
      set(rows) {
        context.store.set({ rows })
        return true
      },
    })
    return { tree, rows: () => tree.rows(context.store.get()) }
  },
  slots: (slot) => ({
    root: slot({}),
    item: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        "data-moving": api.tree.moving(state, key) ? "" : undefined,
      }),
      bind: (el, { api, key }) => api.tree.bind(el, key),
      on: {
        keydown: (event, { api, key }) => api.tree.keydown(event, key),
        pointerdown: (event, { api, key }) => api.tree.pointerdown(event, key),
      },
    }),
  }),
})

registerPrimitive("workshop-tree-reorder", outline, {
  mount({ element, partElements }, instance) {
    const api = instance.api as ReturnType<typeof outline>["api"]
    const list = element.querySelector<HTMLElement>("[data-outline]")!
    const items = keyedParts(partElements("item").map((item) => item.parentElement!))
    return instance.subscribe(() => {
      const rows = api.rows()
      for (const { key, depth } of rows) {
        const row = items.get(key)!
        row.style.setProperty("--depth", String(depth))
        const level = row.querySelector("[data-level]")!
        const text = `Level ${depth + 1}`
        if (level.textContent !== text) level.textContent = text
      }
      renderOrder(
        list,
        items,
        rows.map(({ key }) => key),
      )
    })
  },
})
