# createPreference

Share a validated display setting across the page and save it between visits.

A table-density choice is useful across many Rails views. Keep one preference object per setting in an application module. Pass its allowed values and a default from that list. The browser exposes the current choice through a `data-*` attribute so styles can respond without changing markup.

## Register a scope

```ts
import { Controller } from "@hotwired/stimulus"
import { createPreference, registerPreferences } from "@samaluk/ui-sdk-rails-stimulus"
import { createLocalStorage } from "@samaluk/ui-sdk-rails-stimulus/core"

const density = createPreference({
  values: ["comfortable", "compact"],
  defaultValue: "comfortable",
  attribute: "data-density",
  storage: createLocalStorage("project-table-density"),
})

registerPreferences("appearance", [density])

export class DensityController extends Controller<HTMLSelectElement> {
  private unsubscribe?: () => void

  connect() {
    const sync = () => {
      this.element.value = density.get().value
    }
    this.unsubscribe = density.subscribe(sync)
    sync()
  }

  disconnect() {
    this.unsubscribe?.()
  }

  change() {
    const next = this.element.value
    if (next === "comfortable" || next === "compact") density.set(next)
    this.element.value = density.get().value
  }
}
```

Register `DensityController` as `density` on the same application that calls `registerUI`. Load the preference module before the scope connects.

```erb
<%= render UI::PreferencesComponent.new(name: "appearance", html: { data: { density: "comfortable" } }) do %>
  <label for="list-density">List spacing</label>
  <select id="list-density" data-controller="density" data-action="change->density#change">
    <option value="comfortable">Comfortable</option>
    <option value="compact">Compact</option>
  </select>
  <%= render "projects/table" %>
<% end %>
```

The Preferences controller projects the value onto the wrapper and stops its subscription when the wrapper disconnects. Set `global: true` to write to `<html>`. Keep one global owner per attribute so two scopes cannot compete to write it.

## Choose storage and handle changes

`get().value` reads the current choice. `set` returns `true` only when the value changes, and `onValueChange(value, details)` can call `details.cancel()` before a change. Release any `subscribe` or `follow` binding your code started when its owner goes away. The stored value remains available when a Turbo visit attaches a new owner.

Rails can pre-render a database or cookie preference for the first paint. Local storage can restore a previous value once the browser runs JavaScript. For an earlier local-storage read, generate the script with `preferencesScript([density])` at build time and include the result as a classic inline script with the app's CSP nonce. Place a scoped preference script inside its wrapper and a global one in the layout head. Validate the allowed values on the server too whenever the setting becomes application data.

[Toasts and page services](../../primitives/platform.md#preferences) · [createColorScheme](create-color-scheme.md) · [Upstream createPreference guide](https://ui-sdk.dev/docs/core/behaviors/create-preference)
