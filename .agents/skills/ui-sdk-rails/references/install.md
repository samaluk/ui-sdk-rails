# Install matching packages

Use an existing installation if the Rails app already has the gem and Stimulus adapter. Check its `Gemfile.lock` and JavaScript lockfile before changing versions.

Follow the [installation guide](https://samaluk.github.io/ui-sdk-rails/docs/installation.md).
Pin the same version from RubyGems and npm when it is available on both.
For a source installation, use the same Git revision for Bundler and the
adapter build. Keep the npm archive under `vendor/packages` so CI and
deployments can resolve its path from the lockfile.

Register the controller once with the application's existing Stimulus instance. Add the adapter stylesheet to the app's CSS pipeline.

```js
import { registerUI } from "@samaluk/ui-sdk-rails-stimulus"
import "@samaluk/ui-sdk-rails-stimulus/adapter.css"
import { application } from "./controllers/application"

registerUI(application)
```

For Importmap, serve the matching built `dist/` directory with its `chunks/` tree and link its CSS in the layout. Use the [setup prompt](https://samaluk.github.io/ui-sdk-rails/docs/agents/) for a brief tailored to the project and its JavaScript setup.
