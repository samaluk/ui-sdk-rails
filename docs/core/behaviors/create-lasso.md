# createLasso

Select items by dragging a rectangle over a surface.

Use lasso selection to add a pointer shortcut to a file board or seat map. Keep ordinary controls for selecting individual items and a keyboard path for selecting several. The rectangle belongs to the current interaction and the selected IDs belong to the primitive's value.

## Draw a selection rectangle

Keep the draft initially `null`. Pass the slot name for selectable items and a change handler for the committed selection. A lasso measures the bound item boxes when the gesture starts and commits once on release. Starting with Shift adds to the current selection. Escape discards the draft.

```ts
import { createChange, createLasso, type LassoDraft, type PrimitiveContext } from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { value: string[]; rectangle: LassoDraft | null }
type Options = { value?: string[] }

export function fileLasso<Slot extends string>(context: PrimitiveContext<Options, State, Slot>) {
  const change = createChange(context)
  return createLasso(context, {
    slot: "file",
    draft: "rectangle",
    selected: () => context.store.get().value,
    set: (keys, details) => change("value", keys, details),
  })
}
```

In the surface slot, call `lasso.pointerdown(event, element)` only when the initial press lands on the empty surface. Render the rectangle as an `aria-hidden="true"` part in that surface with `position: relative` on its parent. Use `lasso.style(state)` in the rectangle's live attributes and set its appearance in CSS. `lasso.touches(state, key)` can add a visual cue to items touched by the draft.

## Connect the Rails markup

Render each item with a stable key and its actual selection state. Use the item’s native button or checkbox for click and keyboard selection. Give the rectangle a hidden initial style matching `lasso.style`. The helper handles its pointer cleanup through primitive destruction. Keep the selectable item layout stable during a gesture because its hit boxes come from the start of that gesture. A committed selection announces the item count, and `message` can replace the default English text.

[createSelection](create-selection.md) · [Upstream createLasso reference](https://ui-sdk.dev/docs/core/behaviors/create-lasso)
