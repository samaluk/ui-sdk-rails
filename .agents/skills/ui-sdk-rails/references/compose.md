# Compose a Rails interface

Look up the component's part names and initial options in the component's Markdown reference. Use the [Rails adapter context](https://samaluk.github.io/ui-sdk-rails/docs/llms.txt) to find the page. Render related parts under the same component and use matching values, such as a tab and its panel. For plain HTML, follow the usage guide's `data-ui-part` and initial ARIA contract.

```erb
<%= render UI::TabsComponent.new(id: "settings", default_value: :general) do |tabs| %>
  <%= tabs.render_part(:list, html: { aria: { label: "Settings" } }) do %>
    <%= tabs.render_part(:tab, "General", value: :general) %>
    <%= tabs.render_part(:tab, "Security", value: :security) %>
  <% end %>
  <%= tabs.render_part(:panel, "General settings", value: :general) %>
  <%= tabs.render_part(:panel, "Security settings", value: :security) %>
<% end %>
```

Choose the state owner before binding application listeners. Use `default_value:`, `default_open:`, or the documented default for local interactions. For controlled state, listen to the corresponding `valuechange`, `openchange`, or `checkedchange` event and call `updateOptions(root, { value })`, `updateOptions(root, { open })`, or `updateOptions(root, { checked })` with the accepted state. Filter by `event.target` if the root includes other primitives.

Use `UI::FormBuilder` with `form_with` and `form.ui_component(Component, :attribute)` when the component supports a field binding. Use the correct Rails strong parameter shape for multiple values and nested fields. On a Turbo validation failure, render the submitted model and its errors with status `422`.

Drive visits and Frame replacements start new instances. For streams, target a stable wrapper for content that may detach while closed. A Turbo cache snapshot restores the Rails-rendered defaults. Persist values through the Rails form or server state when they must survive navigation.
