import { getPrimitive, updateOptions } from "@samaluk/ui-sdk-rails-stimulus"
import { createAsyncOptions, type AsyncOptions } from "@ui-sdk/core/async-options"
import {
  changedItems as changedFruits,
  searchFruits,
} from "../../../../../vendor/ui/tests/fixtures/autocomplete"
import {
  cancelsValue,
  changedItems as changedCountries,
  comboboxFixture,
  createDelay,
  searchCountries,
  searchCountryPages,
} from "../../../../../vendor/ui/tests/fixtures/combobox"
import { runAction } from "../../../../../vendor/ui/tests/fixtures/command"
import { changedToppings, listboxAction } from "../../../../../vendor/ui/tests/fixtures/listbox"
import { serializeForm } from "../../../../../vendor/ui/tests/fixtures/select"

type Detail = {
  value: unknown
  reason?: string
  composing?: boolean
  index?: number
  waitUntil?: (promise: Promise<unknown>) => void
}
type Item = { value: string; label: string; keywords?: string[]; disabled?: boolean }
type Kind = "combobox" | "autocomplete" | "command" | "listbox"
const selector = (slot: string) => `[data-ui-part="${slot}"]`

function detail(event: Event) {
  return (event as CustomEvent<Detail>).detail
}

function currentProps(element: HTMLElement) {
  return JSON.parse(element.dataset.uiProps ?? "{}") as Record<string, unknown>
}

function newItem(owner: HTMLElement, entry: Item) {
  const template = owner.querySelector<HTMLTemplateElement>("template[data-ui-list-template]")
  const example = template?.content.querySelector<HTMLElement>(selector("item"))
  const item = example ? (example.cloneNode(true) as HTMLElement) : document.createElement("div")
  item.dataset.uiPart = "item"
  item.dataset.uiProps = JSON.stringify({ ...currentProps(item), ...entry })
  const text = item.querySelector<HTMLElement>(selector("item-text"))
  if (text) {
    text.textContent = entry.label
  } else {
    item.prepend(entry.label)
  }
  return item
}

function listsParts(root: HTMLElement, kind: Kind) {
  const owner = root.querySelector<HTMLElement>(`[data-ui-primitive-value="${kind}"]`)
  if (!owner) return
  const list = kind === "listbox" ? owner : owner.querySelector<HTMLElement>(selector("list"))
  if (!list) return
  return { owner, list, status: owner.querySelector<HTMLElement>(selector("status")) }
}

function attachRemote(
  owner: HTMLElement,
  status: HTMLElement | null,
  loader: AsyncOptions<string | Item>,
  controller: AbortController,
  change: string,
  paged = false,
) {
  function apply() {
    const data = loader.getState()
    updateOptions(owner, { items: data.items, status: data.status })
    if (status)
      status.textContent = data.status === "loading" ? (paged ? "Loading more…" : "Loading…") : ""
  }
  const stop = loader.subscribe(apply)
  const { signal } = controller
  signal.addEventListener(
    "abort",
    () => {
      stop()
      loader.cancel()
    },
    { once: true },
  )
  owner.addEventListener(
    change,
    (event) => loader.setQuery(String(detail(event).value), detail(event)),
    {
      signal,
    },
  )
  owner.addEventListener("loadmore", () => loader.loadMore(), { signal })
  apply()
}

const fixtureKind = (name: string) =>
  (["combobox", "autocomplete", "command", "listbox"] as const).find(
    (kind) => name === kind || name.startsWith(kind + "-"),
  )

