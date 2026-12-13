# Compose behaviors

Combine upstream focus and selection in a single Rails-rendered primitive.

For a filter toolbar, focus and selection serve separate purposes. Arrow keys move the keyboard stop among the filters. Pressing a filter toggles whether that filter is active. Rails can render the initial choices, and the core can keep both states in sync as people interact.

## Put the behaviors in one API

```ts
import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createChange,
  createRovingFocus,
  createSelection,
  definePrimitive,
  type ChangeDetails,
} from "@samaluk/ui-sdk-rails-stimulus/core"

type FilterOptions = {
  defaultValue?: string[]
  onValueChange?: (value: string[], details: ChangeDetails<"item-press">) => void
}

const projectFilters = definePrimitive({
  name: "project-filters",
  options: { defaultValue: "value", onValueChange: "callback" },
  state: (options: FilterOptions) => ({
    focused: null as string | null,
    value: options.defaultValue ?? [],
  }),
  api: (context) => {
    const change = createChange(context)
    const roving = createRovingFocus(context, {
      slot: "filter",
      key: "focused",
      orientation: () => "horizontal",
    })
    const selection = createSelection(context, {
      key: "value",
      multiple: () => true,
      order: () => roving.items().map(({ key }) => key),
      set: (value, details) => change("value", value, details),
    })
    return { roving, selection }
  },
  slots: (slot) => ({
    filter: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-pressed": String(state.value.includes(part.key)),
      }),
      press: ({ api, key }, event) => api.selection.toggle(key, { reason: "item-press", event }),
      on: {
        keydown: (event, { api, el }) => {
          if (el) api.roving.keydown(event, el)
        },
      },
      bind: (element, part) => part.api.roving.bind(element, part),
    }),
  }),
})

registerPrimitive("project-filters", projectFilters, { rootPart: false })
```

Register this before Stimulus connects. The `filter` slot has both a focus binding and a press action. The roving helper uses the bound parts in document order. The selection helper changes the primitive's `value` through `createChange`, which gives application code a chance to cancel the resulting `valuechange` event.

## Render the initial state

```html
<div id="project-filters" role="toolbar" aria-label="Project status"
     data-controller="ui" data-ui-primitive-value="project-filters"
     data-ui-options-value='{"defaultValue":["active"]}'>
  <button type="button" data-ui-part="filter" data-ui-props='{"value":"active"}'
          tabindex="0" aria-pressed="true">Active</button>
  <button type="button" data-ui-part="filter" data-ui-props='{"value":"archived"}'
          tabindex="-1" aria-pressed="false">Archived</button>
</div>
```

Give each part a stable value. Use the Rails markup to expose the same pressed states and initial tab stop before JavaScript runs. The focus binding returns a cleanup, so a Turbo Stream can add or remove filters while the toolbar remains connected. Keep persistence in the application. The toolbar's selection is local state unless you wire it to form inputs, requests, or a controlled option.

Test that Tab enters at one button, Left and Right move focus, and Space and Enter toggle the focused filter. Replace a filter through Turbo and verify the arrow order and the single tab stop again. [createRovingFocus](behaviors/create-roving-focus.md) · [createSelection](behaviors/create-selection.md) · [Upstream Compose Behaviors guide](https://ui-sdk.dev/docs/core/compose-behaviors)
