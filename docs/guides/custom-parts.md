# Custom parts and primitives

Add Rails markup to an existing component or register new parts when a design needs custom behavior.

## Wrap an existing part

Set `as:` and `html:` on the supported part when you need a class, a data attribute, or another semantic element. Ordinary wrappers and icons can be authored in the part’s block. Keep the control itself in the named part so the adapter can bind it.

```erb
<%= dialog.render_part(:close, html: { class: "icon-button", aria: { label: "Close sharing settings" } }) do %>
  <span aria-hidden="true">×</span>
<% end %>
```

Use `data-ui-bind` if an authored part marker needs to select a native control nested inside it, such as sharing one button across a popup and Tooltip. [Using primitives](../usage.md#html-and-erb)

## Register a new part

When a new part contributes state or behavior, declare it in Ruby and provide the same slot in the browser definition. A subclass can retain existing parts. Use `primitive` to give the composition its own registration name and use `prefix:` if you want to retain an existing group of CSS hooks.

```ruby
class EmployeePickerComponent < UI::ComboboxComponent
  primitive :employee_picker, as: :div, prefix: :combobox
  part :selection_summary, as: :output, props: %i[singular plural]

  def initialize(**)
    super(**, multiple: true)
  end

  private

  def initial_attributes_for(slot, props)
    return super unless slot == :selection_summary

    { aria: { live: "polite", atomic: "true" } }
  end
end
```

The Employee Picker registers `employee-picker` with `registerPrimitive`, uses the Combobox configuration, and supplies the summary slot and its text projection in JavaScript. Read the example’s Ruby, ERB, and TypeScript together. Register the browser definition before Stimulus connects the root. Keep cleanup for custom observers, subscriptions, and listeners in the function returned by the adapter’s `mount` hook.

Generate slot declarations with the UI SDK Rails Tapioca compiler if application code uses typed Ruby. [Employee picker](../primitives/lists.md#employee-picker) · [Sorbet and Tapioca](../typing.md)
