# spatialMove

Move focus toward the nearest item on screen when the layout can wrap or vary by viewport.

A dashboard can arrange project actions in cards that wrap at different widths. Give the collection one Tab stop and let arrow keys follow the positions the browser actually renders. Rails still supplies DOM order, labels, and a first enabled tab stop. Use a visible focus indicator on each action.

## Add spatial movement to a roving group

Use this as the `api` method of a primitive whose state has a `focused: string | null` field and whose focusable parts use the `card` slot. Wire each slot with the same `tabIndex`, `keydown`, and `bind` calls as a standard roving group. [createRovingFocus](create-roving-focus.md#bind-the-actions)

```ts
import { createRovingFocus, spatialMove, type PrimitiveContext } from "@samaluk/ui-sdk-rails-stimulus/core"

function api(context: PrimitiveContext<{}, { focused: string | null }, "card">) {
  return {
    roving: createRovingFocus(context, {
      key: "focused",
      slot: "card",
      move: spatialMove(),
    }),
  }
}
```

Arrow directions are physical even in an RTL layout. Home and End follow document order. The browser can handle the press when no candidate lies in the direction. Alt, Ctrl, and Meta combinations are left available for other actions. Keep DOM order meaningful so sequential reading and Tab navigation agree with the layout.

## Provide positions

By default `spatialMove()` reads each item's bounding box on the key press. Provide `rect: (element, key) => rect` when the layout keeps its own coordinates. Use the same coordinate space for every item. The helper measures the distance between centers and favors candidates inside a 45-degree cone. `nearestInDirection(from, candidates, direction)` runs the same search on plain boxes and returns a candidate key or `undefined`.

The primitive's roving binding owns its registered elements and removes them on disconnect. Keep hidden items out of the focusable candidate set. Spatial positioning helpers are experimental in the pinned core.

[Upstream behavior guide](https://ui-sdk.dev/docs/core/behaviors/spatial-move)
