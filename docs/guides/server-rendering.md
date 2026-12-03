# Server rendering

Render meaningful initial state in Rails and let Stimulus activate the behavior when JavaScript is ready.

## Render the first state on the server

Pass the initial model state as a default when the browser owns subsequent interactions. For inline Tabs, use a matching default value and render the corresponding panel in the response. If the first enabled tab should supply the initial selection, use `with_tab` slots or pass the initial value through `first_enabled_value:` on the component.

```erb
<%= render UI::SwitchComponent.new(
  default_checked: @settings.email_updates?,
  name: "settings[email_updates]"
) do |switch| %>
  Email updates
  <% switch.with_thumb %>
<% end %>
```

The initial switch state is available through its markup. A toggle button depends on the adapter for interactive behavior. Choose a native input when the form must remain editable without JavaScript. [Buttons and choices](../primitives/choice.md#switch-and-checkbox)

## Preserve labels and identity

Use a stable `id:` when another element must reference the primitive or when Turbo can morph it. Use a unique ID for every instance. For a dialog that has a title, set `labelled_by_title: true` and render its `:title` part so initial markup can connect the two.

When authoring HTML yourself, include the first role, selection, visibility, and ID relationships. Set a useful accessible name on every control and hide unselected panels in the initial response. [Using primitives](../usage.md#html-and-erb)

## Check the unenhanced page

Load the page with JavaScript disabled to verify names, initial selection, and visibility. Delay the script and check again after connection. Keep real anchors and native form controls usable throughout. Keyboard navigation inside composite controls, typeahead, focus traps, and popup positioning begin when the adapter connects.

For stored preferences that affect the first paint, use Rails to initialize from a cookie where appropriate or follow the browser storage setup in the platform reference. [Toasts and page services](../primitives/platform.md)
