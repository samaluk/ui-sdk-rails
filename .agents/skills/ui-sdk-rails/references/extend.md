# Extend a primitive

Use the [Markdown index](https://samaluk.github.io/ui-sdk-rails/llms.txt) to check for an existing component or public core behavior. Import `definePrimitive` and existing definitions from `@samaluk/ui-sdk-rails-stimulus/core` so the new primitive shares the adapter's upstream instance and services.

Register the definition with `registerPrimitive(name, definition, configuration)`. Declare the same primitive name and parts in a `UI::PrimitiveComponent` subclass, or expose them through the plain HTML contract. Keep the behavior in TypeScript and render Rails' initial roles, states and relationships in the component. Use adapter configuration for DOM projections and relationships across cooperating instances.

The employee picker is an end-to-end example. It reuses the Combobox definition and adds a selection summary to report the selected employee count. Read the List primitives guide and its linked Ruby component, TypeScript registration, and Rails example for the full composition.

For extra actions, use the documented events and consider cancellation, focus behavior, accessible naming, and cleanup after Turbo replaces the root. Keep application imports on the package's public exports.
