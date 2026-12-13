import { getPrimitive, updateOptions } from "@samaluk/ui-sdk-rails-stimulus"
import type { InputGroupState } from "@ui-sdk/core/input"

type Change<Value> = {
  value: Value
  reason: string
  added?: readonly File[]
  removed?: readonly File[]
  rejected?: readonly { file: File; reasons: string[] }[]
}

function eventDetail<Value>(event: Event) {
  return (event as CustomEvent<Change<Value>>).detail
}

function report(root: HTMLElement, name: string, message: string, append = false) {
  const output = root.querySelector<HTMLOutputElement>(`output[aria-label="${name}"]`)
  if (output)
    output.textContent = append && output.textContent ? `${output.textContent} ${message}` : message
}

function formData(form: HTMLFormElement) {
  return new URLSearchParams(
    Array.from(new FormData(form), ([name, value]) => [
      name,
      typeof value === "string" ? value : value.name,
    ]),
  )
}

function mountNumber(
  root: HTMLElement,
  params: URLSearchParams,
  scrub: boolean,
  signal: AbortSignal,
) {
  root.addEventListener(
    "valuechange",
    (event) => {
      const element = event.target as HTMLElement
      const { value } = eventDetail<number | null>(event)
      const name = element.id
      if (params.get("cancel") === name) return event.preventDefault()
      if (params.has("controlled") && name === "quantity") updateOptions(element, { value })
      report(root, "Last action", scrub ? String(value) : `${name}:${value}`)
    },
    { signal },
  )

  root.addEventListener(
    "valuecommit",
    (event) => {
      const { value } = eventDetail<number | null>(event)
      const name = (event.target as HTMLElement).id
      report(root, "Committed", scrub ? String(value) : `${name}:${value}`, true)
    },
    { signal },
  )

  root.addEventListener(
    "submit",
    (event) => {
      event.preventDefault()
      report(root, "Submitted", formData(event.target as HTMLFormElement).toString())
    },
    { signal },
  )
}

function mountPassword(root: HTMLElement, params: URLSearchParams, signal: AbortSignal) {
  const owner = root.querySelector<HTMLElement>(".password-input")!
  owner.addEventListener(
    "visiblechange",
    (event) => {
      if (params.has("cancel")) return event.preventDefault()
      const { value, reason } = eventDetail<boolean>(event)
      if (params.has("controlled")) updateOptions(owner, { visible: value })
      report(root, "Last action", `visible: ${value} (${reason})`)
    },
    { signal },
  )

  root.querySelector("form")?.addEventListener(
    "submit",
    (event) => {
      event.preventDefault()
      const password = (event.target as HTMLFormElement).elements.namedItem(
        "password",
      ) as HTMLInputElement
      report(root, "Last action", `submitted as ${password.type}`)
    },
    { signal },
  )

  root
    .querySelector("#reveal")
    ?.addEventListener("click", () => getPrimitive(owner)?.api.toggleVisible(), { signal })
}

function mountOTP(root: HTMLElement, params: URLSearchParams, signal: AbortSignal) {
  const owner = root.querySelector<HTMLElement>("#code")!
  owner.addEventListener(
    "valuechange",
    (event) => {
      const { value, reason } = eventDetail<string>(event)
      const cancel = params.get("cancel")
      if (cancel && value.includes(cancel)) return event.preventDefault()
      report(root, "Last action", `code: ${value || "empty"} (${reason})`)
    },
    { signal },
  )

  owner.addEventListener(
    "valuecommit",
    (event) => {
      report(root, "Last action", `complete: ${eventDetail<string>(event).value}`)
    },
    { signal },
  )

  root
    .querySelector("#fill")
    ?.addEventListener("click", () => getPrimitive(owner)?.api.setValue("654321"), { signal })
  root
    .querySelector("#clear")
    ?.addEventListener("click", () => getPrimitive(owner)?.api.clear(), { signal })
  root.querySelector("form")?.addEventListener(
    "submit",
    (event) => {
      event.preventDefault()
      report(root, "Submitted", String(new FormData(event.target as HTMLFormElement).get("code")))
    },
    { signal },
  )
}

