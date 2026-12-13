import { createPreference, registerPreferences } from "@samaluk/ui-sdk-rails-stimulus"
import { createLocalStorage } from "@samaluk/ui-sdk-rails-stimulus/core"

const select = document.querySelector<HTMLSelectElement>("#docs-density")
if (select) {
  const density = createPreference({
    values: ["comfortable", "compact"],
    defaultValue: "comfortable",
    attribute: "data-density",
    storage: createLocalStorage("ui-sdk-rails-docs-density"),
  })

  registerPreferences("docs-appearance", [density])

  const updateControl = () => {
    select.value = density.get().value
  }
  density.subscribe(updateControl)
  updateControl()

  select.addEventListener("change", () => {
    density.set(select.value === "compact" ? "compact" : "comfortable")
  })
}
