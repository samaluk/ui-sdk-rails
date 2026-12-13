# createPopup

Compose a custom dialog with presence, dismissal and focus managed by the core.

Start with a Rails Dialog or Popover when its parts fit your design. The lower-level helper is for a primitive whose state or part set belongs to your application. It holds `open` separately from `mounted`, so the panel can stay in the DOM during its exit animation. The preset selects the popup interaction pattern. [Dialogs and popups](../../primitives/popups.md)

## Define a custom dialog

This help dialog has a single trigger. Its application-owned preset uses the dialog interaction pattern with modal focus management. The trigger slot explicitly handles the press and exposes the relationship to the dialog.

```ts
import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createPopup,
  definePrimitive,
  popupClose,
  popupContent,
  popupState,
  popupTitle,
  type ChangeDetails,
} from "@samaluk/ui-sdk-rails-stimulus/core"

type Options = {
  defaultOpen?: boolean
  onOpenChange?: (open: boolean, details: ChangeDetails<string>) => void
}

const helpDialog = definePrimitive({
  name: "help-dialog",
  options: { defaultOpen: "boolean", onOpenChange: "callback" },
  state: (options: Options) => popupState(options),
  api: (context) =>
    createPopup(context, {
      preset: { behavior: "dialog", role: "dialog", modal: true },
    }),
  slots: (slot) => ({
    trigger: slot({
      attrs: (state, { id }) => ({
        type: "button",
        "aria-haspopup": "dialog",
        "aria-expanded": String(state.open),
        "aria-controls": state.open ? `${id}-content` : undefined,
      }),
      press: ({ api }, event) => api.setOpen(true, { reason: "trigger-press", event }),
    }),
    content: popupContent(slot),
    title: popupTitle(slot),
    close: popupClose(slot),
  }),
})

registerPrimitive("help-dialog", helpDialog, { rootPart: false, presence: "hidden" })
```

Register the definition during application startup before Stimulus attaches it. Rails can render the parts with a ViewComponent or ordinary markup.

```html
<div id="account-help" data-controller="ui" data-ui-primitive-value="help-dialog">
  <button type="button" data-ui-part="trigger" aria-haspopup="dialog" aria-expanded="false">
    Account help
  </button>
  <div id="account-help-content" data-ui-part="content" role="dialog"
       aria-modal="true" aria-labelledby="account-help-title" hidden>
    <h2 id="account-help-title" data-ui-part="title">Account help</h2>
    <p>Use your work email to sign in.</p>
    <button type="button" data-ui-part="close">Done</button>
  </div>
</div>
```

For this single-trigger dialog, core returns focus to the trigger when you dismiss with Escape or Done. The adapter binds and disposes the parts, including when Turbo replaces the owner. Declare options and callbacks in the primitive schema if you need the adapter to accept or expose them. The `onOpenChange` callback above becomes a cancelable `openchange` DOM event.

## Packaged API

`matchesSheet()` from `@samaluk/ui-sdk-rails-stimulus/core` reports the choice a built-in automatic popup would make now. Read it at open time if a custom layer needs to follow that choice. [Mobile presentation](../utilities/mobile.md#match-an-automatic-popup)

The Rails `/core` entry point exports `createPopup`, `popupState`, the popup part builders, and `PopupPreset`. Upstream examples also import ready-made presets from UI SDK component subpaths. In Rails, use the built-in Popover, Dialog, Tooltip, and Hover Card widgets to get those complete presets. The custom preset above supplies the dialog interaction pattern, and your styles determine its placement. [Upstream createPopup guide](https://ui-sdk.dev/docs/core/behaviors/create-popup)
