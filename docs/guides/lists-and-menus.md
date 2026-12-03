# Lists and menus

Choose a component for selection, text entry, or commands and give items stable identities.

## Choose a pattern

Use Listbox for a list that stays visible. Use Select for compact selection with a popup. Use Combobox to search a collection and choose a value. Autocomplete provides suggestions while accepting text. Use Menu for actions and Command for a searchable action surface. [Lists and search](../primitives/lists.md) · [Menus and selections](../primitives/menus.md)

## Render labels and values

Keep option values stable when labels or sort order change. Submit a record’s ID and render its display name as the option label.

```erb
<%= render UI::ComboboxComponent.new(name: "account[city_id]", auto_highlight: true) do |combo| %>
  <%= combo.render_part(:label, "City") %>
  <%= combo.render_part(:input, placeholder: "Search cities") %>
  <%= combo.render_part(:trigger, "Browse") %>
  <%= combo.render_part(:content) do %>
    <%= combo.render_part(:empty, "No matching cities.") %>
    <%= combo.render_part(:list) do %>
      <% @cities.each do |city| %>
        <%= combo.render_part(:item, city.name, value: city.id.to_s) %>
      <% end %>
    <% end %>
  <% end %>
<% end %>
```

For a preselected single value, supply its label as `initial_label:` so the server can show the intended text before connection. For multiple selection, add the documented chips and removal parts and use a form parameter that accepts an array. [Rails forms](forms.md)

## Load and regroup items

Use authored parts for server-managed collections. Send matching Stream updates to their containing list. Data-backed controls can instead read objects through `items:`. For later results, call `updateOptions(root, { items })`. Pass `filter: false` when your server already applies the search. Style generated lists with the documented template parts and keep the same keys when results change. [Lists and search](../primitives/lists.md)

Test keyboard navigation with Arrow keys, Enter, Escape, and Tab as supported by your component. Try an empty result and a disabled item. In Menu, use item actions for commands and reserve radio or checkbox items for values that have a selected or checked state. [Menus and selections](../primitives/menus.md)
