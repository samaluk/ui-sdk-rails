import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { runInNewContext } from "node:vm"
import { buildSync } from "esbuild"
import { fileURLToPath } from "node:url"
import { examples } from "./examples.mjs"

// These notes cover the decisions a caller needs to make when composing each
// example. Part names, tags, props, and Ruby keywords come from the gem below.
const usage = {
  accordion:
    "Use a stable `value:` for each item. Set `default_value:` to open an item initially and `multiple: true` to allow several open items. Keep each trigger inside a heading. Listen for `valuechange` to observe or cancel expansion.",
  "alert-dialog":
    "Give the alert dialog a title and a visible cancel action. Use `labelled_by_title: true` to name its server-rendered content. Core puts initial focus on the first close action by default. Use `value:` on a close part when its result matters.",
  autocomplete:
    "Use a labelled native input for text that can be submitted even if it matches none of the suggestions. Use `items:` for data-backed suggestions and `inline_complete: true` to display the active completion. Use Combobox when the user must choose a value from a collection.",
  avatar:
    "Give the image its native `src` and `alt`. Set `delay:` on the fallback to defer displaying initials. The adapter lets the native image load and reports progress through `loadingstatuschange`.",
  button:
    "Set `type: :submit` or `:reset` for native form behavior. Use `as: :a` with an `href` for navigation. The cancelable `action` event accepts `event.detail.waitUntil(promise)` for async actions.",
  calendar:
    "Pass ISO dates, such as `2026-10-19`, for `default_value:`, `min:` and `max:`. Use `mode: :range` for a start and end date or `:multiple` for independent dates. Rails can render the complete initial grid. Listen for `valuechange` and `monthchange`.",
  carousel:
    "Give the viewport a CSS width and each slide a basis. Place slides inside `content` and number indicators starting at one. The browser measures the slides and emits `pagechange` and `pagechangecomplete`.",
  checkbox:
    "Supply `default_checked:` for an initial value or `default_checked: :indeterminate` for a mixed state. Use `name:` and `value:` for native submission. The component renders its control and input. Render an indicator if the visual design needs one.",
  "checkbox-group":
    "Use `group.check(value: ...)` to render each choice and `group.check(parent: true)` for a select-all control. Set `all_values:` with `default_value:` to render its initial mixed state. A Rails array field uses a name ending in `[]`.",
  collapsible:
    "Use `default_open:` for initial disclosure and `open:` when the application owns that state. Pair a button trigger with its panel. Keep a closed panel addressable by a Turbo Stream using `keep_mounted: true` on that part.",
  "color-picker":
    "Name the picker and its text input. Choose a `space:`, then match each slider's `channel:` to a channel in that space. Add the `hidden_input` part to submit the color. Listen for `valuechange` while editing and `valuecommit` when the edit ends.",
  combobox:
    "Give the text input a label and each choice a stable `value:`. Use `default_value:` for selection and `initial_label:` for its server-rendered text. In multiple mode, put removable chips around the input and bind an array field when submitting to Rails.",
  command:
    "Give commands stable values and the search box an accessible name. Use `items:` for data-defined commands or render the initial list in Rails. The example includes a browser handler that displays the chosen action.",
  "date-input":
    "Use ISO `YYYY-MM-DD` for the model value or `YYYY-MM-DDTHH:mm` with `granularity: :minute`. Rails renders the initial segments and hidden ISO value. The browser applies locale-specific order and segment editing.",
  "date-picker":
    "Use `render_picker` for the labelled text field, trigger, format hint and calendar. Range mode can submit separate `start_name:` and `end_name:` fields. Listen for `valuechange`, `monthchange` or `openchange` on the owner.",
  dialog:
    "Provide a title and set `labelled_by_title: true` to connect it before Stimulus starts. Use `default_open:` for browser-local state or `open:` with `openchange` when the app owns visibility. Modal focus and dismissal bind in the browser.",
  drawer:
    "Use `side:` to choose the edge and give the content a title. Drawer motion, drag dismissal and modality bind in the browser. Set `default_open:` for initially visible content.",
  "employee-picker":
    "This application example extends Combobox with multiple selection and a live summary. Include both its Ruby class and TypeScript registration. Bind a model-backed array field when saving employee IDs.",
  field:
    "Provide a label, description and error beside the input. Link the native label by ID in the initial HTML. Use `invalid: true` for Rails validation errors and leave `invalid` unset for browser validation.",
  "field-group":
    "Place related, individually labelled fields in the wrapper and style their layout with `html:`. Use Field Set when a shared legend needs to describe the whole group.",
  "field-label":
    "Wrap a field with this label when its whole card should activate the associated control. For an explicit native association, pass the control ID in `html: { for: ... }`.",
  "field-set":
    "Use a legend to describe related controls. The root is a native fieldset and `disabled: true` disables its native descendant controls.",
  "file-input":
    "Use a multipart Rails form and set `accept:` and `multiple:` on the component. The component supplies the native file picker. Add a drop zone, trigger or list for the enhanced experience. Server-side validation owns which uploads are accepted.",
  "hover-card":
    "Use a named link for the trigger so the destination is usable before Stimulus connects. Put supplementary content in the card and set `side:` on the content part to choose its placement.",
  "image-cropper":
    "Supply `src:` and give the native image alt text. Put the selection and handles in a bounded viewport. Set `aspect_ratio:` to constrain the crop. Listen for `cropchange` and `cropcommit` to persist coordinates.",
  input:
    "Pass native input attributes, such as `type:` and `autocomplete:`, in `html:`. Use `default_value:` for the initial editable value and a native label for the accessible name.",
  "input-group":
    "Wrap a native input or textarea with surrounding controls or text. The `clear` part acts on that control once Stimulus connects. Give an icon-only clear button an accessible name.",
  label:
    "Set `html: { for: control_id }` for a native association. When the target is a composite, the browser adapter can resolve the primitive's interactive part. Provide an initial accessible name for the composite in the served HTML.",
  listbox:
    "Give the root an accessible name and the items stable values. Pass `initial_tab_stop:` for the first enabled item when Rails authors the options. Use `multiple: true` on the component when allowing more than one selection.",
  menu: "Use named triggers and stable values for items. A nested Menu with `submenu: true` provides a submenu. Handle `action` for commands and cancel an item's `select` event to decline activation.",
  menubar:
    "Render nested Menu components for commands. Set each menu's `initial_trigger_attributes:` to render its initial menuitem role and assign the first enabled trigger the roving tab stop before connection.",
  meter:
    "Set `value:`, `min:` and `max:` for a measurement with a fixed range. Give it a label and use an empty value part when core should format the reading.",
  "navigation-menu":
    "Give the navigation landmark a name. Group each expandable item's trigger and content under the same item. Use native links with `current: true` for the active page, and specify a named viewport when sharing a popup region.",
  "number-input":
    "Use `display_value:` for preformatted text from Rails and `format:` with `locale:` for formatting after connection. Name the control for submission. The component provides a hidden input containing the raw number.",
  "otp-input":
    "Give the native control a name and accessible label. Set `max_length:` and `pattern:` for accepted characters. Number the decorative slots from zero. The native input carries the submitted code.",
  "overlay-host":
    "Render one host in the application layout to project shared toast and confirmation queues. Pass `toast_options:` for region defaults. Call `confirm` or `toast` from the Stimulus package after registering the platform controllers.",
  pagination:
    "Use real anchors with server-generated `href` values for links that work before JavaScript. Give the current page with `page:` or `default_page:`. For client-owned links provide a URL builder or `data-ui-href-template` with a `{page}` token.",
  "password-input":
    "Give the native control a name and label and use `auto_complete:` for its password-manager purpose. Label the toggle and set `default_visible:` if the field should start revealed.",
  popover:
    "Use a named trigger and give the content a label. Position the popup with content options such as `side:`, `align:` and `side_offset:`. Use `container:` when it should appear in a specific DOM element.",
  preferences:
    "Register a named set of browser preferences with `registerPreferences` and render a matching `name:` on the component. Give the root server-rendered defaults in `html:` when the initial appearance matters.",
  progress:
    "Supply `value:` for determinate progress or omit it while the amount of work is unknown. Give the root a label. Use an empty value part to let the browser format the readout.",
  "radio-group":
    "Use `group.choice(value: ...)` for each labelled choice. Pass `default_value:` for the initial selection and `name:` for the submitted value. Arrow keys move within the group.",
  rating:
    "Give the rating an accessible name and pass `default_value:` for the initial selection. Use `name:` to submit it with a form. The visible stars can be styled without changing the keyboard controls.",
  resizable:
    "Alternate panels and handles and give the handles accessible names. Set size constraints on each panel. Listen for `layoutcommit` to save the final resize and use stable panel IDs to restore a layout.",
  "scroll-area":
    "Give the viewport a bounded size so native scrolling works before Stimulus starts. Add a scrollbar with an `orientation:` and a nested thumb for a custom track. `stick_to_end: true` follows newly added content until the reader scrolls back.",
  "segmented-control":
    "Render a labelled group of choices with stable values. Use `default_value:` to establish the initial option and `name:` to submit it. The group has one tab stop after connection.",
  select:
    "Use a label, trigger and content for a standard selection. Place an input and list inside content for search. Use `multiple: true` on the component and an array name or builder field for multiple form values.",
  separator:
    "Use `orientation:` for horizontal or vertical separation. Set `decorative: true` when the line should be ignored by assistive technology, or use `as: :hr` for a native horizontal rule.",
  slider:
    "Use an indexed native input in each thumb and give each one a label. Set `min:`, `max:` and `step:` for the range. Name the component's submission input and keep the visible range inputs unnamed to avoid duplicate form entries.",
  stepper:
    "Pass `steps:` in display order, render matching item and panel values, and name the root. Use `default_value:` for local state or `value:` for application control. Use `keep_mounted:` on panels that must remain Turbo Stream targets.",
  switch:
    "Render the label and any thumb inside the component. Set `default_checked:` for the initial selection. Supply `name:` for native submission and `control_html:` for visible control attributes. A controlled `checked:` value is supplied by the application.",
  tabs: "Give the list an accessible name and match each tab and panel by `value:`. Use `default_value:` for initial state or `value:` for application control. Use `first_enabled_value:` when Rails renders parts inline without an explicit default.",
  textarea:
    "Use a native label and pass attributes such as `rows:` via `html:`. Set `auto_resize:` to grow with content or `submit_shortcut:` to let Enter or modifier plus Enter submit the owning form.",
  "time-input":
    "Use an ISO `HH:mm` model value. Set `hour_cycle:` and `locale:` for display. The editable segments and submission input render initially, and the browser normalizes typed time to the submitted 24-hour value.",
  timeline:
    "Set a stable value on each item and use `status: :current` for the current step. Pass `datetime:` to the time part for native time semantics. Feed-style timelines use `feed: true` and accessible article labels.",
  "toast-region":
    "Place an explicit region for a toaster and set `side:`, `align:` and `max_visible:` for placement and queue display. Use a template for custom toast bodies and call `toast` from browser code.",
  toggle:
    "Give the button a stable accessible label and use `default_pressed:` for its initial state. A controlled `pressed:` value lets the application own whether it is active.",
  "toggle-group":
    "Render Toggle components with stable values inside a named group. Set `multiple: true` when more than one option can be pressed. Use the group value to track the active formatting or filter choices.",
  "token-input":
    "Give the contenteditable editor an accessible label. Set `name:` to submit codec text through a native textarea. Supply `initial_segments:` when the initial markup should render structured mention tokens.",
  toolbar:
    "Give the toolbar an accessible name and compose buttons, links, and inputs inside it. Nest toggles or toggle groups to join the same roving focus scope. Use `orientation:` to match the arrangement.",
  tooltip:
    "Provide supplementary text for a named trigger, or set `label_trigger: true` when an icon-only control obtains its name from the tooltip. The hidden tooltip text and initial ID reference render before JavaScript.",
  tree: "Give the root an accessible name and each node a stable value. Nest each branch's group inside its item and use `branch: true` to include its expansion state in the initial HTML.",
  "trigger-menu":
    "Label the native textarea and pass `triggers:` to associate typed characters with suggestion data. Use `updateOptions` to supply a JavaScript loader. Listen for `itemselect` when a user chooses a suggestion.",
  waterfall:
    "Pass timing data with `value`, `label`, `start` and `duration`, with optional `children`. Render named rows in Rails for initial readability. Client-generated rows, time scales, and keyboard navigation initialize in the browser.",
}

