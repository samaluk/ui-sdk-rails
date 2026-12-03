# Implementation tracker

The gitlink at `vendor/ui` pins the core and the upstream Playwright suite
to `35162ea9b4ccac1fe7d21cbce4f072ad44143339`.

| Deliverable | Verification |
| --- | --- |
| ViewComponent and Rails forms | 65 Ruby tests and 300 assertions passed on all four Ruby 3.3/3.4 and Rails 8.0/8.1 combinations |
| Ruby typing | Sorbet and 3 Tapioca tests passed on Ruby 3.3 / Rails 8.0 and Ruby 3.4 / Rails 8.1. A separate Rails app verified gem and DSL RBIs, including inferred form builder blocks |
| Generic Stimulus lifecycle | Five JavaScript unit tests passed, including DOM cleanup and Turbo snapshot coverage |
| Turbo, forms, SSR, accessibility and employee picker | All 75 Rails-specific cases passed in one run across Chromium, Firefox and WebKit. The 21 form and SSR cases also passed after the Field Group playground update |
| Upstream performance | All 54 interaction count gates that failed on GitHub passed on Chromium, Firefox and WebKit with Playwright DOM snapshots disabled |
| Upstream suite | 10,886 passed and 756 were inapplicable across 363 shared specs. All 11,642 discovered case identities appear in the merged report |
| Packages | Both archives built and passed isolated installation and import checks, including a NodeNext type check. A clean checkout passed setup, builds and unit tests |
| Continuous integration | Ruby lint and packaging passed across the Rails/Ruby matrix. JavaScript checks and builds passed on Node 22 and 24. The workflow runs the browser suites across all three engines |
| Documentation previews | 63 component and service examples plus 21 behavior and authoring workshops. All 78 site tests passed on Chromium. All 22 workshop interaction tests passed on each of Chromium, Firefox, and WebKit |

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
| Accordion, Collapsible, Tabs, Toolbar, Menubar, Navigation Menu | [Disclosure and navigation](primitives/disclosure.md) |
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
