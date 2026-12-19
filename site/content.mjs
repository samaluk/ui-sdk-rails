import { posix } from "node:path"
import { componentPages } from "./component-reference.mjs"
import {
  agentPages,
  behaviorPages,
  corePages,
  guidePages,
  utilityPages,
} from "./learning-paths.mjs"

const [gettingStarted, families, project] = [
  {
    title: "Getting started",
    pages: [
      {
        slug: "getting-started",
        title: "Quickstart",
        file: "docs/getting-started.md",
        description:
          "Render an accessible tab set with ViewComponent and try its keyboard controls.",
        examples: ["tabs"],
      },
      {
        slug: "installation",
        title: "Installation",
        file: "docs/installation.md",
        description:
          "Install matching Ruby and JavaScript packages with jsbundling-rails or Importmap.",
      },
      {
        slug: "usage",
        title: "Using primitives",
        file: "docs/usage.md",
        description: "Work with component parts, DOM events, Turbo navigation, and Rails forms.",
      },
      {
        slug: "typing",
        title: "Sorbet and Tapioca",
        file: "docs/typing.md",
        description: "Type-check ViewComponent slots and form builder blocks in a Rails app.",
      },
    ],
  },
  {
    title: "Component families",
    pages: [
      {
        slug: "choice",
        title: "Buttons and choices",
        file: "docs/primitives/choice.md",
        description: "Button, Switch, Checkbox, Radio Group, Toggle Group, Rating, and more.",
      },
      {
        slug: "disclosure",
        title: "Disclosure and navigation",
        file: "docs/primitives/disclosure.md",
        description:
          "Tabs, Stepper, Accordion, Collapsible, Toolbar, Menubar, and Navigation Menu.",
      },
      {
        slug: "popups",
        title: "Dialogs and popups",
        file: "docs/primitives/popups.md",
        description: "Dialog, Alert Dialog, Drawer, Popover, Hover Card, and Tooltip.",
      },
      {
        slug: "lists",
        title: "Lists and search",
        file: "docs/primitives/lists.md",
        description: "Combobox, Autocomplete, Command, Listbox, and a composed employee picker.",
      },
      {
        slug: "menus",
        title: "Menus and selections",
        file: "docs/primitives/menus.md",
        description: "Menu, Select, Trigger Menu, and Token Input.",
      },
      {
        slug: "inputs",
        title: "Inputs and fields",
        file: "docs/primitives/inputs.md",
        description: "Native text controls, field groups, labels, and specialized input parts.",
      },
      {
        slug: "visuals",
        title: "Images, gauges, and ranges",
        file: "docs/primitives/visuals.md",
        description: "Avatar, Color Picker, Image Cropper, Meter, Progress, and Slider.",
      },
      {
        slug: "collections",
        title: "Collections and layout",
        file: "docs/primitives/collections.md",
        description: "Carousel, Pagination, Resizable, Scroll Area, Timeline, Tree, and Waterfall.",
      },
      {
        slug: "dates",
        title: "Dates and times",
        file: "docs/primitives/dates.md",
        description: "Calendar, Date Input, Date Picker, and Time Input.",
      },
      {
        slug: "platform",
        title: "Toasts and page services",
        file: "docs/primitives/platform.md",
        description: "Set up toast regions, overlays, preferences, and page-level behavior.",
      },
    ],
  },
  {
    title: "Project",
    pages: [
      {
        slug: "architecture",
        title: "Architecture",
        file: "docs/architecture.md",
        description: "How the Rails adapter maps ordinary HTML to Vercel UI SDK’s behavior core.",
      },
      {
        slug: "compatibility",
        title: "Compatibility",
        file: "docs/implementation.md",
        description:
          "Review the upstream conformance results and the Rails and browser test matrix.",
      },
      {
        slug: "development",
        title: "Development",
        file: "docs/development.md",
        description: "Set up a development checkout, run tests, and update the upstream pin.",
        audience: "maintainers",
      },
      {
        slug: "conformance",
        title: "Conformance harness",
        file: "test/e2e/UPSTREAM.md",
        description:
          "Run the upstream Playwright suite against Rails and understand the applicability rules.",
        audience: "maintainers",
      },
    ],
  },
]

function directory(slug, title, description, entries, editFile) {
  const file = `docs/${slug}/README.md`
  const groups = Map.groupBy(entries, (entry) => entry.subgroup ?? "")
  const blocks = [`# ${title}`, description]
  for (const [group, pages] of groups) {
    if (group) blocks.push(`## ${group}`)
    blocks.push(
      pages
        .map((page) => {
          const relative = posix.relative(posix.dirname(file), page.file)
          return `- [${page.title}](${relative}) — ${page.description}`
        })
        .join("\n"),
    )
  }
  return { slug, file, editFile, title, description, source: blocks.join("\n\n"), directory: true }
}

const groupedComponents = families.pages.flatMap((family) =>
  componentPages
    .filter((entry) => entry.group === family.slug)
    .sort((a, b) => a.title.localeCompare(b.title, "en"))
    .map((entry) => ({ ...entry, subgroup: family.title })),
)
const behaviorIndex = directory(
  "core/behaviors",
  "Behavior reference",
  "Choose a behavior for the interaction you want to build. Each guide describes the API available at the Rails adapter’s pinned SDK revision.",
  behaviorPages,
  "site/learning-paths.mjs",
)
export const sections = [
  gettingStarted,
  {
    title: "Rails guides",
    pages: [
      directory(
        "guides",
        "Rails guides",
        "Follow a task from its server-rendered markup to its browser behavior and Rails application state.",
        guidePages,
        "site/learning-paths.mjs",
      ),
      ...guidePages,
    ],
  },
  {
    title: "Components",
    pages: [
      directory(
        "components",
        "Component reference",
        "Find a ViewComponent by name. Try its live example and inspect its ERB, named parts and form contract.",
        groupedComponents,
        "site/component-reference.mjs",
      ),
      ...groupedComponents,
    ],
  },
  families,
  {
    title: "Core",
    pages: [
      directory(
        "core",
        "Build with the core",
        "Author a primitive, bind it to server-rendered HTML, and test it through the Rails adapter.",
        [...corePages, behaviorIndex, ...utilityPages],
        "site/learning-paths.mjs",
      ),
      ...corePages,
      ...utilityPages,
    ],
  },
  { title: "Behaviors", pages: [behaviorIndex, ...behaviorPages] },
  { title: "Agents", pages: agentPages },
  project,
]

export const pages = sections.flatMap(({ pages }) => pages)
