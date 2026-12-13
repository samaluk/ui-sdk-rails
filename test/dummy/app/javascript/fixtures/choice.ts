import { getPrimitive, updateOptions } from "@samaluk/ui-sdk-rails-stimulus"

type Change<Value> = CustomEvent<{ value: Value; source: string; reason: string }>

function submitToOutput(form: HTMLFormElement, output: Element, signal: AbortSignal) {
  form.addEventListener(
    "submit",
    (event) => {
      event.preventDefault()
      const query = new URLSearchParams()
      for (const [key, value] of new FormData(form)) {
        if (typeof value === "string") query.append(key, value)
      }
      output.textContent = query.toString()
    },
    { signal },
  )
}

function actionGate() {
  const waits = new Set<{ resolve: () => void; reject: (error: Error) => void }>()
  return {
    wait: () => new Promise<void>((resolve, reject) => waits.add({ resolve, reject })),
    resolve() {
      for (const { resolve } of waits) resolve()
      waits.clear()
    },
    reject() {
      for (const { reject } of waits) reject(new Error("Offline"))
      waits.clear()
    },
  }
}

function optionName(owner: HTMLElement) {
  const options = JSON.parse(owner.getAttribute("data-ui-options-value") || "{}") as {
    name?: string
  }
  return options.name || owner.id
}

function attachToggle(root: HTMLElement, name: string, signal: AbortSignal) {
  const params = new URLSearchParams(location.search)
  const cancel = params.get("cancel")
  const report = root.querySelector<HTMLOutputElement>("output")
  const say = (text: string) => {
    if (report) report.value = text
  }
  const saving = actionGate()
  const publishing = actionGate()
  signal.addEventListener("abort", () => {
    saving.reject()
    publishing.reject()
  })

  root.addEventListener(
    "pressedchange",
    (rawEvent) => {
      const event = rawEvent as Change<boolean>
      const target = event.target as HTMLElement
      if ((target.id === "bookmark" && cancel === "bookmark") || target.closest("[data-cancels]")) {
        event.preventDefault()
        return
      }
      if (target.matches("[data-controlled]")) {
        updateOptions(target, { pressed: event.detail.value })
      }
      if (name === "toggle-render") {
        say(event.detail.value ? "star" : "unstar")
      } else if (target.id === "bookmark") {
        say(`bookmark: ${event.detail.value ? "on" : "off"}`)
      }
    },
    { capture: true, signal },
  )

  root.addEventListener(
    "valuechange",
    (rawEvent) => {
      const event = rawEvent as Change<string[]>
      const target = event.target as HTMLElement
      const { value } = event.detail
      const previous = getPrimitive(target)?.api.getValue() as string[] | undefined
      if (
        target.closest("[data-cancels]") ||
        (cancel && value.some((key) => key === cancel && !previous?.includes(key)))
      ) {
        event.preventDefault()
        return
      }
      if (target.matches("[data-controlled]")) {
        updateOptions(target, { value })
      }
      say(
        name === "toggle-render" ? value.join(", ") : `${target.id}: ${value.join(", ") || "none"}`,
      )
    },
    { capture: true, signal },
  )

  root.addEventListener(
    "action",
    (rawEvent) => {
      const event = rawEvent as CustomEvent<{
        source: string
        waitUntil: (promise: Promise<unknown>) => void
      }>
      const target = event.target as HTMLElement
      const label = target.dataset.fixtureAction
      const { source, waitUntil } = event.detail
      if (label) say(label)
      if (label === "save") {
        const pressedWith = root.querySelector<HTMLOutputElement>('[aria-label="Pressed with"]')
        if (pressedWith) pressedWith.value = source
      }
      if (target.id === "submit") waitUntil(saving.wait())
      if (target.id === "publish") {
        say("publishing")
        waitUntil(publishing.wait().then(() => say("published")))
      }
      const asynchronous = target.dataset.fixtureAsync
      if (asynchronous) {
        waitUntil(
          new Promise<void>((resolve, reject) => {
            const timer = window.setTimeout(() => {
              signal.removeEventListener("abort", stop)
              if (asynchronous === "reject") reject(new Error("Offline"))
              else resolve()
            }, 600)
            const stop = () => {
              window.clearTimeout(timer)
              reject(new Error("Fixture left"))
            }
            signal.addEventListener("abort", stop, { once: true })
          }),
        )
      }
    },
    { capture: true, signal },
  )

  root.addEventListener("submit", (event) => event.preventDefault(), { signal })
  const form = root.querySelector<HTMLFormElement>("form")
  const submissions = root.querySelector<HTMLOutputElement>('[aria-label="Submissions"]')
  if (form && submissions) {
    form.addEventListener(
      "submit",
      (event) => {
        event.preventDefault()
        submissions.value = String(Number(submissions.value) + 1)
      },
      { signal },
    )
  }

  root.addEventListener(
    "click",
    (event) => {
      const button = (event.target as Element).closest<HTMLElement>("button")
      if (!button) return
      switch (button.id) {
        case "clear":
          getPrimitive(root.querySelector("#formatting"))?.api.setValue([])
          break
        case "finish-saving":
          saving.resolve()
          break
        case "finish-publishing":
          publishing.resolve()
          break
        case "fail-publishing":
          publishing.reject()
          break
      }
      if (button.dataset.fixtureControl === "toggle") {
        getPrimitive(
          button.parentElement?.querySelector('[data-ui-primitive-value="toggle"]') ?? null,
        )?.api.toggle()
      }
      if (button.dataset.fixtureToggleValue) {
        const group = getPrimitive(
          button.parentElement?.querySelector('[data-ui-primitive-value="toggle-group"]') ?? null,
        )
        const values = button.dataset.fixtureToggleValue.split(",")
        if (values.length > 1) group?.api.setValue(values)
        else group?.api.toggle(values[0])
      }
    },
    { signal },
  )
}

