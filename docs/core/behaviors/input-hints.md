# inputHints

Choose native keyboard, Return key, capitalization, and autofill hints for a kind of field.

A sign-in code can ask phones for the numeric keyboard and suggest an SMS code saved by the browser. Set the application's known field attributes in Rails for the first render. Use `inputHints` when the purpose of a field changes at runtime, for example when switching a shared sign-in control from email to a code.

## Render hints in Rails

Rails can render the native attributes with a regular form builder. Keep the value a string so a leading zero stays in the code.

```erb
<%= form.label :code, "Verification code" %>
<%= form.text_field :code, inputmode: "numeric", autocomplete: "one-time-code",
      enterkeyhint: "done", pattern: "[0-9]{6}", maxlength: 6, required: true %>
```

For an enhanced code input that still submits a single native value, use the OTP Input component. [One-time codes](../../primitives/inputs.md#one-time-codes)

## Set hints when the field's purpose changes

The helper returns camel-case property names. When setting DOM attributes, normalize the names to HTML spelling and remove hints that belonged to the previous purpose.

```ts
import { inputHints, type InputHintKind } from "@samaluk/ui-sdk-rails-stimulus/core"

export function setFieldHints(field: HTMLInputElement, kind: InputHintKind) {
  const hints = inputHints(kind)
  for (const name of [
    "inputMode",
    "enterKeyHint",
    "autoComplete",
    "autoCapitalize",
    "autoCorrect",
    "spellCheck",
  ] as const) {
    const value = hints[name]
    if (value === undefined) field.removeAttribute(name.toLowerCase())
    else field.setAttribute(name.toLowerCase(), value)
  }
}
```

Use `inputHints("search")` for a search keyboard or `inputHints("message", { enter: "done" })` to override the Return key label. Use this helper on fields where the client owns those hint attributes. It installs no events and creates no state. Use Rails-rendered attributes when Turbo should restore the server's defaults.

Hints guide browser behavior. Keep the label, input type, browser constraints, and server validation appropriate to the task. This helper is experimental in the pinned core. [Upstream behavior guide](https://ui-sdk.dev/docs/core/behaviors/input-hints)
