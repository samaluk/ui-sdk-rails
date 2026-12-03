const source = "test/dummy/app/javascript/docs-examples/workshops/layer"

export default [
  {
    id: "workshop-layer",
    title: "Inspect a file in nested layers",
    summary:
      "Inspect a report, open its access popover, then press Escape twice to close each layer.",
    height: 300,
    behaviors: ["bind-layer", "position"],
    companions: [`${source}/index.ts`, `${source}/layer.css`],
  },
]
