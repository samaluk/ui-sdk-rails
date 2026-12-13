# Customize a behavior

Keep the built-in behavior and add the rendering a Rails application needs.

Start with a built-in part, option, or cancelable event when it covers the interaction. Add a feature when your markup needs a new named part whose content follows core state. The employee picker uses an application-specific name with the upstream Combobox and keeps the Rails catalog's list, popup, and form wiring. [List primitives](../primitives/lists.md#employee-picker)

## Register an application-specific part

Define a `Feature` that binds an output to the Combobox's public `getValue()` method. The summary subscribes to the store and releases the subscription when the part leaves. Restore the initial server text when this binding is disposed so a Turbo cache snapshot starts from the markup Rails authored.

```ts
import { comboboxConfiguration, registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import { combobox, type ComboboxApi, type Feature } from "@samaluk/ui-sdk-rails-stimulus/core"

const selectionSummary: Feature<ComboboxApi> = {
  slots: {
    "selection-summary": {
      props: { singular: "string", plural: "string" },
      bind(element, { api, props, store }) {
        const initialText = element.textContent
        const sync = () => {
          const value = api.getValue()
          const count = Array.isArray(value) ? value.length : value == null ? 0 : 1
          const noun = count === 1 ? (props.singular ?? "employee") : (props.plural ?? "employees")
          const message = `${count} ${noun} selected`
          if (element.textContent !== message) element.textContent = message
        }
        sync()
        const unsubscribe = store.subscribe(sync)
        return () => {
          unsubscribe()
          element.textContent = initialText
        }
      },
    },
  },
}

registerPrimitive("employee-picker", combobox, {
  ...comboboxConfiguration,
  features: [...(comboboxConfiguration.features ?? []), selectionSummary],
})
```

Keep `comboboxConfiguration` so Rails still binds all its built-in parts. Register the application primitive before Stimulus connects. Use the same name in Ruby, with its own `part` declaration and initial accessible markup.

```ruby
class EmployeePickerComponent < UI::ComboboxComponent
  primitive :employee_picker, as: :div, prefix: :combobox
  part :selection_summary, as: :output, props: %i[singular plural]
end
```

```erb
<%= picker.render_part(:selection_summary, "0 employees selected",
      singular: "employee", plural: "employees",
      html: { aria: { live: "polite", atomic: true } }) %>
```

Render this inside the picker block. Pass `multiple: true` to the picker and have Rails render the initial count for any preselected employees. This output is separate from the native inputs that submit selected IDs. Give the summary a concise live message so a screen reader can announce the change without repeating the whole list.

## Pick the right extension point

- Set a primitive option when the behavior already offers the setting.
- Listen for a DOM event for an application side effect, such as updating a list below the picker. A cancelable change exposes `event.preventDefault()`.
- Add a feature for an additional part. Use its returned `bind` cleanup for listeners, subscriptions, and projected DOM.
- Use `definePrimitive` when you own the state machine and part behavior. Keep that definition independently importable so the Rails adapter can bind it to plain server-rendered markup.

[Compose behaviors](compose-behaviors.md) · [Employee picker source](https://github.com/samaluk/ui-sdk-rails/blob/4088c87025c39e04fa5773a012e1ffd18cb3f051/test/dummy/app/javascript/employee-picker.ts) · [Upstream Customize a Behavior guide](https://ui-sdk.dev/docs/core/customize-a-behavior)
