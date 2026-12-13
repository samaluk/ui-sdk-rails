---
name: ui-sdk-rails
description: Build or test accessible Rails interfaces with UI SDK Rails. Use when a Rails app uses ui-sdk-rails or @samaluk/ui-sdk-rails-stimulus, or when asked to install them, compose ViewComponent parts, integrate forms or Turbo, or register a custom primitive.
---

# Build with UI SDK Rails

ViewComponent renders HTML and initial state. The shared Stimulus controller connects the pinned Vercel UI SDK behaviors. Turbo handles navigation and server-rendered updates.

## Pick the relevant reference

- [Install in a Rails app](references/install.md) when the gem or adapter is missing.
- [Compose an interface](references/compose.md) for a standard component, a form, or a Turbo update.
- [Extend a primitive](references/extend.md) when existing parts and options cannot express the interaction.
- [Verify behavior](references/verify.md) when checking keyboard, forms, or lifecycle requirements.

For a packaged copy of these guides, open `docs/llms.txt` under `bundle show ui-sdk-rails` or `node_modules/@samaluk/ui-sdk-rails-stimulus` when present. For live examples, start with the [Rails adapter context](https://samaluk.github.io/ui-sdk-rails/docs/llms.txt) and open the component's Markdown page. Use the [documentation index](https://samaluk.github.io/ui-sdk-rails/llms.txt) to find other sections. If you have an adapter checkout, use the source and guides from the application's pinned revision.

## Keep Rails and browser state explicit

- Use existing Ruby components and documented parts. Give controls visible labels or accessible names. Choose stable option values and use an explicit `id:` for components targeted by Turbo or application code.
- Pass Ruby options in `snake_case` and pass JavaScript or HTML JSON options in upstream `camelCase`. Keep `html:` for attributes and part options such as `value:` in their own keywords.
- Use a default option for browser-local state. A controlled `value`, `open`, or `checked` takes accepted changes through `updateOptions`; Ruby renders persistent values from the model.
- Style stable part and state attributes. Preserve native form controls, visible focus, and the initial state rendered by Rails.
