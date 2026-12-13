import {
  configureOverlayHost,
  configureToastRegion,
  createPreference,
  createToaster,
  confirm,
  getPrimitive,
  registerPreferences,
  type ToastContent,
  updateOptions,
} from "@samaluk/ui-sdk-rails-stimulus"
import type { ToastOptions } from "@ui-sdk/core/toast"
import { createLocalStorage } from "@samaluk/ui-sdk-rails-stimulus/core"
import {
  toastFixture,
  toastDuration,
  type FixtureToast,
} from "../../../../../vendor/ui/tests/fixtures/toast"
import { variants } from "../../../../../vendor/ui/apps/playground/src/fixtures/toast-kitchen-sink/variants"
import { exposeLayers } from "../../../../../vendor/ui/tests/fixtures/perf"
import { toastProgressFixture } from "../../../../../vendor/ui/tests/fixtures/toast-progress"
import "./platform.css"

function mountToast(root: HTMLElement, signal: AbortSignal) {
  const output = root.querySelector<HTMLOutputElement>('output[aria-label="Last action"]')!
  const toaster = createToaster<ToastContent>({ duration: toastDuration() })
  const region = root.querySelector<HTMLElement>('[data-ui-primitive-value="toast-region"]')
  const host = root.querySelector<HTMLElement>('[data-controller~="ui-overlays"]')
  if (region) configureToastRegion(region, { toaster })
  if (host) configureOverlayHost(host, { toast: { attributes: { class: "toast-region" } } })

  const showToast = ({ title, description, action, pending, ...rest }: FixtureToast) => {
    const options: ToastOptions<ToastContent> = { ...rest, title, description }
    if (action) {
      options.action = {
        label: action,
        onAction: () => {
          output.textContent = `action:${action}`
          if (pending) return new Promise((resolve) => setTimeout(resolve, pending))
        },
      }
    }
    return toaster(options)
  }
  Object.assign(window, { toaster, showToast })

  const { basic, success, error, promise } = toastFixture
  const actions: Record<string, () => void> = {
    basic: () => {
      showToast(basic)
    },
    success: () => {
      toaster.success(success.title)
    },
    error: () => {
      toaster.error(error.title, { description: error.description })
    },
    promise: () => {
      const params = new URLSearchParams(location.search)
      const delay = Number(params.get("promise-delay") ?? 1000)
      const fails = params.has("promise-fails")
      toaster.promise(
        new Promise<void>((resolve, reject) =>
          setTimeout(() => (fails ? reject(new Error(promise.error)) : resolve()), delay),
        ),
        { loading: promise.loading, success: promise.success, error: promise.error },
      )
    },
  }

  root.addEventListener(
    "click",
    async (event) => {
      const target = (event.target as Element).closest<HTMLElement>("[data-show], [data-confirm]")
      if (!target) return
      if (target.dataset.show) actions[target.dataset.show]?.()
      if (target.hasAttribute("data-confirm")) {
        const { title, confirm: confirmLabel, cancel: cancelLabel } = toastFixture.confirm
        output.textContent = (await confirm({ title, confirmLabel, cancelLabel }))
          ? "confirmed"
          : "declined"
      }
    },
    { signal },
  )
  signal.addEventListener(
    "abort",
    () => {
      toaster.dismiss()
      delete (window as Window & { toaster?: unknown }).toaster
      delete (window as Window & { showToast?: unknown }).showToast
    },
    { once: true },
  )
}

function mountKitchenSink(root: HTMLElement, signal: AbortSignal) {
  const output = root.querySelector<HTMLElement>("[data-toast-log]")!
  const region = root.querySelector<HTMLElement>('[data-ui-primitive-value="toast-region"]')!
  const toaster = createToaster<ToastContent>()
  configureToastRegion(region, { toaster })
  const log = (value: string) => {
    output.textContent = `${value}\n${output.textContent}`
  }
  const byLabel = new Map(variants.map((variant) => [variant.label, variant]))
  root.addEventListener(
    "click",
    (event) => {
      const trigger = (event.target as Element).closest<HTMLElement>("[data-variant]")
      if (trigger?.dataset.variant) byLabel.get(trigger.dataset.variant)?.show(toaster, log)
    },
    { signal },
  )
  root.querySelector("[data-toast-controls]")?.addEventListener(
    "change",
    (event) => {
      const control = event.target as HTMLInputElement | HTMLSelectElement
      const value =
        control instanceof HTMLInputElement && control.type === "checkbox"
          ? control.checked
          : control instanceof HTMLInputElement && control.type === "number"
            ? control.valueAsNumber
            : control.value || null
      updateOptions(region, { [control.name]: value })
      log(`option: ${control.name}`)
    },
    { signal },
  )
  signal.addEventListener("abort", () => toaster.dismiss(), { once: true })
}

