---
name: ui-sdk-rails
description: Build or test accessible Rails interfaces with UI SDK Rails. Use when a Rails app uses ui-sdk-rails or @ui-sdk-rails/stimulus, or when asked to install them, compose ViewComponent parts, integrate forms or Turbo, or register a custom primitive.
---

# Build with UI SDK Rails

ViewComponent renders HTML and initial state. The shared Stimulus controller connects the pinned Vercel UI SDK behaviors. Turbo handles navigation and server-rendered updates.

## Pick the relevant reference

- [Install in a Rails app](references/install.md) when the gem or adapter is missing.
- [Compose an interface](references/compose.md) for a standard component, a form, or a Turbo update.
- [Extend a primitive](references/extend.md) when existing parts and options cannot express the interaction.
- [Verify behavior](references/verify.md) when checking keyboard, forms, or lifecycle requirements.

Read the single relevant component guide using the [Markdown index](https://samaluk.github.io/ui-sdk-rails/llms.txt). If you have the adapter's source checkout, prefer `docs/` from the matching revision. Read API declarations or a small test to resolve gaps in the guide.

## Keep Rails and browser state explicit

- Use existing Ruby components and documented parts. Give controls visible labels or accessible names. Choose stable option values and use an explicit `id:` for components targeted by Turbo or application code.
- Pass Ruby options in `snake_case` and pass JavaScript or HTML JSON options in upstream `camelCase`. Keep `html:` for attributes and part options such as `value:` in their own keywords.
- Use a default option for browser-local state. A controlled `value`, `open`, or `checked` takes accepted changes through `updateOptions`; Ruby renders persistent values from the model.
- Style stable part and state attributes. Preserve native form controls, visible focus, and the initial state rendered by Rails.
