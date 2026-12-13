import { getPrimitive, updateOptions } from "@samaluk/ui-sdk-rails-stimulus"
import { createAlertDialogController } from "@samaluk/ui-sdk-rails-stimulus/core"
import { createConfirm, createDialogController } from "@ui-sdk/core/dialog"
import { shortcuts } from "@ui-sdk/core/shortcuts"
import { createDrawerController } from "@ui-sdk/core/drawer"
import { describeChange } from "../../../../../vendor/ui/tests/fixtures/hover-popups"
import {
  contentFor,
  popupPayloadsFixture,
} from "../../../../../vendor/ui/tests/fixtures/popup-payloads"

type Change = { value: unknown; reason: string; event?: Event; returnValue?: string }
type PopupApi = {
  open(options?: { payload?: unknown }): unknown
  close(): unknown
  setSnapPoint?(point: number | string): void
}

function mountPopups(root: HTMLElement, name: string) {
  const lifecycle = new AbortController()
  const { signal } = lifecycle
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)
  const framework = new URLSearchParams(location.search).get("framework")
  if (
    framework?.endsWith("-ssr") &&
    ["dialog", "drawer", "hover-card", "popover", "tooltip"].includes(name)
  ) {
    // Capture the visibility of the Rails markup before Stimulus connects.
    Object.assign(window, {
      __visibleBeforeHydration: !!find(`[data-slot="${name}-content"]`)?.checkVisibility(),
    })
  }
  const byId = (id: string) => find(`[data-ui-instance-id="${id}"]`)
  const owner = (primitive: string) => find(`[data-ui-primitive-value="${primitive}"]`)
  const output = find('output[aria-label="Last action"]')
  const listen = (element: Element | null, type: string, listener: EventListener) =>
    element?.addEventListener(type, listener, { signal })
  const click = (selector: string, run: () => void) => {
    listen(find(selector), "click", run)
  }
  const change = (element: HTMLElement | null, type: string, fn: (detail: Change) => void) => {
    listen(element, type, (event) => {
      if (event.target === element) fn((event as CustomEvent<Change>).detail)
    })
  }
  const action = (selector: string, message: string) => {
    click(selector, () => {
      if (output) output.textContent = message
    })
  }
  const api = (host: HTMLElement | null) => getPrimitive(host)?.api as PopupApi | undefined
  const open = (host: HTMLElement | null, payload?: unknown) =>
    api(host)?.open(payload === undefined ? undefined : { payload })

  const disposers: (() => void)[] = []
  if (name === "alignment") {
    const rowMenu = byId("row-menu")
    const detail = byId("details")
    const row = rowMenu?.querySelector(".payload")
    const description = detail?.querySelector(".payload")
    const result = find('output[aria-label="Last result"]')
    const complete = find('output[aria-label="Last complete"]')
    const last = find('output[aria-label="Last change"]')
    const tabs = byId("alignment-tabs")
    const tabOutput = find('output[aria-label="Tab changes"]')
    let tabsChanged = 0
    let rowPayload: unknown
    const showDetails = async (payload: string) => {
      const closed = (await open(detail, payload)) as
        { reason: string; returnValue?: string } | undefined
      if (result && closed) result.textContent = `${closed.reason}:${closed.returnValue ?? ""}`
    }
    change(rowMenu, "payloadchange", ({ value }) => {
      rowPayload = value
      if (row) row.textContent = `Row ${value}`
    })
    change(rowMenu, "openchangecomplete", ({ value }) => {
      if (complete) complete.textContent = value ? "open" : "closed"
    })
    change(rowMenu, "action", ({ value }) => {
      if (output) output.textContent = `${value}:${rowPayload}`
      if (value === "details") void showDetails(String(rowPayload))
    })
    change(detail, "payloadchange", ({ value }) => {
      if (description) description.textContent = `Details for ${value}`
    })
    click("#show-details", () => void showDetails("button"))
    change(byId("canvas-menu"), "action", ({ value }) => {
      if (output) output.textContent = String(value)
    })
    for (const [event, prefix] of [
      ["checkedchange", "checked"],
      ["valuechange", "value"],
    ]) {
      listen(byId("data-menu"), event, (change) => {
        const source = (change.target as Element).closest<HTMLElement>("[data-item-value]")
        if (last && source) {
          const { value } = (change as CustomEvent<Change>).detail
          last.textContent = `${prefix}:${source.dataset.itemValue}:${value}`
        }
      })
    }
    change(tabs, "valuechange", () => {
      if (tabOutput) tabOutput.textContent = String(++tabsChanged)
    })
    click("#last-section", () => {
      const tabsApi = getPrimitive(tabs)?.api as { select(value: string): void } | undefined
      tabsApi?.select("hotel")
    })
  } else if (name.endsWith("-kitchen-sink")) {
    const report = (value: string) => {
      if (output) output.textContent = value
    }
    for (const host of root.querySelectorAll<HTMLElement>("[data-popup-reports]")) {
      const content = host.querySelector("[data-sink-payload]")
      change(host, "openchange", ({ value, reason }) => {
        report(`${value ? "open" : "close"}: ${reason}`)
        if (host.dataset.popupControlled === "true") {
          queueMicrotask(() => updateOptions(host, { open: value }))
        }
      })
      change(host, "dismissattempt", ({ reason }) => report(`attempt: ${reason}`))
      change(host, "payloadchange", ({ value, event }) => {
        if (!content || !host.dataset.popupPayload) return
        const target = event?.target
        const text = target instanceof Element ? target.textContent?.trim() : String(value)
        content.textContent =
          host.dataset.popupPayload === "tooltip" ? `Open ${text}` : (text ?? "")
      })
      if (host.dataset.popupGuard === "true") {
        listen(host.querySelector("input"), "input", () =>
          updateOptions(host, { dismissible: false }),
        )
      }
      listen(host.querySelector("[data-sink-copy]"), "click", () => {
        if (content) content.textContent = "Copied"
      })
      listen(host.querySelector("[data-sink-save]"), "click", () => report("save"))
      for (const button of host.querySelectorAll<HTMLElement>("[data-drawer-snap]")) {
        listen(button, "click", () => {
          const point = button.dataset.drawerSnap
          if (point) api(host)?.setSnapPoint?.(Number.isNaN(Number(point)) ? point : Number(point))
        })
      }
    }
    const timers = new Set<ReturnType<typeof setTimeout>>()
    let tries = 0
    for (const button of root.querySelectorAll("[data-sink-async]")) {
      listen(button, "action", (event) => {
        const { waitUntil } = (event as CustomEvent<{ waitUntil(promise: Promise<void>): void }>)
          .detail
        const attempt = ++tries
        waitUntil(
          new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => {
              timers.delete(timeout)
              if (attempt % 2 === 0) resolve()
              else reject(new Error("Network error"))
            }, 1000)
            timers.add(timeout)
          }),
        )
      })
    }
    disposers.push(() => timers.forEach(clearTimeout))
    for (const control of root.querySelectorAll<HTMLElement>("[data-popup-operation]")) {
      const host = control.dataset.popupOwner ? byId(control.dataset.popupOwner) : null
      const content = host?.querySelector("[data-sink-payload]")
      listen(control, "click", () => {
        if (control.dataset.popupOperation === "close") {
          api(host)?.close()
        } else {
          open(host, "the Open button")
          if (content) {
            content.textContent =
              host?.dataset.popupPayload === "tooltip" ? "Open the Open button" : "the Open button"
          }
        }
      })
    }
  } else if (name === "dialog-viewport") {
    const openChanges: string[] = []
    Object.assign(window, { __openChanges: openChanges })
    for (const id of ["dialog", "nested"]) {
      change(byId(id), "openchange", ({ value, reason }) => {
        openChanges.push(`${id}:${value}:${reason}`)
      })
    }
  } else if (name === "dialog-patterns") {
    const rename = byId("rename")
    const details = byId("details")
    const discard = byId("discard")
    const discardController = createAlertDialogController()
    if (discard) updateOptions(discard, { controller: discardController })
    const field = rename?.querySelector("input")
    const openChanges: string[] = []
    Object.assign(window, { __openChanges: openChanges })
    for (const id of ["draft", "discard"]) {
      change(byId(id), "openchange", ({ value, reason }) => {
        openChanges.push(`${id}:${value}:${reason}`)
      })
    }
    listen(find("[data-ask-discard]"), "select", (event) => {
      const { waitUntil } = (event as CustomEvent<{ waitUntil(promise: Promise<void>): void }>)
        .detail
      waitUntil(discardController.open().then(() => {}))
    })
    change(byId("file"), "action", ({ value }) => {
      if (value === "rename") open(rename)
    })
    change(byId("edit"), "action", ({ value }) => {
      if (value === "details" && details) updateOptions(details, { open: true })
    })
    change(details, "openchange", ({ value }) => {
      if (details) queueMicrotask(() => updateOptions(details, { open: value }))
    })
    listen(field ?? null, "input", () => {
      if (rename) updateOptions(rename, { dismissible: false })
    })
    change(rename, "dismissattempt", ({ reason }) => {
      if (output) output.textContent = `attempt:${reason}`
    })
    change(rename, "openchange", ({ value, reason }) => {
      openChanges.push(`rename:${value}:${reason}`)
      if (!value && rename) queueMicrotask(() => updateOptions(rename, { dismissible: true }))
    })
    change(byId("delete"), "openchange", ({ value, reason }) => {
      openChanges.push(`delete:${value}:${reason}`)
    })
    listen(find("#delete-action"), "action", (event) => {
      const { waitUntil } = (event as CustomEvent<{ waitUntil(promise: Promise<void>): void }>)
        .detail
      waitUntil(
        new Promise<void>((resolve, reject) => {
          Object.assign(window, {
            __action: { resolve, reject: (message: string) => reject(new Error(message)) },
          })
        }),
      )
    })
    action("#chat", "chat")
    disposers.push(
      shortcuts.register("mod+j", () => {
        if (output) output.textContent = "page shortcut"
      }),
      shortcuts.register("/", () => {
        if (output) output.textContent = "slash"
      }),
    )
    if (field)
      disposers.push(
        shortcuts.register(
          "mod+s",
          () => {
            if (output) output.textContent = "saved"
          },
          { layer: field, allowInInput: true },
        ),
      )
  } else if (name === "tooltips-perf") {
    click("#mount-tips", () => {
      const template = root.querySelector<HTMLTemplateElement>("#tooltip-rows")
      if (template) template.replaceWith(template.content)
    })
  } else if (name === "dialog") {
    const dialog = byId("dialog")
    const alert = byId("alert")
    const nested = byId("nested")
    const controller = createDialogController()
    const confirm = createConfirm()
    if (dialog) updateOptions(dialog, { controller })
    if (alert) updateOptions(alert, { controller: confirm.controller })
    const openChanges: string[] = []
    Object.assign(window, {
      dialog: controller,
      confirmDelete: confirm,
      __openChanges: openChanges,
    })
    change(dialog, "openchange", ({ value, reason, returnValue }) => {
      openChanges.push(`dialog:${value}:${reason}`)
      if (!value && returnValue && output) output.textContent = returnValue
    })
    change(nested, "openchange", ({ value, reason }) =>
      openChanges.push(`nested:${value}:${reason}`),
    )
    click("#controller", () => controller.open())
    click("#remove", () => dialog?.querySelector('[data-ui-part="trigger"]')?.remove())
    action("#save", "save")
    action("#delete", "delete")
  } else if (name === "drawer") {
    const drawer = byId("drawer")
    const nested = byId("nested")
    const controller = createDrawerController()
    if (drawer) updateOptions(drawer, { controller })
    const stateButton = find("#open-drawer-from-state")
    const autoFocus = drawer?.querySelector<HTMLInputElement>("[data-drawer-autofocus]")
    const nestedOpener = find("#open-nested-drawer")
    if (nested && nestedOpener) {
      const nestedController = createDrawerController()
      updateOptions(nested, { controller: nestedController })
      listen(nestedOpener, "click", () => nestedController.open())
    }
    if (drawer && stateButton) {
      listen(stateButton, "click", () => {
        stateButton.focus()
        updateOptions(drawer, { open: true })
        autoFocus?.focus({ preventScroll: true })
      })
      change(drawer, "openchange", ({ value }) => {
        queueMicrotask(() => updateOptions(drawer, { open: value }))
      })
    }
    const log: string[] = []
    Object.assign(window, { drawer: controller, __drawerLog: log })
    change(drawer, "openchange", ({ value, reason }) => log.push(`drawer:${value}:${reason}`))
    change(nested, "openchange", ({ value, reason }) => log.push(`nested:${value}:${reason}`))
    change(drawer, "snappointchange", ({ value, reason }) => log.push(`${value}:${reason}`))
    change(drawer, "dismissattempt", ({ reason }) => log.push(`attempt:${reason}`))
    click("#controller", () => controller.open())
    listen(find("#grow"), "click", (event) => {
      const element = document.createElement("p")
      element.className = "more"
      element.textContent = "More details about the goal."
      const button = event.currentTarget as HTMLElement
      button.after(element)
    })
    action("#submit", "submit")
    action("#page", "page")
  } else if (name === "popover") {
    const popover = byId("fixture-popover")
    const nested = byId("nested-popover")
    const autofocus = popover?.querySelector<HTMLInputElement>("[data-popover-autofocus]")
    click("#open-nested-popover", () => open(nested))
    change(popover, "openchange", ({ value }) => {
      if (value) queueMicrotask(() => autofocus?.focus({ preventScroll: true }))
    })
    const log: string[] = []
    Object.assign(window, { __popoverLog: log })
    change(popover, "dismissattempt", ({ reason }) => log.push(`attempt:${reason}`))
    click("#controller", () => open(popover))
    click("#remove", () => popover?.querySelector('[data-ui-part="trigger"]')?.remove())
    change(byId("fixture-popover-menu"), "action", ({ value }) => {
      if (output) output.textContent = String(value)
    })
    action("#save", "save")
    action("#archive", "archive")
  } else if (name === "hover-card") {
    change(owner("hover-card"), "openchange", ({ value, reason }) => {
      if (output) output.textContent = `${value ? "open" : "close"}: ${reason}`
    })
  } else if (name === "tooltip") {
    click("#controller", () => open(byId("save")))
    action("#save-button", "save")
    click("#publish", () => {
      if (output && find("#publish")?.getAttribute("aria-disabled") !== "true") {
        output.textContent = "publish"
      }
    })
  } else if (name === "hover-popups") {
    const lastChange = find('output[aria-label="Last change"]')
    for (const [primitive, label, message] of [
      ["tooltip", "tooltip", "Tip"],
      ["hover-card", "hover card", "Card"],
      ["popover", "popover", ""],
    ]) {
      const host = owner(primitive)
      const content = host?.querySelector('[data-ui-part="content"]')
      change(host, "openchange", ({ value, event }) => {
        if (value && lastChange) lastChange.textContent = describeChange(label, "open", event)
      })
      change(host, "payloadchange", ({ value, event }) => {
        if (message && content) content.textContent = `${message} for ${value}`
        if (lastChange) lastChange.textContent = describeChange(label, `payload ${value}`, event)
      })
    }
  } else if (name === "popup-payloads") {
    const lastOpen = find('output[aria-label="Last open"]')
    const lastPayload = find('output[aria-label="Last payload"]')
    for (const primitive of ["menu", "popover", "dialog", "drawer"]) {
      const host = owner(primitive)
      const content = host?.querySelector("[data-payload-output]")
      change(host, "openchange", ({ value, event }) => {
        if (value && lastOpen) lastOpen.textContent = describeChange(primitive, "open", event)
      })
      change(host, "payloadchange", ({ value, event }) => {
        if (content) content.textContent = contentFor(value)
        if (lastPayload)
          lastPayload.textContent = describeChange(primitive, `payload ${value}`, event)
      })
    }
    click("#show-linus", () => open(owner("popover"), popupPayloadsFixture.popover.show.payload))
  }
  return () => {
    lifecycle.abort()
    disposers.forEach((dispose) => dispose())
  }
}

export { mountPopups as mount }
