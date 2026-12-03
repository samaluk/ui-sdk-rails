// Keep Rails-rendered nodes in reading order when a draft changes.
export function placeItems(container: HTMLElement, items: readonly HTMLElement[]) {
  const focused = container.ownerDocument.activeElement
  let first = container.firstElementChild
  for (const item of items) {
    if (item !== first) container.insertBefore(item, first)
    first = item.nextElementSibling
  }
  if (
    focused instanceof HTMLElement &&
    container.contains(focused) &&
    container.ownerDocument.activeElement !== focused
  ) {
    focused.focus({ preventScroll: true })
  }
}

export function keyedParts(parts: HTMLElement[]) {
  return new Map(parts.map((part) => [part.dataset.workshopKey!, part]))
}

export function renderOrder(
  container: HTMLElement,
  items: Map<string, HTMLElement>,
  order: readonly string[],
) {
  placeItems(
    container,
    order.flatMap((key) => items.get(key) ?? []),
  )
}
