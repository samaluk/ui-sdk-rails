# Install from a matching revision

Use an existing installation if the Rails app already has the gem and Stimulus adapter. Check its `Gemfile.lock` and JavaScript lockfile before changing versions.

For a source installation, clone the project with its pinned upstream checkout and build the npm archive. Record the output of `git rev-parse HEAD` so the gem and archive use the same revision.

```sh
git clone --recurse-submodules https://github.com/samaluk/ui-sdk-rails.git
cd ui-sdk-rails
git rev-parse HEAD
npm ci
npm run build
npm pack --workspace @ui-sdk-rails/stimulus
```

In the consuming app, add the gem to the Gemfile using the recorded Git `ref:`. The Ruby package does not require a submodule checkout. Install the generated archive with the app's package manager, then declare the matching tarball in an accessible location if the app is built in CI.

```ruby
gem "ui-sdk-rails", git: "https://github.com/samaluk/ui-sdk-rails.git", ref: "COMMIT_SHA"
```

```sh
bundle install
npm install /path/to/ui-sdk-rails/ui-sdk-rails-stimulus-0.1.0.tgz
```

Register the controller once with the application's existing Stimulus instance. Add the adapter stylesheet to the app's CSS pipeline.

```js
import { registerUI } from "@ui-sdk-rails/stimulus"
import "@ui-sdk-rails/stimulus/adapter.css"
import { application } from "./controllers/application"

registerUI(application)
```

For Importmap, serve the matching built `dist/` directory with its `chunks/` tree and link its CSS in the layout. The [Markdown index](https://samaluk.github.io/ui-sdk-rails/llms.txt) links the full installation guide.
