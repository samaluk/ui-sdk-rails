# createSelection

Track selected keys in a collection and support single selection, toggling, and ranges.

Use this behavior for a custom attachment picker or a row-selection toolbar. For an ordinary list of options, start with the Listbox ViewComponent. Its focus and selection behavior already work together. [Lists and search](../../primitives/lists.md#listbox)

## Set up selection

The selection is a `string[]` in primitive state. Give each selectable part a stable key from Rails, such as an attachment ID. Supply `order` in the order users see the items. Shift selection and Select All use that order even if it differs from record order in the database.

This helper can be called in a primitive's `api(context)`. The application supplies the current row order and a predicate for rows it allows users to select.

```ts
import { createChange, createSelection, type PrimitiveContext } from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { value: string[] }
type Options = { value?: string[] }

export function attachmentSelection<Slot extends string>(
  context: PrimitiveContext<Options, State, Slot>,
  visibleKeys: () => readonly string[],
  selectable: (key: string) => boolean,
) {
  const change = createChange(context)
  return createSelection(context, {
    key: "value",
    order: visibleKeys,
    selectable,
    multiple: () => true,
    set: (value, details) => change("value", value, details),
  })
}
```

Declare `value` and `onValueChange` in the primitive's options schema if callers can control or observe selection. Use `choose` for plain presses, `toggle` for Space or modified presses, and `extend` for Shift selection. Pass the original event and an application reason to each method. `toggleAll` applies in multiple mode. A replacement selection supplied by the application resets the current range anchor.

## Keep focus and selection in sync

Return selection attributes from the slot definition, and render the same initial selection in ViewComponent. Use `aria-selected` for an option or row that supports it. Compose roving focus if arrows should move independently of selection. Register the behavior once per primitive so its subscription is removed when Stimulus disposes the instance. [createRovingFocus](create-roving-focus.md)

Validate submitted keys and permissions in Rails. The browser predicate controls what a user can choose in the current UI.

[Upstream createSelection reference](https://ui-sdk.dev/docs/core/behaviors/create-selection)
