# createTypeahead

Find the next item whose label begins with the characters a user types.

Use typeahead when focus is already in a custom, non-editable collection such as a list of navigation actions. Menus, listboxes, and trees already handle their own typeahead. An editable search field should let users enter and edit its query normally. [Menu and Select](../../primitives/menus.md) · [Listbox and Combobox](../../primitives/lists.md)

## Connect typed characters to focus

Create one search function per connected collection. Pass the current items in DOM order and exclude unavailable items according to the collection's focus rules. This helper takes the application's existing item enumerator so it sees items replaced by a Turbo Stream on the next key press.

```ts
import { createTypeahead, isComposing, isTypeaheadKey, labelOf } from "@samaluk/ui-sdk-rails-stimulus/core"

export function installTypeahead(root: HTMLElement, items: () => HTMLElement[]) {
  const search = createTypeahead(700)
  const onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || isComposing(event) || !isTypeaheadKey(event)) return
    const options = items()
    const current = options.indexOf(root.ownerDocument.activeElement as HTMLElement)
    if (current === -1 || (event.key === " " && !search.active())) return

    const match = search(event.key, options.map(labelOf), current)
    if (event.key === " " || match !== -1) event.preventDefault()
    if (match !== -1) options[match]?.focus()
  }
  root.addEventListener("keydown", onKeydown)
  return () => {
    root.removeEventListener("keydown", onKeydown)
    search.reset()
  }
}
```

Return this cleanup from the adapter's `mount` callback or call it from Stimulus `disconnect()`. If an existing roving binding handles focus on these same elements, it can update its Tab stop when focus lands. A collection that retains focus on its container should update its active option and `aria-activedescendant` instead of focusing the matched item.

## How matching works

The query expires after 500 ms by default. Repeating a letter cycles through matching items unless the repeated sequence itself matches a label. Matching folds case and accents. `labelOf` reads rendered text, omits hidden descendants such as shortcut hints, and falls back to `aria-label` when there is no text. Supply your own labels when items use another naming convention. Keep Space available for activation until a query is in progress.

[Upstream behavior guide](https://ui-sdk.dev/docs/core/behaviors/create-typeahead)
