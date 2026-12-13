# Using primitives

## ViewComponent

Use the named component with snake-case options, for example
`UI::DialogComponent.new(default_open: true)`. The component serializes
behavior options into JSON and renders initial roles, state and relationships.
Supply `id:` to target the component from outside or keep the same identity
through a Turbo morph. Automatic IDs are unique per render.

Render parts in semantic order using `render_part` or the component's
`with_<part>` slots. Use `html: { class: ..., data: ..., aria: ... }` for
authored attributes, and `as:` when another native element is appropriate.
Pass part options such as a tab's `value:` separately to let the adapter
distinguish them from HTML attributes.

## HTML and ERB

```html
<div id="account-switch"
     data-controller="ui"
     data-ui-primitive-value="switch"
     data-ui-part=""
     data-ui-options-value='{"defaultChecked":true}'>
  <button type="button" data-ui-part="root" role="switch" aria-checked="true">
    Notifications <span data-ui-part="thumb"></span>
  </button>
</div>
```

The named root creates an independent instance. Use `data-ui-part` on its
parts. `data-ui-options-value` and `data-ui-props` accept JSON objects with
upstream camelCase keys. Where the upstream schema accepts scalar attributes,
you can also specify the kebab-case names. An explicit empty part on a root
leaves that wrapper unbound. Add `data-ui-for="<instance-id>"` to a part
outside its root. Use `data-ui-bind` to bind a node selected inside a
wrapper, for example a button that cooperates with two primitives.

Render initial roles, values, names, relationships and visibility if you
write your own HTML. The adapter adds the behavior after Stimulus connects.
Progressive enhancement varies by primitive. Native form controls and
semantic structure work before JavaScript. Composite keyboard navigation,
popup handling and typeahead start at connection. Text-entry primitives
that use core’s early-text handling retain edits made before Stimulus
connects.

## State and DOM events

`defaultValue` and similar options initialize local state. A controlled
option such as `value` takes its value from the application. Provide a new
value through `updateOptions` or replace the JSON attribute. `getPrimitive`
gives access to the core instance and its primitive-specific API. For a custom
readout, import `partState` from `@samaluk/ui-sdk-rails-stimulus/core` and read
`partState(instance.part("value"))` on updates from `instance.subscribe`.
Call the returned unsubscribe function when the readout disconnects.

```js
import { updateOptions } from "@samaluk/ui-sdk-rails-stimulus"

const tabs = document.getElementById("settings")
tabs.addEventListener("valuechange", (event) => {
  if (event.detail.value === "restricted") {
    event.preventDefault()
    return
  }
  updateOptions(tabs, { value: event.detail.value })
})
```

Core cancellation and reason details are available through native events such
as `valuechange`, `openchange` and `checkedchange`. Changes with a core
cancellation hook can be canceled by calling `preventDefault()` during
dispatch. Action events can use `event.detail.waitUntil(promise)` to connect
pending and error state to an asynchronous application action. When nesting
primitives, filter on `event.target` to read events from a specific root.

## Turbo lifecycle

Drive visits and Frame or Stream replacements instantiate the new Rails
markup. Appending and removing parts on an existing root keeps its state as
long as the upstream behavior can keep the selected item. Morphs with the
same options keep the live instance, and controlled values or new defaults
from server markup take effect. For stable Stream targets, render a
`keep_mounted: true` part or target its surrounding element when the primitive
detaches closed parts.

Before Turbo caches a page, the adapter releases part bindings, closes
transient layers and restores server-rendered attributes. On restoration the
cached HTML initializes a fresh instance. Persist application settings with a
form or provide updated options from Rails where that data needs to survive
navigation.

## Rails forms

Bind a component to a model attribute with
`form.ui_component(Component, :attribute)` on a `UI::FormBuilder`, or pass
`field: UI::FormField.new(form, :attribute)` to the component. The `form:`
option is the HTML form owner ID, as on native controls. Each component
guide describes whether it renders a native visible control, an extra state-backed input
or a set of inputs for multiple values.

```erb
<%= form_with model: @settings, builder: UI::FormBuilder do |form| %>
  <%= form.ui_component(UI::SwitchComponent, :email_notifications) { "Email notifications" } %>
  <%= form.submit %>
<% end %>
```

For Combobox, Autocomplete and Select, render the component’s `:label` part.
It connects the visible label to the generated input or trigger before
Stimulus loads. For an OTP input bound to `:code`, target its native control
with `form.label(:code, "Verification code", for: "#{form.field_id(:code)}-control")`.
If you pass an explicit component `id:`, use that ID as the prefix.

For a multi-select Listbox, Combobox or Select, use `multiple: true` on the
builder for the array parameter name, and `options: { multiple: true }` for
the primitive’s selection mode.

```erb
<%= form.ui_component(UI::ListboxComponent, :tag_ids, multiple: true,
      options: { multiple: true }, html: { aria: { label: "Tags" } }) do |list| %>
  <%= list.render_part(:item, "Rails", value: "rails") %>
<% end %>
```

Use regular Rails parameters, nested builder fields and model errors. Controls
submit using their browser form owner. Unchecked controls and disabled
controls follow native submission rules. A form reset returns uncontrolled
controls to their defaults. When a server rejects a Turbo submission, render
the component with the submitted model and errors in the HTTP 422 response.

## Custom primitives

Define the behavior with `definePrimitive` from
`@samaluk/ui-sdk-rails-stimulus/core` and register it with `registerPrimitive(name,
definition, configuration)`. Declare the same name and parts in a Ruby
subclass of `UI::PrimitiveComponent`, or use the plain HTML contract.
The optional configuration relates parts and renders projections like an
element's derived text. Behavior and state live in core. See
[employee picker](primitives/lists.md) for a composed example.
