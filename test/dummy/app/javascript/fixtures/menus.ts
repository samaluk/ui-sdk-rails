import { getPrimitive, updateOptions } from "@samaluk/ui-sdk-rails-stimulus"
import type { MenuApi } from "@ui-sdk/core/menu"
import type { SelectApi } from "@ui-sdk/core/select"
import { toText, type TokenInputValue } from "@ui-sdk/core/token-input"
import { countryOptions } from "../../../../../vendor/ui/apps/playground/src/fixtures/select-kitchen-sink/variants"
import { casesData } from "../../../../../vendor/ui/apps/playground/src/fixtures/menu-cases/data"
import { onItemsChange } from "../../../../../vendor/ui/tests/fixtures/items"
import { menuFixture } from "../../../../../vendor/ui/tests/fixtures/menu"
import { changedMenuGroups } from "../../../../../vendor/ui/tests/fixtures/menu-groups"
import {
  changedItems,
  longItems,
  selectFixture,
  selectOptions,
  serializeForm,
} from "../../../../../vendor/ui/tests/fixtures/select"
import {
  pendingSelect,
  tokenInputFixture,
  tokenInputOptions,
  tokenTriggers,
} from "../../../../../vendor/ui/tests/fixtures/token-input"
import { fixtureTriggers, selectAction } from "../../../../../vendor/ui/tests/fixtures/trigger-menu"

const owner = (name: string) => `[data-ui-primitive-value="${name}"]`
const part = (name: string) => `[data-ui-part="${name}"]`

function detail<T>(event: Event) {
  return (event as CustomEvent<T>).detail
}

function configurePart(element: HTMLElement | null, changes: Record<string, unknown>) {
  if (element) {
    const previous = JSON.parse(element.dataset.uiProps ?? "{}")
    element.dataset.uiProps = JSON.stringify({ ...previous, ...changes })
  }
}

