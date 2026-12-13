import { comboboxConfiguration, registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import { combobox, type ComboboxApi, type Feature } from "@samaluk/ui-sdk-rails-stimulus/core"

const employeeSummary: Feature<ComboboxApi> = {
  slots: {
    "selection-summary": {
      props: { singular: "string", plural: "string" },
      bind(element, { api, props, store }) {
        const write = () => {
          const count = api.internal.selection.keys().length
          const noun = count === 1 ? props.singular : props.plural
          const text = `${count} ${noun} selected`
          if (element.textContent !== text) element.textContent = text
        }
        const original = element.textContent
        write()
        const stop = store.subscribe(write)
        return () => {
          stop()
          element.textContent = original
        }
      },
    },
  },
}

export function registerEmployeePicker() {
  registerPrimitive("employee-picker", combobox, {
    ...comboboxConfiguration,
    features: [...(comboboxConfiguration.features ?? []), employeeSummary],
  })
}