const services = {
  "overlay-host": 'Use `data-controller="ui-overlays"` for a default host in plain HTML.',
  preferences:
    'Use `data-controller="ui-preferences"` and `data-ui-preferences-name-value` in plain HTML.',
}

const root = fileURLToPath(new URL("../", import.meta.url))
const coreExports = JSON.parse(
  readFileSync(new URL("../vendor/ui/packages/core/package.json", import.meta.url), "utf8"),
).exports
const catalog = buildSync({
  absWorkingDir: root,
  entryPoints: ["site/component-catalog.ts"],
  bundle: true,
  write: false,
  format: "iife",
  globalName: "catalog",
  platform: "node",
  tsconfigRaw: {
    compilerOptions: {
      baseUrl: ".",
      paths: {
        ...Object.fromEntries(
          Object.entries(coreExports).map(([name, file]) => [
            `@ui-sdk/core${name.slice(1)}`,
            [`vendor/ui/packages/core/${file}`],
          ]),
        ),
        "@samaluk/ui-sdk-rails-stimulus": ["packages/stimulus/src/index.ts"],
        "@samaluk/ui-sdk-rails-stimulus/core": ["packages/stimulus/src/core.ts"],
      },
    },
  },
}).outputFiles[0].text
const { describePrimitive } = runInNewContext(`${catalog}\ncatalog`, { CustomEvent, Event })

