# keepFocus

Return focus to the same action when nearby rendering moves or recreates its element.

Use this after a keyboard command that reorders a list of project tasks in the browser. Appending a focused row elsewhere in the same list can drop focus. Keep the row's stable Rails ID so the locator can find its move button in newly rendered markup.

## Restore the focused action after a move

Call the helper just after an in-place update. Use a function that reads the current DOM each time so it can return a newly rendered element.

```ts
import { keepFocus } from "@samaluk/ui-sdk-rails-stimulus/core"

export function moveTaskToEnd(list: HTMLElement, row: HTMLElement) {
  const move = row.querySelector<HTMLButtonElement>("[data-move-task]")
  const hadFocus = move === list.ownerDocument.activeElement
  const rowId = CSS.escape(row.id)

  list.append(row)

  if (hadFocus) {
    keepFocus(() =>
      list.isConnected
        ? (list.querySelector<HTMLButtonElement>(`#${rowId} [data-move-task]`) ?? undefined)
        : undefined,
    )
  }
}
```

The helper tries once in a microtask and once in a following task. It can restore focus that fell to the document body, a disconnected element, a disabled or inert control, or an ancestor of the target. It keeps focus on another usable control if the user or a dialog moved it. The helper schedules its own attempts and returns no disposer. Limit the lookup to the component that still owns the action so a disconnected list cannot reclaim focus.

For a Turbo Stream that arrives after a network request, call the helper when the application applies the DOM change. If a row is gone for good, choose a surviving control with focus recovery. [createFocusRecovery](create-focus-recovery.md) · [Turbo lifecycle](../../usage.md#turbo-lifecycle) · [Upstream behavior guide](https://ui-sdk.dev/docs/core/behaviors/keep-focus)
