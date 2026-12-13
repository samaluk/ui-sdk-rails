# createRovingFocus

Give a group one Tab stop and move focus between its items with the arrow keys.

Use this behavior for a custom row of issue actions. Render a named toolbar and real buttons in Rails. Give the first enabled action `tabindex="0"` and its peers `tabindex="-1"` in the initial HTML. Give each action a stable `value` so a Turbo morph can keep the same action associated with the primitive state. An ordinary Toolbar already provides this interaction. [Toolbars and menubars](../../primitives/disclosure.md#toolbars-and-menubars)

## Bind the actions

This primitive lets the engine own the tab stop. Register it with the application's Stimulus adapter and render the `root` and `action` parts with matching names.

```ts
import { createRovingFocus, definePrimitive } from "@samaluk/ui-sdk-rails-stimulus/core"
import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"

const issueActions = definePrimitive({
  name: "issue-actions",
  state: () => ({ focused: null as string | null }),
  api: (context) => ({
    roving: createRovingFocus(context, {
      slot: "action",
      key: "focused",
      orientation: () => "horizontal",
      loop: () => true,
    }),
  }),
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "toolbar" }) }),
    action: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      on: { keydown: (event, { api, el }) => api.roving.keydown(event, el!) },
      bind: (element, part) => part.api.roving.bind(element, part),
    }),
  }),
})

registerPrimitive("issue-actions", issueActions)
```

## Choose where focus lands

- Left and Right move through a horizontal toolbar in its reading direction. Use `"vertical"` for Up and Down or `"both"` for all four. Home and End go to the ends of the group. Tab leaves the group.
- By default the last focused action holds the stop. Use `preferred` with `remember: false` when the selected item should hold it outside the group. Keep the Rails-rendered tab stop aligned with that rule.
- Use `focusable` to omit an action that cannot be reached. The `disabled` callback lets disabled actions remain reachable and prefers an enabled action for the initial Tab stop. Use `aria-disabled` and prevent activation if a disabled action should still be reachable.
- Return the cleanup from `bind` so parts removed by Turbo leave the group. Focus and selection belong in separate state fields if moving focus should leave the current selection intact.

[Custom primitives](../../usage.md#custom-primitives) · [Upstream behavior guide](https://ui-sdk.dev/docs/core/behaviors/create-roving-focus)
