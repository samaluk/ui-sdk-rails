const source = "test/dummy/app/javascript/docs-examples/workshops/layer"

export default [
  {
    id: "workshop-layer",
    title: "Inspect a file in nested layers",
    summary:
      "Inspect a report and its access settings. On a small touch screen, the inspector docks and access opens as a sheet.",
    height: 300,
    behaviors: ["bind-layer", "position"],
    companions: [`${source}/index.ts`, `${source}/layer.css`],
  },
]
