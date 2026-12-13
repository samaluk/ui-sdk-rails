# Collections and layout

All seven components render ordinary DOM. Use `with_<part>` for flat slots or `render_part` in the render block when a part belongs inside another part. Put HTML attributes and CSS classes in `html:`, and pass a different native tag with `as:`. The primitive options are the pinned UI SDK core options. Rails accepts snake case for option and part prop names.

| ViewComponent             | Parts                                                                                                  | Common options                                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `UI::TreeComponent`       | `item`, `group`, `label`, `indicator`, `checkbox`                                                      | `mode`, `default_value`, `default_expanded`, `default_checked`, `current`, `checkable`, `check_strategy`, `activation`, `keep_mounted` |
| `UI::CarouselComponent`   | `viewport`, `content`, `item`, `previous`, `next`, `indicator_group`, `indicator`, `play_toggle`       | `default_page`, `orientation`, `slides_per_page`, `align`, `loop`, `drag`, `default_playing`, `interval`                               |
| `UI::PaginationComponent` | `list`, `item`, `link`, `first`, `previous`, `next`, `last`, `ellipsis`                                | `default_page`, `page_count`, `total`, `page_size`, `siblings`, `boundaries`, `disabled`                                               |
| `UI::ScrollAreaComponent` | `viewport`, `content`, `scrollbar`, `thumb`, `corner`, `scroll_to_end`                                 | `type`, `scroll_hide_delay`, `stick_to_end`                                                                                            |
| `UI::ResizableComponent`  | `panel`, `handle`                                                                                      | `orientation`, `default_layout`, `step`, `large_step`, `auto_save_id`, `disabled`                                                      |
| `UI::TimelineComponent`   | `item`, `marker`, `connector`, `time`, `title`, `description`                                          | `orientation`, `loop`, `feed`, `busy`                                                                                                  |
| `UI::WaterfallComponent`  | `header_row`, `column_header`, `axis`, `tick`, `mark`, `row`, `row_header`, `indicator`, `cell`, `bar` | `items`, `range`, `default_expanded`, `default_value`, `locale`                                                                        |

## Tree

Give the root an accessible name and each item a stable string `value`. Put a branch's `group` inside its item. That item supplies its value to the group, label, indicator, and checkbox. Set `branch: true` when server markup should include its expansion state. Use an anchor for a leaf that navigates.

```erb
<%= render UI::TreeComponent.new(
  id: "docs",
  mode: :none,
  default_expanded: ["guides"],
  html: { aria: { label: "Documentation" } }
) do |tree| %>
  <%= tree.render_part(:item, value: "guides", branch: true) do %>
    <%= tree.render_part(:indicator, "▸") %>
    <%= tree.render_part(:label, "Guides") %>
    <%= tree.render_part(:group) do %>
      <%= tree.render_part(:item, value: "install") do %>
        <%= tree.render_part(:label, "Installation", as: :a, href: "/docs/install") %>
      <% end %>
    <% end %>
  <% end %>
<% end %>
```

The browser can instead create rows from `items:` or `paths:` when the root contains no authored items. Render authored parts on the server when labels, descendants, and links need to be available before JavaScript. Subscribe to `valuechange`, `expandedchange`, `checkedchange`, and `action` on the root.

Arrow keys move between visible items and open or close branches. Home and End
move to the first or last visible item. Enter can activate a leaf's link.

## Carousel

Place slides in `content` inside `viewport`. Use native Previous, Next, and play controls with accessible names. Give each indicator a 1-based `page` and an accessible name. Name the indicator group, too. A part outside the owner can use `data-ui-for` with the carousel ID. Repeated controls of the same slot may use an explicit unique `id` in their part props.

Layout comes from CSS. Set the viewport width and give slides a basis appropriate to the visible count. Use `--carousel-display` to change the content layout. The server renders slide and tab roles, initial indicator selection, and the content's live-region mode. The browser then measures slides, determines how many pages fit, and manages focus and rotation. `pagechange` reports the requested page and reason. `pagechangecomplete` reports when the slides settle.

The indicator list uses one tab stop. Arrow keys move along the configured
orientation, and Home and End select the ends. If `disabled:` changes at a
breakpoint, the slides remain readable and the carousel controls are hidden.

Use `--carousel-page-height` to size the viewport to the tallest slide in the
current page. Import `createCarouselController` from
`@samaluk/ui-sdk-rails-stimulus/core` for external controls that read `canPrevious`
and `canNext` in its state and update through `subscribe(listener)`.

## Pagination

Render navigation anchors with `as: :a` and a server-calculated `href` when pagination should work without JavaScript. Supply the equivalent client link builder through `updateOptions(root, { getHref })` for interactive links, or set `data-ui-href-template` to an HTTP(S) path or relative URL containing `{page}`.

