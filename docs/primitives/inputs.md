# Inputs, fields, and labels

Use ordinary HTML attributes on the native control. Pass UI SDK behavior options to the Ruby initializer or through `options:`. Ruby option keys use snake case. Pass arbitrary HTML attributes through `html:`. Use `with_<part>` to register parts in order, or `render_part` to place them in your own layout.

| ViewComponent                                   | Options                                                                                                                                                      | Parts                                                                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `UI::InputComponent`                            | `default_value`, `value`, `name`, `required`, `disabled`, `read_only`                                                                                        | Native input root                                                                                                             |
| `UI::TextareaComponent`                         | Input options, `auto_resize`, `submit_shortcut` (`"enter"` or `"mod+enter"`)                                                                                 | Native textarea root                                                                                                          |
| `UI::InputGroupComponent`                       | Wrap an input or textarea with surrounding text, icons, and a clear button                                                                                   | `clear`                                                                                                                       |
| `UI::PasswordInputComponent`                    | `default_visible`, `visible`, `auto_complete`, `name`, `form`, `required`, `disabled`, `read_only`                                                           | `control`, `toggle`                                                                                                           |
| `UI::NumberInputComponent`                      | `default_value`, `value`, `min`, `max`, `step`, `large_step`, `small_step`, `wheel`, `format`, `locale`, `name`, `form`, `required`, `disabled`, `read_only` | `control`, `group`, `increment`, `decrement`, `scrub_area`, `scrub_area_cursor`. The component supplies its submission input. |
| `UI::OTPInputComponent`                         | `max_length`, `pattern`, `default_value`, `value`, `name`, `form`, `required`, `disabled`, `read_only`                                                       | `control`, `group`, `slot` (with zero-based `index:`), `separator`                                                            |
| `UI::FileInputComponent`                        | `accept`, `multiple`, `directory`, `capture`, `max_files`, `max_size`, `min_size`, `name`, `form`, `required`, `disabled`                                    | `trigger`, `dropzone`, `list`. The component supplies its native file input.                                                  |
| `UI::FieldComponent`                            | `name`, `disabled`, `invalid`                                                                                                                                | `label`, `description`, `error`, `control`. Embed a named control or use the native `control` part.                           |
| `UI::FieldSetComponent`                         | `disabled`                                                                                                                                                   | Native fieldset root, `legend`, `description`                                                                                 |
| `UI::FieldGroupComponent`                       | HTML attributes such as `class`                                                                                                                              | Layout group root                                                                                                             |
| `UI::LabelComponent`, `UI::FieldLabelComponent` | HTML attributes such as `for`                                                                                                                                | Native label root                                                                                                             |

## Fields in Rails forms

```erb
<%= form_with model: @profile, builder: UI::FormBuilder do |form| %>
  <% email = UI::FormField.new(form, :email) %>
  <%= render UI::FieldComponent.new(id: :profile_email_field, invalid: email.invalid? ? true : nil) do |field| %>
    <%= field.render_part :label, "Email", html: { for: email.id } %>
    <%= form.ui_component UI::InputComponent, :email, required: true, html: { type: "email" } %>
    <%= field.render_part :error, Array(email.error_messages).join(" ") %>
  <% end %>
  <%= form.submit %>
<% end %>
```

Give labels a matching native control ID in the server markup when embedding other components. The Field primitive connects the label, descriptions, and visible errors to its control after Stimulus connects. Add an explicit `aria-describedby` on the initial control when a description is needed before enhancement. Leave `invalid` unset for native validation, or pass `true` to show server validation errors and `false` to suppress browser-driven errors. A Field error with an empty body uses the browser validation message. An error with `match: "valueMissing"` is shown when that constraint fails. Use unique explicit IDs when a field has multiple labels, descriptions, or errors.

Labels can name a composite by its root ID. The adapter uses the upstream label primitive to find the interactive part when a native label alone cannot. Before JavaScript connects, supply the composite's `aria-labelledby` for its initial accessible name.

## Number input

```erb
<%= render UI::NumberInputComponent.new(
      id: "amount", name: "invoice[amount]", min: 0, step: 0.01,
      default_value: 1234.50, display_value: "$1,234.50",
      format: { style: "currency", currency: "USD" }
    ) do |amount| %>
  <%= amount.render_part :group do %>
    <%= amount.render_part :decrement, "−", html: { aria: { label: "Decrease amount" } } %>
    <%= amount.render_part :control, html: { aria: { label: "Amount" } } %>
    <%= amount.render_part :increment, "+", html: { aria: { label: "Increase amount" } } %>
  <% end %>
<% end %>
```

