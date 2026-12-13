import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  byCell,
  byCellRange,
  createCellRange,
  createGridFocus,
  definePrimitive,
  selects,
  type CellRange,
  type GridCell,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const budget = definePrimitive({
  name: "workshop-cell-range",
  state: () => ({ active: null as GridCell | null, range: null as CellRange | null }),
  api(context) {
    const size = { rows: () => 3, cols: () => 3 }
    const grid = createGridFocus(context, { ...size, key: "active" })
    const range = createCellRange(context, { ...size, key: "range", grid })
    return { grid, range }
  },
  slots: (slot) => ({
    root: slot({ on: { keydown: (event, { api }) => api.range.keydown(event) } }),
    cell: slot<GridCell>({
      props: { row: "number", col: "number" },
      selects: selects({ active: byCell, range: byCellRange }),
      attrs: (state, { api, props }) => ({
        tabindex: api.grid.tabIndex(state, props),
        ...api.range.cellAttrs(state, props),
      }),
      bind: (el, { api, props }) => api.range.bind(el, props),
      on: { pointerdown: (event, { api, props }) => api.range.pointerdown(event, props) },
    }),
  }),
})

registerPrimitive("workshop-cell-range", budget)