To render the active range in the browser, set `data-ui-pagination-range` on the list and place a `template[data-ui-page-template]` where its numeric entries belong. Its first child must be a rendered item containing a link part. The adapter assigns its page number and fills in empty link text. An optional `template[data-ui-ellipsis-template]` overrides the gap markup. Numeric entries already rendered by Rails can use `data-ui-range-page="<page>"` on their list items so the adapter can reuse them. Leave out the template for a fully server-owned list.

```erb
<%= render UI::PaginationComponent.new(
  default_page: 2,
  page_count: 3,
  html: { aria: { label: "Search result pages" } }
) do |pager| %>
  <%= pager.render_part(:list) do %>
    <% (1..3).each do |page| %>
      <%= pager.render_part(:item) do %>
        <%= pager.render_part(:link, page.to_s, as: :a, page: page, href: search_path(page: page)) %>
      <% end %>
    <% end %>
  <% end %>
<% end %>
```

The current page is marked by `aria-current="page"`. Listen to `pagechange` for client-side updates and cancel it with `preventDefault()` to retain the current location.

Turbo Drive's cache stores the initially rendered list. The adapter restores
the SSR entries before Turbo snapshots the page.

## Scroll area

Give the viewport a constrained size and use a native scrollable element for its contents. You can name the viewport with `role="region"` and an accessible label when it is a landmark. Each scrollbar takes an `orientation`; the nested thumb inherits it. Keep the browser's native scrollbar by omitting custom tracks. `stick_to_end: true` is useful for live messages and releases the anchor when a reader scrolls back.

The viewport scrolls before JavaScript initializes. Custom tracks and sizing are provided by the core after connection. See the fixture stylesheet for an example using the upstream `--scroll-area-*` variables.

## Resizable

Double-clicking a handle with no adjacent collapsible panel restores the
handle's starting position and reports `handle-reset` as the change reason.

Alternate panels and handles. Give the handles accessible names and give panels explicit stable HTML IDs if you save layouts or address them from a controller. Panel size props are `default_size`, `min_size`, `max_size`, `collapsed_size`, and `collapsible`. Numeric sizes are percentages and strings such as `"150px"` specify pixel constraints.

Server-rendered panels use their default size. Handles receive their measured range and enter the tab order when JavaScript connects. `layoutchange` reports an intermediate layout. `layoutcommit` reports the committed change after the drag or key action. To control layout, update the `layout` option in response to accepted changes.

Arrow keys adjust the handle. Home and End use the panel's bounds, and Enter
collapses or restores the adjacent panel when the panel allows it.

## Timeline

Use a list of items with stable `value` and optional `status` (`complete`, `current`, or `upcoming`). The time part renders as a native `<time>` and accepts `datetime`. A current item is marked with `aria-current="step"`. For the ARIA feed pattern, set `feed: true`, use `as: :div` for the root and `as: :article` for items, and provide an accessible name. Dynamic additions and reordering are observed by the core.

Arrow keys navigate along the timeline's orientation. Home and End move
between the first and last events.

## Waterfall

Pass an `items` array of objects with `value`, `label`, `start` and `duration` (milliseconds), and optional `children`. Render rows with matching `value` props, or let the adapter generate a simple row for each span when the treegrid has no authored rows. The row header names the span. Put the status and timing bar in separate cells for richer traces. An axis with no authored ticks receives tick labels and positions from the core.

Use `range: [start, end]` to zoom, and `updateOptions` for JavaScript functions such as `format` or `getBarLabel`. Listen for `valuechange` and `expandedchange` to observe selection and branch expansion. Provide named rows on the server when the trace needs to be readable with JavaScript disabled. Time scales, cell focus, and generated rows require JavaScript.

Arrow keys navigate rows and cells. Enter and Space select the focused row.

## Fixture data

The kitchen-sink option data under `test/dummy/fixtures` comes from the pinned upstream playground. Regenerate it with `node test/dummy/fixtures/export-collections.mjs` after updating the Git submodule. The fixtures use these values to configure the same Rails components that applications render. Playwright still reads the original upstream expectations.

For a saved split to appear on the first paint, use `storage: :cookie`
with a stable `auto_save_id:` and stable HTML IDs for the panels. Call
`UI::ResizableComponent.saved_layout(cookies, auto_save_id: "editor",
panel_ids: %w[sidebar main preview])` in Rails and pass the corresponding
size to each panel's `default_size:`. Core updates the cookie after a
resize. The next Rails response can render those sizes immediately.
Without cookie storage, core saves layouts in the browser's local storage
and restores them at connection.
