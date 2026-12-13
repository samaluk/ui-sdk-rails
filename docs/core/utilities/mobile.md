# Mobile

Keep a Rails form usable around the on-screen keyboard, safe areas, and changing pointer capabilities.

Use `bindViewport` for the visual viewport and `bindAvoidKeyboard` for an element the keyboard would otherwise cover. Both helpers come from `@samaluk/ui-sdk-rails-stimulus/core`.

## Keep the submit bar visible

This controller projects viewport measurements onto the form, then lifts a fixed action bar by the overlap with the on-screen keyboard. The bar and measurement use separate elements so the bindings have independent cleanup.

```ts
import { Controller } from "@hotwired/stimulus"
import { bindAvoidKeyboard, bindViewport } from "@samaluk/ui-sdk-rails-stimulus/core"

export class ComposerController extends Controller<HTMLFormElement> {
  static targets = ["actions"]
  private releaseViewport?: () => void
  private actionsBindings = new WeakMap<HTMLElement, () => void>()

  connect() {
    this.releaseViewport = bindViewport(this.element)
  }

  actionsTargetConnected(actions: HTMLElement) {
    this.actionsBindings.set(actions, bindAvoidKeyboard(actions))
  }

  actionsTargetDisconnected(actions: HTMLElement) {
    this.actionsBindings.get(actions)?.()
    this.actionsBindings.delete(actions)
  }

  disconnect() {
    this.releaseViewport?.()
  }
}
```

Register the class as `composer`. Attach `data-controller="composer"` and class `composer` to the form. Attach `data-composer-target="actions"` and class `composer-actions` to its bar. For the layout below, the form reserves space for the bar and the keyboard inset. Change the reserved bar size to match the actual design.

```css
.composer {
  padding-block-end: calc(4rem + var(--keyboard-inset, 0px) + env(safe-area-inset-bottom, 0px));
}

.composer-actions {
  position: fixed;
  inset-inline: 0;
  inset-block-end: 0;
  padding: 0.75rem;
  padding-block-end: calc(0.75rem + env(safe-area-inset-bottom, 0px));
}

.composer-actions[data-keyboard] {
  padding-block-end: 0.75rem;
}
```

Add `viewport-fit=cover` to the viewport meta tag if your layout extends into the safe areas. Keep the bar's `translate` free of transitions while Core is adjusting it. Test with a real phone keyboard, including a field low in a scrolling form.

`bindViewport` can invoke `onChange` with visual width, height, offsets, scale and safe-area measurements. Its `keyboard` value indicates keyboard height, and `keyboardInset` measures the covered part of the layout viewport. A browser can resize the layout so the keyboard is showing and the covered portion is zero.

## Use pointer capabilities for enhancements

`createPointerKind()` returns a snapshot from `get()` and a cleanup function from `subscribe(listener)`. The snapshot reports primary `pointer` and `hover`, plus `anyPointer` and `anyHover` for additional inputs. Read the initial snapshot on connect and drop the subscription on disconnect. Keep buttons operable by keyboard and tap regardless of the current pointer.

For a presentation-only difference, CSS media queries can handle the first paint. For input keyboards, use native input hints.

## Match an automatic popup

Import `matchesSheet` from `@samaluk/ui-sdk-rails-stimulus/core` and call it as an application-owned panel opens. It returns true at widths up to 640 CSS pixels with a coarse primary pointer. It returns false on the server. Built-in popups with `presentation: :auto` make the same decision on each open.

In the report workshop, the custom inspector docks at the bottom when `matchesSheet()` is true. Otherwise `position` anchors it to the report button. Its nested Rails Popover uses `presentation: :auto` to show access details. [Input hints](../behaviors/input-hints.md) · [Dialogs and popups](../../primitives/popups.md) · [Upstream Mobile guide](https://ui-sdk.dev/docs/core/mobile)
