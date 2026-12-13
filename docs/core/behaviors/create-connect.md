# createConnect

Join named ports on a diagram with pointer or keyboard input.

For a workflow editor, keep saved connections as pairs of stable port keys and give the connection in progress its own draft. The helper finds valid ports and handles targeting, while the app decides which pairs it accepts and how to draw the connecting line.

## Configure compatible ports

```ts
import {
  createChange,
  createConnect,
  type ConnectDraft,
  type PrimitiveContext,
} from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { edges: { from: string; to: string }[]; draft: ConnectDraft | null }

function api(context: PrimitiveContext<object, State, string>) {
  const change = createChange(context)
  return {
    connect: createConnect(context, {
      slot: "port",
      draft: "draft",
      canConnect: (from, to) =>
        from.endsWith(":output") &&
        to.endsWith(":input") &&
        !context.store.get().edges.some((edge) => edge.from === from && edge.to === to),
      connect: (from, to, details) =>
        change("edges", [...context.store.get().edges, { from, to }], details),
    }),
  }
}
```

Initialize `draft` to `null` and add it to the primitive's live keys. Pass stable keys to the ports through the slot's `value` or `id`. Forward a port's press to `connect.pointerdown(event, key, el)`. Use `connect.role(state, key)` in a live binding for the source, targeted port and compatible candidates. Render the draft from its source to its target or free endpoint. Its free endpoint is in client coordinates by default. Supply `point: (x, y) => viewport.toCanvas(x, y)` when the diagram is drawn in a panning or zooming world. [Canvas coordinates](create-viewport.md)

## Connect with the keyboard

Name each focusable port. A port's Enter or Space command can call `connect.start(key)` for a new connection. While one is active, forward keys to `connect.keydown(event)`. Arrows point to a compatible port in that direction. Enter or Space commits, Escape cancels, and Tab cancels while allowing focus to move. The `label` option maps stable keys to human-readable names in announcements.

Submit the accepted edge pairs through Rails and validate them against the current nodes and ports. Keep draft endpoints in the browser. [Upstream createConnect guide](https://ui-sdk.dev/docs/core/behaviors/create-connect)
