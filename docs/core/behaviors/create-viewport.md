# createViewport

Pan and zoom a clipped workspace while keeping its items in a stable coordinate system.

Use a frame as the visible window and a positioned child as the world. Rails can render an initial view and place each item in canvas units. The helper applies one transform to the entire world.

## Connect the viewport

```ts
import {
  createViewport,
  type PrimitiveContext,
  type Viewport,
} from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { viewport: Viewport }

function api(context: PrimitiveContext<object, State, string>) {
  return {
    viewport: createViewport(context, {
      key: "viewport",
      surface: () => context.element("frame"),
      minZoom: () => 0.25,
      maxZoom: () => 3,
    }),
  }
}
```

Initialize `viewport` to a point and zoom, such as `{ x: 0, y: 0, zoom: 1 }`, and include it in the definition's `live` keys. Use `viewport.style(state)` as the world's live style. Forward wheel and key events from the frame. Forward `pointerdown` from blank space on the frame so interactive items can keep their own drag gestures. Use `touch-action: none` only on the dedicated canvas surface.

## Navigate and convert points

Name the frame, make it focusable and provide labeled zoom and reset controls. Plus and Minus zoom, and Zero returns to 100%. Give users explicit pan controls when off-screen content matters. Call `panBy`, `zoomTo` or `reveal` from application controls. Use `toCanvas` to convert pointer coordinates when placing or connecting items. Keep pan and zoom local unless the view is part of a saved preference or intentionally restored with a Turbo visit.

## Pan from an item and fit the canvas

Return `api.viewport.bindPan(el)` from the frame slot’s `bind` hook to pan from a child with the middle mouse button or Space + primary drag. Keep the blank-frame `pointerdown` handler for ordinary dragging. Space starts a pan when the frame has focus and leaves button activation and text entry available inside the frame. The returned cleanup removes the listeners on disconnect.

Both `fit` and `reveal` take padding in screen pixels. Pass a number for all sides or an object with `top`, `right`, `bottom` and `left`. Omitted sides in an object default to zero. The routing canvas measures its overlaid toolbar and calls `viewport.fit(routes, { padding: { top: 12, right: 12, bottom: toolbarHeight + 18, left: 12 } })` with the bounding rectangle of its ports. To expose one focused port at the current zoom, pass `viewport.rectOf(port)` and the same padding to `viewport.reveal`. [Upstream createViewport guide](https://ui-sdk.dev/docs/core/behaviors/create-viewport)
