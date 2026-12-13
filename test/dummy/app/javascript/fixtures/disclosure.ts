import type { AccordionApi } from "@ui-sdk/core/accordion"
import type { CollapsibleApi } from "@ui-sdk/core/collapsible"
import type { TabsApi } from "@ui-sdk/core/tabs"
import { getPrimitive, updateOptions } from "@samaluk/ui-sdk-rails-stimulus"

type Change = CustomEvent<{
  value: string | string[] | boolean | null
  reason: string
  source: string
}>

function mountDisclosure(root: HTMLElement, name: string) {
  if (name === "tab-lists-perf") {
    const template = root.querySelector<HTMLTemplateElement>("[data-tabs-template]")!
    const mount = root.querySelector<HTMLButtonElement>("[data-mount-tabs]")!
    const lists = root.querySelector<HTMLElement>("[data-tabs-lists]")!
    const show = () => lists.replaceChildren(template.content.cloneNode(true))
    mount.addEventListener("click", show)
    return () => mount.removeEventListener("click", show)
  }
  if (name.endsWith("-kitchen-sink")) return mountKitchenSink(root, name)

  const primitive = name.split("-")[0] === "navigation" ? "navigation-menu" : name.split("-")[0]
  const host = root.querySelector<HTMLElement>(`[data-ui-primitive-value="${primitive}"]`)
  if (!host) return

  const abort = new AbortController()
  const signal = abort.signal
  const cancel = new URLSearchParams(location.search).get("cancel")
  const show = (label: string, value: string) => {
    const output = Array.from(root.querySelectorAll("output")).find(
      (element) => element.getAttribute("aria-label") === label,
    )
    if (output) output.textContent = value
  }

  if (name.startsWith("tabs")) {
    root.querySelector("#controller")?.addEventListener(
      "click",
      () => {
        ;(getPrimitive(host)?.api as TabsApi | undefined)?.select("notifications")
      },
      { signal },
    )
    host.addEventListener(
      "valuechange",
      (event) => {
        const { value, reason } = (event as Change).detail
        if (value === cancel) {
          event.preventDefault()
          return
        }
        show("Last action", String(value ?? ""))
        show("Reason", reason)
      },
      { signal },
    )
  }

  if (name.startsWith("accordion")) {
    const api = () => getPrimitive(host)?.api as AccordionApi | undefined
    root
      .querySelector("#controller")
      ?.addEventListener("click", () => api()?.open("support"), { signal })
    root.querySelector("#toggle-warranty")?.addEventListener(
      "click",
      () => {
        const item = host.querySelector<HTMLElement>('[data-fixture-item="warranty"]')
        if (!item) return
        const props = JSON.parse(item.dataset.uiProps ?? "{}") as { disabled?: boolean }
        item.dataset.uiProps = JSON.stringify({ ...props, disabled: !props.disabled })
      },
      { signal },
    )
    root.addEventListener(
      "click",
      (event) => {
        const button = (event.target as Element).closest<HTMLElement>("[data-close]")
        if (button?.dataset.close) api()?.close(button.dataset.close)
      },
      { signal },
    )
    host.addEventListener(
      "valuechange",
      (event) => {
        const value = (event as Change).detail.value as string[]
        if (cancel && value.includes(cancel) && !api()?.getValue().includes(cancel)) {
          event.preventDefault()
          return
        }
        show("Last action", value.length ? value.join(",") : "none")
      },
      { signal },
    )
    host.addEventListener(
      "openchangecomplete",
      (event) => {
        const item = (event.target as HTMLElement).dataset.fixtureItem
        if (item)
          show("Last completed", `${item} ${(event as Change).detail.value ? "open" : "closed"}`)
      },
      { signal },
    )
  }

  if (name.startsWith("collapsible")) {
    const api = () => getPrimitive(host)?.api as CollapsibleApi | undefined
    root.addEventListener(
      "click",
      (event) => {
        const target = event.target as Element
        if (target.closest("[data-close]")) api()?.close()
        if (target.closest("[data-toggle]")) api()?.toggle()
      },
      { signal },
    )
    host.addEventListener(
      "openchange",
      (event) => {
        const { value, reason, source } = (event as Change).detail
        if (cancel === (value ? "open" : "close")) {
          event.preventDefault()
          return
        }
        show("Last action", value ? "open" : "closed")
        show("Last reason", reason)
        show("Last source", source)
      },
      { signal },
    )
    host.addEventListener(
      "openchangecomplete",
      (event) => {
        show("Last completed", (event as Change).detail.value ? "open" : "closed")
      },
      { signal },
    )
  }

  if (primitive === "toolbar") {
    root
      .querySelector("#focus")
      ?.addEventListener("click", () => getPrimitive(host)?.api.focus(), { signal })
    root.querySelector("#unlock")?.addEventListener(
      "click",
      () => {
        for (const group of root.querySelectorAll<HTMLElement>(".locked")) {
          group.dataset.uiProps = JSON.stringify({ disabled: false })
        }
      },
      { signal },
    )
    host.addEventListener(
      "valuechange",
      (event) => {
        const target = event.target as HTMLElement
        const { value } = (event as Change).detail
        if (target.id === "size") {
          show("Last action", `size: ${String(value)}`)
        } else if (Array.isArray(value)) {
          show("Last action", `${target.getAttribute("aria-label")}: ${value.join(", ") || "none"}`)
        }
      },
      { signal },
    )
    host.addEventListener(
      "pressedchange",
      (event) => {
        if ((event.target as HTMLElement).id === "spellcheck") {
          show("Last action", `spellcheck: ${(event as Change).detail.value ? "on" : "off"}`)
        }
      },
      { signal },
    )
    host.addEventListener(
      "action",
      (event) => {
        show("Last action", `font: ${String((event as Change).detail.value)}`)
      },
      { signal },
    )
    host.addEventListener(
      "click",
      (event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>("[data-action-name]")
        if (button && !event.defaultPrevented && button.getAttribute("aria-disabled") !== "true") {
          show("Last action", button.dataset.actionName!)
        }
      },
      { signal },
    )
  }

  if (primitive === "menubar") {
    if (new URLSearchParams(location.search).has("menus-first")) {
      host.removeAttribute("data-controller")
      const lastMenu = host.querySelectorAll('[data-ui-primitive-value="menu"]')
      lastMenu.item(lastMenu.length - 1)?.addEventListener(
        "ui:connect",
        () => {
          host.dataset.controller = "ui"
        },
        { signal, once: true },
      )
    }
    host.addEventListener(
      "action",
      (event) => {
        show("Last action", String((event as Change).detail.value))
      },
      { signal },
    )
    host.addEventListener(
      "checkedchange",
      (event) => {
        const item = event.target as HTMLElement
        if (item.dataset.uiPart !== "checkbox-item") return
        const { value } = JSON.parse(item.dataset.uiProps ?? "{}") as { value: string }
        show("Last action", `${value}: ${(event as Change).detail.value ? "on" : "off"}`)
      },
      { signal },
    )
    host.addEventListener(
      "valuechange",
      (event) => {
        if ((event.target as HTMLElement).dataset.uiPart === "radio-group") {
          show("Last action", `profile: ${String((event as Change).detail.value)}`)
        }
      },
      { signal },
    )
  }

  if (primitive === "navigation-menu") {
    const before = root.querySelector<HTMLElement>('.nav-content a[href="#analytics"]')
    Object.assign(window, {
      __visibleBeforeHydration: !!before?.getClientRects().length,
    })
    for (const link of root.querySelectorAll<HTMLAnchorElement>("a[data-router]")) {
      link.addEventListener(
        "click",
        (event) => {
          event.preventDefault()
          history.pushState(null, "", link.href)
        },
        { signal },
      )
    }
    const bound = name === "navigation-menu-bound"
    const setValue = (value: string | null) => updateOptions(host, { value })
    if (bound) {
      Object.assign(window, { setNavigationMenuValue: setValue })
      const completed: boolean[] = []
      host.addEventListener(
        "openchangecomplete",
        (event) => {
          if (event.target !== host) return
          completed.push(!!(event as Change).detail.value)
          show("Completed", completed.join(","))
        },
        { signal },
      )
    }
    host.addEventListener(
      "valuechange",
      (event) => {
        if (event.target !== host) return
        const { value, reason } = (event as Change).detail
        if (bound) {
          queueMicrotask(() => setValue(value as string | null))
        } else {
          show("Last action", `${value ?? "close"}: ${reason}`)
        }
      },
      { signal },
    )
  }

  return () => abort.abort()
}

