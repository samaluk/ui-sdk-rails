# createAutoScroll

Scroll a region when a drag reaches its edge, even while the pointer holds still.

Use edge scrolling to let a dragged card reach a destination farther down a long panel. The behavior checks the scrollable elements beneath the pointer and tries the nearest eligible element first. If no vertical ancestor can move, it can scroll the page.

## Connect scrolling to the drag

Update the helper using viewport coordinates during the drag. Recheck the target after each scroll frame. The element under the pointer can change while the pointer stays still.

```ts
import { bindDrag, createAutoScroll, dragThreshold } from "@samaluk/ui-sdk-rails-stimulus/core"

export function dragCard(
  handle: HTMLElement,
  press: PointerEvent,
  findTarget: (point: { x: number; y: number }) => void,
  finish: (canceled: boolean) => void,
) {
  if (press.button !== 0 || !press.isPrimary) return

  let started = false
  let point = { x: press.clientX, y: press.clientY }
  const scroll = createAutoScroll({ onScroll: () => findTarget(point) })
  const stop = bindDrag(handle, press, {
    threshold: dragThreshold,
    cancelOnEscape: true,
    onStart: () => { started = true },
    onMove: ({ x, y }) => {
      point = { x, y }
      findTarget(point)
      scroll.update(x, y)
    },
    onEnd: (_event, canceled) => {
      scroll.stop()
      if (started) finish(canceled)
    },
  })
  return () => {
    stop()
    scroll.stop()
  }
}
```

`edge` defaults to 48 pixels. The helper reduces the edge band in small regions. `speed` caps movement per frame and defaults to 18 pixels. Use the `ignore` callback if the dragged element obscures the underlying drop targets. Call `stop()` on both cancellation and teardown so no animation frame continues after a Turbo update removes the root.

## Integrate with a sortable view

`createTransfer` already uses edge scrolling for pointer moves, and `createReorder` and `createTreeReorder` use it with a drag preview. Use the standalone helper when your custom interaction supplies its own pointer handling. Render a keyboard action to reach the same destination independently of the pointer.

[bindDrag](bind-drag.md) · [Upstream createAutoScroll reference](https://ui-sdk.dev/docs/core/behaviors/create-auto-scroll)
