# createListbox

Move a highlight through enabled options and filter the options as a user types.

Use the helper when a custom primitive has its own presentation or selection model. For a Rails delivery frequency picker, start with the packaged Listbox. Use the behavior directly when, for example, a search field controls a custom list of shortcuts that execute actions on Enter. [Listbox and Command components](../../primitives/lists.md)

## Connect the options

Create the helper once in your primitive's `api`. Keep the highlighted key separate from the selected value. The behavior manages the highlight and matching. Your primitive decides what pressing Enter or clicking an option does.

```ts
import { createListbox, type PrimitiveContext } from "@samaluk/ui-sdk-rails-stimulus/core"

type FilterState = { query: string; highlighted: string | null }

export function shortcutList(context: PrimitiveContext<object, FilterState, string>) {
  return createListbox(context, {
    key: "highlighted",
    focus: "virtual",
    query: () => context.store.get().query,
    loop: () => false,
  })
}
```

- Give the Rails list `role="listbox"` and an accessible name. Give each option `role="option"` and a stable key derived from its ID or value.
- Return `listbox.bind(el, part)` from each option slot's `bind`. Call `listbox.attrs(state, part)` from its attribute projection and supply `aria-selected` from your selection state.
- Use `listbox.shows(part)` to decide whether an authored option matches. When passing an `items` data source, render the filtered `listbox.items()` instead.
- For virtual focus, put `listbox.activeId(state)` on the focused control as `aria-activedescendant`. Call `listbox.keydown(event)` for navigation. Keep the highlighted option mounted so the ID points to a real element.

Real focus is the default. In that mode, focus moves to the highlighted option, and the helper handles Home, End and typeahead. For collections that a Turbo update replaces, use stable IDs and let each removed slot's cleanup unregister its old element. [Upstream behavior reference](https://ui-sdk.dev/docs/core/behaviors/create-listbox)
