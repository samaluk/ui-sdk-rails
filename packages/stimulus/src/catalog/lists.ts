import { bindScrollPicker, type Part, type Primitive, type PrimitiveInstance } from "@ui-sdk/core"
import { autocomplete } from "@ui-sdk/core/autocomplete"
import { combobox, type ComboboxApi, type ComboboxValueState } from "@ui-sdk/core/combobox"
import { command } from "@ui-sdk/core/command"
import { listbox, type ListboxApi } from "@ui-sdk/core/listbox"
import {
  comboboxChips,
  comboboxArrow,
  comboboxClear,
  comboboxCreate,
  comboboxEmpty,
  comboboxItemIndicator,
  comboboxItemIcons,
  comboboxItemText,
  comboboxSelectAll,
  comboboxStatus,
  comboboxTrigger,
  comboboxValue,
  partState,
  selectAllKey,
} from "@ui-sdk/core/renderer"
import type {
  Attributes,
  PartContext,
  PrimitiveCatalog,
  PrimitiveConfiguration,
  PrimitiveContext,
} from "../registry"
import { isMorphDisposing, onMorphRefresh } from "../morph-state"
import { commandListData, listTemplatePart, mountListData, listPartProps } from "./list-data"
import { mountListboxValidation, mountListForm } from "./list-form"

function comboboxProps(context: PartContext, props: Readonly<Attributes>) {
  if (context.slot === "select-all") {
    const group = context.parentProps("group")?.id
    return { id: selectAllKey(typeof group === "string" ? group : undefined), ...props }
  }
  if (context.slot === "create" || context.slot === "chips-overflow") {
    return { text: !context.partElement.textContent?.trim(), ...props }
  }
  return listPartProps(context, props)
}

function renderListPart(element: HTMLElement, part: { slot: string }) {
  if (part.slot === "empty") element.hidden = !element.hasAttribute("data-empty")
}

const renderedSummaries = new WeakSet<HTMLElement>()

function renderComboboxPart(element: HTMLElement, part: Part) {
  renderListPart(element, part)
  if (part.slot !== "value" || (!renderedSummaries.has(element) && element.childElementCount))
    return
  if (!renderedSummaries.has(element) && element.textContent?.trim()) return
  const { label } = partState(part) as ComboboxValueState
  renderedSummaries.add(element)
  if (element.textContent !== label) element.textContent = label
}

function mountChips(context: PrimitiveContext, instance: PrimitiveInstance) {
  const root = context.element
  const api = instance.api as ComboboxApi
  const managed = new Map<string, HTMLElement>()
  const originals = new Map<HTMLElement, HTMLElement>()
  const sample = new WeakMap<HTMLElement, { label: Text; remove: HTMLElement }>()
  let active = true
  let pending = false

  function parts(chip: HTMLElement, label: string) {
    let current = sample.get(chip)
    if (!current) {
      let remove = chip.querySelector<HTMLElement>('[data-ui-part="chip-remove"]')
      if (!remove) {
        remove = listTemplatePart(root, "chip-remove", "button")
        remove.setAttribute("type", "button")
        if (!remove.textContent?.trim()) remove.textContent = "×"
        chip.append(remove)
      }
      let labelNode = Array.from(chip.childNodes).find(
        (child): child is Text => child.nodeType === Node.TEXT_NODE,
      )
      if (!labelNode) {
        labelNode = root.ownerDocument.createTextNode("")
        chip.prepend(labelNode)
      }
      current = { label: labelNode, remove }
      sample.set(chip, current)
    }
    if (current.label.textContent !== label) current.label.textContent = label
    current.remove.setAttribute("aria-label", `Remove ${label}`)
  }

  function apply() {
    if (!active) return
    const chips = context.partElements("chips")[0]
    if (!chips) return
    for (const chip of chips.querySelectorAll<HTMLElement>(
      ':scope > [data-ui-part="chip"][data-ui-auto-chip]',
    )) {
      const { value } = JSON.parse(chip.dataset.uiProps ?? "{}") as { value?: string }
      if (value !== undefined && !managed.has(value)) {
        managed.set(value, chip)
        originals.set(chip, chip.cloneNode(true) as HTMLElement)
      }
    }
    const hasAuthored = Array.from(chips.querySelectorAll('[data-ui-part="chip"]')).some(
      (chip) => !chip.hasAttribute("data-ui-auto-chip"),
    )
    const selection = api.internal.selection
    const values = hasAuthored ? [] : selection.values()
    const keys = hasAuthored ? [] : selection.keys()
    const wanted = new Set(keys)
    for (const [key, chip] of managed) {
      if (!wanted.has(key)) {
        chip.remove()
        managed.delete(key)
      }
    }
    const marker = chips.querySelector(
      ':scope > [data-ui-part="chips-overflow"], :scope > [data-ui-part="input"]',
    )
    let anchor: ChildNode | null = marker
    for (let index = keys.length - 1; index >= 0; index -= 1) {
      const key = keys[index]
      let chip = managed.get(key)
      if (!chip) {
        chip = listTemplatePart(root, "chip", "div")
        chip.setAttribute("data-ui-auto-chip", "")
        chip.dataset.uiProps = JSON.stringify({ value: values[index] })
        managed.set(key, chip)
      }
      parts(chip, api.internal.labelOf(values[index]))
      if (chip.parentNode !== chips || chip.nextSibling !== anchor) chips.insertBefore(chip, anchor)
      anchor = chip
    }
  }

  function schedule() {
    if (pending) return
    pending = true
    queueMicrotask(() => {
      pending = false
      apply()
    })
  }

  const stop = instance.subscribe(schedule)
  const stopMorph = onMorphRefresh(root, () => {
    managed.clear()
    originals.clear()
    apply()
  })
  schedule()
  return () => {
    active = false
    stop()
    stopMorph()
    if (isMorphDisposing(root)) return
    const chips = context.partElements("chips")[0]
    for (const chip of managed.values()) chip.remove()
    const marker =
      chips?.querySelector(
        ':scope > [data-ui-part="chips-overflow"], :scope > [data-ui-part="input"]',
      ) ?? null
    for (const chip of originals.values()) chips?.insertBefore(chip, marker)
  }
}

