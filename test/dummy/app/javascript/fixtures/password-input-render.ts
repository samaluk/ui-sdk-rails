import { getPrimitive } from "@samaluk/ui-sdk-rails-stimulus"

export function mount(root: HTMLElement) {
  const lifecycle = new AbortController()
  const owner = root.querySelector<HTMLElement>('[data-ui-primitive-value="password-input"]')!
  const toggle = owner.querySelector<HTMLElement>('[data-ui-part="toggle"]')!
  const label = toggle.querySelector("span")!
  const output = root.querySelector('output[aria-label="Last action"]')!

  owner.addEventListener(
    "visiblechange",
    (event) => {
      const { value } = (event as CustomEvent<{ value: boolean }>).detail
      output.textContent = `visible: ${value}`
    },
    { signal: lifecycle.signal },
  )
  const bind = () => {
    const primitive = getPrimitive(owner)!
    const render = () => {
      const { visible } = primitive.get() as { visible: boolean }
      toggle.classList.toggle("is-visible", visible)
      toggle.classList.toggle("is-hidden", !visible)
      label.textContent = visible ? "Hide" : "Show"
    }
    const dispose = primitive.subscribe(render)
    lifecycle.signal.addEventListener("abort", dispose, { once: true })
    render()
  }
  if (getPrimitive(owner)) bind()
  else owner.addEventListener("ui:connect", bind, { once: true, signal: lifecycle.signal })
  return () => lifecycle.abort()
}
