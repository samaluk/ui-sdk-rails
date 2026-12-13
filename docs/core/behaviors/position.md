# position

Keep a floating element aligned to a DOM anchor, point, or rectangle.

Use the helper for a custom floating element such as a chart annotation. A built-in Select, Menu or Popover already has positioning and exposes placement options on its content part. [Menus and selections](../../primitives/menus.md) · [Dialogs and popups](../../primitives/popups.md)

## Bind placement to a part

This slot assumes your primitive provides an `anchor` getter on its API, and `open` in its state. That getter can return the current anchor element, a point such as `{ x: event.clientX, y: event.clientY }`, or a virtual anchor that implements `getBoundingClientRect()`. Render a keyboard-operable trigger as well as any pointer interaction that supplies an anchor.

```ts
import { position } from "@samaluk/ui-sdk-rails-stimulus/core"

// Inside definePrimitive's slots, with state.open and api.anchor in scope.
slots: (slot) => ({
  note: slot({
    present: (state) => state.open,
    bind: (element, { api }) =>
      position(() => api.anchor(), element, {
        side: "top",
        align: "start",
        sideOffset: 6,
        collisionPadding: 12,
      }),
  }),
}),
```

Core adds fixed positioning. It flips or shifts the panel to fit, and rechecks placement as relevant layout changes. `start` and `end` follow reading direction where applicable. The anchor getter is useful when a Turbo update replaces the original anchor element while the primitive remains connected.

Use `data-side` and `data-align` to style the final placement, and `--available-width`, `--available-height` and `--transform-origin` to size or animate the panel. Supply an `arrow` element or getter and `arrowPadding` if the panel includes an arrow.

## Own the lifecycle

Returning `position` from a slot's `bind` returns its cleanup to the adapter. If you call it directly from a Stimulus controller, keep that function and invoke it when closing the panel or disconnecting. Core computes placement once the browser has measurable boxes, so Rails should render a closed floating panel with `hidden` and a named trigger in the first response.

Placement handles geometry. Set the open state yourself and provide a dismissal and focus policy for interactive content, or compose a popup that handles them together. [bindLayer](bind-layer.md) · [createPopup](create-popup.md) · [Upstream position guide](https://ui-sdk.dev/docs/core/behaviors/position)
