# Toasts and page services

## Toast region

Place a region once for the shared toaster. The view renders its initial placement on the server. The region becomes an accessibility landmark when it contains a toast. It uses separate polite and assertive announcements.

```erb
<%= render UI::ToastRegionComponent.new(side: :bottom, align: :end, max_visible: 3) %>
```

```ts
import { toast } from "@samaluk/ui-sdk-rails-stimulus"

toast.success("Changes saved")
toast("Event created", {
  description: "Monday at 9:00 AM",
  action: { label: "Undo", onAction: () => undo() },
})
```

Set `shortcut: nil` to turn off F6, or pass a key such as `alt+t`. Set `html: { aria: { label: "Project updates" } }` for a distinct accessible name. Core manages duration, pause reasons, queued visibility, swipes, top-layer placement, and focus. The Rails adapter renders the toast content and binds ordinary HTML parts to core.

Toast timers pause on hover and window blur by default. Pass `pause_on_hover: false` or `pause_on_window_blur: false` to `UI::ToastRegionComponent` or in `UI::OverlayHostComponent`'s `toast_options:` to keep timers running in those cases. Focus inside the region and a hidden page still pause the timers.

You can provide a template to style and arrange each toast. Empty title, description, and action parts display their corresponding data. An empty close button displays the toast's cancel action when present. A named close button always dismisses the toast.

Set `action.href` to turn an empty data-backed action button into a link. A template can also provide its own anchor and destination.

```erb
<%= render UI::ToastRegionComponent.new(html: { class: "notifications" }) do |region| %>
  <template>
    <%= region.render_part(:toast, class: "notice") do %>
      <%= region.render_part(:title) %>
      <%= region.render_part(:description) %>
      <%= region.render_part(:action) %>
      <%= region.render_part(:close, "Dismiss") %>
      <%= region.render_part(:progress, class: "notice-progress") %>
    <% end %>
  </template>
<% end %>
```

Animate the optional `progress` part over `var(--toast-duration)` and pause
its animation when it has `data-paused`. Core synchronizes the animation with
the timer and hides the bar for persistent toasts. A pending confirmation can
be withdrawn by passing `{ signal }` as the second argument to `confirm`.

Call `createToaster()` and `configureToastRegion(regionElement, { toaster })` before Stimulus connects for an independent queue. Use `configureToastRegion(regionElement, { renderToast })` to decorate a projected toast with additional data. This callback receives `(toast, element)` when the toast is created or updated. Installing a callback also runs it for visible toasts.

## Overlay host

Place `UI::OverlayHostComponent` in the application layout to render toast queues and confirmations opened programmatically. An explicitly placed region takes priority for that region's toaster.

```erb
<%= render UI::OverlayHostComponent.new(toast_options: { side: :top, align: :center }) %>
```

```ts
import { confirm } from "@samaluk/ui-sdk-rails-stimulus"

if (
  await confirm({
    title: "Delete this project?",
    description: "This deletes the project and its files.",
    confirmLabel: "Delete",
  })
) {
  await deleteProject()
}
```

The host binds a native alert dialog. Cancel receives initial focus, and Escape answers false. Confirmations in the shared registry are queued so responses stay with the right question. Browser-only registries and templates can be assigned before connection with `configureOverlayHost(element, { overlays, toast: { template } })`. Interactions within a Turbo visit should keep application state in the page's form or database. The host removes projected markup before Turbo captures a snapshot.

In plain HTML, use `<div data-controller="ui-overlays"></div>` for the default host. A standalone region uses `data-controller="ui"` and `data-ui-primitive-value="toast-region"`.

## Preferences

Register preferences before starting Stimulus. This example uses the core preference object and its local storage binding.

```ts
import { createPreference, registerPreferences } from "@samaluk/ui-sdk-rails-stimulus"
import { createLocalStorage } from "@samaluk/ui-sdk-rails-stimulus/core"

const density = createPreference({
  values: ["comfortable", "compact"],
  defaultValue: "comfortable",
  attribute: "data-density",
  storage: createLocalStorage("density"),
})

registerPreferences("appearance", [density])
```

```erb
<%= render UI::PreferencesComponent.new(name: "appearance", html: { data: { density: "comfortable" } }) do %>
  <p>Preferences apply inside this section.</p>
<% end %>
```

Calling `density.set("compact")` updates the scope and saves the value. Set `global: true` to project the attribute on the HTML element. Use a cookie-backed or server-owned value for first-paint styling when Rails can read it. JavaScript-only storage values are projected at connection. Applications that already use the upstream early script can use the re-exported `preferencesScript` with their own CSP nonce.

## Core services

The TypeScript package re-exports shortcuts, observation, history, and agent helpers. They use the same core as the bound primitives. Register a keyboard handler with `registerShortcut` and release it as part of the owning controller's lifecycle. Use `observe` for interaction events and `createHistory` for browser-side changes. Applications choose whether to register `createAgent` or tools and where to expose them. The adapter does not publish a page-wide agent bridge.

## Conformance

The pinned upstream toast tests exercise keyboard and pointer interaction, timers, action cancellation, layering, announcements, screen reader output, and axe checks. The two custom-element-specific toast cases call the `renderToast` property on a literal `<ui-toast-region>`. The Rails interface uses `configureToastRegion` and native HTML. The upstream CSP suite also contains a Web Components case that inspects the defaults of a custom-element wrapper.
