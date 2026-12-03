const source = "test/dummy/app/javascript/docs-examples/workshops/lists"

export default [
  {
    id: "workshop-spatial-toolbar",
    title: "Spatial toolbar",
    summary: "Use the arrow keys to find nearby buttons and keep your place when they move.",
    height: 252,
    behaviors: ["spatial-move", "create-roving-focus", "keep-focus", "create-focus-recovery"],
    companions: [`${source}/spatial-toolbar.ts`, `${source}/workshop.css`],
  },
  {
    id: "workshop-editable-grid",
    title: "Editable job queue",
    summary: "Navigate 500 rows with the keyboard and rename a job in place.",
    height: 330,
    behaviors: ["create-grid-focus", "create-virtualizer", "create-inline-edit"],
    companions: [`${source}/editable-grid.ts`, `${source}/workshop.css`],
  },
  {
    id: "workshop-scroll-picker",
    title: "Reminder hour picker",
    summary: "Scroll or use the keyboard to choose an enabled hour.",
    height: 232,
    behaviors: ["bind-scroll-picker"],
    companions: [`${source}/workshop.css`],
  },
]
