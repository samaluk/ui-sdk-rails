# bindDrag

Follow one pointer from press to release and clean up the active gesture.

Use `bindDrag` for a custom pointer interaction, such as dragging a crop marker along an image. It follows the initiating pointer and delivers the latest coordinates at most once per animation frame. Keep the starting value until the pointer crosses the threshold, then update a draft and commit on release.

## Bind a pointer gesture

This example follows horizontal movement in viewport pixels. Call it from a `pointerdown` handler. Store its cleanup and call it before starting another drag or when removing the component.

```ts
import { bindDrag, dragThreshold } from "@samaluk/ui-sdk-rails-stimulus/core"

export function dragMarker(
  handle: HTMLElement,
  press: PointerEvent,
  paint: (delta: number) => void,
  commit: () => void,
  reset: () => void,
) {
  if (press.button !== 0 || !press.isPrimary) return

  let started = false
  const stop = bindDrag(handle, press, {
    threshold: dragThreshold,
    cancelOnEscape: true,
    onStart: () => { started = true },
    onMove: ({ x }) => paint(x - press.clientX),
    onEnd: (_event, canceled) => {
      if (!started) return
      started = false
      if (canceled) reset()
      else commit()
    },
  })
  return () => {
    stop()
    if (started) reset()
  }
}
```

The cleanup from `bindDrag` stops pointer listeners without calling `onEnd`. A primitive can register it with `context.onDestroy`, or a Stimulus controller can call it in `disconnect()`. Use suitable `touch-action` on the handle if it must capture touch movement along its axis. Leave the surrounding page scrollable.

## Provide another way to move

Render the control and its initial value in ViewComponent. Offer arrow keys or native buttons that make the same committed edit. For a split-pane divider, see the resizable example for the keyboard and pointer interaction a built-in primitive provides. [Resizable](../../primitives/collections.md#resizable)

[Upstream bindDrag reference](https://ui-sdk.dev/docs/core/behaviors/bind-drag)
