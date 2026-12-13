# Connect an agent to running UI

Let an application-owned assistant read connected components and propose browser-side changes.

A coding agent working on your Rails source can use the UI SDK Rails skill and read the relevant component guide. A runtime assistant in your app can use `createAgent` to interact with connected UI SDK primitives. The two integrations have different inputs and permissions. [Build with an agent](../agents.md)

## Read and edit a draft

Render a labeled input with ViewComponent and bind it through the usual Stimulus setup. Give it a distinctive label so the user and assistant can identify the same control.

```erb
<div data-controller="draft">
  <label for="project-draft">Draft project name</label>
  <%= render UI::InputComponent.new(
    id: "project-draft",
    value: "Apollo",
    html: { maxlength: 80, data: { action: "valuechange->draft#accept" } }
  ) %>
</div>
```

Register this controller as `draft` in the application's Stimulus
bootstrap. Stimulus connects and disconnects the declared action with the
scope. The handler accepts valid edits into the controlled value, whether
a person or the bridge requested them.

```ts
import { Controller } from "@hotwired/stimulus"
import { updateOptions } from "@samaluk/ui-sdk-rails-stimulus"

export default class extends Controller {
  accept(event: CustomEvent<{ value: unknown }>) {
    if (!(event.target instanceof HTMLInputElement)) return
    const { value } = event.detail
    if (typeof value === "string" && value.trim() && value.length <= 80) {
      updateOptions(event.target, { value })
    } else {
      event.preventDefault()
    }
  }
}
```

Import the agent bridge from the same package that binds the components. Create it in the browser and keep it inside application code. Run an initial read after Stimulus has connected the relevant UI.

```ts
import { createAgent } from "@samaluk/ui-sdk-rails-stimulus"

let draftRef: string | undefined
const assistant = createAgent({
  allow: ({ ref, component, label, action, args }) =>
    ref === draftRef &&
    component === "input" &&
    label === "Draft project name" &&
    action === "setValue" &&
    args.length === 1 &&
    typeof args[0] === "string" &&
    args[0].trim().length > 0 &&
    args[0].length <= 80,
})

export async function renameDraft(name: string, signal: AbortSignal) {
  const drafts = assistant.snapshot().filter(
    (entry) => !entry.offPage &&
      entry.label === "Draft project name" &&
      entry.component === "input",
  )
  if (drafts.length !== 1 || !drafts[0].actions.includes("setValue")) {
    throw new Error("The assistant could not identify an editable draft.")
  }

  const ref = drafts[0].ref
  draftRef = ref
  const result = await assistant.act(
    { steps: [{ ref, action: "setValue", args: [name] }] },
    { signal },
  )
  if (!result.ok) throw new Error(result.error?.message ?? "The draft update failed.")
  if (assistant.snapshot().find((entry) => entry.ref === ref)?.value !== name) {
    throw new Error("The draft did not receive the requested name.")
  }
}
```

`snapshot()` returns component references, labels, values, and currently supported actions. `query()` finds matching components or choices. `act()` invokes one or more supported actions in order and reports the results. Read the result before showing success. When a later step fails, earlier steps can still have applied. Refresh the snapshot when Turbo replaces a frame or component because a reference belongs to the page's current component state. Pass a signal from an `AbortController` owned by the scope that starts the action, and abort it when that scope disconnects.

## Keep writes in Rails

An agent action follows the primitive's change path. Your Stimulus code can listen to a component's cancelable change event and decline the request with `event.preventDefault()`. For a controlled value, pass an accepted value back through `updateOptions`. The upstream change details can report `source: "agent"`. Use this to drive interface feedback or application policy. [State and events](state-and-events.md)

For persistent changes, use a Rails form or an explicit application action. Authenticate the session, authorize the record in the controller, and validate the same input that user-driven requests submit. Keep confirmation for consequential operations in app-owned UI. For model-facing output, share only the snapshot fields and labels the assistant needs and treat page text as user content. The core supports `data-agent-hidden` to omit a region and `data-agent-secret` to redact a value from its output. Keep server secrets out of browser HTML and client storage.

## Choose how to expose tools

The main adapter exports `createAgent`, `agentTools`, and `registerTools`. `agentTools` describes the three bridge methods for a tool caller. Route allowed calls through your own client if your application already has a model connection. For browsers with WebMCP, pass a step policy to `registerTools(agent, { allow })`. Keep the returned cleanup and run it when the owning controller disconnects.

The full upstream app walkthrough uses a different frontend adapter. Its server transport and WebMCP walkthrough are design references for connecting your own Rails app. [Upstream server transport](https://ui-sdk.dev/docs/agents/connect-an-agent/run-on-your-server) · [Upstream WebMCP](https://ui-sdk.dev/docs/agents/connect-an-agent/webmcp) · [Upstream bridge reference](https://ui-sdk.dev/docs/agents/connect-an-agent/reference)

## Verify with test helpers

Use `@samaluk/ui-sdk-rails-stimulus/testing` in browser test code. For example, `checkPattern(root, "tabs")` tests roles, names, state, and key behavior against the supported tabs pattern. `checkServer` inspects what a core primitive renders without a DOM. To verify a Rails response, also test the actual ViewComponent output with JavaScript disabled. Keep test helpers and runtime tool registration in their respective application entry points.

Test that a runtime assistant can make an allowed draft change, that disallowed actions fail, and that the same Rails authorization still applies when a form is eventually submitted.
