import { readJSON } from "./options"

/** Preserve authored attributes while exposing the field only on the focusable part. */
export function forwardAttributes(owner: HTMLElement, names: readonly string[]) {
  const read = (el: HTMLElement) => new Map(names.map((name) => [name, el.getAttribute(name)]))
  const source = (el: HTMLElement) => ({ el, initial: read(el), moved: new Map<string, string>() })
  const root = source(owner)
  let wrapper: ReturnType<typeof source> | undefined
  let target: HTMLElement | undefined
  let projected = false
  const writes = new Map<string, { before: string | null; value: string }>()
  const sources = () => (wrapper ? [root, wrapper] : [root])

  function write(name: string, value: string) {
    if (!target) return
    const current = target.getAttribute(name)
    const previous = writes.get(name)
    writes.set(name, { before: previous?.value === current ? previous.before : current, value })
    target.setAttribute(name, value)
  }

  function collect(keepControl: boolean) {
    if (!target) return
    const values = keepControl ? readJSON(owner, "data-ui-field-attributes") : {}
    for (const { el, moved } of sources()) {
      for (const name of names) {
        const value = el.getAttribute(name)
        if (value === null) continue
        values[name] = value
        moved.set(name, value)
        el.removeAttribute(name)
      }
    }
    for (const name of names) {
      const value = values[name]
      if (typeof value === "string" && (!keepControl || !target.hasAttribute(name)))
        write(name, value)
    }
  }

  const observer = new MutationObserver(() => collect(false))
  function release() {
    observer.disconnect()
    if (!target) return
    for (const [name, { before, value }] of writes) {
      if (target.getAttribute(name) !== value) continue
      if (before === null) target.removeAttribute(name)
      else target.setAttribute(name, before)
    }
    writes.clear()
    for (const { el, moved } of sources()) {
      for (const [name, value] of moved) {
        if (!el.hasAttribute(name)) el.setAttribute(name, value)
      }
      moved.clear()
    }
    target = undefined
  }

  return {
    setTarget(marker?: HTMLElement, next?: HTMLElement) {
      if (next === owner) next = undefined
      const boundWrapper = marker !== next && marker !== owner ? marker : undefined
      if (next === target && boundWrapper === wrapper?.el) return
      release()
      if (boundWrapper !== wrapper?.el) wrapper = boundWrapper ? source(boundWrapper) : undefined
      target = next
      if (!target) return
      projected = true
      collect(true)
      for (const { el } of sources()) observer.observe(el, { attributeFilter: [...names] })
    },
    beforeMorph(el: Element) {
      if (!target || (el !== owner && el !== wrapper?.el && el !== target)) return false
      // Turbo diffs the authored DOM. Resume after the synchronous morph, even if canceled.
      release()
      return true
    },
    afterMorph(el: Element) {
      for (const item of sources()) {
        if (el === item.el) item.initial = read(item.el)
      }
    },
    disconnect() {
      if (!projected) return
      release()
      for (const { el, initial } of sources()) {
        for (const [name, value] of initial) {
          if (value === null) el.removeAttribute(name)
          else el.setAttribute(name, value)
        }
      }
    },
  }
}
