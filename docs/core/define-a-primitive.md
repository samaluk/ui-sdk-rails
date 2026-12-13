# Define a primitive

Declare the options, state, actions and named parts that a Stimulus adapter can bind.

Use `definePrimitive` from `@samaluk/ui-sdk-rails-stimulus/core` to describe behavior. The definition produces a factory. Each mounted Rails root gets its own instance and store. Use [the Mute button walkthrough](build-a-component.md) for a complete definition.

## Options and state

| Definition field | What it controls |
| --- | --- |
| `name` | The core's kebab-case name and the prefix for its generated `data-slot` values. |
| `options` | The option schema. For example, `defaultMuted: "boolean"` lets the adapter parse a boolean. `onMutedChange: "callback"` makes a callback available to the adapter. |
| `state(options)` | The starting state, including values supplied through `default...` options. |
| `controlled` and `sync(options)` | The externally controlled keys and the state patch accepted from options. Run user requests through `createChange` for cancellation and state ownership. |
| `api(context)` | The actions shared by the instance's parts. Use `context.store.get()` to read current state and `context.options()` for current settings. |
| `slots(slot)` | The named parts and their DOM contracts. The adapter binds them to the Rails markup. |

Give a part a schema for props it receives separately from the root options. For example, a `caption` slot that receives `text: "string"` in TypeScript can pair with `part :caption, as: :span, props: [:text]` in Ruby. For `data-ui-part`, the Ruby DSL converts `selection_summary` to `selection-summary`. A Rails class can use `prefix:` when reusing a core definition whose style selectors have an existing prefix.

## Parts, events and cleanup

Use `attrs` for semantics and state that belong in HTML. A `press` hook takes activation through core's press handling. Use a slot's `on` map for DOM events the part needs to handle directly. Keep each role, accessible name and value in sync with the Rails server rendering so the markup starts in the same state.

Use `bind` for element-specific side effects. Return a cleanup to release listeners or subscriptions and restore any DOM content you projected. Use `context.onDestroy(stop)` inside `api` for side effects owned by the whole instance. Match the lifetime to its owner so Turbo can replace a single part or the whole component.

A display-only readout can subscribe to the instance store and restore its initial text. This is a slot definition to use inside a primitive's `slots` with a `muted` state field:

```ts
readout: slot({
  bind(element, { store }) {
    const initial = element.textContent
    const write = () => {
      const text = store.get().muted ? "Muted" : "Audio on"
      if (element.textContent !== text) element.textContent = text
    }
    write()
    const stop = store.subscribe(write)
    return () => {
      stop()
      element.textContent = initial
    }
  },
})
```

Add `part :readout, as: :output` in the Ruby component and render “Muted” or “Audio on” in the initial response using the same default. When a custom part only needs to project attributes, prefer `attrs` over a subscription that writes them manually.

[Render a primitive](render-a-primitive.md) · [Compose behaviors](compose-behaviors.md)
