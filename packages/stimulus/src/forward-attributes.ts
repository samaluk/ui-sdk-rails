/** Move the owner's field attributes to the part that receives focus. */
export function forwardAttributes(owner: HTMLElement, names: readonly string[]) {
  const initial = new Map(names.map((name) => [name, owner.getAttribute(name)]))
  const fields = new Map<string, string>()
  const writes = new Map<string, { before: string | null; value: string }>()
  let target: HTMLElement | undefined

  function move(keepAuthored: boolean) {
    if (!target) return
    for (const name of names) {
      const value = owner.getAttribute(name)
      if (value === null) continue
      fields.set(name, value)
      const current = target.getAttribute(name)
      if (!keepAuthored || current === null) {
        const previous = writes.get(name)
        const before = previous?.value === current ? previous.before : current
        writes.set(name, { before, value })
        target.setAttribute(name, value)
      }
      owner.removeAttribute(name)
    }
  }

  const observer = new MutationObserver(() => move(false))
  function releaseTarget() {
    observer.disconnect()
    if (!target) return
    for (const [name, { before, value }] of writes) {
      if (target.getAttribute(name) !== value) continue
      if (before === null) target.removeAttribute(name)
      else target.setAttribute(name, before)
    }
    writes.clear()
    target = undefined
  }

  return {
    setTarget(next?: HTMLElement) {
      // A control can itself be the Stimulus owner.
      if (next === owner) next = undefined
      if (next === target) return
      if (target) {
        releaseTarget()
        // Keep owner values available to an incoming control, including after a Stream update.
        for (const [name, value] of fields) {
          if (!owner.hasAttribute(name)) owner.setAttribute(name, value)
        }
      }
      if (next) {
        fields.clear()
        target = next
        move(true)
        observer.observe(owner, { attributeFilter: [...names] })
      }
    },
    disconnect() {
      if (!target && !fields.size) return
      releaseTarget()
      // Turbo snapshots the original attributes on the owner and the control.
      for (const [name, value] of initial) {
        if (value === null) owner.removeAttribute(name)
        else owner.setAttribute(name, value)
      }
    },
  }
}
