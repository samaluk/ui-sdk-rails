# bindLayer

Give an application-owned panel Escape and outside-press dismissal in the shared popup stack.

A custom inspector that overlays a list can participate in the same dismissal order as Rails menus and popovers. Escape goes to the topmost open layer. A press in a popup opened from inside your layer counts as an inside press.

In the report inspector preview, open **Inspect report**, then **View access**. The first Escape closes the Rails Popover and returns focus to **View access**. The second closes the custom inspector and returns focus to **Inspect report**. Closing the popover with **Done** leaves the inspector open. Pressing **Outside action** dismisses the inspector and leaves focus on the button.

## Bind the layer while it is open

Call `bindLayer` from the floating part's `bind` and return the cleanup. This excerpt assumes a custom primitive with boolean `open` state, an `inspector` part, and an `api.trigger()` getter that resolves the current trigger part.

```ts
import { bindLayer } from "@samaluk/ui-sdk-rails-stimulus/core"

// Inside definePrimitive's slots.
slots: (slot) => ({
  inspector: slot({
    present: (state) => state.open,
    bind(element, { api, store }) {
      return bindLayer(element, {
        contains: (target) => !!api.trigger()?.contains(target),
        onDismiss(reason) {
          store.set({ open: false })
          if (reason === "escape-key") api.trigger()?.focus()
        },
      })
    },
  }),
}),
```

Render an operable trigger, an accessible name for the inspector, and initial visibility in Rails. Set `aria-expanded` on the trigger from the custom primitive's state. A press on the trigger counts as inside so your toggle action receives it. Returning focus for Escape leaves focus free to follow a click on another control. In a controlled primitive, ask the owner to accept the proposed state change instead of assigning directly to its store.

## Choose the dismissal policy

The callback receives the native event and one of `"escape-key"`, `"outside-press"`, or `"window-blur"`. Set `closeOnBlur: true` to opt into the last case. `modal: true` shields the page below from the press that dismisses the layer. Use the dialog or popup behavior for modal focus trapping, inert background, and scroll locking.

`topLayer: true` uses a manual popover where the browser supports it. Supply placement and override the browser's popover styles as needed. Call the returned function on close or disconnect to remove the layer from the stack. If you manually keep the closed element mounted, release its layer as soon as it closes.

[position](position.md) · [createPopup](create-popup.md) · [Upstream bindLayer guide](https://ui-sdk.dev/docs/core/behaviors/bind-layer)