const sheetParts = new WeakMap<HTMLElement, { viewport?: HTMLElement; header?: HTMLElement }>()

function removeEmpty(element: HTMLElement | undefined) {
  if (!element) return
  queueMicrotask(() => {
    if (!element.children.length) element.remove()
  })
}

const popupTarget: NonNullable<PrimitiveConfiguration["portalTarget"]> = (
  context,
  instance,
  part,
  container,
) => {
  const root = context.element
  const state = instance.get() as { presentation?: string; mounted?: boolean; open?: boolean }
  let sheet = sheetParts.get(root)
  if (state.presentation !== "sheet" || !state.mounted) {
    removeEmpty(sheet?.viewport)
    removeEmpty(sheet?.header)
    return part.slot === "content" ? container : null
  }
  if (!sheet) {
    sheet = {}
    sheetParts.set(root, sheet)
  }
  if (part.slot === "input") {
    // The core keeps the sheet mounted through its exit. The input returns
    // immediately so it can receive typing and open the list again.
    if (!state.open) {
      removeEmpty(sheet.header)
      return null
    }
    const content = context.partElements("content")[0]
    if (!content) return null
    if (!sheet.header) {
      sheet.header = root.ownerDocument.createElement("div")
      sheet.header.setAttribute("data-slot", `${instance.name}-header`)
    }
    if (sheet.header.parentNode !== content) content.prepend(sheet.header)
    return sheet.header
  }
  if (!sheet.viewport) {
    sheet.viewport = root.ownerDocument.createElement("div")
    sheet.viewport.setAttribute("data-slot", `${instance.name}-viewport`)
  }
  const destination = container ?? root
  if (sheet.viewport.parentNode !== destination) destination.append(sheet.viewport)
  return sheet.viewport
}

function cleanSheet(root: HTMLElement) {
  const sheet = sheetParts.get(root)
  // The adapter restores its portaled parts as part of the same disconnect.
  removeEmpty(sheet?.viewport)
  removeEmpty(sheet?.header)
  sheetParts.delete(root)
}

const popup = {
  defaults: { loop: true, dismissible: true },
  portal: ["content", "input"],
  portalTarget: popupTarget,
  props: listPartProps,
  render: renderListPart,
}

export const comboboxConfiguration: PrimitiveConfiguration & { primitive: Primitive } = {
  ...popup,
  primitive: combobox,
  features: [
    comboboxArrow,
    comboboxChips,
    comboboxClear,
    comboboxCreate,
    comboboxEmpty,
    comboboxItemIndicator,
    comboboxItemIcons,
    comboboxItemText,
    comboboxSelectAll,
    comboboxStatus,
    comboboxTrigger,
    comboboxValue,
  ],
  props: comboboxProps,
  render: renderComboboxPart,
  mount(context: PrimitiveContext, instance: PrimitiveInstance) {
    const cleanup = [
      mountListForm(context, instance),
      mountListData(context, instance),
      mountChips(context, instance),
    ]
    return () => {
      for (const stop of cleanup) stop()
      for (const value of context.partElements("value")) {
        if (renderedSummaries.delete(value)) value.textContent = ""
      }
      cleanSheet(context.element)
    }
  },
}

export const lists: PrimitiveCatalog = {
  combobox: comboboxConfiguration,
  autocomplete: {
    ...popup,
    primitive: autocomplete,
    mount(context, instance) {
      const data = mountListData(context, instance)
      return () => {
        data()
        cleanSheet(context.element)
      }
    },
  },
  command: {
    primitive: command,
    defaults: { loop: true },
    props(context, props) {
      const page = context.slot === "item" ? context.parentProps("page") : undefined
      return listPartProps(context, page ? { inPage: page.value ?? null, ...props } : props)
    },
    render: renderListPart,
    mount(context, instance) {
      return mountListData(context, instance, { data: commandListData })
    },
  },
  listbox: {
    primitive: listbox,
    defaults: { loop: true, keepInView: true },
    props: listPartProps,
    mount(context, instance) {
      const form = mountListForm(context, instance)
      const validation = mountListboxValidation(context, instance)
      const data = mountListData(context, instance, { slot: "root" })
      const api = instance.api as ListboxApi
      const picker = context.element.hasAttribute("data-ui-scroll-picker")
        ? bindScrollPicker(context.element, {
            onSelect(index) {
              const entry = api.internal.listbox.entries()[index]
              if (entry) api.setValue(entry.value)
            },
          })
        : undefined
      return () => {
        picker?.()
        validation?.()
        form()
        data()
      }
    },
  },
}
