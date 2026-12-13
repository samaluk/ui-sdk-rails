# createResize

Resize or move a box within explicit size and position limits using pointer and keyboard handles.

Use this helper when the app owns a rectangle's position and dimensions, such as a frame on a slide. Seed the committed rectangle from Rails. Track the active handle and temporary rectangle in a separate draft.

## Wire the primitive

```ts
import {
  createChange,
  createResize,
  type PrimitiveContext,
  type ResizeBox,
  type ResizeDraft,
} from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { boxes: Record<string, ResizeBox>; draft: ResizeDraft | null }

function api(context: PrimitiveContext<object, State, string>) {
  const change = createChange(context)
  return {
    resize: createResize(context, {
      boxes: (state) => state.boxes,
      draft: "draft",
      set: (boxes, details) => change("boxes", boxes, details),
      min: () => ({ width: 80, height: 60 }),
      bounds: () => ({ left: 0, top: 0, right: 640, bottom: 360 }),
    }),
  }
}
```

Add `draft` to the primitive's live keys. Render the frame inside a positioned parent. Put `resize.boxStyle(state, key)` in the frame's base attributes and `resize.style(state, key)` in its live style binding. For each handle, start with `resize.handleAttrs("e")` or the corresponding handle direction. Forward presses with `resize.pointerdown(event, key, handle, el)` and keys with `resize.keydown(event, key, handle)`.

## Handles and persistence

Add an accessible name such as “Resize right edge” to each focusable handle. Arrow keys move edge handles along their own axis, and Shift takes a larger step. Use the `move` handle for repositioning the whole box. Use `min`, `max`, `aspect`, and `bounds` to keep user changes within your editor's layout constraints.

Save committed boxes when the user applies the layout. Keep the active draft in browser state.

## Snap a handle or draw a frame

The `snap(box, { key, handle, event })` hook receives the rectangle after core applies the handle’s limits. To align an east edge with a column, return the box with `width: column - box.x` when that width satisfies your limits. Return `guides` alongside it to mark the alignment during the drag. Use `onDraftChange` for a preview outside the frame. It receives `null` when the gesture ends, before a successful drop commits.

The dashboard workshop also lets you redraw the Metrics frame by dragging across empty space. Pass the starting point in board coordinates and the key to commit on drop. A new key adds a box. An existing key replaces its frame.

```ts
// Inside the board slot, for an unscaled board with a border.
pointerdown(event, { api, el }) {
  if (!el || event.target !== el) return
  const board = el.getBoundingClientRect()
  api.resize.surfacePointerdown(event, "metrics", {
    x: event.clientX - board.left - el.clientLeft,
    y: event.clientY - board.top - el.clientTop,
  }, el)
}
```

Read `resize.box(state, key)` to show the rectangle while drawing a new key. Shift draws a square and Escape discards the draft. Keep a keyboard route to the same layout, such as the workshop’s move and resize handles. [Upstream createResize guide](https://ui-sdk.dev/docs/core/behaviors/create-resize)