function describeFiles(kind: string, detail: Omit<Change<File[]>, "value">) {
  const files = [
    ...(detail.added ?? []).map((file) => file.name),
    ...(detail.removed ?? []).map((file) => `-${file.name}`),
  ]
  const rejected = (detail.rejected ?? []).map(
    ({ file, reasons }) => `${file.name}(${reasons.join("+")})`,
  )
  return `${kind}:${detail.reason}:${files.join(",")}|${rejected.join(",")}`
}

function mountFile(root: HTMLElement, params: URLSearchParams, signal: AbortSignal) {
  const count = root.querySelector<HTMLOutputElement>('output[aria-label="Actions"]')
  const changed = new WeakSet<HTMLElement>()
  const zone = root.querySelector<HTMLElement>(".file-zone")
  const prompt = zone?.querySelector<HTMLElement>(".file-prompt")
  if (zone && prompt) {
    const observer = new MutationObserver(() => {
      prompt.textContent = zone.hasAttribute("data-dragging") ? "Release to add" : "Drop files here"
    })
    observer.observe(zone, { attributes: true, attributeFilter: ["data-dragging"] })
    signal.addEventListener("abort", () => observer.disconnect(), { once: true })
  }
  for (const owner of root.querySelectorAll<HTMLElement>(
    '[data-ui-primitive-value="file-input"]',
  )) {
    const controlled = params.has("controlled") && owner.id === "attachments"
    if (controlled) updateOptions(owner, { value: [] })
    owner.addEventListener(
      "valuechange",
      (event) => {
        const detail = eventDetail<File[]>(event)
        if (params.has("cancel")) event.preventDefault()
        if (
          controlled &&
          !event.defaultPrevented &&
          !(params.has("ignore-removals") && detail.removed?.length)
        ) {
          updateOptions(owner, { value: detail.value })
        }
        changed.add(owner)
        queueMicrotask(() => changed.delete(owner))
        report(root, "Last action", describeFiles(owner.id, detail))
        if (count) count.textContent = String(Number(count.textContent) + 1)
      },
      { signal },
    )
    owner.addEventListener(
      "reject",
      (event) => {
        if (changed.has(owner)) return
        const { value: rejected, reason } = eventDetail<Change<File[]>["rejected"]>(event)
        report(root, "Last action", describeFiles(owner.id, { rejected, reason }))
      },
      { signal },
    )
  }

  root.querySelector("form")?.addEventListener(
    "submit",
    (event) => {
      event.preventDefault()
      const data = new FormData(event.target as HTMLFormElement)
      report(
        root,
        "Submitted",
        Array.from(
          data,
          ([name, value]) => `${name}=${typeof value === "string" ? value : value.name}`,
        ).join("&"),
      )
    },
    { signal },
  )
}

type FormErrors = Record<string, string>

function mountForm(root: HTMLElement, params: URLSearchParams, signal: AbortSignal) {
  const form = root.querySelector("form")!
  const state = window as Window & { formSaves?: number }
  state.formSaves = 0
  let pending = false
  let errors: FormErrors = params.has("errors")
    ? { bio: "Too long. No links allowed.", email: "This email bounced." }
    : {}
  const showErrors = (next: FormErrors) => {
    for (const field of form.querySelectorAll<HTMLElement>("[data-field-name]")) {
      const name = field.dataset.fieldName!
      const message = next[name]
      if (message === errors[name]) continue
      const error = field.querySelector<HTMLElement>('[data-ui-part="error"]')
      if (error) error.textContent = message ?? ""
      updateOptions(field, { invalid: message ? true : undefined })
    }
    errors = next
  }

  form.addEventListener(
    "submit",
    async (event) => {
      event.preventDefault()
      if (pending) return
      const data = formData(form)
      pending = true
      state.formSaves = (state.formSaves ?? 0) + 1
      try {
        if (params.get("action") !== "sync")
          await new Promise((resolve) => setTimeout(resolve, 400))
        if (params.get("action") === "reject" || signal.aborted) return
        if (data.get("username") === "taken") showErrors({ username: "That username is taken." })
        else {
          showErrors({})
          report(root, "Submitted", data.toString())
        }
      } finally {
        pending = false
      }
    },
    { signal },
  )

  form.addEventListener("reset", () => showErrors({}), { signal })
  form.addEventListener(
    "valuechange",
    (event) => {
      const input = event.target as HTMLInputElement | HTMLTextAreaElement
      const { name } = input
      const { value, reason } = eventDetail<string>(event)
      if (name === "username" && params.has("no-digits") && /\d/.test(value))
        return event.preventDefault()
      if (name === "username" && params.has("controlled")) updateOptions(input, { value })
      report(root, "Last action", `${name}:${value}:${reason}`)
      if (errors[name]) {
        const { [name]: _removed, ...remaining } = errors
        showErrors(remaining)
      }
    },
    { signal },
  )

  root.querySelector("#toggle-contact")?.addEventListener(
    "click",
    () => {
      const contact = root.querySelector<HTMLFieldSetElement>("#contact")!
      updateOptions(contact, { disabled: !contact.disabled })
    },
    { signal },
  )
}

