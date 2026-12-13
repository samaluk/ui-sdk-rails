# createVirtualizer

Render a moving window of rows while preserving the scroll size of the full list.

Use a virtualizer for a long Rails activity feed backed by paginated data. The helper calculates the visible rows and their offsets. The application renders those rows and decides when to request another page.

## Mount a row window

This fixed-height example fills a positioned list body. Rails can render the initial page of rows and pass the same entries to the controller when it connects.

```ts
import { createVirtualizer } from "@samaluk/ui-sdk-rails-stimulus/core"

type Entry = { id: string; label: string }

export function mountActivity(scroller: HTMLElement, body: HTMLElement, entries: Entry[]) {
  const rows = createVirtualizer({
    count: () => entries.length,
    estimate: () => 36,
    key: (index) => entries[index].id,
  })
  const render = () => {
    body.style.height = `${rows.size()}px`
    body.replaceChildren(...rows.items().map(({ index, start, size }) => {
      const row = body.ownerDocument.createElement("li")
      row.textContent = entries[index].label
      row.setAttribute("aria-posinset", String(index + 1))
      row.setAttribute("aria-setsize", String(entries.length))
      Object.assign(row.style, {
        position: "absolute", insetInline: "0", top: `${start}px`, height: `${size}px`,
      })
      return row
    }))
  }

  const disconnect = rows.connect(scroller)
  const unsubscribe = rows.subscribe(render)
  render()
  return () => {
    unsubscribe()
    disconnect()
  }
}
```

Use an overflow container with a bounded block size and a relatively positioned `ul` with zero margins and padding. Keep fixed-size rows at the height used in `estimate`. For variable sizes, call `rows.measure(index, node)` for each mounted row and call its cleanup before removing that row.

This example renders text-only rows. For interactive rows, reconcile by key, keep the active row rendered with `keep`, and use `scrollToIndex` when keyboard navigation lands outside the current window. A Rails Frame or Stimulus controller replacing the outer scroller should dispose the old connection. Keep `aria-setsize` in sync with the collection represented by the list. [Upstream behavior reference](https://ui-sdk.dev/docs/core/behaviors/create-virtualizer)
