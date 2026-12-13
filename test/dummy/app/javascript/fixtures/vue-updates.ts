import {
  configureToastRegion,
  createToaster,
  getPrimitive,
  registerShortcut,
  type ToastContent,
  updateOptions,
} from "@samaluk/ui-sdk-rails-stimulus"
import type { FileInputApi } from "@ui-sdk/core/file-input"

export function mount(root: HTMLElement) {
  const lifecycle = new AbortController()
  const { signal } = lifecycle
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const fileInput = find('[data-ui-primitive-value="file-input"]')
  const first = new File(["a"], "first.png", { type: "image/png" })
  const second = new File(["b"], "second.png", { type: "image/png" })
  updateOptions(fileInput, { defaultValue: [first] })
  find("[data-next-file]").addEventListener(
    "click",
    () => {
      const { api } = getPrimitive(fileInput)!
      ;(api as FileInputApi).setValue([second])
    },
    { signal },
  )

  const navigationItem = find('[data-ui-part="item"][data-ui-props*=products]')
  find("[data-rename-item]").addEventListener(
    "click",
    () => {
      navigationItem.dataset.uiProps = JSON.stringify({ value: "catalog" })
    },
    { signal },
  )

  const region = find('[data-ui-primitive-value="toast-region"]')
  const toaster = createToaster<ToastContent>()
  configureToastRegion(region, { toaster })
  find("[data-show-toast]").addEventListener("click", () => toaster({ title: "Saved" }), { signal })
  find("[data-rename-region]").addEventListener(
    "click",
    () => region.setAttribute("aria-label", "Alerts"),
    { signal },
  )

  let presses = 0
  const increment = () => {
    find("output").textContent = String(++presses)
  }
  let clearShortcut = registerShortcut("k", increment)
  find("[data-arm-shortcut]").addEventListener(
    "click",
    () => {
      clearShortcut()
      clearShortcut = registerShortcut("k", increment, { allowInInput: true })
    },
    { signal },
  )

  return () => {
    lifecycle.abort()
    clearShortcut()
  }
}