function mountFormRender(root: HTMLElement, signal: AbortSignal) {
  root.addEventListener(
    "input",
    (event) => {
      const el = event.target as HTMLInputElement
      if (el.id === "render-function") el.dataset.state = el.value ? "filled" : "empty"
    },
    { signal },
  )
  let count = 0
  root.querySelector("#render-again")?.addEventListener(
    "click",
    (event) => {
      const trigger = event.currentTarget as HTMLButtonElement
      trigger.textContent = `Render again (${++count})`
      root
        .querySelectorAll("[data-controller~='ui']")
        .forEach((element) => updateOptions(element as HTMLElement, {}))
    },
    { signal },
  )
}

function mountFieldCards(root: HTMLElement, signal: AbortSignal) {
  const template = root.querySelector<HTMLTemplateElement>("#later")
  if (template) {
    const insert = setTimeout(() => template.replaceWith(template.content), 100)
    signal.addEventListener("abort", () => clearTimeout(insert), { once: true })
  }
}

function mountLabel(root: HTMLElement, signal: AbortSignal) {
  const template = root.querySelector<HTMLTemplateElement>("#late-quantity-template")
  const button = root.querySelector("#show")
  if (template && button) {
    button.addEventListener("click", () => button.replaceWith(template.content), {
      once: true,
      signal,
    })
  }
}

type Variant = {
  announcement?: "custom" | "none"
  cancel?: string | boolean
  controlled?: boolean | "plain" | "uppercase"
  digitsCanceled?: boolean
  validate?: boolean
  verify?: string
}

