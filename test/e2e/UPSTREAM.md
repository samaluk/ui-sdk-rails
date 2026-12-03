# Upstream conformance

`bin/test-upstream` tests the Rails playground with the Playwright specs
from the `vendor/ui` gitlink. The launcher verifies the installed gitlink,
archives the tracked upstream files for each run, and starts the Rails
server after building the playground assets. It leaves the upstream
checkout untouched, except that `--reference` installs the upstream
playground's dependencies into it.

```sh
bin/test-upstream --reference
bin/test-upstream tabs
bin/test-upstream 'tabs\.spec\.ts' --project=rails-chromium
bin/test-upstream --list
BROWSERS=webkit,firefox bin/test-upstream
PLAYGROUND_PORT=5312 bin/test-upstream --workers=2
```

Set `UI_SDK_BASE_URL` to use an already running Rails playground. For
parallel runs use distinct `PLAYGROUND_PORT` values so artifacts and
reports have distinct output paths. Override the artifact directory
with `--output` or `UI_SDK_RESULTS_DIR`.

The optional `--reference` launcher flag installs the pinned upstream
playground's dev dependencies through pnpm and starts it on port 5302
for the cross-framework comparisons. Set `UI_SDK_REFERENCE_PORT` to
change its port or set `UI_SDK_REFERENCE_URL` to an already running
instance of the pinned upstream playground.

The three browser projects run the same Rails composition fixtures.
The Chromium projects use Playwright's full headless Chromium channel so
modified-link tests exercise native tab creation. `bin/setup` installs it.
Chromium additionally exercises server rendering, data definitions, popup
containers, and sheet presentation. These projects use `framework` and
`fixtureOptions` to select fixture modes, as upstream does. The data
project calls the pinned `specsThatSkip` helper on the staged Rails fixture
markers. This includes cross-component specs such as CSP and sheet
presentation. Each case uses upstream's fixture availability checks.
The ordinary Rails fixtures already serve HTML from the server. The
additional SSR project runs `*.ssr.spec.ts` and the SSR cases in
`presentation.spec.ts` to check the markup before Stimulus connects.
Upstream gates touch emulation and Chrome DevTools Protocol checks where
engines do not support them.

Playwright retains action history and takes a screenshot after a test fails.
DOM snapshots read attributes that the upstream performance tests count, and
capturing screenshots throughout a test adds work during timing-sensitive
interactions. Use `--trace on` to enable full tracing when investigating a
behavioral test.

## Fixture contract

`/?fixture=tabs&framework=rails` selects a Rails template by fixture
name. The query string holds the original fixture options. The page's
visible Before button and `body[data-mounted]` are upstream readiness
signals. Fixtures mirror the public names and output elements in
`vendor/ui/tests/fixtures`. The `#root` element is the scope used by the
upstream accessibility pattern checker. A fixture that is expected but
absent returns an HTTP 404 and fails conformance.

## Compatibility layer

[`prepare-upstream.mjs`](prepare-upstream.mjs) stages the suite from Git and
adds fixture discovery markers to match the upstream helper's file
lookup. It changes the following parts of the staged test sources.

- Adds Rails to the kitchen sink composition gate, the core popup and
  positioning gates, the list tests for items arriving after connect,
  and the tests for typing and submitting before connect. Upstream lists
  adapter names explicitly for these fixture modes.
- Runs the controlled Menu assertions against the Rails composition fixture,
  including its portal variant. The data project keeps upstream's exclusion
  for controlled popup tests because it exercises the data-defined menu fixture.
  The Rails data fixture handles the menu's public radio value change event,
  so the controlled radio assertion also runs in the data project.
- Distinguishes fixture control buttons from UI primitive roots in the
  kitchen sink controller selector. Stimulus uses the selector's
  attribute for an additional purpose.
- Applies the existing render and class callback exclusions to Rails.
  These specific tests exercise client-side render functions. The Rails
  fixtures expose state through attributes, and the existing tests for
  semantic tags and state attributes still run.
