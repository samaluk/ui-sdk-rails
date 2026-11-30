export const sections = [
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
      {
        slug: "agents",
        title: "Build with an agent",
        file: "docs/agents.md",
        description: "Give a coding agent the installation guide and the reference for its task.",
      },
    ],
  },
  {
    title: "Components",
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
        description: "Tabs, Accordion, Collapsible, Toolbar, Menubar, and Navigation Menu.",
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

export const pages = sections.flatMap(({ pages }) => pages)
