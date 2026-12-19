import { getPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import type { StepperApi } from "@samaluk/ui-sdk-rails-stimulus/core"

export function mount(root: HTMLElement) {
  const stepper = root.querySelector<HTMLElement>('[data-ui-primitive-value="stepper"]')!
  for (const template of stepper.querySelectorAll<HTMLTemplateElement>("[data-stepper-panel]")) {
    template.replaceWith(template.content)
  }

  const output = root.querySelector<HTMLOutputElement>("[data-testid=changes]")!
  const abort = new AbortController()
  const signal = abort.signal
  stepper.addEventListener(
    "valuechange",
    (event) => {
      const { value, reason } = (event as CustomEvent<{ value: string; reason: string }>).detail
      output.value = [output.value, `${value}:${reason}`].filter(Boolean).join(" ")
    },
    { signal },
  )
  root.querySelector("#review")?.addEventListener(
    "click",
    () => {
      const api = getPrimitive(stepper)?.api as StepperApi | undefined
      api?.setValue("review")
    },
    { signal },
  )
  return () => abort.abort()
}
