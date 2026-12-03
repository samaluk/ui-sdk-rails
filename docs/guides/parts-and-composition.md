# Parts and composition

Arrange a primitive’s named parts around ordinary Rails markup and give its controls accessible names.

## Compose around native HTML

A ViewComponent renders a primitive’s owner and its named parts. Put HTML or Rails partials inside a part’s block. For example, place the settings form inside a Tabs panel while keeping the tab buttons inside the list.

```erb
<%= render UI::TabsComponent.new(id: "settings-tabs", default_value: :general) do |tabs| %>
  <%= tabs.render_part(:list, html: { aria: { label: "Account settings" } }) do %>
    <%= tabs.render_part(:tab, "General", value: :general) %>
    <%= tabs.render_part(:tab, "Notifications", value: :notifications) %>
  <% end %>

  <%= tabs.render_part(:panel, value: :general) do %>
    <%= render "settings/general_form" %>
  <% end %>

  <%= tabs.render_part(:panel, "Choose which updates you receive.", value: :notifications) %>
<% end %>
```

Each tab and its panel share a `value:`. Give each pair its own stable value. Read the per-component reference for valid names and nesting. [Disclosure and navigation](../primitives/disclosure.md)

## Choose slots or inline rendering

Call `with_<part>` to fill a named ViewComponent slot when the component’s render order suits your layout. Call `render_part` to place a part inside a particular wrapper or alongside existing markup. A supplied block provides the body. Use Ruby keyword arguments for part behavior and pass authored attributes through `html:`.

Use `as:` when a different native element suits the action. A Pagination link can use an anchor and an actual `href` so navigation works before Stimulus connects. Buttons keep the semantics of actions such as opening a dialog. [Collections and layout](../primitives/collections.md#pagination)

## Name the controls

Use the visible text of a button as its accessible name. Give an icon-only button an `aria-label` or a component-specific label part. Give composite groups a name when their role calls for one, as on the tab list above.

Rails renders the initial relationships. Stimulus finds matching parts and binds the upstream behavior when it connects. A named part can sit outside its owner by setting `data-ui-for` to the instance ID. For the HTML attributes and shared-element binding convention, see [Using primitives](../usage.md#html-and-erb).
