# Build a component

Create a native Rails button and attach a reusable TypeScript behavior with Stimulus.

A mute toggle needs one persistent label, one pressed state and one way to activate it. Use the existing Toggle when it fits. This walkthrough uses the same interaction to show where a custom primitive's Ruby and TypeScript code belongs. [Buttons and choices](../primitives/choice.md)

## Define the browser behavior

Put this in `app/javascript/mute-button.ts`. The core keeps the local state and updates the mounted button when the state changes.

```ts
import { definePrimitive } from "@samaluk/ui-sdk-rails-stimulus/core"

export const muteButton = definePrimitive({
  name: "mute-button",
  options: { defaultMuted: "boolean" },
  state: (options: { defaultMuted?: boolean }) => ({
    muted: options.defaultMuted ?? false,
  }),
  api: ({ store }) => ({
    toggle: () => store.set({ muted: !store.get().muted }),
  }),
  slots: (slot) => ({
    root: slot({
      attrs: ({ muted }) => ({
        type: "button",
        "aria-pressed": String(muted),
      }),
      press: ({ api }) => api.toggle(),
    }),
  }),
})
```

Add the registration alongside your existing Rails Stimulus setup. Run it during application boot so Turbo-inserted buttons can connect as well.

```ts
import { registerPrimitive, registerUI } from "@samaluk/ui-sdk-rails-stimulus"
import { application } from "./controllers/application"
import { muteButton } from "./mute-button"

registerPrimitive("mute-button", muteButton)
registerUI(application)
```

## Render the initial button

Use the same name in `app/components/mute_button_component.rb`. The visible label stays “Mute” in both states. Assistive technology reads the initial pressed state from the Rails response.

```ruby
class MuteButtonComponent < UI::PrimitiveComponent
  primitive :mute_button, as: :button

  private

  def initial_attributes_for(_slot, _props)
    { type: "button", aria: { pressed: option(:default_muted, false) } }
  end
end
```

```erb
<%= render MuteButtonComponent.new(default_muted: false, html: { class: "mute" }) do %>
  Mute
<% end %>
```

The native button takes focus and handles keyboard activation with Space and Enter. Verify both keys and a pointer click, then check that `aria-pressed` and the visible pressed styling agree. This button only changes browser state. Persist a real account setting through a form or an application endpoint.

- [Define a primitive](define-a-primitive.md)
- [Render a primitive](render-a-primitive.md)
- [Style a component](style-a-component.md)
- [Handle changes](handle-changes.md)
