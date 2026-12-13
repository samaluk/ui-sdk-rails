# createTreeReorder

Move and nest rows of an outline, keeping descendants with the row that moves.

Use this behavior to edit a page outline or a sidebar folder hierarchy. The committed state is a flat sequence of rows in reading order. Every row has a stable key and a depth starting at zero. The children of a row are the deeper rows immediately following it, up to the next row at the same depth or shallower.

## Bind an editable outline

```ts
import { createChange, createTreeReorder, type PrimitiveContext, type TreeReorderDraft, type TreeReorderRow } from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { rows: TreeReorderRow[]; moving: TreeReorderDraft | null }
type Options = { rows?: TreeReorderRow[] }

export function outlineReorder<Slot extends string>(context: PrimitiveContext<Options, State, Slot>) {
  const change = createChange(context)
  return createTreeReorder(context, {
    key: "rows",
    draft: "moving",
    maxDepth: () => 3,
    set: (rows, details) => change("rows", rows, details),
  })
}
```

Return `tree.bind(element, key)` from each row slot. Pass presses and keys to `tree.pointerdown(event, key)` and `tree.keydown(event, key)`. While a row is picked up, up and down change position and the horizontal arrows change the nesting level. Space or Enter picks up or drops the row, and Escape cancels. `indent` can match the pixel width of a nesting level in your CSS.

## Render the draft and enforce parent rules

Render initial rows from Rails, with depths and labels available before JavaScript connects. When the app renders a draft client-side, use `tree.rows(state)` and update each row's indentation and any semantic level metadata together. Use separate focus management for browsing the outline before a row is picked up. The Tree primitive supplies browsing behavior. [Tree](../../primitives/collections.md#tree)

Provide every movable descendant when constructing the helper's row model. If some children are hidden or loaded on demand, preserve their parent affiliations when saving. The helper computes a place for the rows it receives, and Rails validates ownership, valid parents, and permitted depth before persisting changes.

[createReorder](create-reorder.md) · [Upstream createTreeReorder reference](https://ui-sdk.dev/docs/core/behaviors/create-tree-reorder)
