# Keyboard shortcuts

Register an application action in the same keyboard shortcut registry that UI SDK uses for overlays and controls.

A project page can let users open its search panel with a keyboard shortcut and a visible button. Reuse the existing button action so both routes open the same panel and use the same focus rules. Display the platform's key label and expose the binding through `aria-keyshortcuts`.

## Register a shortcut with Stimulus

Set `data-controller="project-shortcut"` on the button and place a child with `data-shortcut-hint` and `aria-hidden="true"` inside it. Retain the visible button label so the shortcut remains discoverable and the action remains available to pointer and touch users.

```ts
import { Controller } from "@hotwired/stimulus"
import { ariaKeyshortcuts, formatShortcut, registerShortcut } from "@samaluk/ui-sdk-rails-stimulus"

export default class extends Controller<HTMLButtonElement> {
  private unregister?: () => void

  connect() {
    const keys = "mod+k mod+/"
    const hint = this.element.querySelector<HTMLElement>("[data-shortcut-hint]")
    if (hint) hint.textContent = formatShortcut(keys)
    this.element.setAttribute("aria-keyshortcuts", ariaKeyshortcuts(keys))
    this.unregister = registerShortcut(keys, () => this.element.click(), {
      when: () => !this.element.disabled,
      description: "Search projects",
      allowInInput: false,
    })
  }

  disconnect() {
    this.unregister?.()
  }
}
```

The registry resolves `mod` to Command on Apple platforms and Control elsewhere. Separate alternative shortcuts with a space. Either combination runs the same handler. A function can return the current key string when bindings change. `formatShortcut(keys)` shows the first alternative and `ariaKeyshortcuts(keys)` lists them all.

The default `allowInInput: "modifier"` checks the alternative that was pressed. The example sets `false` so both shortcuts stay with the field while editing. Give page-wide shortcuts a modifier. If a single character triggers an action, limit it to the focused control or let users turn it off or remap it. Set `repeat: true` only for an action that should run as the user holds the keys.

## Place a shortcut in the right layer

Page shortcuts pause while a modal is active. For a shortcut inside a modal, pass a descendant of its content as the `layer` option. Use a named `scope` for a feature that's enabled only while a mode is active, and toggle it with `shortcuts.setScope(name, active)`. Unregister each binding when its Stimulus owner disconnects so a Turbo replacement cannot leave a second handler behind.

Use `shortcuts.list()` to build a keyboard help panel from the registered descriptions and platform labels. Keep the panel itself accessible through a visible control. [Core services](../../primitives/platform.md#core-services) · [Upstream behavior guide](https://ui-sdk.dev/docs/core/behaviors/shortcuts)
