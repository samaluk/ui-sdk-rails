# Implementation tracker

The gitlink at `vendor/ui` pins the core and the upstream Playwright suite
to `35162ea9b4ccac1fe7d21cbce4f072ad44143339`.

| Deliverable | Verification |
| --- | --- |
| ViewComponent and Rails forms | 60 Ruby tests and 287 assertions passed in the first integrated run |
| Generic Stimulus lifecycle | Four JavaScript unit tests passed against the built package |
| Turbo, forms, SSR, accessibility and employee picker | 69 Rails-specific Playwright cases passed across Chromium, Firefox and WebKit |
| Upstream performance | All 26 applicable Tabs, Slider, Menu and Combobox Chromium count gates passed, with two upstream render-callback skips |
| Upstream suite | 11,642 cases discovered across 363 shared specs. Full runs and follow-up fixes are in progress |
| Packages | Ruby gem and npm tarball built locally |
| Continuous integration | Matrix configured for both packages and all three browser engines |

Use the [conformance guide](../test/e2e/UPSTREAM.md) to find the per-case
reports. The JSON report accounts for every specification. The adjacent
NDJSON file records completed cases while the run is in progress.

## Catalog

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
