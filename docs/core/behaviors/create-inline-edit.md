# createInlineEdit

Edit a named value in place and keep focus near its editor.

Use this experimental helper in a custom primitive for renaming items in a list. Render the current name and an Edit button in Rails. Keep the editing key and draft interaction in the browser. Persist accepted names through a form or an application request.

## Keep editing state with the primitive

Build the behavior in the primitive's `api`. Its commit callback is synchronous. Return `false` when a draft is invalid and let the application display a clear, accessible error.

```ts
import { createInlineEdit, type PrimitiveContext } from "@samaluk/ui-sdk-rails-stimulus/core"

type Names = { editing: string | null; names: Record<string, string> }

export function nameEditor({ store }: PrimitiveContext<object, Names, string>) {
  return createInlineEdit({ store }, {
    key: "editing",
    value: (id) => store.get().names[id] ?? "",
    commit: (id, text) => {
      const name = text.trim()
      if (name === "") return false
      store.set({ names: { ...store.get().names, [id]: name } })
      return true
    },
  })
}
```

Register an input slot with a label. Its `bind` should return `edit.bindInput(el)` for the native input or textarea. Forward its keydown to `edit.inputKeydown(event)` and call `edit.end("focus-out", event)` on focusout. When wiring the surrounding item, handle its own key presses so keys from the editor never start a second edit. Give the Edit button a clear accessible name and call `edit.start(id)` when pressed.

Enter commits, Escape cancels, and Tab tries to commit. The helper consumes Tab during editing, so a composite such as a grid can move focus to its next item after a successful commit. In a textarea, Shift+Enter remains available for a newline. An asynchronous Rails save needs explicit pending and failure UI, since the callback reports immediate acceptance. [Upstream behavior reference](https://ui-sdk.dev/docs/core/behaviors/create-inline-edit)