function attachForms(root: HTMLElement, name: string, signal: AbortSignal) {
  const params = new URLSearchParams(location.search)
  const form = root.querySelector<HTMLFormElement>("form")
  const action = root.querySelector<HTMLOutputElement>('[aria-label="Last action"]')
  const source = root.querySelector<HTMLOutputElement>('[aria-label="Last source"]')
  const submitted = root.querySelector<HTMLOutputElement>('[aria-label="Submitted"]')
  if (form && submitted) submitToOutput(form, submitted, signal)
  root.addEventListener("submit", (event) => event.preventDefault(), { signal })

  function report(rawEvent: Event) {
    const event = rawEvent as Change<boolean | string | string[] | null>
    const owner = event.target as HTMLElement
    if (
      owner.closest('[data-ui-primitive-value="checkbox-group"]') !== owner &&
      owner.closest('[data-ui-primitive-value="checkbox-group"]')
    )
      return
    const controlName = optionName(owner)
    if (params.get("cancel") === controlName) {
      event.preventDefault()
      return
    }
    const { value, source: inputSource } = event.detail
    if (name === "forms-render" && rawEvent.type === "checkedchange") {
      if (owner.id === "rendered-check" || owner.id === "rendered-check-owner") {
        const text = owner.querySelector("[data-checked-text]")
        if (text) text.textContent = value ? "On" : "Off"
      } else if (owner.id === "styled-check" || owner.id === "styled-check-owner") {
        const control = owner.querySelector('[data-ui-part="root"]')
        control?.classList.toggle("is-checked", Boolean(value))
        control?.classList.toggle("is-unchecked", !value)
      } else if (owner.id === "thumb" || owner.id === "thumb-owner") {
        const thumb = owner.querySelector('[data-ui-part="thumb"]')
        const label = root.querySelector("[data-thumb-label]")
        if (thumb) thumb.textContent = value ? "I" : "O"
        if (label) label.textContent = value ? "I " : "O "
      }
    }
    if (
      owner.matches("[data-controlled]") ||
      (owner.id === "terms-owner" && params.has("controlled"))
    ) {
      updateOptions(owner, rawEvent.type === "checkedchange" ? { checked: value } : { value })
    }
    const output =
      owner.closest("[data-variant]")?.querySelector<HTMLOutputElement>("output") ?? action
    if (output) output.value = `${controlName}:${Array.isArray(value) ? value.join(",") : value}`
    if (source) source.value = inputSource
  }

  root.addEventListener("checkedchange", report, { capture: true, signal })
  root.addEventListener("valuechange", report, { capture: true, signal })
  root.addEventListener(
    "click",
    (event) => {
      const button = (event.target as Element).closest<HTMLElement>("button")
      if (!button) return
      if (button.id === "toggle-shipping") {
        const shipping = root.querySelector<HTMLFieldSetElement>("#shipping")
        if (shipping) shipping.disabled = !shipping.disabled
      } else if (name === "field-radios" && button.id === "disable-first") {
        for (const part of root.querySelectorAll<HTMLElement>("[data-fixture-small]")) {
          const props = JSON.parse(part.getAttribute("data-ui-props") || "{}") as {
            disabled?: boolean
          }
          part.setAttribute(
            "data-ui-props",
            JSON.stringify({ ...props, disabled: !props.disabled }),
          )
        }
      }
      const card = button.closest("[data-variant]")
      if (button.hasAttribute("data-fixture-check")) {
        getPrimitive(
          card?.querySelector('[data-ui-primitive-value="checkbox"]') ?? null,
        )?.api.toggle()
      }
      if (button.hasAttribute("data-fixture-radio")) {
        getPrimitive(
          card?.querySelector('[data-ui-primitive-value="radio-group"]') ?? null,
        )?.api.setValue("enterprise")
      }
    },
    { signal },
  )
}

function attachScore(root: HTMLElement, name: string, signal: AbortSignal) {
  const params = new URLSearchParams(location.search)
  const rating = name === "rating"
  const control = root.querySelector(rating ? "#quality" : "#segmented")
  const action = root.querySelector<HTMLOutputElement>('[aria-label="Last action"]')
  const submitted = root.querySelector<HTMLOutputElement>('[aria-label="Submitted"]')
  const form = root.querySelector<HTMLFormElement>("form")
  if (form && submitted) submitToOutput(form, submitted, signal)

  root.querySelector("#controller")?.addEventListener(
    "click",
    () => {
      getPrimitive(control)?.api.setValue(rating ? 5 : "calendar")
    },
    { signal },
  )
  root.addEventListener(
    "valuechange",
    (rawEvent) => {
      const event = rawEvent as Change<string | number | null>
      if (event.target !== control) return
      if (params.get("cancel") === String(event.detail.value)) {
        event.preventDefault()
        return
      }
      if (action) action.value = `${event.detail.value}:${event.detail.reason}`
    },
    { capture: true, signal },
  )
}

export function mount(root: HTMLElement, name: string) {
  const lifetime = new AbortController()
  if (name.startsWith("toggle")) attachToggle(root, name, lifetime.signal)
  else if (name === "segmented-control" || name === "rating")
    attachScore(root, name, lifetime.signal)
  else attachForms(root, name, lifetime.signal)
  return () => lifetime.abort()
}
