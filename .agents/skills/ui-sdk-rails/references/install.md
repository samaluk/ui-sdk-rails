# Install from a matching revision

Use an existing installation if the Rails app already has the gem and Stimulus adapter. Check its `Gemfile.lock` and JavaScript lockfile before changing versions.

Follow the pinned Git `ref:` in the [installation guide](https://samaluk.github.io/ui-sdk-rails/docs/installation.md) for both the Bundler gem and the adapter build. For a bundled app, put the npm archive under `vendor/packages` so CI and deployments can resolve its path from the lockfile.

```ruby
gem "ui-sdk-rails", git: "https://github.com/samaluk/ui-sdk-rails.git", ref: "COMMIT_SHA"
```

```sh
bundle install
npm install ./vendor/packages/ui-sdk-rails-stimulus-0.1.0.tgz
```

Register the controller once with the application's existing Stimulus instance. Add the adapter stylesheet to the app's CSS pipeline.

```js
import { registerUI } from "@ui-sdk-rails/stimulus"
import "@ui-sdk-rails/stimulus/adapter.css"
import { application } from "./controllers/application"

registerUI(application)
```

For Importmap, serve the matching built `dist/` directory with its `chunks/` tree and link its CSS in the layout. Use the [setup prompt](https://samaluk.github.io/ui-sdk-rails/docs/agents/) for a brief tailored to the project and its JavaScript setup.
