# createColorScheme

Apply a light, dark, or system theme while keeping native controls in the same scheme.

Use `createColorScheme` for an appearance setting. The state exposes `value` for the user's choice, `system` for the reported browser preference, and `resolved` for the resulting scheme. Before the browser reports a preference, the system value can be `"unknown"`. CSS can already honor the system theme on first paint.

## Register a page-wide scheme

```ts
import { registerPreferences } from "@samaluk/ui-sdk-rails-stimulus"
import { createColorScheme, createLocalStorage } from "@samaluk/ui-sdk-rails-stimulus/core"

export const colorScheme = createColorScheme({
  storage: createLocalStorage("project-color-scheme"),
  global: true,
})

registerPreferences("color-scheme", [colorScheme])
```

Load the registration before Stimulus connects. Set the default on Rails' layout and attach the matching Preferences scope in the body.

```erb
<html lang="en" data-color-scheme="system">
  <head><%= stylesheet_link_tag "application" %></head>
  <body>
    <%= render UI::PreferencesComponent.new(name: "color-scheme") do %>
      <%= yield %>
    <% end %>
  </body>
</html>
```

```css
:root,
[data-color-scheme="system"] {
  color-scheme: light dark;
}

[data-color-scheme="light"] {
  color-scheme: light;
}

[data-color-scheme="dark"] {
  color-scheme: dark;
}

body {
  background: light-dark(#fff, #171717);
  color: light-dark(#222, #eee);
}
```

## Follow the choice and the system

Use a labeled select or radio group for the three choices and call `colorScheme.set("dark")`, `colorScheme.set("light")`, or `colorScheme.set("system")` from its change handler. Set the selected control from `colorScheme.get().value`. Use `resolved` when updating a theme-dependent icon or drawing a canvas. A subscription can react when the browser changes the system theme even if the stored choice stays `"system"`. Stop the subscription when the owning controller disconnects.

The default wrapper scope applies to its own descendants. The global example writes to `<html>` and lets the browser apply system colors to form controls and scrollbars. Rails can choose the explicit scheme for first paint when it can read the user's setting. Use a CSS system fallback for browser-only preferences.

[createPreference](create-preference.md) · [Upstream createColorScheme guide](https://ui-sdk.dev/docs/core/behaviors/create-color-scheme)
