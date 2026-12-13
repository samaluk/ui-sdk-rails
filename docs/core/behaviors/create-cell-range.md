# createCellRange

Select a rectangular block of cells in an interactive grid.

Use this behavior when people need to select a block of editable cells, such as the hours in a weekly schedule. Use zero-based row and column coordinates in the browser. Map those coordinates back to stable record IDs before submitting an edit to Rails.

## Compose with grid focus

The range is `null` until the user selects a block. A non-null range has an `anchor` and an `end`. The behavior uses grid focus to locate the active cell, which forms the selection when there is no explicit range.

```ts
import { createCellRange, createGridFocus, type CellRange, type GridCell, type PrimitiveContext } from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { active: GridCell | null; range: CellRange | null }

export function scheduleSelection<Slot extends string>(
  context: PrimitiveContext<object, State, Slot>,
  rows: () => number,
  cols: () => number,
) {
  const grid = createGridFocus(context, { key: "active", rows, cols })
  const range = createCellRange(context, { key: "range", grid, rows, cols })
  return { grid, range }
}
```

Call `range.bind(element, cell)` from each cell slot's bind hook and return its cleanup. The range binds the grid focus behavior for that cell. Route incoming keys through `range.keydown(event)` and presses through `range.pointerdown(event, cell)`. Use `grid.tabIndex(state, cell)` for the tab stop and `range.cellAttrs(state, cell)` for the selection and edge attributes.

## Keep the grid usable

Render grid, row, and gridcell roles where they are appropriate, and give the grid an accessible name. Keyboard users can extend the range with Shift and the arrows. `data-range-edge` tokens, such as `top` or `left`, let styles outline a block. To copy the selected block, use `range.text(state, readCell)` in your own copy action. The result uses tabs between cells and newlines between rows. `textToCells` parses imported text, which the application validates before writing any cells.

[createGridFocus](create-grid-focus.md) · [Upstream createCellRange reference](https://ui-sdk.dev/docs/core/behaviors/create-cell-range)
