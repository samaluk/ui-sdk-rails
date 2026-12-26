# Implementation tracker

The gitlink at `vendor/ui` pins the core and the upstream Playwright suite
to `@ui-sdk/core@0.1.0-beta.26` at `c6507be6c850ecf69147101ec01d8b8aeff181c6`.

## Static export link checks

On macOS with Node 26 and one Playwright worker, the median wall time
for `npm run test:site -- links.spec` fell from 7.16 s to 3.53 s over
three serial runs per version against the same export. The browser parses
HTML in an inert template. Both parsers produced identical lists of 434
resources, 2,550 IDs across 250 HTML pages and 951 fragment targets.
Both rejected a missing image, a broken Markdown link, a missing fragment
and a link outside the site path in a modified copy of the export.

## External part discovery

In Playwright Chromium on Apple silicon, replacing 500 copies of the Rails
lifecycle Tabs markup with unique IDs took 98–102 ms before and 82–87 ms
after sharing external part discovery. Moving each tab list outside its
root with `data-ui-for` took 194–207 ms before and 95 ms after. Document
scans fell from 500 to one with local lists and from 1,000 to two with
external lists. At 20 roots both versions took about 5 ms.

These are the ranges of two run medians per build, alternating the order.
Each run timed seven replacements after two warmups, from assigning HTML
through the next timer task, with selector counts enabled. The final batch
in each run connected every root and accepted a tab selection. The index
expires at the next microtask and checks pending child and ownership
changes on synchronous reads.

## CI conformance shards

On PRs #19, #20 and #21, the longest Chromium shard took 16.3, 16.9
and 17.3 minutes in Playwright. No Firefox or WebKit shard exceeded
10.1 minutes. Splitting Chromium from four shards to eight preserved
the same 6,068 test entries at the beta.26 pin. Firefox and WebKit
still use four shards each. Each shard runs two workers.

## Turbo morph rendering

On an Apple silicon Mac in Playwright Chromium, a Turbo Stream replaced a
table with `method="morph"` and changed one status per row. Each row had
five cells and one connected Switch. Median time inside Turbo's stream
renderer over seven updates after two warmups went from 233.8 ms to 12.9 ms
at 250 rows (18.1×) and from 875.0 ms to 23.9 ms at 500 rows (36.6×).
At 4× CPU throttling, 250 rows went from 1,156.4 ms to 55.6 ms (20.8×).
At 20 rows, rendering fell from 3.0 ms to 1.6 ms while elapsed time through
stream removal stayed near one frame (17.3 ms to 17.0 ms).

The adapter now shares morph listeners across roots in each document.
Fields that forward attributes still listen for changes to their control
or wrapper, which can live outside the root.

## Upstream test discovery

On macOS with Node 26, two runs of `bin/test-upstream --reference --list`
took 4.78 s and 4.76 s with random staging paths. A stable path let Playwright
reuse compiled specs. Discovery took 5.32 s cold and 2.90 s and 2.87 s warm.
All listings matched byte for byte across 12,462 tests in 375 files, including
a run with the stable path occupied. Each invocation still extracts a fresh
archive of the pinned tests.

## Core declaration reuse

On an Apple silicon Mac with Node 26, one compiler at a time, a repeated
`npm run typecheck` went from 10.54 s to 2.37 s and maximum RSS from
935 MiB to 486 MiB. A cold run took 10.28 s and 1,038 MiB. A subsequent
`npm run build` went from 11.54 s to 3.18 s and 1,020 MiB to 490 MiB.
These are single local measurements with `/usr/bin/time -l`. The generated
declarations matched the uncached build byte for byte.

## Package releases

The beta.26.1 release notes cover the Turbo morph and external part fixes.
The release pairs gem `0.1.0.beta.26.1` with npm `0.1.0-beta.26.1` and uses
the core beta.26 pin above.

