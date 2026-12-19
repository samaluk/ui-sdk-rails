import { getPrimitive, updateOptions } from "@samaluk/ui-sdk-rails-stimulus"
import { createAsyncOptions, type AsyncOptions } from "@ui-sdk/core/async-options"
import * as autocomplete from "../../../../../vendor/ui/apps/playground/src/fixtures/autocomplete-kitchen-sink/variants"
import * as combobox from "../../../../../vendor/ui/apps/playground/src/fixtures/combobox-kitchen-sink/variants"
import * as command from "../../../../../vendor/ui/apps/playground/src/fixtures/command-kitchen-sink/variants"

type Detail = {
  value: unknown
  reason?: string
  composing?: boolean
  waitUntil?: (promise: Promise<unknown>) => void
}

function data(event: Event) {
  return (event as CustomEvent<Detail>).detail
}

function report(output: HTMLOutputElement | null, type: string, details: Detail) {
  if (output)
    output.textContent = `${type}:${Array.isArray(details.value) ? details.value.join(",") : String(details.value)}`
}

function attachRemote(
  owner: HTMLElement,
  remote: AsyncOptions<unknown>,
  signal: AbortSignal,
  change: string,
) {
  const status = owner.querySelector<HTMLElement>('[data-ui-part="status"]')
  const sync = () => {
    const { items, status: current } = remote.getState()
    updateOptions(owner, { items, status: current })
    if (status)
      status.textContent =
        current === "loading" ? "Loading…" : current === "error" ? "Could not load results" : ""
  }
  owner.addEventListener(
    change,
    (event) => remote.setQuery(String(data(event).value), data(event)),
    { signal },
  )
  owner.addEventListener("loadmore", () => remote.loadMore(), { signal })
  const stop = remote.subscribe(sync)
  signal.addEventListener(
    "abort",
    () => {
      stop()
      remote.cancel()
    },
    { once: true },
  )
  sync()
}

export function mount(root: HTMLElement, name: string) {
  const lifecycle = new AbortController()
  const { signal } = lifecycle
  const kind = name.replace(/-kitchen-sink$/, "")
  for (const card of root.querySelectorAll<HTMLElement>("[data-variant]")) {
    const owner = card.querySelector<HTMLElement>(`[data-ui-primitive-value="${kind}"]`)
    if (!owner) continue
    const output = card.querySelector("output")
    const controlled = card.dataset.listControlled
    const observer = (key: string) => (event: Event) => {
      const details = data(event)
      report(output, key, details)
      if (card.hasAttribute("data-cancels") && key === "value") event.preventDefault()
      if (controlled === key && !event.defaultPrevented) {
        queueMicrotask(() => updateOptions(owner, { [key]: details.value }))
      }
    }
    for (const key of ["value", "query", "open", "pages"]) {
      owner.addEventListener(`${key}change`, observer(key), { signal })
    }
    for (const button of card.querySelectorAll<HTMLElement>("[data-list-method]")) {
      button.addEventListener(
        "click",
        () => {
          const api = getPrimitive(owner)?.api as
            Record<string, (...args: unknown[]) => unknown> | undefined
          const args = JSON.parse(button.dataset.listArgs ?? "[]") as unknown[]
          const result = api?.[button.dataset.listMethod!]?.(...args)
          if (output && result !== undefined) output.textContent = JSON.stringify(result)
        },
        { signal },
      )
    }
    card.querySelector("form")?.addEventListener(
      "submit",
      (event) => {
        if (!(event.target instanceof HTMLFormElement)) return
        event.preventDefault()
        if (output)
          output.textContent = new URLSearchParams(
            new FormData(event.target) as unknown as Record<string, string>,
          ).toString()
      },
      { signal },
    )
    if (kind === "combobox") {
      const variant = combobox.variants.find(({ id }) => id === card.dataset.variant)
      if (!variant) continue
      if (variant.list === "objects") updateOptions(owner, combobox.objectOptions)
      if (variant.options?.filter === "function")
        updateOptions(owner, { filter: combobox.filterOf(variant) })
      if (variant.async) {
        attachRemote(
          owner,
          createAsyncOptions(combobox.search(variant.async), { immediate: true }),
          signal,
          "querychange",
        )
      }
      if (variant.create) {
        const handle = combobox.createHandler(variant.create, (message) => {
          if (output) output.textContent = message
        })
        owner.querySelector('[data-ui-part="create"]')?.addEventListener(
          "create",
          (event) => {
            const { value, waitUntil } = data(event)
            const pending = handle(String(value))
            if (pending) waitUntil?.(pending)
          },
          { signal },
        )
      }
    } else if (kind === "autocomplete") {
      const variant = autocomplete.variants.find(({ id }) => id === card.dataset.variant)
      if (!variant) continue
      if (variant.options?.filter === "function")
        updateOptions(owner, { filter: autocomplete.filterOf(variant) })
      if (variant.async) {
        attachRemote(
          owner,
          createAsyncOptions(autocomplete.search(variant.async), { immediate: true }),
          signal,
          "valuechange",
        )
      }
    } else if (kind === "command") {
      const variant = command.variants.find(({ id }) => id === card.dataset.variant)
      if (!variant) continue
      if (variant.options?.filter === "function")
        updateOptions(owner, { filter: command.filterOf(variant) })
      if (variant.async) {
        attachRemote(
          owner,
          createAsyncOptions(command.search(variant.async), { immediate: true }),
          signal,
          "querychange",
        )
      }
      if (variant.action || variant.select) {
        const run = command.runner(
          variant.action ?? variant.select,
          (message) => {
            if (output) output.textContent = message
          },
          "action",
        )
        owner.addEventListener(
          "action",
          (event) => {
            const { value, waitUntil } = data(event)
            const pending = run(String(value))
            if (pending) waitUntil?.(pending)
          },
          { signal },
        )
      }
    }
  }
  return () => lifecycle.abort()
}