- Applies the existing hidden and reset expectation to Rails' closed
  dialog parts. Server markup can stay mounted for later Turbo updates.
- Runs the Password Input check for native autocomplete attributes after
  connection. Rails binds the authored input directly.
- Runs the Select kitchen sink's 1,000-item case on Firefox. The pinned
  `fixme` describes the React and Vue fixtures on Linux.
- Holds the async Token Input fixture's loader until each of the two specs
  observes the pending token. The loader still uses upstream's 300 ms promise.
  WebKit keyboard actions on CI sometimes take longer than that before
  returning. Both specs keep their original assertions and exercise the public
  `waitUntil` integration for success and failure.
- Starts the first-render tab observer on Rails when HTML parsing ends,
  before the deferred adapter module runs. Server-rendered panels
  therefore count as initial markup. The assertion still requires zero
  enhancement mutations.
- Excludes render-count and DOM-size tests that require an upstream
  adapter's client render functions or its specific markup budget.
  Shared DOM operation budget cases still run.
- Checks the fixture navigation's HTTP status in the common opener so a
  missing template fails immediately with the fixture name. The opener
  waits for DOMContentLoaded and then the original readiness markers,
  so server-rendered image requests do not block tests of loading states.
- Uses upstream's `slowTransitions(page)` helper in the navigation-menu
  direction test after the first panel finishes entering. A four-step pointer
  move on WebKit can outlast the outgoing panel's 200 ms exit. The helper sets
  the fixture's CSS transition duration to ten seconds so the original assertions
  can observe both motion attributes and count the outgoing panel.
- Redirects the React page in the optional cross-adapter agent comparison
  to an independently running, pinned upstream playground. Set
  `UI_SDK_REFERENCE_URL` to that playground's URL. The actual agent
  assertions run unchanged. The separate agent security suite runs
  against Rails without that server.

Existing test assertions, option values, fixture helpers, readiness
checks, timing limits, and accessibility checks remain in use.
[`upstream-exclusions.ts`](upstream-exclusions.ts) lists the complete
file-level exclusions for foreign-framework APIs. Specific framework or
engine conditions inside a shared file are tracked in the report by case.
The inventory is upstream's shared `tests/specs` suite. The
`tests/docs` and `tests/browser-build` projects target the upstream
documentation site and its adapter distribution artifacts. This project's
package builds and dedicated Rails tests cover its distribution and lifecycle.

## Results

A run writes `test/e2e/results/compatibility.json` with the pinned
revision, overall and per-project status counts, every upstream
specification file, the selected Playwright case results, and their annotations. Set
`UI_SDK_COMPATIBILITY_REPORT` to use a different path. A nondefault
`PLAYGROUND_PORT` is appended to the default report filename.

Passing, failing, missing-fixture, upstream-expected-failure,
not-applicable, and upstream-skip-without-reason results have separate
statuses. A filter or interrupted
run leaves relevant entries as not run. The adjacent `.json.ndjson` journal records each completed case as it runs
and includes errors for failed cases. A listing validates discovery only. It
leaves the last execution report intact.

For an upstream revision update, re-run listing and compare file/project
coverage. Review any staging guard that changed and check new test
fixtures under the upstream playground and fixture contracts before
assigning an applicability decision.

The report also inventories the separately configured specification files.
The documentation spec files use the upstream site's routes and examples.
The browser-build spec file verifies the shipped Web Components
custom-element bundle. Those configurations are outside the Rails adapter's scope.

To combine shard reports or include focused reruns, pass the JSON reports in
execution order. Each case keeps its latest completed outcome and names its
source report. An interruption does not overwrite a completed result. The
merged `result` is `passed` only when every input run passed. `reports`
lists the source paths and `runs` keeps each run's result and global errors.

```sh
node scripts/merge-upstream-reports.mjs \
  test/e2e/results/compatibility.json \
  test/e2e/results/compatibility-5303.json \
  > test/e2e/results/merged.json
```
