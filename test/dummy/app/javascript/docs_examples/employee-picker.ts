import { registerEmployeePicker } from "../employee-picker"

if (document.querySelector('[data-ui-primitive-value="employee-picker"]')) {
  registerEmployeePicker()
}
