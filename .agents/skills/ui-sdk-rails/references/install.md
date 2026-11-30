# Install from a matching revision

Use an existing installation if the Rails app already has the gem and Stimulus adapter. Check its `Gemfile.lock` and JavaScript lockfile before changing versions.

For a source installation, follow the installation guide: use its pinned Git `ref:` for the gem, and build the npm archive from that same revision into the app's `vendor/packages` directory. The Ruby package does not require a submodule checkout. Keeping the archive in the app repository lets CI and deploys resolve the path in the lockfile.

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

For Importmap, serve the matching built `dist/` directory with its `chunks/` tree and link its CSS in the layout. The [Markdown index](https://samaluk.github.io/ui-sdk-rails/llms.txt) links the full installation guide.
