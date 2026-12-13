# createArea

Adjust two numeric values with a single pointer surface and keyboard-operable slider thumb.

A focal point for a Rails image record can be edited as separate horizontal and vertical percentages. The behavior resolves pointer positions, steps the values and provides slider attributes for the thumb.

## Configure the two axes

```ts
import {
  createArea,
  createChange,
  type AreaValue,
  type PrimitiveContext,
} from "@samaluk/ui-sdk-rails-stimulus/core"

type State = { focalPoint: AreaValue }

function api(context: PrimitiveContext<object, State, string>) {
  const change = createChange(context)
  return {
    area: createArea(context, {
      value: (state) => state.focalPoint,
      set: (point, details) => change("focalPoint", point, details),
      x: () => ({ min: 0, max: 100, step: 1, label: "Horizontal" }),
      y: () => ({ min: 0, max: 100, step: 1, label: "Vertical" }),
    }),
  }
}
```

Render the pad with a positioned containing block and forward pointer presses to `area.pointerdown(event, el)`. Put `area.thumbAttrs(state)` and `area.thumbStyle(state)` on the thumb, give it an accessible name, and forward its keyboard events to `area.keydown(event)`. The generated `aria-valuetext` conveys both values. The logical Y axis increases from bottom to top.

## Connect to the form

Left and Right adjust X. Up and Down adjust Y. Shift increases the keyboard step, Home and End set the horizontal limits, and Page Up and Page Down adjust Y by a larger amount. Render the initial thumb position and values in Rails and offer separate numeric controls if direct entry is useful. Update the form inputs from the accepted point and use `onCommit` for work that should wait until the interaction settles.

Color Picker uses this behavior on its saturation and brightness area. [Rails Color Picker guide](../../primitives/visuals.md#color-picker) · [Upstream createArea guide](https://ui-sdk.dev/docs/core/behaviors/create-area)
