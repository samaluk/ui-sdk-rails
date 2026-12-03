import { readFileSync } from "node:fs"
import { workshops } from "./workshop-examples.mjs"

// The Markdown heading and opening paragraph are also the search and navigation metadata.
function guide(slug, examples = [], subgroup) {
  const file = `docs/${slug}.md`
  const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8")
  const header = /^# ([^\n]+)\n\n([^\n]+)(?:\n|$)/.exec(source)
  if (!header) throw new Error(`Add a heading and introductory paragraph to ${file}`)
  return {
    slug,
    file,
    source,
    title: header[1],
    description: header[2].replaceAll("`", ""),
    examples,
    subgroup,
  }
}

export const guidePages = [
  ["parts-and-composition", "tabs"],
  ["state-and-events", "switch"],
  ["styling-and-animation", "dialog"],
  ["server-rendering", "checkbox-group"],
  ["forms", "field"],
  ["turbo"],
  ["lists-and-menus", "combobox"],
  ["async-options"],
  ["popups", "popover", "workshop-layer"],
  ["controllers", "overlay-host"],
  ["custom-parts", "employee-picker"],
  ["dark-mode", "workshop-theme"],
  ["agent-interactions", "workshop-agent"],
].map(([slug, ...examples]) => guide(`guides/${slug}`, examples))

export const agentPages = [
  guide("agents"),
  guide("agents/permissions", ["workshop-agent"]),
  guide("agents/observation-and-history"),
  guide("agents/custom-primitives"),
]

export const corePages = [
  ["build-a-component", "workshop-mute"],
  ["define-a-primitive", "workshop-mute"],
  ["render-a-primitive", "workshop-mute"],
  ["style-a-component", "workshop-mute"],
  ["handle-changes", "workshop-mute"],
  ["compose-behaviors", "toolbar"],
  ["customize-a-behavior", "employee-picker"],
  ["reference"],
  ["utilities"],
  ["testing-and-observation"],
].map(([slug, ...examples]) => guide(`core/${slug}`, examples))

export const utilityPages = [
  ["text", "autocomplete"],
  ["number", "number-input"],
  ["date", "date-input"],
  ["color", "color-picker"],
  ["image", "image-cropper"],
  ["storage", "preferences"],
  ["platform", "workshop-shortcuts"],
  ["mobile", "otp-input", "workshop-layer"],
].map(([slug, ...examples]) => guide(`core/utilities/${slug}`, examples, "Utilities"))

// Mirrors the topic order of the upstream behavior reference. The guides describe
// the public entry points of the revision pinned in vendor/ui.
const topics = {
  "Focus and keys": [
    "create-roving-focus",
    "spatial-move",
    "create-grid-focus",
    "create-typeahead",
    "create-focus-recovery",
    "keep-focus",
    "input-hints",
    "shortcuts",
  ],
  Selection: ["create-selection", "create-lasso", "create-cell-range"],
  "Drag and drop": [
    "bind-drag",
    "create-reorder",
    "create-tree-reorder",
    "create-transfer",
    "bind-drag-preview",
    "create-auto-scroll",
  ],
  "Moving and resizing": [
    "create-move",
    "create-resize",
    "create-spans",
    "create-swipe-actions",
    "bind-hold",
    "create-area",
    "create-preview",
  ],
  Lists: [
    "create-listbox",
    "create-virtualizer",
    "create-stick-to-bottom",
    "bind-scroll-picker",
    "create-inline-edit",
  ],
  Trees: ["create-tree-collection", "tree-checked-states"],
  Motion: ["bind-panel", "animate-in", "gestures"],
  "Popups and layers": ["create-popup", "position", "bind-layer"],
  Preferences: ["create-preference", "create-color-scheme"],
  Canvas: ["create-viewport", "create-connect"],
}

const componentDemos = {
  "create-roving-focus": "toolbar",
  "create-typeahead": "menu",
  "input-hints": "otp-input",
  "create-listbox": "listbox",
  "bind-panel": "collapsible",
  "animate-in": "toast-region",
  gestures: "workshop-pointer-drag",
  "create-popup": "dialog",
  position: "popover",
  "bind-layer": "dialog",
  "create-preference": "preferences",
}

export const behaviorPages = Object.entries(topics).flatMap(([topic, slugs]) =>
  slugs.map((slug) => {
    const demo =
      workshops.find(({ behaviors }) => behaviors.includes(slug))?.id ?? componentDemos[slug]
    return guide(`core/behaviors/${slug}`, demo ? [demo] : [], topic)
  }),
)
