# Dialog, alert dialog, drawer, popover, hover card and tooltip

These components render ordinary HTML and use UI SDK’s focus, layering, dismissal, positioning, announcements and motion behaviors. Pass content and parts in any Rails template. Add a title for a dialog and use a visible, accessible trigger. A tooltip can provide supplementary text or name an icon-only control.

```erb
<%= render UI::DialogComponent.new(id: "sharing", labelled_by_title: true, described_by_description: true) do |dialog| %>
  <%= dialog.render_part(:trigger, "Edit sharing") %>
  <%= dialog.render_part(:backdrop, class: "dialog-backdrop") %>
  <%= dialog.render_part(:content, class: "dialog") do %>
    <%= dialog.render_part(:title, "Sharing settings") %>
    <%= dialog.render_part(:description, "Choose who can view this project.") %>
    <%= render "projects/sharing_form" %>
    <%= dialog.render_part(:close, "Close") %>
  <% end %>
<% end %>
```

Use `with_trigger` and other named slots when the parts can render in order. Use `render_part` within a block to arrange native HTML alongside parts and compose other primitives. All parts accept `as:`, `html:` and the CSS classes for your application. The default press controls are buttons of type `button`. Hover card triggers default to native links.

| Component                  | Parts                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `UI::DialogComponent`      | `trigger`, `backdrop`, `viewport`, `content`, `title`, `description`, `close`, `shortcut`                     |
| `UI::AlertDialogComponent` | `trigger`, `backdrop`, `content`, `title`, `description`, `close`, `shortcut`                                 |
| `UI::DrawerComponent`      | `trigger`, `backdrop`, `viewport`, `content`, `title`, `description`, `close`, `shortcut`, `handle`, `outlet` |
| `UI::PopoverComponent`     | `trigger`, `viewport`, `content`, `title`, `description`, `close`, `arrow`, `shortcut`                        |
| `UI::HoverCardComponent`   | `trigger`, `content`, `arrow`                                                                                 |
| `UI::TooltipComponent`     | `trigger`, `content`, `arrow`, `shortcut`                                                                     |

## Behavior and state

Use `default_open:` for uncontrolled initial state. Use `open:` with an `openchange` listener when application code owns the state. The event detail contains the proposed `value`, the UI SDK `reason` and the originating event when available. A cancelable event can be prevented before the primitive accepts a state change.

```ts
import { getPrimitive, updateOptions } from "@samaluk/ui-sdk-rails-stimulus"

const host = document.querySelector<HTMLElement>('[data-ui-instance-id="sharing"]')!
const dialog = getPrimitive(host)
const result = await dialog?.api.open()
```

Import controller factories such as `createDialogController` and `createConfirm` from `@samaluk/ui-sdk-rails-stimulus/core` so the controllers share the packaged UI SDK core. Call `updateOptions(host, { controller })` before or after Stimulus connects to attach a controller. Dialog and drawer open operations resolve with how the popup closed. Pass `payload` to a trigger or to `open({ payload })` to pass input to the same popup from several independent actions.

For `close` parts of dialogs, alert dialogs and drawers, use `data-ui-action` when a consumer handles the close asynchronously. Listen for `action` on that button. Call its `event.detail.waitUntil(promise)` during dispatch. While the promise is pending, competing close actions stay disabled and the action part exposes its busy state. A rejected promise leaves the popup open. An action consumer may also cancel the event.

A dialog or drawer accepts `modal: true`, `false`, or `"trap-focus"`. Alert dialog always opens modally and initially prefers the least destructive action. Use `initial_focus:` and `final_focus:` on the content part for UI SDK’s focus target names or selectors. `dismissible: false` blocks implicit dismissals and surfaces `dismissattempt` to the application. Close parts remain usable.

Dialog and popover support `presentation: "sheet"` and `"auto"`. Place content inside an authored `viewport` for a server-rendered sheet. With automatic presentation, the adapter creates a viewport when core selects the sheet. The drawer always renders its content inside a viewport. Include a `handle` with an accessible name if users should be able to move between snap points. `snap_points:` accepts fractions, CSS lengths and the core’s `"content"` point. `side:` determines the edge. Support for scroll-snap and pointer drivers is supplied by core.

Wrap dialog content in `render_part(:viewport)` to scroll a tall dialog without
scrolling the page. Give the viewport full-screen dimensions and
`overflow-y: auto`. Core puts the viewport in the top layer and treats a press
outside its content as an outside press. Set `keep_mounted: true` on the
viewport to keep its content in the DOM while closed. Set `container:` on the
dialog or viewport when the whole viewport should move to a portal.

Popover, hover card and tooltip accept `side:`, `align:`, `side_offset:`, `align_offset:`, `collision_padding:`, `anchor:` and `arrow_padding:` on content. Tooltip and hover card accept delay and close-delay options. A tooltip trigger can be composed with another primitive by putting `data-ui-bind` on a wrapper and pointing it at the shared native control. Set `container: "#overlay-layer"` to mount popup content into an authored element outside its normal position.

## Initial HTML

Content renders with its initial visibility and semantic role. `labelled_by_title: true` and `described_by_description: true` establish ID references immediately when the corresponding parts will be present. Use those options alongside their parts or author a specific `aria-label`; the browser adapter also discovers bound title parts after connecting. A closed tooltip renders its text out of view so a trigger can reference it before Stimulus starts. Use `label_trigger: true` for icon-only triggers whose name comes from the tooltip. Tooltip `type: "label"` and `type: "description"` explicitly configure core behavior.

With JavaScript disabled, default-open markup is readable and native links remain usable. Opening, dismissal, keyboard focus management, top-layer modality and drawer motion require JavaScript. Use Rails forms and Turbo submissions normally inside an overlay. When you intend a form to resolve the popup’s result locally, use `method="dialog"`.

The Rails playground exposes the upstream fixture contracts for each overlay. The kitchen sinks use the pinned upstream scenario metadata and render their parts through the public Ruby API. After changing the upstream pin, regenerate that metadata with `node scripts/export-popup-fixtures.mjs`. To run the overlay conformance specs, use `bin/test-upstream 'dialog|drawer|popover|hover-card|tooltip|hover-popups'`.

## Portal containers

A popup can render into a container in the same DOM tree as its owner. For a
primitive inside a shadow root, put the container inside that shadow root.
The Rails adapter keeps the popup in its original position when a configured
container belongs to another tree. This keeps relationships such as
`aria-labelledby` and `aria-controls` resolvable.