const entries = examples.map((example) => {
  const className = example.sources[0].code.match(
    /\brender\s*(?:\(\s*)?((?:UI::\w+|EmployeePicker)Component)\.new\b/,
  )?.[1]
  if (!className || !Object.hasOwn(usage, example.id)) {
    throw new Error(`Missing Ruby component reference for ${example.id}`)
  }
  return { ...example, className }
})

const metadata = JSON.parse(
  execFileSync(
    "bundle",
    [
      "exec",
      "ruby",
      "site/export_component_reference.rb",
      ...entries.map(({ className }) => className),
    ],
    { cwd: root, encoding: "utf8" },
  ),
)

function token(name) {
  return `\`${name}\``
}

function partTable(parts) {
  const rows = Object.entries(parts).map(([name, { slot, tag, props, inherit }]) => {
    const propsText = props.map((prop) => token(`${prop}:`)).join(", ")
    const inherited = Object.entries(inherit ?? {}).map(
      ([prop, source]) => `${token(prop)} from ${token(source)}`,
    )
    const partProps = [propsText, ...inherited].filter(Boolean).join(". ")
    return `| ${token(`:${name}`)} | ${token(slot)} | ${token(`<${tag}>`)} | ${partProps || "—"} |`
  })
  return [
    "## Parts",
    "",
    "Use `render_part` for nested markup or a corresponding `with_…` slot to register a direct child. Individual examples show which parts to supply and which ones the component renders for you.",
    "",
    "| Ruby part | `data-ui-part` | Default element | Part options and inheritance |",
    "| --- | --- | --- | --- |",
    ...rows,
  ].join("\n")
}

const optionNotes = {
  codec: "Supply a custom codec object with its functions in JavaScript.",
  controller: "Pass a controller instance in JavaScript.",
  filter: "Pass a custom filter function in JavaScript.",
  getBarLabel: "Pass a bar-label formatter in JavaScript.",
  getHref: "Pass a page URL builder in JavaScript.",
  itemToLabel: "Pass a label extractor in JavaScript.",
  itemToValue: "Pass a value extractor in JavaScript.",
}

const schemaKinds = {
  list: "List or single string",
  value: "Component-specific value",
  id: "ID string",
  key: "Item key",
  custom: "Custom attribute parser",
}

function optionTable(options, defaults) {
  const rows = options.map(({ key, kind }) => {
    const value = Object.hasOwn(defaults, key) ? JSON.stringify(defaults[key]) : undefined
    const fallback = value === undefined ? "—" : token(value)
    return `| ${token(key)} | ${schemaKinds[kind] ?? token(kind)} | ${fallback} | ${optionNotes[key] ?? "—"} |`
  })
  return [
    "## Behavior options",
    "",
    "Use snake case for Ruby options. Use the names below with `updateOptions` or `data-ui-options-value`. The schema kind describes how the adapter reads an option. The component guide describes its accepted values. Use JavaScript for functions or browser objects.",
    "",
    "The default column lists values set by the Rails adapter's catalog. A dash means core or the component determines the default.",
    "",
    "| Option | Schema kind | Adapter default | Notes |",
    "| --- | --- | --- | --- |",
    ...rows,
  ].join("\n")
}

function browserReference(primitive) {
  const { options, defaults, events } = describePrimitive(primitive)
  const parts = []
  if (options.length) {
    parts.push(optionTable(options, defaults))
  }
  if (events.length) {
    parts.push(
      [
        "## DOM events",
        "",
        "Listen on the named element or use a delegated listener for bubbling events. Nested primitives can emit the same event, so check the event target when handling changes from one owner.",
        "",
        "| Event | Dispatches from |",
        "| --- | --- |",
        ...events.map(
          ({ event, slot }) => `| ${token(event)} | ${slot ? `${token(slot)} part` : "Owner"} |`,
        ),
      ].join("\n"),
    )
  }
  return parts
}

function componentReference({ title, id, group, section, className }, reference) {
  const { primitive, root, parts, options, form_option: formOption } = reference
  const source = [
    `# ${title}`,
    "## Use in Rails",
    `Render ${token(className)} in an ERB template.${id === "employee-picker" ? " The example includes its application-owned Ruby class and JavaScript registration." : ""}`,
    usage[id],
  ]
  if (primitive) {
    source.push(
      root.slot
        ? `The default ${token(`<${root.tag}>`)} owner also serves as the ${token(root.slot)} part.`
        : `The default ${token(`<${root.tag}>`)} owner wraps the component's interactive parts.`,
    )
  }
  const componentOptions = options.filter(
    (option) => !["id", "html", "as", "field", "props", "options"].includes(option),
  )
  if (componentOptions.length) {
    source.push(
      `The Ruby initializer also accepts ${componentOptions.map((option) => token(`${option}:`)).join(", ")}.`,
    )
  }
  if (formOption) {
    source.push(
      "Bind Rails field names and validation state with `UI::FormBuilder#ui_component` or `field: UI::FormField.new(form, :attribute)`.",
    )
  }
  if (primitive) source.push(...browserReference(primitive))
  if (parts && Object.keys(parts).length) source.push(partTable(parts))

  source.push("## Plain HTML")
  if (primitive === "employee-picker") {
    source.push(
      'Register the example\'s custom definition before binding an owner with `data-controller="ui"` and `data-ui-primitive-value="employee-picker"`. Use the part names above with that registered definition.',
    )
  } else if (primitive) {
    source.push(
      `Use ${token('data-controller="ui"')} and ${token(`data-ui-primitive-value="${primitive}"`)} on the owner. Mark it with ${token(`data-ui-part="${root.slot ?? ""}"`)}. Use the rendered part names above and carry over the example's accessible names and initial state.`,
    )
  } else {
    source.push(services[id])
  }
  source.push(
    `See the [component group guide](../primitives/${group}.md${section ? `#${section}` : ""}) for composition, options and lifecycle details.`,
  )
  return source.join("\n\n")
}

export const componentPages = entries.map((entry) => {
  const { id, title, summary, group, className } = entry
  const reference = metadata[className]
  return {
    slug: `components/${id}`,
    title,
    description: summary,
    file: `docs/components/${id}.md`,
    source: componentReference(entry, reference),
    editFile: reference.file,
    examples: [id],
    group,
  }
})
