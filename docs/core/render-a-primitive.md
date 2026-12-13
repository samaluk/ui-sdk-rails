# Render a primitive

Bind a custom core definition to semantic Rails markup and preserve its initial state before JavaScript.

A core definition and the Rails view meet through a name and a set of parts. Register the definition during Stimulus setup, then render matching parts in ViewComponent or ordinary HTML. [Build a component](build-a-component.md)

## Choose an adapter entry point

Use `registerUI` from `@samaluk/ui-sdk-rails-stimulus` when your app uses the standard component catalog. That entry point also exports `registerPrimitive` for your custom definitions. For an app with its own catalog, use the smaller adapter entry point.

```ts
import { registerAdapter, registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus/adapter"
import { application } from "./controllers/application"
import { muteButton } from "./mute-button"

registerPrimitive("mute-button", muteButton)
registerAdapter(application)
```

The name registered on the browser side must match the Ruby class's `primitive :mute_button` declaration or the HTML's `data-ui-primitive-value="mute-button"`. The `as: :button` Ruby option puts the root part on the native button. Use a semantic wrapper and explicit `rootPart: false` in the adapter configuration when the wrapper is only a Stimulus owner.

## Render HTML directly

The Mute button's direct HTML form uses camelCase in the JSON options. It includes the default pressed state before connection.

```html
<button id="meeting-mute"
        type="button"
        class="mute"
        aria-pressed="false"
        data-controller="ui"
        data-ui-primitive-value="mute-button"
        data-ui-part="root"
        data-ui-options-value='{"defaultMuted":false}'>
  Mute
</button>
```

In ViewComponent, pass options as snake_case Ruby keywords and supply `id:` for components that application code or Turbo needs to target. Name subparts with `render_part(:name, …)` or the corresponding `with_name` slot. Forward HTML attributes through `html:` and keep semantic part props in their own keywords.

## Bind a custom part

Use a Ruby part declaration to render the element and match the slot in the core definition. Use the definition's `bind` hook for work tied to an individual element. When adapting an existing definition, the registration's `bindPart(element, part)` runs after core binds the part. Return a cleanup function to release resources when that part hides, moves or disconnects. Use the adapter registration's `mount(context, instance)` when a DOM projection needs to observe multiple parts together. A mounting hook can return a disposer.

The existing Employee Picker mounts Combobox under its own name, retains the standard projection through `comboboxConfiguration`, and adds a live selection summary as a feature. It provides working ERB, TypeScript and Ruby source. [Employee Picker](../primitives/lists.md#employee-picker)

## Render for the first response

Render a usable name, native tag, initial ARIA state and visibility in Rails. Keep the browser definition's initial state in agreement with those attributes. Let the adapter bind the current parts and release them during replacement or before Turbo caches the page. Core's `partState` can read a connected part from application code. Read it after connection and unsubscribe when the application stops using it.

[Server rendering](../guides/server-rendering.md) · [Turbo](../guides/turbo.md)