function mountToastProgress(root: HTMLElement, signal: AbortSignal) {
  const f = toastProgressFixture
  const region = root.querySelector<HTMLElement>('[data-ui-primitive-value="toast-region"]')!
  const toaster = createToaster({ duration: f.duration })
  const bars = new WeakMap<HTMLElement, HTMLElement>()
  let showBar = true
  const renderToast = (_toast: unknown, row: HTMLElement) => {
    const bar = bars.get(row) ?? row.querySelector<HTMLElement>('[data-ui-part="progress"]')
    if (!bar) return
    bars.set(row, bar)
    if (showBar) {
      if (!bar.isConnected) row.append(bar)
    } else {
      bar.remove()
    }
  }
  configureToastRegion(region, { toaster, renderToast })
  const actions: Record<string, () => void> = {
    show: () => toaster(f.title, { id: f.id }),
    keep: () => toaster(f.kept, { duration: Infinity }),
    update: () => toaster.update(f.id, { title: f.updated, duration: f.duration }),
    bar: () => {
      showBar = !showBar
      configureToastRegion(region, { renderToast })
    },
  }
  root.addEventListener(
    "click",
    (event) => {
      const button = (event.target as Element).closest<HTMLElement>("[data-progress-action]")
      if (button?.dataset.progressAction) actions[button.dataset.progressAction]?.()
    },
    { signal },
  )
  signal.addEventListener("abort", () => toaster.dismiss(), { once: true })
}

function mountAgentReach(root: HTMLElement, signal: AbortSignal) {
  const output = root.querySelector<HTMLOutputElement>('output[aria-label="Last action"]')!
  const record = (event: Event) => {
    const control = event.target as HTMLElement
    if (control.dataset.agentRecord) output.textContent = control.dataset.agentRecord
  }
  root.addEventListener("click", record, { signal })
  root.addEventListener("valuechange", record, { signal })
  root.addEventListener("ui:valuechange", record, { signal })
}

function mountCachedPage(root: HTMLElement, signal: AbortSignal) {
  const profile = root.querySelector<HTMLElement>("[data-cached-profile]")!
  const away = root.querySelector<HTMLElement>("[data-cached-away]")!
  const popup = profile.querySelector<HTMLElement>("[data-ui-primitive-value]")!
  const outlet = profile.ownerDocument.createComment("profile page")
  let reopen = false
  profile.before(outlet)
  away.querySelector("[data-restore-profile]")?.addEventListener(
    "click",
    () => {
      away.hidden = true
      if (reopen) {
        popup.addEventListener(
          "ui:connect",
          () => {
            const api = getPrimitive(popup)?.api as { setOpen(open: boolean): void } | undefined
            api?.setOpen(true)
          },
          { signal, once: true },
        )
      }
      outlet.after(profile)
    },
    { signal },
  )
  // The popup may be portaled outside the root. Its button listener stays with
  // the retained page's DOM even while Stimulus releases the bound elements.
  profile.querySelector("[data-leave-profile]")?.addEventListener(
    "click",
    () => {
      const state = getPrimitive(popup)?.get() as { open?: boolean } | undefined
      reopen = state?.open === true
      profile.remove()
      away.hidden = false
      away.querySelector("button")?.focus()
    },
    { signal },
  )
}

function mountLeaks(root: HTMLElement, signal: AbortSignal) {
  const target = root.querySelector<HTMLElement>("[data-leak-mount]")!
  const template = root.querySelector<HTMLTemplateElement>("[data-leak-template]")!
  exposeLayers()
  root.querySelector("[data-leak-toggle]")?.addEventListener(
    "click",
    () => {
      if (target.firstElementChild) {
        target.replaceChildren()
      } else {
        target.append(template.content.cloneNode(true))
      }
    },
    { signal },
  )
}

const density = createPreference({
  values: ["comfortable", "compact"],
  defaultValue: "comfortable",
  attribute: "data-density",
  storage: createLocalStorage("ui-sdk-rails:playground-density"),
})
registerPreferences("playground-density", [density])

function mountPreferences(root: HTMLElement, signal: AbortSignal) {
  const picker = root.querySelector<HTMLSelectElement>("[data-density-choice]")!
  const sync = () => {
    picker.value = density.get().value
  }
  const unsubscribe = density.subscribe(sync)
  sync()
  picker.addEventListener(
    "change",
    () => {
      if (picker.value === "comfortable" || picker.value === "compact") density.set(picker.value)
    },
    { signal },
  )
  signal.addEventListener("abort", unsubscribe, { once: true })
}

export function mount(root: HTMLElement, name: string): () => void {
  const abort = new AbortController()
  if (name === "toast") mountToast(root, abort.signal)
  if (name === "toast-progress") mountToastProgress(root, abort.signal)
  if (name === "toast-kitchen-sink") mountKitchenSink(root, abort.signal)
  if (name === "agent-reach") mountAgentReach(root, abort.signal)
  if (name === "cached-page") mountCachedPage(root, abort.signal)
  if (name === "leaks") mountLeaks(root, abort.signal)
  if (name === "preferences") mountPreferences(root, abort.signal)
  return () => abort.abort()
}
