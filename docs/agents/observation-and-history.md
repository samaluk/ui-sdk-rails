# Observe and undo browser changes

Follow accepted changes and offer undo for local edits within one Rails interface.

## Observe an editor

Import `observe` from the adapter and start observing before the relevant components connect. The callback receives the component ref, changed key, previous and new values, reason, and source. Look for `source === "agent"` to distinguish assistant-driven changes. Default observation reports a committed interaction such as a slider drag once. Set `live: true` to receive the intermediate changes instead.

```ts
import { observe } from "@samaluk/ui-sdk-rails-stimulus"

const stop = observe(updateEditorActivity, {
  within: () => document.getElementById("draft-editor"),
})

// Call stop() when the owning controller or page scope ends.
```

Here `updateEditorActivity` is your application callback. A `within` function can find the current editor after a Turbo replacement. For an observation tied to a single controller instance, pass its element and call the returned cleanup in `disconnect`. `createAgent` also exposes `subscribe`, which follows the bridge's visibility rules. Every subscription returns a cleanup function. [Turbo lifecycle](../guides/turbo.md)

## Undo draft changes

`createHistory` is experimental. Pass the original object returned by `createAgent` and scope its history to the draft editor. History records `value`, `checked`, and `pressed` by default. `entries()` and `position()` can drive a history UI. `seek(position)` moves to a position in the recorded changes, and `undoSource("agent")` selectively reverts assistant changes. Both return the changes they could not restore. Keep the history agent policy capable of restoring the relevant keys and check the returned failures before displaying a successful undo.

```ts
import { createHistory } from "@samaluk/ui-sdk-rails-stimulus"

const history = createHistory(assistant, { within: editor })
const failed = await history.undoSource("agent")
// Show any failures alongside the current draft state.
// Call history.destroy() when the editor disconnects.
```

Here `assistant` is a bridge created with `createAgent` and `editor` is the editor's element. History is kept in browser memory. Restoration can fail when the component left the page, its value was redacted, or a policy refused the change. Use a separate Rails operation with record-level authorization for undoing a persisted edit. [State and events](../guides/state-and-events.md)