Use `display_value:` to provide locale-formatted initial text from Rails. After connection, the core formats the visible input with `Intl.NumberFormat`, synchronizes the raw value in the hidden input, and manages step, commit, and reset. If the page is submitted before JavaScript runs, the raw initial value submits. JavaScript is required to apply edits to the raw value, handle stepping, or drag a scrub area. A scrub area outside the root can use `data-ui-part="scrub-area" data-ui-for="amount"` to point to this instance. The wheel changes numbers only with `wheel: true`.

## One-time codes

Render one `control` input. A visible label can target its ID. You can also pass field attributes to `UI::OTPInputComponent.new`, for example `html: { aria: { label: "Verification code", describedby: "code-hint" } }`. Rails renders `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid`, `aria-busy`, `aria-required`, `aria-errormessage`, `aria-details`, and `autofocus` on the native input. A model validation error sets `aria-invalid` on the input. An attribute supplied explicitly on the control takes precedence over both the model and the owner. Use `required: true` for native form validation.

For plain HTML, Stimulus moves the same attributes from the OTP owner to its control when it connects. Put them directly on the input when they must be available before JavaScript loads. After connection, setting one of these attributes on the owner updates the input. When Turbo replaces just the input, its own attributes take precedence and it inherits any missing field attributes from the owner. Morphing the owner establishes new server defaults, including cleared validation errors.

If the control part wraps a nested input with `data-ui-bind="input"`, Stimulus forwards attributes from the wrapper to that input. Give the nested input a native label in the server markup so it is named before Stimulus connects.

Split decorative slots into groups and pass zero-based indexes. The core handles caret placement, editing within a code, paste, form reset, and length validation. Plain slot bodies show the matching code character while connected. For custom slot markup, nest an element with `data-ui-otp-char` where the character should appear. Pass an initial character as the slot body to show the initial code before connection. The native input remains the submitted control.

Use the `digits`, `letters` or `alphanumeric` pattern presets, or pass a
JavaScript regular-expression source string such as `"[A-Fa-f0-9]"` as the
Ruby `pattern:` option. When configuring an instance from JavaScript you can
also supply a native `RegExp` through `updateOptions`.

## File uploads

Use `multipart: true` on Rails forms that upload files. For multiple uploads use a Rails name ending in `[]`, for example `message[attachments][]`, or use the builder with `multiple: true` and pass the primitive option `multiple` in `options:`.

```erb
<%= render UI::FileInputComponent.new(
      name: "message[attachments][]", accept: "image/*,.pdf",
      multiple: true, max_files: 3, max_size: 1.megabyte
    ) do |upload| %>
  <%= upload.render_part :dropzone do %>
    <p>Drop images or PDFs here.</p>
    <%= upload.render_part :trigger, "Choose files" %>
  <% end %>
  <%= upload.render_part :list, html: { aria: { label: "Attachments" } } %>
<% end %>
```

Use `target: "document"` for a page-wide dropzone and `paste_target: "#note"` to accept files pasted into another element. Use CSS on `data-dragging`, `data-drag-accept`, and `data-drag-reject` for feedback. The list automatically renders and updates one item per file. To customize its markup, put a single item in a native `<template>` inside the list with `data-file="name"`, `"size"`, `"type"`, or `"path"` on elements which display those values. Use the `item_remove` part for the remove button. The native file input supplies the payload and constraint validation. The picker button and handling drops, pastes, and managed file lists require JavaScript. Revalidate file type and size on the server.

## Events and state

Listen for cancelable `valuechange` on text, number, OTP, and file primitives. A password toggle reports `visiblechange`. Number and OTP report `valuecommit` at the end of a change. File input reports `reject` with its file descriptors and reasons. Read `event.detail.value` and `event.detail.reason`, and call `preventDefault()` to reject a cancelable change. Use `updateOptions(element, { value: ... })` (or `visible`) to supply the new value for controlled instances.

Native text controls preserve normal form typing and constraint validation before enhancement. The password control includes autocomplete and a server-rendered type, and its toggle needs JavaScript. Input group clearing, rich field validation summaries, OTP slot drawing, and custom label behavior are enhancement features.
