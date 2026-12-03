# List primitives

Combobox, Autocomplete, Command, and Listbox use the same Stimulus controller. Each part is an ordinary HTML element rendered by ViewComponent. Use the Ruby constructors for the initial state and render the named parts in the order and layout your application needs.

## Combobox

Use Combobox to choose values from a searchable collection. A selected item's label goes in the search field in single mode. In multiple mode, add a chips part around the input to display selected labels and their remove buttons. Pass `initial_label:` for a single selection in composed markup so the label is visible in the first response.

```erb
<%= form.ui_component UI::ComboboxComponent, :country_id, initial_label: "Chile" do |combo| %>
  <%= combo.render_part :label, "Country" %>
  <%= combo.render_part :input %>
  <%= combo.render_part :trigger, "Show countries" %>
  <%= combo.render_part :content do %>
    <%= combo.render_part :empty, "No countries found" %>
    <%= combo.render_part :list do %>
      <%= combo.render_part :item, "Chile", value: "cl" %>
      <%= combo.render_part :item, "Peru", value: "pe" %>
    <% end %>
  <% end %>
<% end %>
```

Common options include `default_value`, controlled `value`, `default_query`, `auto_highlight`, `multiple`, `max_selected`, `required`, `disabled`, and `read_only`. The `group` and `group_label` parts add named sections. Add a `clear` button or `select_all` option when your design calls for either action. `create` exposes a suggestion from the user's search. Listen to the part's `create` event and use `event.detail.waitUntil(promise)` while the application creates the item.

## Autocomplete

Use `UI::AutocompleteComponent` for text entry with suggestions. The native input submits its text and supports a model-backed `default_value`. The label, input, trigger, content, list, item, empty, and status parts use the same structure as Combobox. `inline_complete: true` offers a completion inside the input. `open_on_focus: true` opens the suggestions as soon as the field receives focus. `submit_on_select: true` submits from an accepted suggestion.

## Listbox

`UI::ListboxComponent` exposes the listbox on its root. Add an accessible name to the root, with `html: { aria: { label: "Toppings" } }` or a reference to your rendered label. Render `item` parts with a `value:` and an optional `disabled:`. If you know the first enabled item's value, pass it as `initial_tab_stop:` so the server renders one keyboard stop before connection. The core keeps the tab stop current once connected. Use `multiple: true` and the builder's `multiple: true` together to send an array through Rails strong parameters.

A required Listbox keeps the browser’s native submission constraint. After
an invalid submit, its validation message appears next to the list at
`[data-ui-validation-message]` unless an enclosing Field handles the error.

## Command

`UI::CommandComponent` renders a search input and a list of actions. Give the input an accessible name. Each `item` can specify a `shortcut:`, additional search `keywords:`, or a `page:` that opens a nested page of commands. Put commands for a nested page inside a matching `page` part with that value. Listen for `action` on the root and pass asynchronous work to `event.detail.waitUntil(promise)` if the UI should mark the action pending.

## Collections and live updates

Pass `items:` with strings, `{ value:, label: }` entries, named groups, or separators as an alternative to rendering every item in ERB. A direct child `<template data-ui-list-template>` can provide reusable markup for generated parts. Each template element names its part with `data-ui-part`. For example, render a part named `item` with your classes and child parts `item-text` and `item-indicator`. The adapter fills in content and uses the core to keep attributes, selection, and focus in sync. Authored items take precedence, so a Turbo Stream can render your collection or a JavaScript virtualizer can render rows from the same core data.

Combobox and Listbox accept object values with a unique scalar `id` or `value`. Use the object in change events and read its key in the Rails form parameters. Choose the same key for server-rendered parts and any values loaded in the browser.

Use `updateOptions(element, { items })` when a JavaScript search receives new results. Set `filter: false` when your server has already filtered them.

```js
element.addEventListener("valuechange", (event) => {
  const { value } = event.detail
  if (value === "archived") event.preventDefault()
})
```

The core emits events before applying cancelable changes. To keep a value controlled, set `value` explicitly and send an accepted value back through `updateOptions`. For an uncontrolled value, supply `default_value` on the server.

For an option rendered as a link to a fragment on the current page, set `data: { turbo: false }` on the link if you want the browser to follow it without starting a Turbo visit.

## Form state

Autocomplete uses its visible native input. Combobox and Listbox render a visually hidden native textarea for single submission and validation. In multiple mode the textarea validates the selection and each selected key has a hidden input. Use plain `name:` for HTML forms or `form.ui_component` with `UI::FormBuilder` for names such as `assignment[employee_ids][]`. Native reset and disabled fieldsets reach the core through the form control. Configure `name:` or use the form builder to include these fields in a submission.

## Employee picker

The playground example registers an application primitive under its own name, with the upstream Combobox definition and existing list features. It adds a `selection-summary` slot that subscribes to the core's selection state and announces the employee count. The same generic Stimulus adapter binds every part. The Rails view renders names and a preselected chip, users can search by an employee's team or name, and a normal Rails form receives selected IDs as nested parameters. The custom Ruby component adds one declarative part to Combobox's rendering interface.

- Ruby component [employee_picker_component.rb](https://github.com/samaluk/ui-sdk-rails/blob/4088c87025c39e04fa5773a012e1ffd18cb3f051/test/dummy/app/components/employee_picker_component.rb)
- JavaScript registration [employee-picker.ts](https://github.com/samaluk/ui-sdk-rails/blob/4088c87025c39e04fa5773a012e1ffd18cb3f051/test/dummy/app/javascript/employee-picker.ts)
- Rails example [employee-picker.html.erb](https://github.com/samaluk/ui-sdk-rails/blob/4088c87025c39e04fa5773a012e1ffd18cb3f051/test/dummy/app/views/fixtures/employee-picker.html.erb)
