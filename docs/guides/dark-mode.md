# Dark mode

Respect the browser's color scheme and let people choose light, dark, or system appearance.

Use CSS for the initial colors and a core preference for the user's choice. A color scheme exposes `value` as the choice, `system` as the browser preference, and `resolved` as the theme in use. Style from the choice so CSS can resolve the system setting before Stimulus starts.

## Set the first paint in CSS

Render `data-color-scheme="system"` in the initial HTML. Set the browser's native color scheme as well as your component colors. The following CSS uses `light-dark()` to select the surface and text color. The same pattern can use media queries and custom properties.

```css
.appearance {
  color-scheme: light dark;
  background: light-dark(#f8f5f1, #25282e);
  color: light-dark(#23272e, #f0f2f6);
}

.appearance[data-color-scheme="light"] {
  color-scheme: light;
}

.appearance[data-color-scheme="dark"] {
  color-scheme: dark;
}
```

Apply the styles to a single Rails-rendered scope when the theme belongs to one area.

```erb
<%= render UI::PreferencesComponent.new(
  name: "appearance",
  html: { class: "appearance", data: { color_scheme: "system" } }
) do %>
  <%= render "account/appearance_settings" %>
<% end %>
```

## Add the user's override

Register the preference before the scope connects. Use a stable storage key for the application or theme scope.

```ts
import { registerPreferences } from "@samaluk/ui-sdk-rails-stimulus"
import { createColorScheme, createLocalStorage } from "@samaluk/ui-sdk-rails-stimulus/core"

export const colorScheme = createColorScheme({
  defaultValue: "system",
  storage: createLocalStorage("account-color-scheme"),
})

registerPreferences("appearance", [colorScheme])
```

Render a labeled select with System, Light, and Dark options. In its owning Stimulus controller, read `colorScheme.get().value` to set the selected option and call `colorScheme.set(value)` on an allowed selection. To keep a readout or select in sync, subscribe in `connect()` and call the returned callback in `disconnect()`. Updating the preference automatically writes `data-color-scheme` on the registered scope. Selecting System keeps listening to the browser preference.

## Place the theme at the right scope

For a page-wide theme, set `global: true` on the color scheme and style `html[data-color-scheme]`. Render the initial attribute on `<html>` from your layout. The named Preferences scope may sit inside the page anywhere Stimulus can connect it.

The Preferences controller unsubscribes when a Turbo replacement disconnects it. A replacement scope reads the current value when it connects. Register the preference once per application module so replacements can reuse it. On a full reload, browser-local storage restores after the first subscription. This can briefly show the system colors if the person previously selected an override.

If Rails must render a saved override in the very first response, persist the allowed choice in a cookie or user setting Rails can read. Render the selected option and the same `data-color-scheme` in the response. Initialize the client preference from that authored value and keep subsequent user changes in sync with the server. If you already compile a static early preference script, the public `preferencesScript` export can apply a browser-local choice in the document head. Serve it according to your app's CSP.

[Preferences](../primitives/platform.md#preferences) · [createColorScheme](../core/behaviors/create-color-scheme.md) · [Upstream dark mode guide](https://ui-sdk.dev/docs/guides/dark-mode)
