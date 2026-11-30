# Quickstart

Render a set of settings tabs with ViewComponent, then use the keyboard to
switch panels. ViewComponent supplies the starting HTML and Stimulus adds the
interaction when its controller connects.

## Install the adapter

Start with a Rails 8.0 or 8.1 application, its Stimulus application, and
Ruby 3.3 or 3.4. Follow [Installation](installation.md) to install the gem
and add the JavaScript adapter through your bundler or Importmap.

## Render Tabs from a view

Paste this into an ERB view for an existing Rails route. The `value:` on each
tab matches the `value:` on its panel. A default selects the starting panel in
the initial response.

```erb
<%= render UI::TabsComponent.new(default_value: :general) do |tabs| %>
  <%= tabs.render_part(:list, aria: { label: "Settings" }) do %>
    <%= tabs.render_part(:tab, "General", value: :general) %>
    <%= tabs.render_part(:tab, "Notifications", value: :notifications) %>
  <% end %>
  <%= tabs.render_part(:panel, "Manage your account details.", value: :general) %>
  <%= tabs.render_part(:panel, "Choose which emails you receive.", value: :notifications) %>
<% end %>
```

## Try the keyboard

Open the page and press Tab until **General** is focused. Press the Right Arrow
key to focus and select **Notifications**. The visible panel changes. Home
and End move to the first and last tab. Before JavaScript connects, the first
tab is selected and the Notifications panel is hidden in the server HTML.

For different activation and orientation options, see the [Tabs reference](primitives/disclosure.md#tabs).
To use primitives in plain ERB, style the generated elements, bind Rails form
values, or listen for changes, see [Using primitives](usage.md).
