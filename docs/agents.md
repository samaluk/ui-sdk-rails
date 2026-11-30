# Build with an agent

Give an agent one task and the reference for the component it needs. The skill helps it find the right Rails API, wire up forms and Turbo, and verify browser behavior.

## Install the skill

```sh
npx skills@latest add samaluk/ui-sdk-rails --skill ui-sdk-rails
```

For an agent without a skills installer, point it to the [skill source](https://github.com/samaluk/ui-sdk-rails/blob/main/.agents/skills/ui-sdk-rails/SKILL.md) or directly to the [Markdown index](https://samaluk.github.io/ui-sdk-rails/llms.txt). The skill includes focused references for setup, composition, extension, and testing.

## Start with a small brief

```text
This is a Rails app with ViewComponent, Turbo, and UI SDK Rails.
Read https://samaluk.github.io/ui-sdk-rails/llms.txt and follow its Disclosure and navigation guide for Tabs.
Build a settings page with General and Security tabs. Use our existing styles.
Keep General selected on first render, and verify arrow-key navigation.
```

State which values Rails should persist and which can stay local to the browser. For a form, name the model attributes and the expected submitted parameters. For a Turbo update, tell the agent which part of the page changes and whether to preserve selection.

## Choose how much to read

Start with the [Markdown index](https://samaluk.github.io/ui-sdk-rails/llms.txt), then follow one guide at a time. The website serves each guide as Markdown and offers [all guides in one file](https://samaluk.github.io/ui-sdk-rails/llms-full.txt) for tools that need a single input. For an app pinned to a particular revision, use the `docs/` directory from that adapter checkout.

For a custom interaction, use the [usage guide](usage.md#custom-primitives) and the [employee picker example](primitives/lists.md#employee-picker). Ask the agent to use the same core, registration and rendering APIs as standard components.
