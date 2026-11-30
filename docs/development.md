# Development and releases

## Supported environment

| Application stack | Versions |
| --- | --- |
| Ruby | 3.3, 3.4 |
| Rails | 8.0, 8.1 |
| ViewComponent | 4.x |
| Node (build and test) | 22.12+ and 24 in CI; `package.json` also allows 26 |
| Stimulus | 3.2.2 |
| Turbo | 8.x |
| Browser conformance | Playwright Chromium, Firefox and WebKit |

The Gemfile defaults to Rails 8.1. Set `RAILS_VERSION='~> 8.0.0'` before
`bundle install` to use the other CI runtime. The lockfiles pin the
dependencies used for the default development configuration.

On Linux, use `npx playwright install-deps chromium firefox webkit` when the
browser runner reports missing system libraries. In CI the browser install
includes system dependencies.

## Commands

| Command | Purpose |
| --- | --- |
| `bin/setup` | Fetch the Git submodule, install both lockfiles, build packages and install browsers |
| `bin/playground` | Build and start the Rails demo app on port 5300 |
| `bin/test-rails` | Run ViewComponent rendering and Rails form binding tests |
| `bin/test-types` | Check Ruby signatures and verify Tapioca slot generation |
| `npm run test:unit` | Run Stimulus adapter unit tests after a build |
| `bin/test-e2e` | Run Rails-specific Playwright specs |
| `bin/test-upstream --reference` | Run the pinned conformance suite with a pinned React comparator |
| `bin/test-upstream tabs` | Filter upstream specs by component |
| `bin/test` | Run automated verification |
| `npm run lint` and `npm run format` | Check JavaScript and TypeScript |
| `npm run typecheck` | Check the adapter against the pinned core source without writing `dist` |
| `bundle exec rubocop` | Check Ruby |

Set `BROWSERS=chromium` to work on a targeted application behavior before
running the full browser matrix. The suites use separate localhost ports.
Set `PLAYGROUND_PORT` when running multiple fixture servers. See
[Upstream conformance](../test/e2e/UPSTREAM.md) for project names and report
paths.

Sorbet checks the shared renderer, form integration, and several helpers at
`typed: true`. Ruby files can opt in incrementally. Add a focused RBI shim in
`sorbet/rbi/shims/` when a typed implementation needs a Rails or ViewComponent
method defined outside this repository. These shims serve the library's own
check. Consumer types come from the gem and the Tapioca compiler. See
[Sorbet and Tapioca](typing.md) for the application workflow.

## Packaging

```sh
bundle exec gem build ui-sdk-rails.gemspec
npm run build
npm pack --workspace @ui-sdk-rails/stimulus
```

These commands produce `ui-sdk-rails-0.1.0.gem` and
`ui-sdk-rails-stimulus-0.1.0.tgz`. Install them with `gem install
./ui-sdk-rails-0.1.0.gem` and `npm install /path/to/ui-sdk-rails-stimulus-0.1.0.tgz`.
To develop against a checkout, use `gem "ui-sdk-rails", path: "/path/to/ui-sdk-rails"`
in your application's Gemfile. Compare both versions before packaging a release.

## Update Vercel UI SDK

1. Fetch the new commit in `vendor/ui`, check it out by SHA, and review the
   diff from the current gitlink. Stage it with `git add vendor/ui` so
   the conformance launcher sees the candidate revision. Compare `packages/core/package.json`
   exports and primitive schemas against our component inventory.
2. Review the upstream renderer helpers and the Web adapter's part bindings.
   Update the catalog and SSR semantics as needed. Keep core changes upstream.
3. Compare the upstream fixture paths, query options, accessibility helpers
   and test selection gates with `test/e2e/prepare-upstream.mjs`. Use
   `bin/test-upstream --list` to account for new specs and primitives.
4. Build both packages, verify the fixture routes, and run the reference suite
   on all three browsers. Review failures, missing fixtures, upstream skips
   and compatibility changes before committing the new gitlink.
5. Update the source revision in `NOTICE` and the implementation tracker.
   Review attribution and distribution notes when upstream licensing or
   package exports change. Keep test revisions and packaged core on the same gitlink.
