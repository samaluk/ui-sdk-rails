# UI SDK for Rails

Render accessible, headless UI primitives with ViewComponent or plain HTML.
Stimulus connects those elements to Vercel UI SDK's TypeScript behaviors.
The gem handles markup and Rails forms. The JavaScript package handles parts,
events and browser state. Turbo can update the server-rendered HTML.

## Install

Add the gem to your Rails application and install the matching JavaScript
package in your application bundle.

```sh
bundle add ui-sdk-rails
npm install @ui-sdk-rails/stimulus @hotwired/stimulus
```

The commands above use the package registries. To try this checkout before
publication, install the local gem and npm archive built under
[Packaging](docs/development.md#packaging).

Add the registration to your Stimulus bootstrap. Use the Stimulus application
Rails already starts when using stimulus-rails.

```js
import { registerUI } from "@ui-sdk-rails/stimulus"
import "@ui-sdk-rails/stimulus/adapter.css"
import { application } from "./controllers/application"

registerUI(application)
```

See [installation](docs/installation.md) for bundling, Importmap and stylesheet
setup, and [parts and options](docs/usage.md) for the plain HTML contract.

## Render a primitive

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

The [primitive reference](docs/primitives) covers the standard components.
The [usage guide](docs/usage.md) covers Rails forms, Turbo and controlled
state. See the [employee picker](docs/primitives/lists.md) for an application
primitive built with the same extension APIs.

## Develop

```sh
bin/setup
bin/playground
```

Open the playground at <http://127.0.0.1:5300>. Run `bin/test` for the local
verification pipeline, or `bin/test-upstream tabs` to check a single component
against the pinned upstream suite. See the [development guide](docs/development.md)
for the compatibility matrix and the [conformance guide](test/e2e/UPSTREAM.md)
for how to read results.

UI SDK for Rails and the bundled Vercel UI SDK source are licensed under
[Apache 2.0](LICENSE). [Attribution](NOTICE).
