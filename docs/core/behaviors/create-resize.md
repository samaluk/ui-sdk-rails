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
} from "@ui-sdk-rails/stimulus/core"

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

Save committed boxes when the user applies the layout. Keep the active draft in browser state. The pinned API resizes or moves existing boxes. The upstream reference also describes drawing a new box and newer snapping hooks introduced after the pin. [Upstream createResize guide](https://ui-sdk.dev/docs/core/behaviors/create-resize)