function mountKitchenSink(root: HTMLElement, name: string) {
  const abort = new AbortController()
  const signal = abort.signal
  if (name === "navigation-menu-kitchen-sink") mountNavigationKitchen(root, signal)

  for (const card of root.querySelectorAll<HTMLElement>("[data-variant]")) {
    const owner = card.querySelector<HTMLElement>("[data-ui-primitive-value]")
    if (!owner) continue

    const variant = card.dataset.variant
    const cancels = card.dataset.cancels
    const output = card.querySelector<HTMLOutputElement>("[data-variant-output]")
    const log = (message: string) => {
      if (output) output.textContent = message
    }

    card.addEventListener(
      "click",
      (event) => {
        const button = (event.target as Element).closest<HTMLElement>(
          "[data-kit-action], [data-grow]",
        )
        if (!button) return
        if (button.hasAttribute("data-grow")) {
          const parent = button.parentElement!
          const paragraph = document.createElement("p")
          paragraph.textContent = `Line ${parent.querySelectorAll("p").length + 1}`
          button.before(paragraph)
          return
        }
        const action = button.dataset.kitAction
        const api = getPrimitive(owner)?.api
        if (!api) return

        if (action === "reverse") {
          const items = owner.querySelectorAll(":scope > [data-ui-part='item']")
          owner.append(...Array.from(items).reverse())
        } else if (action === "openB" || action === "closeB") {
          const value = action === "openB" ? ["b"] : []
          if (variant === "controlled") updateOptions(owner, { value })
          else api[action === "openB" ? "open" : "close"]("b")
        } else if (name === "collapsible-kitchen-sink" && variant === "controlled") {
          const open = action === "open" || (action === "toggle" && !api.isOpen())
          updateOptions(owner, { open })
        } else if (action && typeof api[action] === "function") {
          log(String(api[action]()))
        }
      },
      { signal },
    )

    if (name === "accordion-kitchen-sink") {
      owner.addEventListener(
        "valuechange",
        (event) => {
          if (event.target !== owner) return
          const { value } = (event as Change).detail
          const values = value as string[]
          if (variant === "cancel" && cancels && values.includes(cancels)) {
            event.preventDefault()
            return
          }
          if (variant === "controlled") queueMicrotask(() => updateOptions(owner, { value }))
          log(`Value changed to ${values.join(", ") || "none"}`)
        },
        { signal },
      )
      owner.addEventListener(
        "openchange",
        (event) => {
          const item = event.target as HTMLElement
          if (variant === "item-cancel" && item.dataset.fixtureItem === cancels)
            event.preventDefault()
        },
        { signal },
      )
      owner.addEventListener(
        "openchangecomplete",
        (event) => {
          const item = event.target as HTMLElement
          const { value } = (event as Change).detail
          log(`${item.dataset.fixtureItem} ${value ? "open" : "closed"}`)
        },
        { signal },
      )
    }

    if (name === "collapsible-kitchen-sink") {
      owner.addEventListener(
        "openchange",
        (event) => {
          const { value } = (event as Change).detail
          const next = value ? "open" : "close"
          if (cancels === next) {
            event.preventDefault()
            return
          }
          if (variant === "controlled") queueMicrotask(() => updateOptions(owner, { open: value }))
          log(`Changing to ${next}`)
        },
        { signal },
      )
      owner.addEventListener(
        "openchangecomplete",
        (event) => {
          log((event as Change).detail.value ? "Opened" : "Closed")
        },
        { signal },
      )
    }
  }
  return () => abort.abort()
}

