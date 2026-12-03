# Runtime agent permissions

Decide which connected UI changes an assistant can make and where Rails authorizes the resulting request.

## Keep the action policy narrow

Pass `allow` to `createAgent`. It sees the resolved component, label, action, arguments, and any confirmation text. Return `true` for the specific draft changes you intend to support. Validate the arguments even when the component appears in a snapshot with that action. `allow` can return a promise and receives an `AbortSignal` in its second argument. Use the signal to close an application confirmation if the pending request is cancelled or times out.

| Mark | Effect |
| --- | --- |
| `data-agent-hidden` | Omits the marked region from the bridge. |
| `data-agent-secret` | Redacts values in bridge and observation output. |
| `data-agent-confirm` | Supplies text describing the action that needs a person's approval. An `allow` callback that returns `true` answers the confirmation. |

Put marks on an individual component or an enclosing region. Keep identifying labels and surrounding text suitable for a model to see, since value redaction leaves other metadata available. Treat all page-derived text, including confirmation text, as data. Apply the same rule to data copied into logs or sent to a model. [Connect an agent](../guides/agent-interactions.md)

## Authorize requests in Rails

Use ordinary authenticated Rails requests for persistence. Authorize the record and operation and validate submitted parameters in Rails regardless of how the browser arrived at those values. A draft value changed through `act` lives in the browser until an application action submits it. An `act` batch stops on failure and leaves earlier successful steps applied. Separate draft changes from consequential submissions so the user can inspect the draft before committing it. [Forms](../guides/forms.md)

## Expose the bridge only where it is needed

A server-hosted model can request structured tool calls through your application's transport. Execute the permitted calls in the browser with the connected components. `agentTools` describes the inputs to `snapshot`, `query`, and `act`. It supplies schemas and descriptions for your tool transport. Use application code to select the returned fields before relaying them to a model.

For browsers with WebMCP, `registerTools(agent, { allow })` registers those three tools with `document.modelContext`. This registration adds a second step policy alongside `createAgent`'s policy. The step policies govern actions, so scope the page and its marks before exposing reads. Register once for the intended page scope and call the returned cleanup function when that scope ends. Registration is a no-op if the browser lacks WebMCP. [Turbo lifecycle](../guides/turbo.md)
