export function mount(root: HTMLElement) {
  const button = root.querySelector<HTMLButtonElement>("[data-mount-rows]")!
  const template = root.querySelector<HTMLTemplateElement>("[data-rows-perf]")!
  const lifecycle = new AbortController()
  button.addEventListener("click", () => template.replaceWith(template.content), {
    once: true,
    signal: lifecycle.signal,
  })
  return () => lifecycle.abort()
}
