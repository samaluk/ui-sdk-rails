# createTransfer

Move keyed items within and between lists with the pointer or keyboard.

A work board can store all its columns as one `TransferLists` value. Each column key maps to its item keys in display order. An item key must be unique across the board so the browser can find its source list and return focus to it after a move.

## Register the board lists and cards

```ts
import { createChange, createTransfer, type PrimitiveContext, type TransferDraft, type TransferLists } from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { lists: TransferLists; moving: TransferDraft | null }
type Options = { lists?: TransferLists }

export function boardTransfer<Slot extends string>(
  context: PrimitiveContext<Options, State, Slot>,
  canMoveTo: (itemKey: string, listKey: string) => boolean,
) {
  const change = createChange(context)
  const labels: Record<string, string> = { queued: "Queued", working: "In progress", done: "Done" }
  return createTransfer(context, {
    key: "lists",
    draft: "moving",
    order: () => ["queued", "working", "done"],
    accepts: canMoveTo,
    listLabel: (key) => labels[key],
    set: (lists, details) => change("lists", lists, details),
  })
}
```

Return `transfer.bindList(element, listKey)` from list binds and `transfer.bindItem(element, itemKey)` from card binds. Give empty columns a reachable drop surface and an accessible name. Forward card presses and keys to `transfer.pointerdown` and `transfer.keydown`. Space or Enter begins and finishes a keyboard move. Vertical arrows place a card in its list and horizontal arrows move it between eligible lists. Escape cancels. The helper announces transfer steps.

## Accept a move

Render the persisted columns in Rails and project `transfer.lists(state)` during browser interactions. The draft contains all columns, so project one update across the board when a card changes lists. Serve an alternative such as a Move menu by calling `transfer.move(key, list, index)`. Persist accepted moves and enforce the server's own authorization and destination rules. `accepts` filters destinations in the browser.

[createReorder](create-reorder.md) · [Upstream createTransfer reference](https://ui-sdk.dev/docs/core/behaviors/create-transfer)
