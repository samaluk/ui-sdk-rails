# State and events

Choose who owns a primitive’s value, handle changes through DOM events, and update controlled state.

## Initialize local state

Pass `default_value:`, `default_open:`, or `default_checked:` in Ruby. Rails renders that state, and the browser updates it as the user interacts. These defaults can seed local state from a model. Save application data through a form or an explicit server request.

For choices that accept multiple values, pass an array of stable keys. Check the component’s value contract for its empty value and how it handles removal of a selected option. [Lists and search](../primitives/lists.md)

## Control the value from Stimulus

Use a controlled option when application rules must accept each change. This settings example connects an application controller on the same element as a tab set. Render the owner with `UI::TabsComponent.new(value: :general, html: { data: { controller: "settings-tabs", action: "valuechange->settings-tabs#change" } })` and render its list and panels as usual.

```ts
import { Controller } from "@hotwired/stimulus"
import { updateOptions } from "@samaluk/ui-sdk-rails-stimulus"

export default class extends Controller<HTMLElement> {
  change(event: CustomEvent<{ value: string }>) {
    if (event.target !== this.element) return

    if (event.detail.value === "notifications" && this.element.hasAttribute("data-locked")) {
      event.preventDefault()
      return
    }

    updateOptions(this.element, { value: event.detail.value })
  }
}
```

Register this application controller as `settings-tabs`. Use `open` with `openchange` for a popup or `checked` with `checkedchange` for a Switch. The event bubbles, so check its origin when nesting primitives. Call `preventDefault()` during dispatch to decline a cancelable change. A client-side check can guide interaction. Enforce permissions again when Rails accepts a request.

## Read change and action details

Change details include the proposed `value` and may include the reason, source, or originating event. For a dialog close or another supported async action, call `event.detail.waitUntil(promise)` during dispatch so the primitive can represent pending work and respond to rejection. [Dialogs and popups](../primitives/popups.md#behavior-and-state)

For an application readout, `getPrimitive(root)` exposes the mounted instance. Use `partState` from `@samaluk/ui-sdk-rails-stimulus/core` to read a specific part and `instance.subscribe` to observe changes. Call the returned unsubscribe function when the readout disconnects. [Using primitives](../usage.md#state-and-dom-events)
