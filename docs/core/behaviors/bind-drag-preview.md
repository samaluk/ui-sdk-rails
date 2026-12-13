# bindDragPreview

Show a temporary copy of an element that follows a dragging pointer.

Use a preview when a product tile is dragged onto a collection and its original needs to stay in the grid as a placeholder. The helper clones the tile, removes its IDs, and makes the copy inert, pointer-transparent, and hidden from assistive technology. The copy uses the browser's top layer when available with fixed positioning as a fallback.

## Pair the preview with pointer tracking

Start a preview only when the gesture begins. Measure the starting coordinates from the initial press, and remove the copy both on release and in the component cleanup.

```ts
import { bindDrag, bindDragPreview, dragThreshold, type DragPreview } from "@samaluk/ui-sdk-rails-stimulus/core"

export function dragTile(
  tile: HTMLElement,
  press: PointerEvent,
  drop: (event: PointerEvent) => void,
) {
  if (press.button !== 0 || !press.isPrimary) return

  let preview: DragPreview | undefined
  const clearPreview = () => {
    preview?.remove()
    preview = undefined
  }
  const stop = bindDrag(tile, press, {
    threshold: dragThreshold,
    cancelOnEscape: true,
    onStart: () => {
      preview = bindDragPreview(tile, { x: press.clientX, y: press.clientY })
    },
    onMove: ({ x, y }) => preview?.move(x, y),
    onEnd: (event, canceled) => {
      const dragged = !!preview
      clearPreview()
      if (dragged && !canceled) drop(event)
    },
  })
  return () => {
    stop()
    clearPreview()
  }
}
```

Keep the returned cleanup in the primitive or Stimulus instance so a Turbo replacement clears the temporary copy. Pass a presentation element to clone, such as an image and label without nested controller roots. Use `[data-drag-preview]` to style the clone outside its original parent.

## Share the drop action

Provide a keyboard action that can make the same change, such as adding the focused product to a named collection with a button. Render real controls and committed values in Rails. Use `preview: true` with `createReorder` if that behavior already drives the move. It manages the copy for you.

[bindDrag](bind-drag.md) · [createReorder](create-reorder.md) · [Upstream bindDragPreview reference](https://ui-sdk.dev/docs/core/behaviors/bind-drag-preview)
