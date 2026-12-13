# animateIn and animateOut

Play CSS entrance and exit styles around the life of a mounted element.

Use these helpers for a custom status card or notification. For overlays or collapsible regions, prefer the matching component because it also manages focus, dismissal or visibility. [Toasts](../../primitives/platform.md#toast-region), [Panels](bind-panel.md)

## Keep the element present during exit

An application can call `enter` when a new card binds, `leave` when it is dismissed, and `dispose` if a Turbo replacement removes its owner first.

```ts
import { animateIn, animateOut } from "@samaluk/ui-sdk-rails-stimulus/core"

export function cardMotion(card: HTMLElement, removeCard: () => void) {
  let stop: (() => void) | undefined
  return {
    enter() {
      stop?.()
      stop = animateIn(card)
    },
    leave() {
      stop?.()
      stop = animateOut(card, removeCard)
    },
    dispose() {
      stop?.()
    },
  }
}
```

```css
.notice {
  transition: opacity 160ms ease, translate 160ms ease;
}

.notice:is([data-starting-style], [data-ending-style]) {
  opacity: 0;
  translate: 0 0.25rem;
}

@media (prefers-reduced-motion: reduce) {
  .notice { transition: none; }
}
```

`animateOut` applies `inert` while the element exits. If a dismiss control owns focus, move focus to its next logical destination before starting the exit. Remove the card through the application's state in `removeCard` when possible, so the DOM and state stay consistent. Render initial Rails content at its resting style and reserve the entrance for newly displayed cards. [Upstream behavior reference](https://ui-sdk.dev/docs/core/behaviors/animate-in)
