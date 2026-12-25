# Working on UI SDK Rails

- ViewComponent renders semantic HTML and its initial state. Stimulus attaches
  the upstream core to that HTML. Turbo owns navigation and replaces server
  content. Local primitive state is independent of Rails application state.
- Reuse the upstream behavior engine and native form controls. Keep defaults
  and framework-specific projections at the catalog boundary. Keep styling
  decisions with applications.
- Catalog `mount` helpers that project DOM nodes or forward attributes must
  restore captured server baselines in their returned cleanup (not a separate
  `turbo:before-cache` listener, which `UIController` tears down first),
  subscribe with `onMorphRefresh(root, ...)` in `packages/stimulus/src/morph-state.ts`
  to recapture server baselines and re-apply live projections or forwarded
  attributes after a preserved Turbo morph, and guard cleanup with
  `isMorphDisposing(root)` so morph remounts do not overwrite incoming server
  HTML with stale pre-morph baselines.
- Treat `vendor/ui` as a read-only Git submodule. The gitlink pins both the
  behavior engine and the reference tests. See [the architecture notes](docs/architecture.md)
  before changing the adapter or updating the pin.
- Use the public Ruby and Stimulus APIs in playground examples and fixtures.
  Leave upstream assertions intact. Record fixture gaps and framework-specific
  exclusions explicitly.

## Development

`bin/setup` installs dependencies, builds both JavaScript entry points and
installs Playwright browsers. `bin/playground` starts Rails on port 5300.

Run `bin/test-rails` for rendering and form builder tests, `npm run test:unit`
for Stimulus tests, `bin/test-e2e` for Rails lifecycle tests, and
`bin/test-upstream [pattern]` for the pinned conformance suite. `bin/test`
runs all suites. `npm run lint`, `npm run format`, `npm run typecheck` and
`bundle exec rubocop` check sources. Review the executable tests and the
conformance report before changing fixture eligibility.

## Documentation and agent adoption

Users who install from this repository start with `docs/getting-started.md` and
the discoverable skill at `.agents/skills/ui-sdk-rails/SKILL.md`. Keep the skill
short and put implementation details in the focused references or component
guides. The docs site uses the same Markdown and public ViewComponent APIs.

`npm run build:site` exports the docs and live Rails examples to `.build/site`.
Run `npm run test:site` against that export and `npm run preview:site` to browse
it locally. Add documentation routes in `site/content.mjs`, learning pages in
`site/learning-paths.mjs`, and examples in the dummy app. GitHub Pages deploys the static export from `main`.

Keep the [implementation tracker](docs/implementation.md) current with measured
results. Keep commits local unless explicitly authorized to publish them.

See the [documentation maintenance guide](docs/development.md#maintain-the-documentation)
for the behavior index and upstream inventory audit.
