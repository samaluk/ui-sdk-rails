# createFocusRecovery

Move focus to a surviving control when an item that held focus leaves the page.

Use recovery on a notification list whose dismiss actions remove rows through Turbo Streams. Bind the rows that can go away and choose a fallback the user can understand. The next dismiss button, the previous button when deleting the final row, or a stable list heading for an empty list are suitable targets.

## Register each removable row

Give rows stable keys and preserve the Rails-rendered list heading when streaming updates. Render that heading with `tabindex="-1"` so a keyboard user can receive programmatic focus there without adding another Tab stop.

```ts
import { createFocusRecovery } from "@samaluk/ui-sdk-rails-stimulus/core"

export function observeNotifications(heading: HTMLElement, rows: () => readonly HTMLElement[]) {
  return createFocusRecovery<{ position: number }>({
    fallback: ({ props }) => {
      const remaining = rows()
      const neighbor = remaining[props.position] ?? remaining[props.position - 1]
      return neighbor?.querySelector<HTMLElement>("button:not(:disabled)") ?? heading
    },
  })
}
```

Create the recovery object once in the custom primitive's `api`. Supply a live list of the currently rendered rows. Give each row a numeric `position` prop that Rails keeps current across updates. In the row slot use `bind: (element, part) => part.api.recovery.bind(element, part)`. Returning that cleanup both detaches the listeners and triggers recovery when the focused row unbinds.

## Choose a fallback

Recovery tracks focus anywhere inside the row, including a child button. For nested tracked parts, the innermost tracked part owns focus. The fallback runs in a microtask so it can resolve the current markup after removal. It leaves focus alone if another connected control has already taken it. Keep the fallback inside the current view. A complete Turbo Drive visit has its own focus behavior.

Use a durable key to find a replacement for the same item after a client-side move. [keepFocus](keep-focus.md) · [Turbo lifecycle](../../usage.md#turbo-lifecycle) · [Upstream behavior guide](https://ui-sdk.dev/docs/core/behaviors/create-focus-recovery)
