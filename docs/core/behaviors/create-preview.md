# createPreview

Try an option in place and commit it only when the user chooses it.

A font chooser can show the focused or dragged-over option on a sample while leaving the font saved with the record alone. Keep the committed key and the preview in separate fields. The sample displays `preview ?? value`.

## Set up the chooser

```ts
import {
  createChange,
  createPreview,
  type PrimitiveContext,
} from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { value: string; preview: string | null }

function api(context: PrimitiveContext<object, State, string>) {
  const change = createChange(context)
  return {
    preview: createPreview(context, {
      key: "preview",
      slot: "font",
      value: () => context.store.get().value,
      choose: (font, details) => change("value", font, details),
    }),
  }
}
```

Use the option's stable key to call `preview.show(key)` when the user starts trying an option. Forward pointer presses to `preview.pointerdown(event, key, surface)`, where the surface contains the options. For keyboard behavior, give `preview.keydown(event, key)` the first opportunity to handle Enter, Space and Escape. Compose roving focus for arrow navigation and call `preview.show` with the next focused key. Call `preview.clear()` when focus leaves the chooser if the application should restore the committed appearance. [Roving focus](create-roving-focus.md)

## Keep one committed choice

Set checked or selected attributes from the committed key and give any visual preview its own styling. Rails should render the chosen option and sample from the persisted value. Put the committed value in the form field, even while the sample shows a different choice. [Upstream createPreview guide](https://ui-sdk.dev/docs/core/behaviors/create-preview)
