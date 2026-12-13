# Platform

Announce results, respect text direction, and show shortcuts with the user's platform conventions.

These helpers come from `@samaluk/ui-sdk-rails-stimulus/core`. Use them in an application Stimulus controller or a custom primitive.

## Announce a result

The shared live region is useful for a background action whose result would otherwise be silent. This controller announces a successful clipboard write and leaves a visible status for errors.

```ts
import { Controller } from "@hotwired/stimulus"
import { announce, prepareAnnouncements } from "@samaluk/ui-sdk-rails-stimulus/core"

export class CopyController extends Controller {
  static values = { text: String }
  static targets = ["status"]
  declare textValue: string
  declare statusTarget: HTMLElement

  connect() {
    prepareAnnouncements(this.element.ownerDocument)
  }

  async copy() {
    try {
      await navigator.clipboard.writeText(this.textValue)
      if (!this.element.isConnected) return
      this.statusTarget.textContent = "Copied"
      announce("Copied", { doc: this.element.ownerDocument })
    } catch {
      if (!this.element.isConnected) return
      const message = "Copy unavailable. Select and copy the text."
      this.statusTarget.textContent = message
      announce(message, { doc: this.element.ownerDocument })
    }
  }
}
```

Use a named button for `click->copy#copy`, a visible text element for the `status` target, and a selectable copy of the text nearby. Keep the visible status out of its own live region when the same text goes through `announce`. The default polite priority waits for a pause in speech. Reserve `priority: "assertive"` for an urgent update. Prepare the regions in the document that owns the interaction, especially for an iframe.

## Follow reading direction

Render the right `lang` and `dir` attributes from Rails. Read direction from the element at the time of a key press. It can differ from the document direction when the control is inside a localized section.

```ts
import { isRTL } from "@samaluk/ui-sdk-rails-stimulus/core"

function advances(event: KeyboardEvent, element: HTMLElement) {
  return event.key === (isRTL(element) ? "ArrowLeft" : "ArrowRight")
}
```

Use CSS logical properties such as `padding-inline-start` and test an actual right-to-left layout. Built-in roving focus already accounts for direction. [createRovingFocus](../behaviors/create-roving-focus.md)

## Label keyboard shortcuts

Use `mod` for Command on Apple platforms and Control elsewhere. `formatShortcut` produces the label for sighted users. `ariaKeyshortcuts` produces the attribute value. For a page-level shortcut, use `registerShortcut` from `@samaluk/ui-sdk-rails-stimulus` and return or call its stop function when the owner disconnects. For alternatives such as `"mod+alt+m mod+alt+p"`, the formatted hint names the first shortcut and the ARIA attribute lists both. A local `keydown` listener can use `matchesShortcut(event, "mod+alt+m mod+alt+p")` to recognize either binding.

Keep a visible control for the same action. Set the platform-specific label at connection, and avoid claiming a key that belongs to browser or text editing behavior. [Shortcuts](../behaviors/shortcuts.md) · [Upstream Platform guide](https://ui-sdk.dev/docs/core/platform)