The [beta.26 release](https://github.com/samaluk/ui-sdk-rails/releases/tag/v0.1.0-beta.26)
pairs gem `0.1.0.beta.26` with npm `0.1.0-beta.26` on the `beta` dist-tag.
Both public downloads matched the verified archives from Rails commit
`db7e8e8e01c1aca0e1d1a9792c7a1b6f2929c99c` byte for byte. The clean consumer
check installed both packages, rendered Tabs markup, registered the Stimulus
controller, and checked the package exports, licenses and upstream notices.
[Release workflow run](https://github.com/samaluk/ui-sdk-rails/actions/runs/50478942798)

Five release-version tests with 22 assertions cover beta mapping, stable
patches and partial release retries.
[Maintainer workflow](development.md#package-and-release)

## Beta.26 verification

All 12 reference conformance shards passed across Chromium, Firefox, and
WebKit at the release commit.
[Default-branch CI](https://github.com/samaluk/ui-sdk-rails/actions/runs/50477347862)

Reference-enabled discovery lists 12,462 project and test combinations across
375 shared spec files. Rails implements the new Stepper fixture for keyboard,
RTL, assistive technology, and server markup checks. Toast region and overlay
host fixtures expose both timer options. Rails adds a separate regression for
the native form events from Date Picker selections and Clear. No conformance
exclusions were added.

Local checks passed 76 rendering tests with 360 assertions, 83 documentation
site tests, and all 114 Rails browser tests across Chromium, Firefox, and
WebKit. The range slider fixture uses a Field label to exercise the same
programmatic focus path as upstream. Its unchanged range-label focus test
passed three consecutive WebKit runs.

The Linux run passed all 53 upstream Stepper browser and SSR cases, plus the
Stepper agent snapshot comparison against React. The WebKit Drawer exit
regression passed 20 repetitions with core's exit timing.

The pinned Core supplies the keyboard, focus, modality, popup, carousel, list,
and slider fixes. It also handles animation start-time rounding on WebKit,
replacing the Rails Drawer timing workaround. The exported `web.css` receives
the upstream styling changes. Rails fixture code passes query change details
to the async loader so it can reset after a Combobox choice.

## Beta.25 verification

All 12 reference conformance shards passed across Chromium, Firefox and
WebKit on the default branch after the release recovery fix merged.
[Default-branch CI](https://github.com/samaluk/ui-sdk-rails/actions/runs/49144214336)

The focused Chromium composition and server-rendered suite for the dialog
viewport, styled Select content, tab-list layout budget and Toolbar passed
62 cases and recorded four framework skips. A second run covering calendar
focus, nested popovers and nested tooltips passed 15 cases across Chromium,
Firefox and WebKit. Both the mixed Toggle and Select scroll-arrow regressions
passed on all three engines. Reference-enabled discovery lists 12,297
project/test combinations across 370 shared specs. [Sync conformance checks](https://github.com/samaluk/ui-sdk-rails/pull/10/checks)

After registering Combobox's value slot, the unchanged summary assertion
passed 45 repetitions across the three engines. Tree expansion made 73
attribute reads for both 10 and 500 folders in each engine, below its limit
of 80. All 36 repeated Tree mount and expansion cases passed.

The WebKit Drawer exit assertion failed in 14 of 25 local runs before the
clock adjustment. It passed 25 consecutive runs after the adjustment.
Replayed Drawer exit and focus cases also passed 30 runs across Chromium
and Firefox.

## Beta.23 baseline

The results below were measured with `@ui-sdk/core@0.1.0-beta.23` at
`aba5a0ef85cc9eab6c55b237b4012e36c406a380`.

| Deliverable | Verification |
| --- | --- |
| ViewComponent and Rails forms | 65 Ruby tests and 300 assertions passed on all four Ruby 3.3/3.4 and Rails 8.0/8.1 combinations |
| Ruby typing | Sorbet and 3 Tapioca tests passed on Ruby 3.3 / Rails 8.0 and Ruby 3.4 / Rails 8.1. A separate Rails app verified gem and DSL RBIs, including inferred form builder blocks |
| Generic Stimulus lifecycle | Five JavaScript unit tests passed, including DOM cleanup and Turbo snapshot coverage |
| Turbo, forms, SSR, accessibility and employee picker | All 87 Rails browser cases passed at the beta.23 pin, 29 each on Chromium, Firefox and WebKit, including reopening the same popover as a sheet and switching back |
| Upstream performance | All 54 interaction count gates that failed on GitHub passed on Chromium, Firefox and WebKit with Playwright DOM snapshots disabled |
| Upstream suite | The 12 CI shards recorded 10,986 passes and 704 inapplicable cases across 363 shared specs. Of the 29 cases added since the previous pin, 28 passed and one applies only to Solid SSR |
| Packages | Both archives built and passed isolated installation and import checks, including a NodeNext type check. A clean checkout passed setup, builds and unit tests |
| Continuous integration | Ruby lint and packaging passed across the Rails/Ruby matrix. JavaScript checks and builds passed on Node 22 and 24. The workflow runs the browser suites across all three engines |
| Documentation previews | 63 component and service examples plus 21 behavior and authoring workshops. All 83 site tests passed on Chromium. All 27 workshop tests passed on each of Chromium, Firefox and WebKit |

Use the [conformance guide](https://samaluk.github.io/ui-sdk-rails/docs/conformance/) to find the per-case
reports. The JSON report accounts for every specification. The adjacent
NDJSON file records completed cases while the run is in progress.

## Documentation coverage

The documentation refresh uses Vercel UI SDK commit
`aba5a0ef85cc9eab6c55b237b4012e36c406a380` as its editorial reference. The Rails
[behavior reference](core/behaviors/README.md) matches the 41 behavior slugs
at that revision and describes the API available at the runtime gitlink.
The static export contains 161 reference and guide pages and 84 live Rails examples.
Every behavior page links to a running example and includes its source. The site
suite checks example interactions, keyboard access, axe results at phone width,
and links and fragments throughout the export. A second export passed the link
crawl and setup-prompt checks under a different URL prefix.

For this documentation refresh, the Rails suite passed 71 rendering and form
tests (313 assertions) and 84 browser cases across Chromium, Firefox, and
WebKit. The packaged Markdown and skill passed file and link checks in both
archives. See [documentation maintenance](development.md#maintain-the-documentation)
for the inventory check.

## Upstream conformance results

At the beta.23 pin, reference-enabled discovery increased from 11,661 to 11,690
project/test combinations and retained every case from the previous pin. The
seven new carousel, backdrop and async Select cases passed on Chromium, Firefox
and WebKit. Three Select cases also passed in the Chromium data project, and
those three plus the backdrop case passed in the portal project. Upstream
restricts the remaining new case to the Solid SSR fixture that supplies the
wrapper it tests. All 81 Chromium agent comparisons passed against the pinned
React playground. That run used four shards per browser. On Rails
commit `1795813`, Chromium passed 5,352 cases, Firefox passed 2,807 and WebKit
passed 2,827. [Full conformance run](https://github.com/samaluk/ui-sdk-rails/actions/runs/47022479266)

The navigation menu’s viewport now remeasures through core after its entrance
scale settles. The unchanged upstream scroll-into-view test failed twice in
30 WebKit runs before this fix and passed 60 consecutive WebKit runs afterward.

### Previous full-matrix baseline

The full-matrix baseline below comes from the [CI run on `83b2203`](https://github.com/samaluk/ui-sdk-rails/actions/runs/46500922639).
With upstream fixture discovery enabled for the data project, a subsequent
Chromium run passed 577 cases and classified 68 as inapplicable. This
includes 72 passes and 39 fixture or framework exclusions in the newly selected
CSP and sheet presentation specs. Discovery also removes 92 cases across 17
files for which upstream has no data fixture. All 92 were inapplicable in
the baseline. The Select regression run across the other six projects passed
410 cases with 20 inapplicable.

| Playwright project | Passed | Not applicable |
| --- | ---: | ---: |
| Chromium composition | 3,001 | 130 |
| Chromium server rendering | 243 | 4 |
| Chromium data definitions | 505 | 121 |
| Chromium popup portals | 1,267 | 69 |
| Chromium sheet presentation | 250 | 46 |
| Firefox composition | 2,800 | 203 |
| WebKit composition | 2,820 | 183 |
| **Total** | **10,886** | **756** |

The results combine completed runs, resumed Firefox and WebKit runs, and
focused reruns after fixes or intermittent failures. The merged report checked
against the final Playwright listing has zero failed, unimplemented, or unrun
cases. Every case exclusion has an annotation. The 97 file-level exclusions
cover nine shared files for foreign adapter APIs, 87 Vercel documentation site
specs, and one Web Components distribution spec.

The four WebKit cases that failed on GitHub passed 15 focused repetitions each
after removing live trace capture and making Scroll Area remeasure on content
changes. The Firefox Toast accessibility spec passed on rerun after two tests
timed out waiting for readiness during an overlapping playground build. All 21
cases in three repetitions of the spec also passed with atomic asset writes.

## Catalog

The Ruby and Stimulus catalogs cover all 59 slot primitives in the pinned
core. Both expose 60 keys because `field_label` also uses the upstream Label
definition. The playground includes the complete catalog and the composed
employee picker. Page services have their own integration APIs.

| Components | Reference |
| --- | --- |
| Button, Checkbox, Checkbox Group, Radio Group, Rating, Segmented Control, Separator, Switch, Toggle, Toggle Group | [Choice controls](primitives/choice.md) |
| Accordion, Collapsible, Tabs, Stepper, Toolbar, Menubar, Navigation Menu | [Disclosure and navigation](primitives/disclosure.md) |
| Dialog, Alert Dialog, Drawer, Hover Card, Popover, Tooltip | [Popups](primitives/popups.md) |
| Autocomplete, Combobox, Command, Listbox and the employee picker | [Lists](primitives/lists.md) |
| Menu, Select, Trigger Menu, Token Input | [Menus and pickers](primitives/menus.md) |
| Field, Field Group, Field Set, File Input, Input, Input Group, Label, Number Input, OTP Input, Password Input, Textarea | [Inputs and fields](primitives/inputs.md) |
| Avatar, Color Picker, Image Cropper, Meter, Progress, Slider | [Visual controls](primitives/visuals.md) |
| Carousel, Pagination, Resizable, Scroll Area, Timeline, Tree, Waterfall | [Collections](primitives/collections.md) |
| Calendar, Date Input, Date Picker, Time Input | [Dates and times](primitives/dates.md) |
| Toast, Overlays, Preferences, shortcuts and page services | [Platform integrations](primitives/platform.md) |

### OTP field accessibility

The native OTP input receives the owner's field attributes in Rails markup and
after Stimulus connects. The Rails suite passed 73 tests with 346 assertions.
All 102 Rails browser cases passed across Chromium, Firefox, and WebKit on
the OTP branch. They cover Turbo cache restoration, morphing changed field
errors, replacing a Rails-rendered input, and binding a nested input. The pinned OTP suite
passed 96 cases and skipped four browser-specific clipboard cases.
[Upstream change](https://github.com/vercel-labs/ui/commit/b751b37e)

### Tear Turbo lifecycle exploration

A `@anomaly/tear-browser` model test in `test/tear/turbo-lifecycle.system.ts`
drives real Rails-rendered Dialog, Tabs, and single/multi-select Combobox
components with the real Stimulus adapter and Turbo Drive in headless Chromium.
Exploration uncovered and fixed two Turbo morph defects in the Stimulus adapter:
preserving `data-ui-connected` when Idiomorph keeps an instance alive, and
refreshing `mountListForm` / `mountChips` server baselines across morphs so
`turbo:before-cache` does not restore pre-morph hidden inputs or chips.

After those fixes, a 30-run exploration (780 steps) passed in Chromium across
Turbo frame swaps, stream part/instance edits, morphs with open overlays, and
Turbo Drive cache restoration. The fast regression command (`npm run test:tear`)
passed 6 seeded runs (96 steps), and `--plant-bug` minimized the planted
`skip-before-cache-restore` defect to a 2-step deterministic replay. The Rails
Chromium Playwright suite passed 39 tests (including a morph and cache
regression), Stimulus unit tests passed 6 tests, and consumer gem/npm archives
verified with no runtime dependency additions.
