# createMove

Move positioned items by dragging or using the keyboard while keeping their saved coordinates separate from the drag in progress.

Use this helper for items on a free-form board, such as seats in a room plan. Give each item a stable key and an initial point in the board's own coordinate system. Keep the transient offset in a draft field so pointer movement can update styles through a live binding.

## Wire the primitive

```ts
import {
  createChange,
  createMove,
  type MoveDraft,
  type MovePoint,
  type PrimitiveContext,
} from "@ui-sdk-rails/stimulus/core"

type State = {
  positions: Record<string, MovePoint>
  moving: MoveDraft | null
}

function api(context: PrimitiveContext<object, State, string>) {
  const change = createChange(context)
  return {
    move: createMove(context, {
      key: "positions",
      draft: "moving",
      set: (positions, details) => change("positions", positions, details),
      step: () => 4,
      bounds: () => ({ minX: 0, minY: 0, maxX: 320, maxY: 180 }),
    }),
  }
}
```

Use this function as the primitive's `api` and include `moving` in its `live` keys. On each item, render the committed position with `left` and `top` inside a positioned parent. Merge `move.style(state, key)` into the item's live styles and use `move.dragging(state, key)` for drag styling. Forward pointer presses to `move.pointerdown(event, key, el)` and key presses to `move.keydown(event, key)`.

## Keyboard and Rails state

Make the item or its handle focusable and name it. Alt plus an arrow moves the item one step. Adding Shift takes a larger step. Escape cancels an active pointer drag. Offer visible move controls when modifier keys conflict with assistive technology. They can call `moveBy` or `moveTo`.

Render committed points in the initial Rails markup and persist accepted positions through app state or a Rails form. On a zoomed board, pass a `scale` getter to convert pointer distance into board units. The pinned engine supports step-based pointer and keyboard movement and rectangular bounds. Nearby-object snapping is available in newer upstream revisions. [Upstream createMove guide](https://ui-sdk.dev/docs/core/behaviors/create-move)