function mountLists(root: HTMLElement, name: string) {
  if (name === "listbox-picker") {
    const controller = new AbortController()
    for (const picker of root.querySelectorAll<HTMLElement>("[data-ui-scroll-picker]")) {
      const changes: string[] = []
      picker.addEventListener(
        "valuechange",
        (event) => {
          changes.push(String(detail(event).value))
          const output = picker.nextElementSibling
          if (output instanceof HTMLOutputElement) output.textContent = changes.join(",")
        },
        { signal: controller.signal },
      )
    }
    return () => controller.abort()
  }
  const kind = fixtureKind(name)
  if (!kind) return
  const parts = listsParts(root, kind)
  if (!parts) return
  const { owner, list, status } = parts
  const controller = new AbortController()
  const { signal } = controller
  if (name.endsWith("-render")) {
    const project = () => {
      for (const input of root.querySelectorAll<HTMLElement>("[data-fixture-open-classes]")) {
        const open = input.getAttribute("aria-expanded") === "true"
        input.classList.toggle("is-open", open)
        input.classList.toggle("is-closed", !open)
      }
      for (const marker of root.querySelectorAll<HTMLElement>("[data-fixture-highlighted]")) {
        const item = marker.parentElement
        const highlighted = item?.hasAttribute("data-highlighted") ?? false
        marker.hidden = !highlighted
        item?.classList.toggle("is-highlighted", highlighted)
      }
      for (const marker of root.querySelectorAll<HTMLElement>("[data-fixture-selection]")) {
        const item = marker.parentElement
        const selected = item?.getAttribute("aria-selected") === "true"
        marker.textContent = selected ? "★" : "☆"
        item?.classList.toggle("is-selected", selected)
        item?.classList.toggle("is-unselected", !selected)
      }
    }
    const observer = new MutationObserver(project)
    observer.observe(owner, {
      subtree: true,
      attributeFilter: ["aria-expanded", "aria-selected", "data-highlighted"],
    })
    signal.addEventListener("abort", () => observer.disconnect(), { once: true })
  }
  const params = new URLSearchParams(location.search)
  const remote = params.has("async") || params.has("pages")
  const usesData = owner.dataset.uiOptionsValue?.includes('"items"')
  const command = (callback: string) => () => {
    const api = getPrimitive(owner)?.api as Record<string, () => void> | undefined
    api?.[callback]?.()
  }
  const output = (label: string, value: string) => {
    const element = root.querySelector<HTMLElement>(`output[aria-label="${label}"]`)
    if (element) element.textContent = value
  }

  const form = root.querySelector("form")
  if (form) {
    Object.assign(window, { __serverForm: serializeForm(form) })
    form.addEventListener(
      "submit",
      (event) => {
        event.preventDefault()
        output("Submitted", serializeForm(form))
      },
      { signal },
    )
  }

  const knownCountries: Item[] = [...comboboxFixture.items]
  if (kind === "combobox" && !params.has("labels-from-items")) {
    updateOptions(owner, {
      itemToLabel: (value: string) =>
        knownCountries.find((entry) => entry.value === value)?.label ?? value,
    })
  }
  if (remote && kind === "combobox") {
    const paged = params.has("pages")
    attachRemote(
      owner,
      status,
      createAsyncOptions<Item>(paged ? searchCountryPages : searchCountries, { immediate: true }),
      controller,
      "querychange",
      paged,
    )
  } else if (remote && kind === "autocomplete") {
    attachRemote(
      owner,
      status,
      createAsyncOptions<string>(searchFruits, { immediate: true }),
      controller,
      "valuechange",
    )
  }

  owner.addEventListener(
    "valuechange",
    (event) => {
      const { value, reason } = detail(event)
      switch (kind) {
        case "combobox":
          if (cancelsValue(value, params.get("cancel"))) event.preventDefault()
          else output("Last action", `value:${String(value)}`)
          break
        case "autocomplete":
          output("Last action", `value:${String(value)}:${reason}`)
          break
        case "command":
          output("Last highlight", `${value}:${reason}`)
          break
        case "listbox":
          output("Reason", reason ?? "")
          if (params.has("cancel")) event.preventDefault()
          else {
            output("Last action", listboxAction(value))
            if (params.has("controlled")) queueMicrotask(() => updateOptions(owner, { value }))
          }
          break
      }
    },
    { signal },
  )

  if (kind === "command") {
    owner.addEventListener(
      "action",
      (event) => {
        const { value, waitUntil } = detail(event)
        output("Last action", `action:${value}`)
        const pending = runAction(params.has("slow"), params.has("fail"))
        if (pending) waitUntil?.(pending)
      },
      { signal },
    )
  } else if (kind === "autocomplete") {
    owner.addEventListener(
      "submit",
      (event) => {
        if (event instanceof CustomEvent) output("Last action", `submit:${detail(event).value}`)
      },
      { signal },
    )
  } else if (kind === "listbox") {
    root.querySelector("#clear")?.addEventListener("click", command("clear"), { signal })
    root.querySelector("#select-all")?.addEventListener("click", command("selectAll"), { signal })
    if (params.has("controlled") && !params.has("value")) {
      updateOptions(owner, { value: params.has("multiple") ? [] : null })
    }
  }

  if (kind === "combobox") {
    list.addEventListener(
      "create",
      (event) => {
        const { value, waitUntil } = detail(event)
        const label = String(value)
        output("Last action", `create:${label}`)
        waitUntil?.(
          Promise.resolve(createDelay(params.has("slow"))).then(() => {
            if (signal.aborted) return
            const item = { value: label.toLowerCase(), label }
            knownCountries.push(item)
            list.insertBefore(newItem(owner, item), list.querySelector(selector("create")))
          }),
        )
      },
      { signal },
    )
  }

  if (kind !== "command" && !remote) {
    const entries: Record<string, Item[]> =
      kind === "listbox" ? changedToppings : kind === "combobox" ? changedCountries : changedFruits
    const original = new Map(
      Array.from(list.querySelectorAll<HTMLElement>(selector("item"))).map((item) => [
        currentProps(item).value,
        item,
      ]),
    )
    document.addEventListener(
      "fixture-items",
      (event) => {
        const next = entries[(event as CustomEvent<string>).detail]
        if (!next) return
        if (kind === "combobox")
          knownCountries.push(
            ...next.filter((item) => !knownCountries.some((entry) => entry.value === item.value)),
          )
        if (usesData) updateOptions(owner, { items: next })
        else {
          const marker = list.querySelector(selector("create"))
          const wanted = new Set(next.map((entry) => entry.value))
          for (const item of list.querySelectorAll<HTMLElement>(selector("item"))) {
            if (!wanted.has(String(currentProps(item).value))) item.remove()
          }
          for (const item of next) {
            let element = original.get(item.value)
            if (!element) {
              element = newItem(owner, item)
              original.set(item.value, element)
            }
            list.insertBefore(element, marker)
          }
        }
      },
      { signal },
    )
  }

  return () => controller.abort()
}

export { mountLists as mount }
