# Gestures

Pair a pointer gesture with equivalent keyboard controls and optional motion.

Drawer and Carousel provide drag and swipe interactions through their Rails components. Use the shared core's `bindDrag` when your application needs a different gesture, such as scrubbing a progress thumb along a custom timeline. [Drawer](../../primitives/popups.md), [Carousel](../../primitives/collections.md#carousel)

## Track a drag

The browser can keep the draft position while Rails owns the accepted value. Give the same control keyboard actions that change the accepted value through the same update path.

```ts
import { bindDrag, dragThreshold } from "@samaluk/ui-sdk-rails-stimulus/core"

export function connectScrubber(
  thumb: HTMLElement,
  paint: (x: number) => void,
  settle: (x: number | null) => void,
) {
  let cleanup: (() => void) | undefined
  const start = (event: PointerEvent) => {
    if (event.button !== 0 || !event.isPrimary) return
    cleanup?.()
    cleanup = bindDrag(thumb, event, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onMove: ({ x }) => paint(x),
      onEnd: (release, canceled) => {
        cleanup = undefined
        settle(canceled ? null : release.clientX)
      },
    })
  }
  thumb.addEventListener("pointerdown", start)
  return () => {
    thumb.removeEventListener("pointerdown", start)
    if (cleanup) {
      cleanup()
      settle(null)
    }
  }
}
```

`paint` previews the pointer's horizontal position. `settle` translates the final coordinate to an accepted value or restores the previous one on cancellation. Keep an accessible name, a visible focus indicator and keyboard movement on the control. If the control behaves like a slider, supply its slider semantics and update its accessible value. Use reduced motion to settle immediately when an application adds an animated release. Call the cleanup when Stimulus disconnects.

## Gesture math in upstream core

Upstream publishes `createVelocityTracker`, `projectDistance`, `solveSpring`, `rubberBand` and `sectorOf` through its dedicated `@ui-sdk/core/gesture` entry point. These exports are upstream-only at the Rails pin. The Rails package exposes `bindDrag` and `dragThreshold` through `@samaluk/ui-sdk-rails-stimulus/core`. [Upstream behavior reference](https://ui-sdk.dev/docs/core/behaviors/gestures), [Pinned gesture exports](https://github.com/vercel-labs/ui/blob/7213cd402c7b42982bacd6d87ee654f97788a92f/packages/core/src/foundation/motion/gesture.ts)
