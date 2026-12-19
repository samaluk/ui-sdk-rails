# Async options

Load choices from a Rails endpoint when typing pauses.

Leave selection and keyboard navigation with the Combobox. Render a labeled input, status feedback, and a list that can receive the results.

## Render a list for server-filtered results

```erb
<%= render UI::ComboboxComponent.new(
  name: "team[city_id]",
  items: [],
  filter: false,
  auto_highlight: true,
  html: { data: { controller: "city-search" } }
) do |combo| %>
  <%= combo.render_part(:label, "City") %>
  <%= combo.render_part(:input, placeholder: "Search cities") %>
  <%= combo.render_part(:trigger, "Browse cities") %>
  <%= combo.render_part(:content) do %>
    <%= combo.render_part(:status) %>
    <%= combo.render_part(:empty, "No matching cities.") %>
    <%= combo.render_part(:list) %>
  <% end %>
  <button type="button" hidden data-city-search-target="retry"
          data-action="city-search#retry">Retry city search</button>
<% end %>
```

`filter: false` preserves the server’s matching and sort order. Have the endpoint return stable IDs as `value` and human-readable names as `label`. Continue to validate the selected ID in your form’s Rails action.

## Connect the loader in Stimulus

`createAsyncOptions` is available from the separate upstream `@ui-sdk/core/async-options` entry point. Install `@ui-sdk/core@0.1.0-beta.26` for this example. The loader is standalone and communicates with the bundled primitive through the adapter’s public DOM events and `updateOptions`.

```ts
import { Controller } from "@hotwired/stimulus"
import { createAsyncOptions } from "@ui-sdk/core/async-options"
import { updateOptions } from "@samaluk/ui-sdk-rails-stimulus"

type City = { value: string; label: string }

export default class extends Controller<HTMLElement> {
  static targets = ["retry"]
  declare readonly retryTarget: HTMLButtonElement

  private loader?: ReturnType<typeof createAsyncOptions<City>>
  private disconnectSearch?: () => void

  connect() {
    const lifecycle = new AbortController()
    const loader = createAsyncOptions<City>(
      async (query, { signal, page }) => {
        const params = new URLSearchParams({ q: query, page: String(page) })
        const response = await fetch(`/cities.json?${params}`, { signal })
        if (!response.ok) throw new Error("Could not load cities")
        const result: { cities: City[]; hasMore: boolean } = await response.json()
        return { items: result.cities, hasMore: result.hasMore }
      },
      { minLength: 2 },
    )
    const sync = () => {
      const { items, status } = loader.getState()
      updateOptions(this.element, { items, status })
      this.retryTarget.hidden = status !== "error"
    }
    const unsubscribe = loader.subscribe(sync)
    const onQueryChange = (event: Event) => {
      if (event.target !== this.element) return
      const { detail } = event as CustomEvent<{ value: string; composing?: boolean; reason?: string }>
      loader.setQuery(detail.value, detail)
    }
    this.element.addEventListener("querychange", onQueryChange, { signal: lifecycle.signal })
    this.element.addEventListener(
      "loadmore",
      (event) => {
        if (event.target === this.element) loader.loadMore()
      },
      { signal: lifecycle.signal },
    )
    this.loader = loader
    this.disconnectSearch = () => {
      lifecycle.abort()
      unsubscribe()
      loader.cancel()
    }
    sync()
  }

  retry() {
    this.element.querySelector<HTMLInputElement>('[data-slot="combobox-input"]')?.focus()
    this.loader?.reload()
  }

  disconnect() {
    this.disconnectSearch?.()
    this.disconnectSearch = undefined
    this.loader = undefined
  }
}
```

Register the controller as `city-search`. Passing the event details lets the loader ignore text that is still composing and reload the full list when selection or closing puts a label in the field. The loader aborts an outstanding request when committed text changes and leaves the previous choices available while a newer search loads. `loadmore` fires when the user approaches the end of the current results with scrolling or keyboard navigation. Requests start at page `0`. For a single-page endpoint return the item array from the load function. `reload()` restarts the current search from page `0`.

For initial loading, use `immediate: true` with `query` and put the same starting text in the component’s `default_query:`. Keep the retry control outside the popup content so the application controller can reach it if the adapter moves the popup to a portal. Connection cleanup releases listeners and pending work when a Turbo update removes the component root.

[Lists and menus](lists-and-menus.md) · [Turbo lifecycle](turbo.md) · [Upstream async options guide](https://ui-sdk.dev/docs/web-components/utilities/async-options)
