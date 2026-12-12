# Buttons and choices

## Button and Separator

`UI::ButtonComponent` renders a native button by default. Set `type: :submit` or
`type: :reset` for the browser's native form behavior. Use `as: :a, html: { href: path }`
for a link. `disabled: true` disables interaction. Add `focusable_when_disabled: true`
to keep it reachable by keyboard. The adapter emits a cancelable `action` event
from the component. `event.detail.source` describes how it was activated. Call
`event.detail.waitUntil(promise)` during the event to keep the button busy until
the promise settles.

```erb
<%= render UI::ButtonComponent.new(type: :submit, html: { class: "save" }) do %>
  Save
<% end %>
```

`UI::SeparatorComponent` renders a structural separator. It accepts
`orientation: :horizontal` or `:vertical`, `decorative: true` for a line that
should be ignored by assistive technology, and `as: :hr` for a native rule.

## Switch and Checkbox

`UI::SwitchComponent` and `UI::CheckboxComponent` pair a visible control with a
native input. Pass `name:`, `value:` and optionally `form:` for a control outside
its form. `default_checked:` supplies the initial value and reset target.
A checkbox also accepts `default_checked: :indeterminate`. Other options include
`required:`, `disabled:` and `read_only:`.

Content, `with_thumb` for Switch and `with_indicator` for Checkbox render inside
the visible control. Supply `control_html:` for its native attributes. The
wrapper accepts regular `html:` attributes. The checkbox indicator supports
`keep_mounted: true`.

```erb
<%= render UI::SwitchComponent.new(
  id: "alerts",
  name: "profile[alerts]",
  default_checked: true,
  control_html: { class: "my-switch" }
) do |switch| %>
  Alerts
  <% switch.with_thumb(html: { class: "my-thumb" }) %>
<% end %>
```

For a group, render `UI::CheckboxGroupComponent` and call `check` for each child.
Use `default_value:` with an array of selected values and pass `all_values:`
when you want the parent to reflect its mixed state before Stimulus connects.
`group.check(parent: true)` renders the select-all checkbox without a submitted
value. To receive an array in Rails, use a name ending in `[]` or declare
`multiple: true` with `UI::FormBuilder`.

```erb
<%= form_with model: @meal, builder: UI::FormBuilder do |form| %>
  <%= form.ui_component(UI::CheckboxGroupComponent, :toppings,
    multiple: true, all_values: %w[cheese olives],
    html: { aria: { label: "Toppings" } }) do |group| %>
    <%= group.check(parent: true) { "All toppings" } %>
    <%= group.check(value: "cheese") { "Cheese" } %>
    <%= group.check(value: "olives") { "Olives" } %>
  <% end %>
  <%= form.submit %>
<% end %>
```

The group emits `valuechange`. Individual controls emit `checkedchange`. Call
`preventDefault()` on a change event to cancel it. With `checked:` (or a group's
`value:`) supplied, call `updateOptions(element, { checked: event.detail.value })`
to accept a requested controlled change. Use `value` as the property for groups.

## Radio Group and Segmented Control

`UI::RadioGroupComponent` and `UI::SegmentedControlComponent` use one tab stop
and submit a selected value through native radio inputs. Pass `name:`,
`default_value:`, `required:`, `read_only:`, `disabled:` or `loop:` to the
group and render each item using `choice(value:, disabled:, html:)`. Supply
`label:` for a native label beside the visible control, with optional
`label_html:` attributes. Use
`indicator_html:` on a Radio Group choice to add its checked glyph and
`indicator_props: { keep_mounted: true }` to keep it in the DOM. Forms can use
`UI::FormBuilder` to populate the name and initial selection.

A Segmented Control can render an indicator part with
`render_part(:indicator, follow_hover: true)` and accepts
`orientation: :horizontal` or `:vertical`. Style the indicator with the
`--segmented-control-indicator-top`, `-left`, `-width` and `-height` custom
properties. It receives `data-visible` once it has a measured position.

```erb
<%= render UI::RadioGroupComponent.new(
  name: "profile[plan]", default_value: "free", html: { aria: { label: "Plan" } }
) do |group| %>
  <%= group.choice(value: "free") { "Free" } %>
  <%= group.choice(value: "pro") { "Pro" } %>
<% end %>
```

When an item sits inside another UI primitive, such as a Field encapsulating
its label, pass `through: true` to `choice` so the item and its input retain
ownership by the group. The group emits cancelable `valuechange`.

## Toggle and Toggle Group

`UI::ToggleComponent` renders a pressable button with `aria-pressed` and
`data-pressed`. Pass `default_pressed:` for its initial value or `pressed:`
to manage it from JavaScript. `with_icon` adds a decorative icon part. The
component emits `pressedchange`.
`"mixed"` is a third pressed value for a standalone toggle. It renders
`aria-pressed="mixed"` and `data-mixed`. The next press requests `true`.

`UI::ToggleGroupComponent` uses `choice` to configure each toggle. Set
`multiple: true` for several simultaneous choices, `deselectable: false` to
prevent clearing a pressed choice, or `loop: false` to keep arrows inside
the ends. `default_value:` takes an array even for a single selection.
Set `initial_tab_stop: false` for a group inside a Toolbar when an earlier
control holds the toolbar's tab stop in server-rendered HTML. The parent
toolbar manages the shared focus scope after Stimulus connects.
The group emits `valuechange` with the requested array. Use a checkbox
group for a multiple-selection control whose values need to submit in a
native form.

## Rating

`UI::RatingComponent` renders a `radiogroup` of scores. It accepts `max:`
(default 5), `step:` (default 1 and supports fractional scores such as 0.5),
`default_value:`, `deselectable:`, `name:`, `required:`, and `disabled:`.
Set `preview_on_hover: false` to keep the selected score visible on hover.
`read_only: true` renders the score as an accessible image. Use `value_label:`
for a read-only average's localized accessible name. Use `star_html:` to
style the decorative glyph or supply block content for the glyph. CSS can use
`--rating-fill` on `[data-slot="rating-item"]`. Changes emit `valuechange`.
Update the rendered component through Turbo when its score scale changes so
the server can render the new set of radios and the reset defaults.

## Rendering and native forms

Initial state, accessible roles and selected native inputs render in Rails.
A native form can submit the initial values and validate required fields before
Stimulus connects. Once connected, UI SDK core handles selection, roving focus,
label activation and cancellation. A reset restores the original uncontrolled
values and leaves controlled state with its application owner.

The choice controls use ordinary buttons for accessible activation and
visually hidden native inputs for submission, validation, and reset. The
visible controls become interactive when the Stimulus adapter connects. An
unchecked option contributes no parameter. For Rails applications that need
an explicit false value, render an ordinary Rails hidden field with the
same name before a stand-alone checkbox or switch.
