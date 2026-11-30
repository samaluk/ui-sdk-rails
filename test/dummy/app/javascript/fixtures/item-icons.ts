export function mount(root: HTMLElement) {
  const lifecycle = new AbortController()
  const { signal } = lifecycle
  const output = root.querySelector("output")!
  for (const [primitive, event] of [
    ["menu", "action"],
    ["select", "valuechange"],
    ["combobox", "valuechange"],
    ["command", "action"],
  ]) {
    const owner = root.querySelector(`[data-ui-primitive-value="${primitive}"]`)!
    owner.addEventListener(
      event,
      (change) => {
        const { value } = (change as CustomEvent<{ value: unknown }>).detail
        output.textContent = `${primitive}:${value}`
      },
      { signal },
    )
  }
  return () => lifecycle.abort()
}
