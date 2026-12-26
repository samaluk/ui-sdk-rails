# Installation

The project is tested with Rails 8.0 and 8.1, Ruby 3.3 and 3.4, ViewComponent
4, and Stimulus 3.2. To build the JavaScript archive, use Node 22.12+ on
the 22.x line, Node 24.x, or Node 26.x. The gem loads through
Bundler as `ui-sdk-rails` and defines ViewComponents in the `UI` namespace.

## Install from the registries

For example, beta.26 pairs
[`ui-sdk-rails` `0.1.0.beta.26` on RubyGems](https://rubygems.org/gems/ui-sdk-rails/versions/0.1.0.beta.26)
with [`@samaluk/ui-sdk-rails-stimulus` `0.1.0-beta.26` on npm](https://www.npmjs.com/package/@samaluk/ui-sdk-rails-stimulus/v/0.1.0-beta.26).
Choose a published pair from the [GitHub releases](https://github.com/samaluk/ui-sdk-rails/releases).
Use [source installation](#install-from-source) to try an unreleased revision.

Add the gem to your Rails application's `Gemfile`, then run `bundle install`.

```ruby
gem "ui-sdk-rails", "0.1.0.beta.26"
```

Install the same adapter version from your application's directory.

```sh
npm install --save-exact @samaluk/ui-sdk-rails-stimulus@0.1.0-beta.26
```

The npm `@beta` dist-tag tracks the latest adapter beta. Check its version with
`npm view @samaluk/ui-sdk-rails-stimulus@beta version`. The gem version replaces
`-beta.` with `.beta.` and keeps any adapter fix suffix. For example, npm
`0.1.0-beta.26.1` maps to gem `0.1.0.beta.26.1`. Use the GitHub release to confirm
the pair is ready before installing. Stable releases use the same version
string in both registries.
Continue with [jsbundling-rails](#jsbundling-rails) or [Importmap](#importmap).

## Install from source

Clone the repository from your Rails application directory and record the
checked-out commit.

```sh
git clone https://github.com/samaluk/ui-sdk-rails.git ../ui-sdk-rails-source
git -C ../ui-sdk-rails-source rev-parse HEAD
```

Add the gem to your Rails application's `Gemfile` with that commit as
`SOURCE_COMMIT`, then run `bundle install`.

```ruby
gem "ui-sdk-rails",
  git: "https://github.com/samaluk/ui-sdk-rails.git",
  ref: "SOURCE_COMMIT"
```

Build the JavaScript archive from that revision. Run these commands from your
Rails application directory. Keep the archive in the application repository
so subsequent installs and deploys can use the path in the lockfile.

```sh
git -C ../ui-sdk-rails-source checkout --detach SOURCE_COMMIT
git -C ../ui-sdk-rails-source submodule update --init --checkout
mkdir -p vendor/packages
npm --prefix ../ui-sdk-rails-source ci
npm --prefix ../ui-sdk-rails-source run build
npm --prefix ../ui-sdk-rails-source pack --workspace @samaluk/ui-sdk-rails-stimulus \
  --pack-destination "$PWD/vendor/packages"
```

Install the archive printed by `npm pack`, substituting the version from the source checkout.

```sh
npm install ./vendor/packages/samaluk-ui-sdk-rails-stimulus-VERSION.tgz
```

## jsbundling-rails

If Stimulus is already present, keep your existing dependency and application instance.
In `app/javascript/controllers/index.js`, reuse the Stimulus application that
Rails starts.

```js
import { registerUI } from "@samaluk/ui-sdk-rails-stimulus"
import "@samaluk/ui-sdk-rails-stimulus/adapter.css"
import { application } from "./application"

registerUI(application)
```

The adapter supports esbuild, Vite and other bundlers that understand ESM
exports and CSS imports. With the Rails esbuild template, CSS imports produce
an output stylesheet next to the JavaScript. Link that stylesheet in the Rails
layout if it is not already included. For a separate stylesheet pipeline,
import `@samaluk/ui-sdk-rails-stimulus/adapter.css` there.

`adapter.css` includes the pinned core's `ui-sdk` cascade layer. Import it
before declaring application layers. It preserves HTML's `hidden` behavior
and hides native form proxies before Stimulus connects. For the upstream Web examples' base styling, import
`@samaluk/ui-sdk-rails-stimulus/web.css` separately. The gem does not install style
rules. Use browser-native utility classes, a Rails stylesheet, or your own
design system.

For a Content Security Policy, the upstream core uses constructed style
sheets or a nonce-bearing `<style>` tag. Provide `<meta property="csp-nonce">`
with the nonce used by the application when configuring that policy.
Server-rendered popup positioning and native form control markup can include
style attributes. Style nonces and the policy for style attributes are separate.
Turbo's progress bar uses Turbo's own CSP configuration.

## Importmap

The package is ESM. Its distribution has relative imports to files in
`dist/chunks/` and a bare import of `@hotwired/stimulus`. Importmap
applications can serve the complete `dist` tree at a path that preserves the
relative links and pin the entry point and Stimulus. Copy it from your npm
installation or from `packages/stimulus/dist` in the source checkout.

```sh
mkdir -p public/ui-sdk
cp -R node_modules/@samaluk/ui-sdk-rails-stimulus/dist/. public/ui-sdk/
```

```ruby
pin "@samaluk/ui-sdk-rails-stimulus", to: "/ui-sdk/index.js"
pin "@samaluk/ui-sdk-rails-stimulus/core", to: "/ui-sdk/core.js"
pin "@samaluk/ui-sdk-rails-stimulus/adapter", to: "/ui-sdk/adapter.js"
pin "@hotwired/stimulus", to: "stimulus.min.js"
```

In `app/javascript/controllers/index.js`, import `registerUI` from
`@samaluk/ui-sdk-rails-stimulus` and call it with your existing Stimulus application.
Link `/ui-sdk/adapter.css` from the Rails layout. Mirroring the whole directory
keeps the chunk URLs intact. Repeat the copy when updating the adapter.

Use the adapter's `/core` entry when authoring a custom primitive. That
entry shares the same built core as the controller. Page and form mechanics
may depend on a shared copy of the engine. The npm package itself has no
React, Vue, Solid, Svelte or Web Components runtime.

## Upgrade both packages together

Pick a release and check its
[release notes](https://github.com/samaluk/ui-sdk-rails/releases) for the
paired gem and npm versions, upstream mapping and migration steps. Update the
`Gemfile` version and run `bundle update ui-sdk-rails`. Install the paired npm version with
`npm install --save-exact @samaluk/ui-sdk-rails-stimulus@NPM_VERSION` and commit both
lockfiles. For Importmap, replace the previously copied distribution with
the new `dist` tree before deploying.

To upgrade from Git and a local npm archive, replace the Git dependency
with the registry `Gemfile` entry and replace the local npm dependency with
the matching registry version. Update import specifiers and Importmap pins
from earlier source builds to use `@samaluk/ui-sdk-rails-stimulus` and its
subpaths. For a source-to-source upgrade, rebuild the archive and update both
dependencies to the same source revision.

Once installed, [render your first primitive](getting-started.md#render-tabs-from-a-view).
For releases with Ruby typing support, see [Sorbet and Tapioca](typing.md).
