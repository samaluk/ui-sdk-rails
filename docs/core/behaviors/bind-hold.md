# bindHold

Run an action after a deliberate press on a native button and release its listeners when the button leaves the page.

Bind a button directly from Stimulus or return the binding from a primitive's slot. A short press still clicks. A successful long press calls `onHold` and suppresses the release click.

## Bind an element

```ts
import { Controller } from "@hotwired/stimulus"
import { bindHold } from "@samaluk/ui-sdk-rails-stimulus/core"

export default class extends Controller<HTMLButtonElement> {
  private unbind?: () => void

  connect() {
    this.unbind = bindHold(this.element, {
      delay: 700,
      disabled: () => this.element.disabled,
      onHold: () => {
        this.dispatch("repeat-requested")
      },
    })
  }

  disconnect() {
    this.unbind?.()
    this.unbind = undefined
  }
}
```

The example assumes a `hold` controller registered on a `type="button"` control. Handle `hold:repeat-requested` where the application performs the action. In a custom primitive, return the same cleanup from the slot's `bind` function so Turbo removals and reconnections are handled by the adapter.

## Press feedback

Describe the gesture in visible help text and connect it with `aria-describedby`. Space and Enter are the default keys. The binding sets `data-holding` during the press, `data-held` once held and `--hold-delay` for visual progress. Escape, focus loss and pointer movement beyond the configured tolerance can cancel an unfinished press. Read `held` and `canceled` in `onEnd` when the UI needs to distinguish outcomes.

For a repeating stepper, use `bindRepeat` or pass `repeat` to `bindHold`. Give important actions an ordinary activation path as well, such as a confirmation dialog. [Upstream bindHold guide](https://ui-sdk.dev/docs/core/behaviors/bind-hold)
