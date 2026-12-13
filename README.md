# UI SDK for Rails

Render accessible, headless UI primitives with ViewComponent or plain HTML.
Stimulus connects those elements to Vercel UI SDK's TypeScript behaviors.
The gem handles markup and Rails forms. The JavaScript package handles parts,
events and browser state. Turbo can update the server-rendered HTML.

**[Read the docs](https://samaluk.github.io/ui-sdk-rails/docs/)** ·
**[Try live examples](https://samaluk.github.io/ui-sdk-rails/examples/)** ·
**[Agent documentation](https://samaluk.github.io/ui-sdk-rails/llms.txt)**

## Install

Use the [installation guide](docs/installation.md) to install matching Ruby
and JavaScript versions through the registries or from source. It includes
setup for jsbundling-rails and Importmap.

Add the registration to `app/javascript/application.js`, or to
`app/javascript/controllers/index.js` with `import { application } from "./application"`.
Use the Stimulus application Rails already starts when using stimulus-rails.

```js
import { registerUI } from "@samaluk/ui-sdk-rails-stimulus"
import "@samaluk/ui-sdk-rails-stimulus/adapter.css"
import { application } from "./controllers/application"

registerUI(application)
```

See [parts and options](docs/usage.md) for the plain HTML contract.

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

Use the [component reference](https://samaluk.github.io/ui-sdk-rails/docs/components/)
for individual ViewComponents and live previews. The Rails guides cover
[forms](docs/guides/forms.md), [Turbo](docs/guides/turbo.md), and
[state and events](docs/guides/state-and-events.md).

Start with [Build a component](docs/core/build-a-component.md) for custom
primitives, then explore the [behavior reference](docs/core/behaviors/README.md)
and [interactive workshops](https://samaluk.github.io/ui-sdk-rails/examples/#workshops).

## Build with an agent

```sh
npx skills@latest add samaluk/ui-sdk-rails --skill ui-sdk-rails
```

The skill points agents to focused references for installation, composing
parts, extending behavior, and testing. Agents can also start at the
[Markdown index](https://samaluk.github.io/ui-sdk-rails/llms.txt) and read the
guide for the component they are using. See [Build with an agent](docs/agents.md).

Both packages ship the [local documentation index](docs/llms.txt). Open it in
`bundle show ui-sdk-rails` or `node_modules/@samaluk/ui-sdk-rails-stimulus` to read the
version that matches your installation. In the gem, the skill is under
`.agents/skills/ui-sdk-rails/`. In the npm package, it is under `skills/ui-sdk-rails/`.

## Develop

```sh
bin/setup
bin/playground
```

Open the playground at <http://127.0.0.1:5300>. Run `bin/test` for the local
verification pipeline, or `bin/test-upstream tabs` to check a single component
against the pinned upstream suite. See the [development guide](docs/development.md)
for the compatibility matrix and the [conformance guide](https://samaluk.github.io/ui-sdk-rails/docs/conformance/)
for how to read results.

Build the docs and its live examples with `npm run build:site`, then run
`npm run preview:site`. See [Contributing](https://github.com/samaluk/ui-sdk-rails/blob/main/CONTRIBUTING.md) for verification
and the GitHub Pages deployment workflow.

UI SDK for Rails and the bundled Vercel UI SDK source are licensed under
[Apache 2.0](LICENSE). [Attribution](NOTICE).
