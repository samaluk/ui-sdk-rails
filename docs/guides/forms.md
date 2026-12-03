# Rails forms

Bind primitives to model attributes, submit native form values, and display errors from Rails.

## Bind an input to a model

Use the optional `UI::FormBuilder` with `form_with`. The builder supplies the input’s field name, ID, and initial model value. Give the control a label.

```erb
<%= form_with model: @account, builder: UI::FormBuilder do |form| %>
  <%= form.label :email %>
  <%= form.ui_component UI::InputComponent, :email, required: true, html: { type: :email } %>
  <% @account.errors.full_messages_for(:email).each do |message| %>
    <p><%= message %></p>
  <% end %>
  <%= form.submit "Save account" %>
<% end %>
```

To keep an existing form builder, create a `UI::FormField.new(form, :email)` and pass it to the component as `field:`. A compound input can generate a separate control ID. Use the `:label` part for Select, Combobox, and Autocomplete so the label targets the visible control. [Using primitives](../usage.md#rails-forms)

## Submit multiple values

Pass `multiple: true` to `ui_component` for a parameter name that ends in `[]` and `options: { multiple: true }` to enable multiple selection in the primitive. Permit the attribute as an array in Rails, such as `params.require(:account).permit(tag_ids: [])`. Choose stable option values per record and validate them on the server.

Unchecked native controls are omitted from submissions. Use the Rails hidden fallback pattern when you need an explicit unchecked value. Disabled controls are skipped. A reset restores the defaults for uncontrolled primitives. In a controlled component, update the application-owned value as part of the reset. [Buttons and choices](../primitives/choice.md)

## Respond with validation errors

On a Turbo form submission, re-render with the submitted model and a 422 status when validation fails. Retain the form or frame identity and display the errors next to the relevant control. On success, redirect with 303 See Other. A `UI::FieldComponent` can associate a label, description, and error with its native control when the page requires that structure. [Inputs and fields](../primitives/inputs.md)
