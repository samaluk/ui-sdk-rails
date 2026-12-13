import { getPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import { calendarAction, calendarFixture } from "../../../../../vendor/ui/tests/fixtures/calendar"
import {
  dateInputAction,
  dateInputFixture,
} from "../../../../../vendor/ui/tests/fixtures/date-input"
import { datePickerAction } from "../../../../../vendor/ui/tests/fixtures/date-picker"

type ChangeDetail = { value: unknown; reason: string }

export function mount(root: HTMLElement, name: string) {
  const abort = new AbortController()
  const { signal } = abort
  const action = root.querySelector<HTMLOutputElement>('output[aria-label="Last action"]')
  const submitted = root.querySelector<HTMLOutputElement>('output[aria-label="Submitted"]')
  const cancel = new URLSearchParams(location.search).get("cancel")
  const listen = (selector: string, type: string, callback: EventListener) =>
    root.querySelector(selector)?.addEventListener(type, callback, { signal })

  listen("form", "submit", (event) => {
    event.preventDefault()
    if (submitted && event.currentTarget instanceof HTMLFormElement) {
      submitted.textContent = JSON.stringify([...new FormData(event.currentTarget)])
    }
  })

  if (name === "calendar") {
    const element = root.querySelector<HTMLElement>("#calendar")!
    for (const field of ["value", "month"] as const) {
      listen("#calendar", `${field}change`, (event) => {
        const { value, reason } = (event as CustomEvent<ChangeDetail>).detail
        if (element.dataset.fixtureControlled === "true") {
          const options = JSON.parse(element.dataset.uiOptionsValue || "{}")
          element.dataset.uiOptionsValue = JSON.stringify({ ...options, [field]: value })
        }
        if (action) action.textContent = calendarAction(field, value, reason)
      })
    }
    listen("#go", "click", () => {
      const api = getPrimitive(element)?.api as { focus(date: string): void } | undefined
      api?.focus(calendarFixture.controller.date)
    })
  }

  if (name === "date-input") {
    const element = root.querySelector("#date")
    for (const [key, selector] of [
      ["date", "#date"],
      ["time", "#time"],
    ] as const) {
      listen(selector, "valuechange", (event) => {
        const { value, reason } = (event as CustomEvent<ChangeDetail>).detail
        if (key === "date" && cancel && cancel === value) return event.preventDefault()
        if (action) action.textContent = dateInputAction.change(key, value as string | null, reason)
      })
    }
    listen("#set", "click", () => {
      const api = getPrimitive(element)?.api as { setValue(value: string): void } | undefined
      api?.setValue(dateInputFixture.filled)
    })
    listen("#clear", "click", () => {
      const api = getPrimitive(element)?.api as { clear(): void } | undefined
      api?.clear()
    })
  }

  if (name === "date-picker") {
    for (const field of ["value", "open"] as const) {
      listen("#date-picker", `${field}change`, (event) => {
        const { value, reason } = (event as CustomEvent<ChangeDetail>).detail
        if (action) action.textContent = datePickerAction(field, value, reason)
      })
    }
  }

  if (name === "date-picker-field") {
    listen("button.remove", "click", () => root.querySelector("#due-picker")?.remove())
  }

  return () => abort.abort()
}