export function mount(root: HTMLElement, name: string) {
  const lifecycle = new AbortController()
  const { signal } = lifecycle
  const cleanups: Array<() => void> = []
  const params = new URLSearchParams(location.search)
  const data = params.get("framework")?.endsWith("-data")
  const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)
  const listen = (node: EventTarget | null, type: string, callback: EventListener) => {
    node?.addEventListener(type, callback, { signal })
  }
  const output = (label: string, value: string) => {
    const target = find(`output[aria-label="${label}"]`)
    if (target) target.textContent = value
  }
  const menu = find(owner("menu"))
  const select = find(owner("select"))
  const form = find<HTMLFormElement>("form")

  if (name.endsWith("-kitchen-sink")) {
    for (const variant of root.querySelectorAll("[data-variant]")) {
      const element = variant.querySelector<HTMLElement>(`${owner("menu")},${owner("select")}`)
      if (!element) continue
      const checkbox = variant.querySelector<HTMLInputElement>("[data-sink-open]")
      const api = () => getPrimitive(element)?.api as MenuApi | SelectApi | undefined
      if ((variant as HTMLElement).dataset.list === "countries") {
        updateOptions(element, countryOptions)
      }
      listen(checkbox, "change", () => (checkbox?.checked ? api()?.open() : api()?.close()))
      listen(variant.querySelector("[data-sink-controller]"), "click", () => api()?.open())
      for (const button of variant.querySelectorAll<HTMLElement>("[data-sink-value]")) {
        listen(button, "click", () =>
          (getPrimitive(element)?.api as SelectApi)?.setValue(
            JSON.parse(button.dataset.sinkValue ?? "null"),
          ),
        )
      }
      listen(element, "openchange", (event) => {
        const { value, reason } = detail<{ value: boolean; reason: string }>(event)
        if (checkbox) checkbox.checked = value
        output("Last action", `open: ${value} (${reason})`)
      })
      for (const type of ["valuechange", "action"]) {
        listen(element, type, (event) => {
          const { value, reason } = detail<{ value: unknown; reason: string }>(event)
          output("Last action", `${type}: ${JSON.stringify(value)}${reason ? ` (${reason})` : ""}`)
        })
      }
      const form = variant.querySelector("form")
      listen(form, "submit", (event) => {
        event.preventDefault()
        if (form) output("Last action", serializeForm(form))
      })
    }
    return () => lifecycle.abort()
  }

  if (menu && name.startsWith("menu")) {
    listen(document, "action", (event) => {
      const target = event.target
      if (target instanceof Element && menu.contains(target)) {
        output("Last action", String(detail<{ value: unknown }>(event).value))
      }
    })

    if (name === "menu") {
      if (data) updateOptions(menu, { items: menuFixture.items })
      listen(find("#controller"), "click", () =>
        (getPrimitive(menu)?.api as MenuApi)?.open({ focus: "first" }),
      )
      Object.assign(window, {
        __visibleBeforeHydration: Array.from(menu.children).some(
          (element) => element.matches(part("content")) && element.getClientRects().length > 0,
        ),
      })
    } else if (name === "menu-groups") {
      const content = find(part("content"))
      cleanups.push(
        onItemsChange(changedMenuGroups, (next) => {
          for (const group of next) {
            const node = content?.querySelector(`[data-label="${group.label}"]`)
            if (node) content?.append(node)
          }
        }),
      )
    } else if (name === "menu-cases") {
      const state = { align: "left", journal: false }
      const group = find<HTMLElement>(part("radio-group"))
      const update = (patch: Partial<typeof state>) => {
        Object.assign(state, patch)
        if (data) {
          updateOptions(menu, { items: casesData(state) })
        } else {
          configurePart(group, { value: state.align })
        }
      }
      if (data) update({})
      listen(find("#align-right"), "click", () => update({ align: "right" }))
      listen(find("#journal"), "click", () => update({ journal: true }))
      listen(find("#shortcuts"), "click", () => updateOptions(menu, { itemShortcuts: false }))
      if (data) {
        listen(menu, "valuechange", (event) => {
          const change = detail<{ group?: string; value: string }>(event)
          if (change.group === "align") update({ align: change.value })
        })
      } else {
        listen(group, "valuechange", (event) =>
          update({ align: detail<{ value: string }>(event).value }),
        )
      }

      let selections = 0
      const pin = Array.from(menu.querySelectorAll<HTMLElement>(part("item"))).find(
        (item) => item.textContent?.trim() === "Pin",
      )
      listen(pin ?? null, "select", (event) => {
        event.preventDefault()
        output("Selections", String(++selections))
      })
      const controlled = find('[data-ui-instance-id="controlled-menu"]')
      if (controlled) {
        const setOpen = (open: boolean) => updateOptions(controlled, { open })
        listen(controlled, "openchange", (event) =>
          setOpen(detail<{ value: boolean }>(event).value),
        )
        Object.assign(window, { __closeControlled: () => setOpen(false) })
      }
    } else if (name === "menu-unmount") {
      const template = menu.querySelector<HTMLTemplateElement>("template[data-unmountable-content]")
      let content: Element | null = null
      listen(menu, "openchange", (event) => {
        const { value } = detail<{ value: boolean }>(event)
        if (value && !content) {
          content = template?.content.firstElementChild?.cloneNode(true) as Element | null
          if (content) menu.append(content)
        } else if (!value) {
          content?.remove()
          content = null
        }
        updateOptions(menu, { open: value })
      })
    } else if (name === "menu-render") {
      const renders = { watched: 0, plain: 1 }
      Object.assign(window, { __renders: renders })
      const observer = new MutationObserver((mutations) => {
        for (const { target, attributeName } of mutations) {
          if (!(target instanceof HTMLElement)) continue
          if (attributeName === "data-highlighted" && target.matches("[data-watched]")) {
            const arrow = target.querySelector("[data-highlight-arrow]")
            if (arrow) arrow.textContent = target.hasAttribute("data-highlighted") ? "→" : ""
            renders.watched++
          }
          if (attributeName === "aria-checked" && target.matches(part("checkbox-item"))) {
            const checked = target.getAttribute("aria-checked") === "true"
            target.classList.toggle("is-checked", checked)
            target.classList.toggle("is-unchecked", !checked)
          }
        }
      })
      observer.observe(menu, {
        subtree: true,
        attributes: true,
        attributeFilter: ["data-highlighted", "aria-checked"],
      })
      cleanups.push(() => observer.disconnect())
    }
  }

  if (select && name.startsWith("select")) {
    if (name === "select") {
      const options = selectOptions()
      const fromData = data || options.long || options.recent
      if (fromData) {
        const items = options.long
          ? longItems()
          : options.grouped
            ? [
                { type: "group", ...selectFixture.groups[0] },
                { type: "separator" },
                { type: "group", ...selectFixture.groups[1] },
              ]
            : selectFixture.items
        updateOptions(select, {
          items,
          ...(options.recent && { emptyItems: selectFixture.recent }),
        })
      }
      listen(select, "valuechange", (event) => {
        if (options.cancel) {
          event.preventDefault()
          return
        }
        const value = detail<{ value: unknown }>(event).value
        output("Last action", `value:${Array.isArray(value) ? value.join(",") : String(value)}`)
      })
      if (!options.long && !options.grouped) {
        cleanups.push(
          onItemsChange(changedItems, (items) => {
            if (fromData) {
              updateOptions(select, { items })
              return
            }
            const content = document.querySelector(
              '[data-slot="select-list"],[data-slot="select-content"]',
            )
            const list = content?.querySelector(part("list")) ?? content
            const previous = new Map(
              [...(list?.querySelectorAll<HTMLElement>(part("item")) ?? [])].map((item) => [
                JSON.parse(item.dataset.uiProps ?? "{}").value,
                item,
              ]),
            )
            const template = select.querySelector<HTMLTemplateElement>(
              "template[data-ui-list-template]",
            )
            for (const item of items) {
              let node = previous.get(item.value)
              if (!node) {
                node = template?.content
                  .querySelector<HTMLElement>(part("item"))
                  ?.cloneNode(true) as HTMLElement
                if (!node) continue
                configurePart(node, item)
                const label = node.querySelector(part("item-text"))
                if (label) label.textContent = item.label
              }
              list?.append(node)
              previous.delete(item.value)
            }
            for (const node of previous.values()) node.remove()
          }),
        )
      }
      listen(find("#controller"), "click", () => (getPrimitive(select)?.api as SelectApi)?.open())
      listen(form, "submit", (event) => {
        event.preventDefault()
        if (form) output("Submitted", serializeForm(form))
      })
    } else if (name === "select-render") {
      listen(select, "openchange", (event) => {
        const { value } = detail<{ value: boolean }>(event)
        const trigger = select.querySelector(part("trigger"))
        const arrow = trigger?.querySelector("[data-select-arrow]")
        if (arrow) arrow.textContent = value ? "▲" : "▼"
        trigger?.classList.toggle("is-open", value)
        trigger?.classList.toggle("is-closed", !value)
      })
    }
  }

  if (name === "trigger-menu") {
    for (const element of root.querySelectorAll<HTMLElement>(owner("trigger-menu"))) {
      updateOptions(element, { triggers: fixtureTriggers() })
      listen(element, "openchange", (event) => {
        const { value, reason } = detail<{ value: boolean; reason: string }>(event)
        output("Open", `${value}:${reason}`)
      })
      listen(element, "itemselect", (event) => {
        const { value, arguments: args } = detail<{
          value: unknown
          arguments: Record<string, string>
        }>(event)
        output("Last action", selectAction(value, args ?? {}))
      })
    }
    listen(form, "submit", (event) => {
      event.preventDefault()
      if (form) output("Submitted", String(new FormData(form).get("message")))
    })
  } else if (name === "token-input") {
    const token = find(owner("token-input"))
    const triggerMenu = find(owner("trigger-menu"))
    const other = find<HTMLFormElement>("form#other")
    const options = tokenInputOptions()
    if (triggerMenu) updateOptions(triggerMenu, { triggers: tokenTriggers() })
    if (token && options.controlled)
      updateOptions(token, { value: options.value, defaultValue: undefined })
    listen(triggerMenu, "itemselect", (event) => {
      const { trigger, waitUntil } = detail<{
        trigger: string
        waitUntil(promise: Promise<unknown>): void
      }>(event)
      if (options.pending && trigger === "@") {
        const load = () => pendingSelect({ fail: options.fail })
        if (params.has("hold-pending")) {
          const ready = new Promise<void>((resolve) => {
            root.addEventListener("complete-token-selection", () => resolve(), {
              once: true,
              signal,
            })
          })
          waitUntil(ready.then(load))
        } else {
          waitUntil(load())
        }
      }
    })
    listen(token, "valuechange", (event) => {
      const { value, reason } = detail<{ value: TokenInputValue; reason: string }>(event)
      output("Last action", `${reason}:${toText(value)}`)
      if (options.controlled && token) updateOptions(token, { value })
    })
    listen(form, "submit", (event) => {
      event.preventDefault()
      if (form) output("Submitted", String(new FormData(form).get(tokenInputFixture.name)))
    })
    listen(other, "submit", (event) => {
      event.preventDefault()
      if (other) output("Submitted", `other:${new FormData(other).get(tokenInputFixture.name)}`)
    })
  }

  return () => {
    lifecycle.abort()
    cleanups.forEach((cleanup) => cleanup())
  }
}
