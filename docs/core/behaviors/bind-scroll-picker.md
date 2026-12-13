# bindScrollPicker

Let a single-select listbox choose the option at the center of a scrollable wheel.

Use the experimental helper for a bounded choice such as the hour on a meeting form. The Listbox provides focus, keyboard selection and option semantics. The picker adds selection when a scroll or drag settles and handles Page Up and Page Down.

## Add a wheel to a Listbox

Render a controlled, single-select Listbox with `keep_in_view: false`. In this example, each option's Rails value is a string, and the same value is available as `data-hour` on the option element. Start with real, enabled options in the initial markup.

```ts
import { updateOptions } from "@samaluk/ui-sdk-rails-stimulus"
import { bindScrollPicker } from "@samaluk/ui-sdk-rails-stimulus/core"

export function connectHourWheel(root: HTMLElement, list: HTMLElement) {
  const select = (value: string) => updateOptions(root, { value })
  const valueChanged = (event: Event) => {
    if (event.target === root && event instanceof CustomEvent) select(event.detail.value)
  }
  root.addEventListener("valuechange", valueChanged)
  const unbind = bindScrollPicker(list, {
    onSelect: (_index, { element }) => {
      const hour = element.dataset.hour
      if (hour !== undefined) select(hour)
    },
  })

  return () => {
    root.removeEventListener("valuechange", valueChanged)
    unbind()
  }
}
```

Constrain the scroll area, give options a consistent block size, and leave enough padding for the first and last options to reach the center. The helper exposes `--picker-offset` on each item for optional visual effects. Use a clear selected style and a focus indicator. Keep keyboard selection and a standard form submission path available.

Use the cleanup from a Stimulus disconnect or slot unbind so listeners and observers leave with the element. Test scrolling, dragging, clicking, arrows and Page Up or Page Down. [Upstream behavior reference](https://ui-sdk.dev/docs/core/behaviors/bind-scroll-picker)
