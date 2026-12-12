import { formatShortcut, type PrimitiveInstance } from "@ui-sdk/core"
import { menu } from "@ui-sdk/core/menu"
import {
  menuArrow,
  menuCheckable,
  menuContextTrigger,
  menuItemIcons,
  selectAllKey,
  selectArrow,
  selectClear,
  selectEmpty,
  selectItemIndicator,
  selectItemIcons,
  selectItemText,
  selectSearch,
  selectSelectAll,
  selectStatus,
} from "@ui-sdk/core/renderer"
import { select } from "@ui-sdk/core/select"
import {
  fromText,
  tokenInput,
  type Token,
  type TokenInputApi,
  type TokenCodec,
  type TokenInputValue,
} from "@ui-sdk/core/token-input"
import { triggerMenu, type TriggerMenuApi } from "@ui-sdk/core/trigger-menu"
import type { Attributes, PartContext, PrimitiveCatalog, PrimitiveContext } from "../registry"
import { menubarContext } from "./disclosure"
import { mountListData, listPartProps } from "./list-data"
import { mountListForm } from "./list-form"
import { mountMenuData } from "./menu-data"
import { removeSheetViewport, sheetViewport } from "./viewport"

const owner = (name: string) => `[data-ui-primitive-value="${name}"]`

function menuProps(context: PartContext, props: Readonly<Attributes>) {
  const { slot, parentProps } = context
  if (slot === "radio-group") {
    return { ...props, id: props.name ?? props.id, name: props.name ?? props.id }
  }
  if (slot === "group-label") {
    return {
      ...props,
      group: props.group ?? parentProps("group")?.id ?? parentProps("radio-group")?.name,
    }
  }
  if (slot === "radio-item") {
    // A radio reads the surrounding group's controlled value as well as state.
    return { ...props, groupValue: parentProps("radio-group")?.value }
  }
  if (slot === "item-indicator") {
    const radio = parentProps("radio-item")
    const checkbox = parentProps("checkbox-item")
    return {
      ...props,
      item: props.item ?? (radio ? "radio-item" : "checkbox-item"),
      itemKey: props.itemKey ?? radio?.value ?? checkbox?.value,
      group: props.group ?? radio?.group ?? parentProps("radio-group")?.name,
      groupValue: radio?.groupValue,
    }
  }
  return { ...props }
}

const addedShortcuts = new WeakMap<HTMLElement, HTMLElement>()

function showShortcut(element: HTMLElement, shortcut: unknown) {
  const current = addedShortcuts.get(element)
  if (typeof shortcut !== "string" || !shortcut) {
    current?.remove()
    addedShortcuts.delete(element)
    return
  }
  if (current?.parentElement !== element && element.querySelector('[data-ui-part="shortcut"]')) {
    return
  }
  const glyph = current ?? element.ownerDocument.createElement("span")
  const text = formatShortcut(shortcut)
  if (glyph.textContent !== text) {
    glyph.textContent = text
  }
  // A morph can remove the generated span, so append it again when detached.
  if (glyph.parentElement !== element) {
    glyph.dataset.uiPart = "shortcut"
    element.append(glyph)
    addedShortcuts.set(element, glyph)
  }
}

function removeShortcuts(items: HTMLElement[]) {
  for (const item of items) {
    addedShortcuts.get(item)?.remove()
    addedShortcuts.delete(item)
  }
}

const tokenValues = new WeakMap<
  HTMLElement,
  Map<
    string,
    {
      source: string
      codec?: TokenCodec
      value: TokenInputValue
    }
  >
>()

function tokenOptions({ element }: PrimitiveContext, options: Readonly<Attributes>) {
  const next = { ...options }
  const codec = next.codec as TokenCodec | undefined
  let parsed = tokenValues.get(element)
  if (!parsed) tokenValues.set(element, (parsed = new Map()))
  for (const key of ["value", "defaultValue"]) {
    const source = next[key]
    if (typeof source !== "string") continue
    let entry = parsed.get(key)
    if (!entry || entry.source !== source || entry.codec !== codec) {
      entry = { source, codec, value: fromText(source, codec) }
      parsed.set(key, entry)
    }
    next[key] = entry.value
  }
  return next
}