function mountNavigationKitchen(root: HTMLElement, signal: AbortSignal) {
  for (const control of root.querySelectorAll<HTMLSelectElement>("[data-nav-control]")) {
    const owner = document.getElementById(control.dataset.navControl!)
    if (!owner) continue
    const set = (value: string | null) => updateOptions(owner, { value })
    control.addEventListener("change", () => set(control.value || null), { signal })
    owner.addEventListener(
      "valuechange",
      (event) => {
        if (event.target !== owner) return
        const value = (event as Change).detail.value as string | null
        control.value = value ?? ""
        queueMicrotask(() => set(value))
      },
      { signal },
    )
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-nav-action]")) {
    const owner = document.getElementById(button.dataset.navOwner!)
    button.addEventListener(
      "click",
      () => {
        getPrimitive(owner)?.api.setValue(button.dataset.navAction || null)
      },
      { signal },
    )
  }

  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-nav-more]")) {
    button.addEventListener(
      "click",
      () => {
        const content = button.closest<HTMLElement>("[data-ui-part='content']")
        const list = content?.querySelector("[data-nav-links]")
        const template = content?.querySelector<HTMLTemplateElement>("[data-nav-more-links]")
        if (!content || !list || !template) return

        const grown = content.toggleAttribute("data-grown")
        if (grown) list.append(template.content.cloneNode(true))
        else list.querySelectorAll("[data-added]").forEach((item) => item.remove())
        button.textContent = grown ? "Show less" : "Show more"
      },
      { signal },
    )
  }
}

export function afterConnect(root: HTMLElement, name: string) {
  if (name !== "menubar") return
  const host = root.querySelector<HTMLElement>('[data-ui-primitive-value="menubar"]')
  if (!host) return

  const exposeController = () => Object.assign(window, { __menubar: getPrimitive(host)?.api })
  if (getPrimitive(host)) exposeController()
  else host.addEventListener("ui:connect", exposeController, { once: true })
}

export { mountDisclosure as mount }
