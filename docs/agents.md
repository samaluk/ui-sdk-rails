# Build with an agent

Set up UI SDK Rails, hand off one component reference, and give your coding agent a browser check to run.

## Set up a Rails project

Copy the setup prompt for your project type and JavaScript setup, then paste it into your coding agent. Start with the app's current dependencies if it already uses UI SDK Rails. Follow the source install commands and use the same Git revision for the Ruby gem and JavaScript adapter. [Installation](installation.md)

For an agent with a skills installer, add the Rails skill.

```sh
npx skills@latest add samaluk/ui-sdk-rails --skill ui-sdk-rails
```

The skill directs the agent to a short reference for setup, ViewComponent composition, custom primitives, or verification. An agent that reads files can open the [skill source](https://github.com/samaluk/ui-sdk-rails/blob/main/.agents/skills/ui-sdk-rails/SKILL.md).

## Hand off one interaction

```text
Build General and Security tabs on our Rails settings page using UI SDK Rails.
Read https://samaluk.github.io/ui-sdk-rails/docs/components/tabs.md.
Render General selected on the server and keep tab selection local to the browser.
Use our existing styles and verify arrow-key navigation.
```

Specify what Rails should persist and what can stay local to the browser. For forms, include expected submitted parameters. For Turbo, identify which DOM region changes and which state should survive. [Using primitives](usage.md)

## Choose how much context to load

- Start with the Rails adapter and follow links by task. [Adapter context](https://samaluk.github.io/ui-sdk-rails/docs/llms.txt)
- Find setup, guides, component references, and core behavior guides by section. [Documentation index](https://samaluk.github.io/ui-sdk-rails/llms.txt)
- Open an individual page's **Markdown** link to get the reference and source without loading the rest of the site.
- Use the consolidated file when the agent accepts a single document. [Complete Markdown](https://samaluk.github.io/ui-sdk-rails/llms-full.txt)

For an application pinned to a particular revision, use the source and guides from that checkout. Check the API names against the installed gem and adapter before copying newer examples.

## Verify with the Rails app

Check accessible names and initial state with JavaScript disabled. Exercise the requested interaction by role and name in a browser. Verify submitted Rails values and any Turbo visits, replacements, or morphs the app relies on. [Skill verification guide](https://github.com/samaluk/ui-sdk-rails/blob/main/.agents/skills/ui-sdk-rails/references/verify.md)

For custom components, use the employee picker as a reference for how Ruby rendering, Stimulus registration, and upstream behavior fit together. [Employee picker example](primitives/lists.md#employee-picker)

## Connect an assistant to the running app

Use the runtime bridge when your application needs an assistant to read or change connected components in the browser. [Connect an agent](guides/agent-interactions.md)

- Decide which actions to permit and where to authorize requests. [Runtime agent permissions](agents/permissions.md)
- Record accepted browser changes and support draft undo. [Observe and undo browser changes](agents/observation-and-history.md)
- Describe the actions an application-specific primitive exposes. [Custom primitives](agents/custom-primitives.md)
