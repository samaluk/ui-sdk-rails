# createReorder

Change the order of items in a list or grid by pointer or keyboard.

Use this behavior for a play queue or to let people arrange columns in a report. Keep the committed order as a list of stable keys. Give the behavior a separate draft so pointer movement can show each proposed position while Rails receives only an accepted order.

## Configure a reorderable queue

```ts
import { createChange, createReorder, type PrimitiveContext, type ReorderDraft } from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { order: string[]; moving: ReorderDraft | null }
type Options = { order?: string[] }

export function queueReorder<Slot extends string>(context: PrimitiveContext<Options, State, Slot>) {
  const change = createChange(context)
  return createReorder(context, {
    slot: "track",
    key: "order",
    draft: "moving",
    preview: true,
    set: (order, details) => change("order", order, details),
  })
}
```

Return `reorder.bind(element, part)` from each track slot's bind hook. Forward the initiating press to `reorder.pointerdown(event, key)` and keys to `reorder.keydown(event, key)`. Only forward keys to the regular navigation handler when reorder returns false. Space or Enter picks up and drops the item. Arrows and Home or End move it while it is picked up. Escape cancels the move.

## Render and save the order

Render the initial list in Rails. In the browser, project `reorder.order(state)` into the visual and DOM order so users see the draft and the accessibility tree follows it. Reuse keyed nodes where possible, and dispose subscriptions when the root disconnects. `reorder.moving(state, key)` lets the item show its picked-up state. A separate label or message callback can supply localized announcements.

Use a change callback or a form action to persist the accepted order. Validate that the submitted keys belong to the queue and that the editor can reorder them. Apply a response from Rails as the committed order after a rejected or concurrent update.

[createTreeReorder](create-tree-reorder.md) · [createTransfer](create-transfer.md) · [Upstream createReorder reference](https://ui-sdk.dev/docs/core/behaviors/create-reorder)
