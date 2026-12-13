# createSpans

Draw, move, resize, and remove intervals on tracks such as calendars and timelines.

A span has an ID, a track key, and numeric start and end values. Keep the units consistent across the range limits, step and saved values. For a room booking board, minutes from midnight work well.

## Configure tracks and intervals

```ts
import {
  createChange,
  createSpans,
  type PrimitiveContext,
  type Span,
  type SpansDraft,
} from "@samaluk/ui-sdk-rails-stimulus/core"

type Booking = Span & { title: string }
type State = { bookings: Booking[]; draft: SpansDraft<Booking> | null }

function api(context: PrimitiveContext<object, State, string>) {
  const change = createChange(context)
  return {
    spans: createSpans<State, Booking>(context, {
      key: "bookings",
      draft: "draft",
      set: (bookings, details) => change("bookings", bookings, details),
      min: () => 9 * 60,
      max: () => 17 * 60,
      step: () => 15,
      minSize: () => 30,
      axis: "x",
      tracks: () => ["studio", "meeting-room"],
      create: (span) => ({ ...span, id: crypto.randomUUID(), title: "New booking" }),
      label: (booking) => booking.title,
    }),
  }
}
```

Return `spans.bindTrack(el, track)` from the track's bind hook so its cleanup runs when Turbo removes the element. Give span slots stable keys and return `spans.bindSpan(el, id)` from their bind hooks. Send presses in an empty track to `trackPointerdown(event, track)` and presses on a span to `spanPointerdown(event, id)`. Read `spans.spansOn(state, track)` for visible ranges and use `spanStyle` for each position and `spanAttrs` for state attributes.

## Keyboard and saving

Make spans focusable and forward key presses to `spans.keydown(event, id)`. Arrows along the track move the interval. Shift with those arrows changes its end. Cross-track arrows move it to a neighboring track, and Delete or Backspace removes it. Name each span with its booking and time range, and provide a normal “New booking” form or button for keyboard creation.

Keep the draft local. Save the accepted intervals with the Rails record IDs, and validate permissions, time ranges and exclusive resources when Rails accepts the form or request. [Upstream createSpans guide](https://ui-sdk.dev/docs/core/behaviors/create-spans)