function mountKitchenSink(root: HTMLElement, kind: string, signal: AbortSignal) {
  const log = root.querySelector<HTMLOutputElement>(".fixture > output[data-log]")
  const write = (id: string, message: string) => {
    if (log)
      log.append(
        log.ownerDocument.createTextNode(`${id} ${message}
`),
      )
  }
  const ownerSelector =
    kind === "form"
      ? '[data-ui-primitive-value="input"], [data-ui-primitive-value="textarea"]'
      : `[data-ui-primitive-value="${kind}"]`
  for (const card of root.querySelectorAll<HTMLElement>("[data-variant]")) {
    const id = card.dataset.variant!
    const variant = JSON.parse(card.dataset.variantOptions ?? "{}") as Variant
    const owner = card.querySelector<HTMLElement>(ownerSelector)!
    const control = card.querySelector<HTMLInputElement>("input:not([type=hidden])")
    const form = card.querySelector("form")
    const cardLog = card.querySelector<HTMLOutputElement>("[data-log]")
    const submitted = card.querySelector<HTMLOutputElement>("[data-submitted]")
    const commit = card.querySelector<HTMLOutputElement>("[data-commit]")
    if (kind === "file-input") {
      if (variant.controlled) updateOptions(owner, { value: [] })
      if (variant.validate)
        updateOptions(owner, {
          validate: (file: File) => (file.name.startsWith("x") ? ["x-file"] : undefined),
        })
      if (variant.announcement) {
        updateOptions(owner, {
          announcement: () => (variant.announcement === "none" ? "" : "Attachments updated."),
        })
      }
    }
    owner.addEventListener(
      "valuechange",
      (event) => {
        const detail = eventDetail<string | number | File[]>(event)
        const { value, reason } = detail
        if (
          typeof value === "string" &&
          ((typeof variant.cancel === "string" && value.includes(variant.cancel)) ||
            (variant.digitsCanceled && /\d/.test(value)))
        ) {
          return event.preventDefault()
        }
        if (variant.controlled) {
          updateOptions(owner, {
            value:
              variant.controlled === "uppercase" && typeof value === "string"
                ? value.toUpperCase()
                : value,
          })
        }
        if (variant.verify) control?.removeAttribute("aria-invalid")
        if (cardLog) cardLog.textContent = describeFiles(id, detail)
        write(id, `valueChange "${value}" (${reason})`)
      },
      { signal },
    )
    owner.addEventListener(
      "reject",
      (event) => {
        const { value: rejected, reason } = eventDetail<Change<File[]>["rejected"]>(event)
        if (cardLog) cardLog.textContent = describeFiles(id, { rejected, reason })
      },
      { signal },
    )
    owner.addEventListener(
      "valuecommit",
      (event) => {
        const { value } = eventDetail<string>(event)
        if (variant.verify && value !== variant.verify)
          control?.setAttribute("aria-invalid", "true")
        if (commit) commit.textContent = String(value)
        write(id, `complete "${value}"`)
      },
      { signal },
    )
    owner.addEventListener(
      "visiblechange",
      (event) => {
        if (variant.cancel) return event.preventDefault()
        const { value } = eventDetail<boolean>(event)
        if (variant.controlled) updateOptions(owner, { visible: value })
      },
      { signal },
    )
    form?.addEventListener(
      "submit",
      (event) => {
        event.preventDefault()
        const data = formData(form).toString()
        if (submitted) submitted.textContent = data || "(empty)"
        write(id, `submit ${data}`)
      },
      { signal },
    )
    form?.addEventListener(
      "invalid",
      (event) => write(id, `invalid: ${(event.target as HTMLInputElement).validationMessage}`),
      { capture: true, signal },
    )
    card.addEventListener(
      "click",
      (event) => {
        const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-ui-action]")
        const api = getPrimitive(owner)?.api
        if (!button || !api) return
        switch (button.dataset.uiAction) {
          case "set":
            api.setValue(JSON.parse(button.dataset.nextValue ?? '"Ada"'))
            break
          case "clear":
            api.clear()
            break
          case "open":
            api.open()
            break
          case "focus":
            api.focus()
            break
          case "toggle":
            api.toggleVisible()
            break
          case "add":
            api.addFiles([new File(["sample"], "sample.png", { type: "image/png" })])
            break
        }
      },
      { signal },
    )
  }
}

export function mount(root: HTMLElement, name: string) {
  const params = new URLSearchParams(location.search)
  const lifetime = new AbortController()
  const { signal } = lifetime
  if (name.endsWith("-kitchen-sink")) {
    mountKitchenSink(root, name.replace(/-kitchen-sink$/, ""), signal)
    return () => lifetime.abort()
  }
  switch (name) {
    case "input-group-state": {
      const group = root.querySelector<HTMLElement>('[data-ui-primitive-value="input-group"]')!
      const input = root.querySelector<HTMLInputElement>("input")!
      const output = root.querySelector<HTMLOutputElement>("output")!
      if (root.querySelector("[data-stop-input]")) {
        input.addEventListener("input", (event) => event.stopPropagation(), { signal })
      }
      input.addEventListener(
        "valuechange",
        (event) => {
          const { value } = eventDetail<string>(event)
          output.textContent = value
          updateOptions(input, { value })
        },
        { signal },
      )
      group.addEventListener(
        "ui:connect",
        (event) => {
          if (event.target !== group) return
          const instance = getPrimitive(group)
          if (!instance) return
          const stop = instance.subscribe(() => {
            const { filled } = instance.get() as InputGroupState
            input.className = filled ? "filled" : "empty"
          })
          signal.addEventListener("abort", stop, { once: true })
        },
        { signal },
      )
      break
    }
    case "number-input":
      mountNumber(root, params, false, signal)
      break
    case "number-input-scrub":
      mountNumber(root, params, true, signal)
      break
    case "password-input":
      mountPassword(root, params, signal)
      break
    case "otp-input":
      mountOTP(root, params, signal)
      break
    case "file-input":
      mountFile(root, params, signal)
      break
    case "form":
      mountForm(root, params, signal)
      break
    case "form-render":
      mountFormRender(root, signal)
      break
    case "field-choice-card":
      mountFieldCards(root, signal)
      break
    case "label":
      mountLabel(root, signal)
      break
  }
  return () => lifetime.abort()
}
