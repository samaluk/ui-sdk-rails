# Handle changes

Send change requests through core so callbacks, cancellation and controlled state agree.

The Mute walkthrough toggles local state directly with `store.set`. Use `createChange` when the application needs to own the value or reject a user request. Define the controlled option and callback in the schema and sync accepted options into state.

## Define the change contract

Replace the Mute walkthrough's TypeScript definition with this version. The Ruby component should render `option(:muted, option(:default_muted, false))` as its initial ARIA state, so the first response honors either mode.

```ts
import { createChange, definePrimitive, type ChangeDetails } from "@samaluk/ui-sdk-rails-stimulus/core"

type MuteOptions = {
  muted?: boolean
  defaultMuted?: boolean
  onMutedChange?: (muted: boolean, details: ChangeDetails) => void
}

export const muteButton = definePrimitive({
  name: "mute-button",
  options: {
    muted: "boolean",
    defaultMuted: "boolean",
    onMutedChange: "callback",
  },
  state: ({ muted, defaultMuted }: MuteOptions) => ({
    muted: muted ?? defaultMuted ?? false,
  }),
  controlled: ["muted"],
  sync: ({ muted }) => (muted === undefined ? {} : { muted }),
  api: (context) => {
    const change = createChange(context)
    return {
      toggle(event?: Event) {
        return change("muted", !context.store.get().muted, { reason: "press", event })
      },
    }
  },
  slots: (slot) => ({
    root: slot({
      attrs: ({ muted }) => ({
        type: "button",
        "aria-pressed": String(muted),
      }),
      press: ({ api }, event) => api.toggle(event),
    }),
  }),
})
```

When only `default_muted:` is present, the instance owns the value. When Rails renders `muted:`, the application owns it and must supply the accepted value. Choose one mode per mounted instance. Both modes emit a request through `mutedchange`.

## Accept or cancel a request

This function binds application policy to a controlled button. Call it from a Stimulus controller scoped to your application view and call the returned cleanup when that scope disconnects.

```ts
import { updateOptions } from "@samaluk/ui-sdk-rails-stimulus"

function bindMutePolicy(button: HTMLButtonElement, allowMute: () => boolean) {
  const lifecycle = new AbortController()
  button.addEventListener("mutedchange", (event) => {
    if (event.target !== button || !(event instanceof CustomEvent)) return

    const { value } = event.detail
    if (value && !allowMute()) {
      event.preventDefault()
      return
    }
    updateOptions(button, { muted: value })
  }, { signal: lifecycle.signal })

  return () => lifecycle.abort()
}
```

The event's detail includes the requested value and the reason and source reported by core. Call `preventDefault()` during dispatch on a cancelable event. When an application needs Rails to approve an asynchronous change, leave the current controlled value rendered and update it after success. Keep authorization and persistence in Rails.

## Separate continuous changes from commits

Keep immediate keyboard or pointer feedback local. Where the component exposes a commit event, use the commit to trigger an expensive action, such as saving a slider value. A commit reports the end of an interaction and carries no cancellation hook. Custom primitives can define a commit schema and key, then use `createCommit` from the same core entry point. Use `dispatch` for non-state events that carry a reason and can be canceled.

[State and events in Rails](../guides/state-and-events.md) · [Testing and observation](testing-and-observation.md)
