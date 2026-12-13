import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import { menu } from "@ui-sdk/core/menu"
import { countSubscriptions } from "../../../../../vendor/ui/tests/fixtures/perf"

export function mount(root: HTMLElement) {
  // Use the same counters as upstream, with the real primitive created by
  // the public adapter registration. This records leases before parts bind.
  const measured = Object.assign(
    (...args: Parameters<typeof menu>) => {
      const instance = menu(...args)
      countSubscriptions(instance)
      return instance
    },
    { options: menu.options, slots: menu.slots },
  )
  registerPrimitive("slot-state-perf", measured)
  const button = root.querySelector<HTMLButtonElement>("[data-fixture-render-again]")!
  const items = root.querySelectorAll<HTMLElement>('[data-ui-part="item"]')
  const output = root.querySelector<HTMLOutputElement>("output")!
  let round = 0
  const render = () => {
    round++
    items.forEach((item, index) => {
      const label = `Item ${index + 1} (revision ${round})`
      item.dataset.uiProps = JSON.stringify({ value: `item-${index + 1}`, label })
      item.textContent = label
    })
    output.value = String(round)
  }
  button.addEventListener("click", render)
  return () => button.removeEventListener("click", render)
}
