# Installation

Use Rails 8.0 or 8.1 with Ruby 3.3 or 3.4, ViewComponent 4, and Stimulus
3.2. For local development install Node 22.12 or later. The gem loads through
Bundler as `ui-sdk-rails` and defines ViewComponents in the `UI` namespace.

Install the Ruby gem and the matching npm package as shown in the
[README](../README.md). The adapter supports esbuild, Vite and other bundlers
that understand ESM exports and CSS imports.

## jsbundling-rails

From the existing controllers entry point, call `registerUI(application)` on
the Stimulus application's instance. With the Rails esbuild template, CSS
imports produce an output stylesheet next to the JavaScript. Link that
stylesheet in the Rails layout if it is not already included. For a separate
stylesheet pipeline, add the contents of `@ui-sdk-rails/stimulus/adapter.css`
or import it with the pipeline.

`adapter.css` preserves HTML's `hidden` behavior when utility classes declare
`display`. To use the upstream Web examples' base styling, import
`@ui-sdk-rails/stimulus/web.css` separately. The gem does not install style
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
relative links and pin the entry point and Stimulus.

```ruby
pin "@ui-sdk-rails/stimulus", to: "/ui-sdk/index.js"
pin "@ui-sdk-rails/stimulus/core", to: "/ui-sdk/core.js"
pin "@hotwired/stimulus", to: "stimulus.min.js"
```

For example, copy `dist` into `public/ui-sdk` and link
`/ui-sdk/adapter.css` from the Rails layout. Mirroring the whole directory
keeps the chunk URLs intact. The gem does not supply an Importmap installer
or CDN pins. Manage the asset copy when updating the npm package.

Use the adapter's `/core` entry when authoring a custom primitive. That
entry shares the same built core as the controller. Page and form mechanics
may depend on a shared copy of the engine. The npm package itself has no
React, Vue, Solid, Svelte or Web Components runtime.
