# bindPanel

Coordinate a disclosure panel's measured size, focus restoration and closing transition.

Accordion and Collapsible already bind their panels for you. Use this helper when a custom primitive needs to reveal an SSR-rendered section, animate to its measured height, and wait for the exit before removing it. [Disclosure components](../../primitives/disclosure.md)

## Bind to a state store

Keep a panel rendered while it is open or exiting. The section below wires the element to a store inside the panel slot's `bind`. Return the cleanup so a Turbo replacement releases its subscription and pending motion.

```ts
import { bindPanel, type Store } from "@samaluk/ui-sdk-rails-stimulus/core"

type PanelState = { open: boolean; exiting: boolean }

export function connectPanel(
  panel: HTMLElement, trigger: HTMLElement, store: Store<PanelState>,
) {
  let mounting = true
  const unbind = bindPanel(panel, {
    size: (element, height) => element.style.setProperty("--panel-height", height),
    isOpen: () => store.get().open,
    isExiting: () => store.get().exiting,
    isFindable: () => false,
    opening: () => mounting ? "mount" : "animate",
    reveal: () => store.set({ open: true, exiting: false }),
    trigger: () => trigger,
    subscribe: store.subscribe,
    settled: () => {},
    exited: () => store.set({ exiting: false }),
  })
  mounting = false
  return unbind
}
```

Render the initial hidden state and the trigger's `aria-expanded` and `aria-controls` in Rails. On close, set `open: false` and `exiting: true` together, then hide or remove the panel after `exited` clears the flag. Write CSS for the measured `--panel-height` and the `data-starting-style` and `data-ending-style` attributes, including a reduced-motion rule. Keep the control that receives focus after closure available in the DOM.

For a findable closed panel, use a presence policy that keeps it mounted and enable `isFindable`. The `reveal` handler should open the panel when the browser finds matching text. Choose `"instant"` for that open when the match needs to appear immediately. [Upstream behavior reference](https://ui-sdk.dev/docs/core/behaviors/bind-panel)
