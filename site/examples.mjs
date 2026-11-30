import { readFileSync } from "node:fs"

const catalog = [
  ["tabs", "Tabs", "Switch between two settings panels. Try the arrow keys.", 176],
  ["switch", "Switch", "Turn email updates on or off with a click or Space.", 138],
  ["accordion", "Accordion", "Expand delivery and returns details.", 224],
  ["dialog", "Dialog", "Open the dialog, then close it with Done or Escape.", 224],
  ["combobox", "Combobox", "Search for a city and choose it with Enter.", 250],
  ["slider", "Slider", "Drag the thumb or adjust the volume with the arrow keys.", 138],
]

export const examples = catalog.map(([id, title, summary, height]) => ({
  id,
  title,
  summary,
  height,
  language: "erb",
  code: readFileSync(
    new URL(`../test/dummy/app/views/docs_examples/${id}.html.erb`, import.meta.url),
    "utf8",
  ).trimEnd(),
}))
