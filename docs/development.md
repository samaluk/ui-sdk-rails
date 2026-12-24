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
| `bin/test-tear` / `npm run test:tear` | Run the fast seeded Tear Chromium regression check (requires Bun and Tear's headless shell) |
| `npm run test:tear:explore` | Run a longer Tear Chromium exploration across Turbo frames, streams, morphs, and cache restoration |
| `bin/test-upstream --reference` | Run the pinned conformance suite with a pinned React comparator |
| `bin/test-upstream tabs` | Filter upstream specs by component |
| `bin/test` | Run automated verification |
| `npm run lint` and `npm run format` | Check JavaScript and TypeScript |
| `npm run typecheck` | Check the adapter against the pinned core source without writing `dist` |
| `npm run typecheck:examples` | Check the workshop TypeScript against the built package declarations |
| `bundle exec rubocop` | Check Ruby |

Set `BROWSERS=chromium` to work on a targeted application behavior before
running the full browser matrix. The suites use separate localhost ports.
Set `PLAYGROUND_PORT` when running multiple fixture servers. See
[Upstream conformance](https://samaluk.github.io/ui-sdk-rails/docs/conformance/) for project names and report
paths.

Tear lifecycle tests (`npm run test:tear` and `npm run test:tear:explore`) are
opt-in and stay out of `bin/setup` and `bin/test`. Before the first Tear run,
install `@anomaly/tear-browser`'s headless shell alongside Playwright's browsers
with `PLAYWRIGHT_SKIP_BROWSER_GC=1 node node_modules/@anomaly/tear-browser/node_modules/playwright-core/cli.js install chromium-headless-shell`.
Pass `--plant-bug` or `--replay <token>` to `bin/test-tear` to verify minimized
replays.

Sorbet checks the shared renderer, form integration, and several helpers at
`typed: true`. Ruby files can opt in incrementally. Add a focused RBI shim in
`sorbet/rbi/shims/` when a typed implementation needs a Rails or ViewComponent
method defined outside this repository. These shims serve the library's own
check. Consumer types come from the gem and the Tapioca compiler. See
[Sorbet and Tapioca](typing.md) for the application workflow.

## Package and release

Run the release build and clean consumer check with Ruby 3.4.13, Node 24.24.0
and `jq`. The build uses the gitlink for core and embeds the Rails commit in
both archives.

```sh
npm ci
bin/package-release .build/release
bin/check-release .build/release
```

For each release-worthy change, update the gem and npm manifests and lockfiles
together. Set `UI::UPSTREAM_VERSION` to the exact core version at the gitlink.
Add `docs/releases/<npm-version>.md` with both adapter versions, the core
version and commit, and upgrade notes. Keep versions fixed for docs-only
changes and retries.

- A core beta such as `0.1.0-beta.25` maps to npm `0.1.0-beta.25` and gem
  `0.1.0.beta.25`. Adapter fixes on that core beta append `.1`, `.2` and so
  on to both. GitHub uses the npm version for its prerelease tag, and npm
  uses the `beta` dist-tag.
- For stable core, keep its major and minor. Start a new line at the core
  patch. Within that line, choose whichever is higher between the current
  core patch and the last published adapter patch plus one. Publish on npm's
  `latest` dist-tag.

After the default-branch CI run passes, dispatch the
[Release packages workflow](https://github.com/samaluk/ui-sdk-rails/actions/workflows/release.yml)
on the default branch with the verified commit SHA. Leave `publish` off to
build and check the downloadable archives. Turn it on for a release. The
workflow compares an existing registry artifact byte for byte before
skipping its upload. After a partial release, re-run failed jobs in the
same workflow run to keep its source and archives. GitHub tags and records
the release after both public archives pass verification and installation.

If a workflow fix has since merged, dispatch from the current default branch
with the original tested commit and its successful archive preparation run
as `resume_run`. The workflow reuses that run's archives and requires at
least one public artifact to match before uploading a missing package.

Configure both trusted publishers for GitHub owner `samaluk`, repository
`ui-sdk-rails`, and workflow `release.yml`. Leave the environment blank.

- For the initial gem, create a [pending RubyGems trusted publisher](https://rubygems.org/profile/oidc/pending_trusted_publishers)
  for `ui-sdk-rails`. Set the repository's Actions variable
  `RUBYGEMS_OWNER_ID` to the publisher account's numeric RubyGems user ID.
- An npm maintainer with publish rights for `@samaluk` must bootstrap
  the first package version using the verified workflow artifact and its
  `SHA256SUMS`. For the first beta, use
  `npm publish ./samaluk-ui-sdk-rails-stimulus-0.1.0-beta.25.tgz --access public --tag beta`
  with interactive npm authentication and 2FA. In the package's
  [trusted publishing settings](https://docs.npmjs.com/trusted-publishers/),
  authorize GitHub Actions and enable direct publishing for later versions.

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

## Maintain the documentation

Write Rails task guides in `docs/guides/` and Core lessons in `docs/core/`.
Register both in `site/learning-paths.mjs`. Update the [behavior index](core/behaviors/README.md)
when adding or moving behavior pages. The generated component reference uses the
Ruby catalog and live examples. Add workshop previews in the dummy application
and register them in `site/workshop-examples.mjs`. Run `npm run build:site` and
`npm run test:site` to verify the export. To exercise the workshops on all
three browser engines, run `npm run test:site -- workshop- --browser=all`.
The Pages workflow runs the full site suite on Chromium and repeats workshop
interactions on Firefox and WebKit.

The documentation compared its upstream behavior inventory against Vercel UI SDK
commit `aba5a0ef85cc9eab6c55b237b4012e36c406a380`. The `vendor/ui` gitlink pins
the behavior engine and conformance tests. The [installation guide](installation.md)
shows the paired registry versions and pins a shared revision for source
installations.

Audit the behavior slugs against a separate upstream checkout. Change the revision
in this command to review a later upstream documentation update.

```sh
mkdir -p .build
git clone https://github.com/vercel-labs/ui.git .build/ui-docs-reference
git -C .build/ui-docs-reference checkout --detach aba5a0ef85cc9eab6c55b237b4012e36c406a380
node scripts/check-docs-upstream.mjs .build/ui-docs-reference
```

The audit reports slugs missing from either site. Review each difference and verify
API examples against `vendor/ui` when reconciling the two references.
