# Expose a custom primitive to a runtime agent

Declare a small action surface for a custom primitive registered with Stimulus.

## Declare agent actions beside the API

On the upstream `definePrimitive` configuration, add `agent: { actions: ["rate"] }` if the primitive's `api` returns a `rate` method. Use an explicit list so helper methods stay out of the agent surface. Without a list the bridge infers actions from method names such as `setValue` or `toggle`. The `agent` configuration is experimental at the pinned upstream revision. [Define a primitive](../core/define-a-primitive.md)

Implement the action through the primitive's usual state transitions. For a rating, validate the number passed to `rate` and apply it through `createChange` so the existing change hooks and cancellation still apply. Keep the registration and rendering identical to the primitive's standard Rails use. Give the rendered root an accessible name so users and the bridge can identify the same component. [Custom parts and primitives](../guides/custom-parts.md)

## Verify the action in the app

After Stimulus connects, look for the named component in `snapshot()` and confirm its `actions` includes `rate`. With your application policy in place, exercise the action on the live component.

```ts
const result = await assistant.act({
  steps: [{ ref: "Draft rating", action: "rate", args: [4] }],
})
```

Assert that `result.ok` is true and check that the rating's visible and accessible state changed. Also exercise an invalid rating and a refused action. Replace the component through Turbo and verify the replacement responds through the same API. Resolve the current component from a fresh snapshot after replacement. [Runtime agent permissions](permissions.md)
