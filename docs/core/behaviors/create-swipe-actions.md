# createSwipeActions

Reveal a row's contextual actions with a sideways gesture or arrow keys.

Use this helper to reveal actions such as Archive or Mark as read under an inbox row. Each row needs a stable key, movable content and a container for the actions on each supported side. `start` and `end` follow the document's reading direction.

## Compose a row

```ts
import {
  createSwipeActions,
  type PrimitiveContext,
  type SwipeDraft,
  type SwipeOpen,
} from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { open: SwipeOpen | null; swiping: SwipeDraft | null }

function api(context: PrimitiveContext<object, State, string>) {
  return {
    swipe: createSwipeActions(context, {
      key: "open",
      draft: "swiping",
    }),
  }
}
```

Initialize both fields to `null` and add `swiping` to the primitive's live keys. Bind the row with `swipe.bindRow(el, key)` and each action container with `swipe.bindActions(el, key, side)`. Return the cleanup functions from the slots' bind hooks. A row uses `touch-action: pan-y` to retain vertical scrolling and clips its content while swiping. Apply `swipe.contentAttrs(state, key)` and translate the content with `translateX(var(--swipe-x, 0px))`. Use `swipe.actionsAttrs(state, key, side)` to reflect action visibility.

## Reveal and activate

Forward row presses and keys to `swipe.pointerdown(event, key, el)` and `swipe.keydown(event, key)`. Make the row focusable and use native buttons for the actions. Left or Right reveals the available actions, and Escape closes them and returns focus to the row. Provide another discoverable way to reveal the same buttons, such as an “Actions” control that calls `swipe.show(key, "end", { focus: true })`.

The open row is transient state. Submit the action through your normal Rails button or form and let the Turbo response replace or remove the affected row. [Upstream createSwipeActions guide](https://ui-sdk.dev/docs/core/behaviors/create-swipe-actions)
