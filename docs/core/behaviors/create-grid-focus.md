# createGridFocus

Navigate an interactive grid by zero-based row and column and keep one Tab stop across its cells.

Use this for a compact permissions editor where each cell has a keyboard action. Rails should render the grid's accessible name, row headers, column headers, and first enabled cell's Tab stop. Keep a plain table for read-only data. For a date picker, use the built-in Calendar and its date-aware keyboard rules. [Calendar](../../primitives/dates.md#calendar)

## Bind cells to their coordinates

This definition assumes Rails renders three rows and two columns. Render a `row` part around each row's `cell` parts and give every cell a distinct part ID. Put the same numeric coordinates in the part props that you use to render its label and initial Tab stop.

```ts
import { createGridFocus, definePrimitive, type GridCell } from "@samaluk/ui-sdk-rails-stimulus/core"
import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"

const permissionGrid = definePrimitive({
  name: "permission-grid",
  state: () => ({ active: null as GridCell | null }),
  api: (context) => ({
    grid: createGridFocus(context, { key: "active", rows: () => 3, cols: () => 2 }),
  }),
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "grid" }) }),
    row: slot({ attrs: () => ({ role: "row" }) }),
    cell: slot<{ id: string } & GridCell>({
      props: { id: "string", row: "number", col: "number" },
      attrs: (state, { props, api }) => ({
        role: "gridcell",
        tabindex: api.grid.tabIndex(state, props),
      }),
      on: {
        keydown: (event, { api }) => api.grid.keydown(event),
        pointerdown: (event, { api, props }) =>
          api.grid.focus(props, { reason: "item-press", event }),
      },
      bind: (element, { api, props }) => api.grid.bind(element, props),
    }),
  }),
})

registerPrimitive("permission-grid", permissionGrid)
```

## Handle movement and rendering

- Arrow keys move by cell. Home and End go to the row's edges. The platform command modifier with Home or End goes to the grid's corners. Page Up and Down move by the configured `pageSize`, which defaults to ten rows.
- Supply `disabled(cell)` to skip unavailable coordinates. Derive `rows()` and `cols()` from current application data when Turbo can change the grid dimensions.
- Use `reveal(cell)` to ask a virtualizer to render a missing cell. Then return the cleanup from each cell's `bind` so focus can follow newly bound cells instead of retaining removed elements.
- `onMove` reports `from` and `shift` for an application that owns range selection. Add `byCell` to a cell slot's `selects` with a large grid to limit rerenders to the active cell and its predecessor.

Grid focus is experimental in the pinned core. [Upstream behavior guide](https://ui-sdk.dev/docs/core/behaviors/create-grid-focus)
