const morphDisposing = new WeakSet<Element>()
const morphRefreshers = new WeakMap<Element, Set<() => void>>()

export function isMorphDisposing(element: Element) {
  return morphDisposing.has(element)
}

export function withMorphDisposing<T>(element: Element, run: () => T): T {
  morphDisposing.add(element)
  try {
    return run()
  } finally {
    morphDisposing.delete(element)
  }
}

export function onMorphRefresh(element: Element, callback: () => void) {
  let set = morphRefreshers.get(element)
  if (!set) {
    set = new Set()
    morphRefreshers.set(element, set)
  }
  set.add(callback)
  return () => {
    set.delete(callback)
    if (!set.size) morphRefreshers.delete(element)
  }
}

export function notifyMorphRefresh(element: Element) {
  const set = morphRefreshers.get(element)
  if (!set) return
  for (const callback of [...set]) callback()
}
