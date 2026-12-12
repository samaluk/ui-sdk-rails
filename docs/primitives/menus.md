# Menus and editable selections

These components render regular HTML. The pinned UI SDK core manages popup
visibility, positioning, focus, keyboard navigation, typeahead, selection and
editing. Applications supply styling and can use the same parts in ordinary
HTML as in ViewComponent.

## Menu

Render actions with `UI::MenuComponent`. Give the trigger an accessible name
and give each item a stable value.

```erb
<%= render UI::MenuComponent.new(id: "document-actions") do |menu| %>
  <%= menu.render_part(:trigger, "Actions") %>
  <%= menu.render_part(:content, class: "popup", side_offset: 6) do %>
    <%= menu.render_part(:item, "Duplicate", value: "duplicate") %>
    <%= menu.render_part(:item, "History", value: "history",
                         as: :a, href: document_history_path(@document)) %>
    <%= menu.render_part(:separator) %>
    <%= menu.render_part(:checkbox_item, "Show details",
                         value: "details", default_checked: true) %>
  <% end %>
<% end %>
```

Listen for `action` and read `event.detail.value` to handle menu items.
`event.detail.source` identifies how core received the action.
Cancel an item's `select` event to keep it from activating. Use
`checkedchange` for checkbox items and `valuechange` for radio groups.
A radio group's `name` is its stable key. A `group_label` takes its group's
ID as `group:`. Use an item's `shortcut:` for an assigned key such as
`"mod+k"`.

Render a second Menu with `submenu: true` inside the parent's content.
Its trigger is a menu item of the parent and its content opens beside it.
Use `context_trigger` to open from a right click, long press or Shift+F10.
Supply `container: "#overlays"` to render popup content in a particular DOM
element. The server renders the trigger and the initial popup visibility.
Render an `arrow` inside `content` to point to its trigger. Style it using
`data-side`, `data-align` and `data-arrow-clamped`. Core hides it in sheet presentation.

## Select

Use `UI::SelectComponent` to choose one or several form values. Provide a
`label`, `trigger` and `content`. To add search, render an `input` and a
`list` within the content and put the options under the list. In plain HTML,
use `tabindex="-1"` on this inner list so focus can return there when the
focused option is removed. The ViewComponent supplies this attribute.
Set `initial_focus:` and `final_focus:` on `content` to choose where focus
goes on open and close. Add `scroll_up_arrow` and `scroll_down_arrow`
beside the scrollable options inside the content to support hover scrolling.

```erb
<%= form_with model: @order do |form| %>
  <%= render UI::SelectComponent.new(field: UI::FormField.new(form, :fruit),
                                      required: true, placeholder: "Pick a fruit") do |select| %>
    <%= select.render_part(:label, "Fruit") %>
    <%= select.render_part(:trigger) do %>
      <%= select.render_part(:value, @order.fruit&.titleize || "Pick a fruit", text: true) %>
    <% end %>
    <%= select.render_part(:content, class: "popup") do %>
      <% %w[Apple Banana Pear].each do |label| %>
        <%= select.render_part(:item, label, value: label.downcase) %>
      <% end %>
    <% end %>
  <% end %>
  <%= form.submit %>
<% end %>
```

Use `multiple: true` on the component and the form field to submit a Rails
array. The component renders a visually hidden textarea for validation and
reset when given a name, form field, or required constraint. With multiple
selection it also submits one hidden value per selected item. For ordinary
HTML, mark a native textarea as the `form-input` part.

Options can carry `item_text` for search highlighting, `item_indicator` for
selected state, and `item_icon` for artwork. Use `group`, `group_label` and
`separator` to organize options, `select_all` to choose matching options
in a group or list, and `clear` to empty the selection. Cancel a proposed
change in `valuechange`. Use `default_value:` for an uncontrolled select or
`value:` to supply it from application code.

Pass data through `items:` using `value` and `label` keys. A direct
`<template data-ui-list-template>` can supply markup for generated parts.
Use Rails-authored options when the list needs to appear in the initial
HTML. The trigger can show a supplied label and the form can submit a
default value before Stimulus connects.

## Trigger menu

Use `UI::TriggerMenuComponent` for suggestions invoked by a character such
as `@`. Label the `input` part, a native textarea by default. Provide
`content` and `list`, with optional `hint`, `status` and `empty` parts for
feedback.

```erb
<%= render UI::TriggerMenuComponent.new(triggers: [
  { char: "@", type: "mention", items: [{ value: "alice", label: "Alice" }] }
]) do |menu| %>
  <%= label_tag "message", "Message" %>
  <%= menu.render_part(:input, id: "message", name: "message") %>
  <%= menu.render_part(:status) %>
  <%= menu.render_part(:content, class: "popup") do %>
    <%= menu.render_part(:empty, "No matches") %>
    <%= menu.render_part(:list) %>
  <% end %>
<% end %>
```

Set `triggers` with `updateOptions` for functions that fetch results. The core
aborts superseded queries and reports the current result. Handle `itemselect`
to receive the trigger, value and command arguments. The textarea accepts and
submits plain text before JavaScript starts.
Each trigger definition accepts `maxVisible` to cap matching rows. The
`highlight` event provides the highlighted value and its index for virtualized
lists. Pass `index:` on an item so assistive technology can report its position
in the full set.

## Token input

Use `UI::TokenInputComponent` for editing text with embedded tokens. Give
the contenteditable `editor` an accessible name. A `name:` or Rails form
field submits the editor's codec text through a native textarea. The default
codec stores a token as `[@label](type:value)`. Pass this text or a list of
structured segments in `default_value:` or `value:`.

The editor can render structured values in the initial HTML. If the model
stores both codec text and structured segments, pass the segments through
`initial_segments:` and the text through `default_value:`. Use `form_text:` to
provide the initial textarea content when you supply structured
`default_value:` directly.

An optional direct child `<template data-ui-token-template>` controls token
content. Render a `token` part containing a `[data-token-label]` span and,
optionally, a `token_remove` part. A nested Trigger Menu uses the same editor.
The playground's Token input example demonstrates this composition.

The browser owns caret and selection state. Token edits dispatch
`valuechange`. To resolve a suggestion asynchronously after insertion,
pass a promise to `event.detail.waitUntil` in an `itemselect` listener.
Keyboard submission shortcuts use the native form submit event.
