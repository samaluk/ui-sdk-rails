const source = "test/dummy/app/javascript/docs-examples/workshops/drag"

export default [
  {
    id: "workshop-selection",
    title: "Select release documents",
    summary: "Toggle individual files, extend a range, or drag a rectangle across several files.",
    height: 265,
    behaviors: ["create-selection", "create-lasso"],
    companions: [`${source}/selection.ts`, `${source}/drag.css`],
  },
  {
    id: "workshop-cell-range",
    title: "Select a budget range",
    summary: "Navigate the grid, extend a range with Shift or drag across cells.",
    height: 255,
    behaviors: ["create-cell-range", "create-grid-focus"],
    companions: [`${source}/cells.ts`, `${source}/drag.css`],
  },
  {
    id: "workshop-reorder",
    title: "Reorder a release checklist",
    summary: "Move tasks using a drag or pick them up and drop them with the keyboard.",
    height: 310,
    behaviors: ["create-reorder"],
    companions: [`${source}/reorder.ts`, `${source}/layout.ts`, `${source}/drag.css`],
  },
  {
    id: "workshop-tree-reorder",
    title: "Move headings in an outline",
    summary: "Reorder headings and their children, and move a heading up or down a level.",
    height: 370,
    behaviors: ["create-tree-reorder"],
    companions: [`${source}/tree.ts`, `${source}/layout.ts`, `${source}/drag.css`],
  },
  {
    id: "workshop-transfer",
    title: "Move cards between lists",
    summary: "Transfer a task from Planned to In review by dragging or using the arrow keys.",
    height: 320,
    behaviors: ["create-transfer"],
    companions: [`${source}/transfer.ts`, `${source}/layout.ts`, `${source}/drag.css`],
  },
  {
    id: "workshop-pointer-drag",
    title: "Move a reading bookmark",
    summary: "Follow a drag with a floating copy and scroll to a chapter outside the visible list.",
    height: 330,
    behaviors: ["bind-drag", "bind-drag-preview", "create-auto-scroll"],
    companions: [`${source}/pointer.ts`, `${source}/drag.css`],
  },
]