function mountTokens(context: PrimitiveContext, instance: PrimitiveInstance) {
  const template = context.element.querySelector<HTMLTemplateElement>(
    ":scope > template[data-ui-token-template]",
  )
  if (!template) {
    return
  }
  const api = instance.api as TokenInputApi
  api.internal.setCustom(true)
  const rendered = new WeakMap<HTMLElement, Token>()
  const render = () => {
    for (const { host, token } of api.internal.hosts()) {
      if (rendered.get(host) === token) {
        continue
      }
      rendered.set(host, token)
      if (!host.firstChild) {
        host.append(template.content.cloneNode(true))
      }
      for (const el of host.querySelectorAll("[data-token-label]")) {
        el.textContent = token.label
      }
    }
  }
  render()
  return instance.subscribe(render)
}

export const menus: PrimitiveCatalog = {
  menu: {
    primitive: menu,
    rootPart: false,
    defaults: { loop: true, itemShortcuts: true, dismissible: true },
    features: [menuCheckable, menuContextTrigger, menuItemIcons, menuArrow],
    portal: ["content"],
    portalTarget: sheetViewport,
    options({ element, getPrimitive, closestOwner }, options) {
      const parent = closestOwner(owner("menu"))
      return {
        ...options,
        parent: options.parent ?? (options.submenu ? getPrimitive(parent ?? null)?.api : undefined),
        menubar: options.menubar ?? menubarContext(element, getPrimitive),
      }
    },
    props: menuProps,
    mount(context, instance) {
      const stopData = mountMenuData(context, instance)
      return () => {
        stopData?.()
        removeShortcuts(context.partElements("item"))
        removeSheetViewport(context.element)
      }
    },
    render(element, part) {
      if (part.slot === "item") {
        showShortcut(element, part.props.shortcut)
      }
    },
  },
  select: {
    primitive: select,
    defaults: { loop: true, dismissible: true },
    features: [
      selectArrow,
      selectClear,
      selectEmpty,
      selectItemIndicator,
      selectItemIcons,
      selectItemText,
      selectSearch,
      selectSelectAll,
      selectStatus,
    ],
    portal: ["content"],
    portalTarget: sheetViewport,
    mount(context, instance) {
      const stopData = mountListData(context, instance, {
        slot: context.partElements("list").length ? "list" : "content",
      })
      const stopForm = mountListForm(context, instance)
      return () => {
        stopData()
        stopForm()
        removeSheetViewport(context.element)
      }
    },
    props(context, props) {
      if (context.slot === "select-all") {
        const group = context.parentProps("group")?.id
        return {
          ...props,
          id: props.id ?? selectAllKey(typeof group === "string" ? group : undefined),
        }
      }
      if (context.slot === "value") {
        return { ...props, text: props.text ?? !context.partElement.childNodes.length }
      }
      return listPartProps(context, props)
    },
  },
  "trigger-menu": {
    primitive: triggerMenu,
    rootPart: false,
    defaults: { autoHighlight: true, loop: true, dismissible: true, triggers: [] },
    portal: ["content"],
    events: { onSelect: "itemselect" },
    mount(context, instance) {
      return mountListData(context, instance, {
        data: () => (instance.api as TriggerMenuApi).internal.listbox.visibleData()?.list,
      })
    },
    options({ element, getPrimitive }, options) {
      const tokenInput = element.parentElement?.closest(owner("token-input"))
      return {
        ...options,
        editor:
          options.editor ??
          (getPrimitive(tokenInput ?? null)?.api as TokenInputApi | undefined)?.editor,
      }
    },
    props(context, props) {
      const { slot, partElement } = context
      if (slot === "empty") {
        return { ...props, stash: props.stash ?? true }
      }
      if (slot === "hint" || slot === "status") {
        return { ...props, text: props.text ?? !partElement.childNodes.length }
      }
      return listPartProps(context, props)
    },
  },
  "token-input": {
    primitive: tokenInput,
    options: tokenOptions,
    events: { onSubmit: false },
    props({ slot, partElement }, props) {
      if (slot === "token" || slot === "token-remove") {
        const id = partElement.closest("[data-token-id]")?.getAttribute("data-token-id")
        return { ...props, id: props.id ?? id, token: props.token ?? id }
      }
      return { ...props }
    },
    mount: mountTokens,
  },
}
