import { readFileSync } from "node:fs"
import { basename, extname } from "node:path"
import choice from "./example-groups/choice.mjs"
import collections from "./example-groups/collections.mjs"
import dates from "./example-groups/dates.mjs"
import disclosure from "./example-groups/disclosure.mjs"
import inputs from "./example-groups/inputs.mjs"
import lists from "./example-groups/lists.mjs"
import menus from "./example-groups/menus.mjs"
import platform from "./example-groups/platform.mjs"
import popups from "./example-groups/popups.mjs"
import visuals from "./example-groups/visuals.mjs"

const groups = {
  choice: [
    [
      "switch",
      "Switch",
      "Turn email updates on or off with a click or Space.",
      138,
      "switch-and-checkbox",
    ],
    ...choice,
  ],
  disclosure: [
    ["tabs", "Tabs", "Switch between two settings panels. Try the arrow keys.", 176, "tabs"],
    [
      "accordion",
      "Accordion",
      "Expand delivery and returns details.",
      224,
      "accordion-and-collapsible",
    ],
    ...disclosure,
  ],
  popups: [
    [
      "dialog",
      "Dialog",
      "Open the dialog, then close it with Done or Escape.",
      224,
      "behavior-and-state",
    ],
    ...popups,
  ],
  lists: [
    ["combobox", "Combobox", "Search for a city and choose it with Enter.", 250, "combobox"],
    ...lists,
  ],
  menus,
  inputs,
  visuals: [
    ["slider", "Slider", "Drag the thumb or adjust the volume with the arrow keys.", 138, "slider"],
    ...visuals,
  ],
  collections,
  dates,
  platform,
}

function source(relativePath) {
  const extension = extname(relativePath).slice(1)
  return {
    file: basename(relativePath),
    path: relativePath,
    language: extension === "rb" ? "ruby" : extension,
    code: readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8").trimEnd(),
  }
}

export function exampleSources(id, companions = []) {
  return [`test/dummy/app/views/docs_examples/${id}.html.erb`, ...companions].map(source)
}

export const examples = Object.entries(groups).flatMap(([group, items]) =>
  items.map(([id, title, summary, height, section, companions = []]) => ({
    id,
    group,
    title,
    summary,
    height,
    section: section || undefined,
    sources: exampleSources(id, companions),
  })),
)
