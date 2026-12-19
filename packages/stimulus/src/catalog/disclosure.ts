import { accordion } from "@ui-sdk/core/accordion"
import { collapsible } from "@ui-sdk/core/collapsible"
import { menubar, type MenubarApi } from "@ui-sdk/core/menubar"
import { navigationMenu, type NavigationMenuApi } from "@ui-sdk/core/navigation-menu"
import { on, tabsIndicator, tabsItemIcons } from "@ui-sdk/core/renderer"
import { stepper } from "@ui-sdk/core/stepper"
import { tabs } from "@ui-sdk/core/tabs"
import { toolbar, type ToolbarApi } from "@ui-sdk/core/toolbar"
import { rebindPrimitive, updateOptions } from "../adapter"
import type { PrimitiveCatalog, PrimitiveContext } from "../registry"

type Lookup = PrimitiveContext["getPrimitive"]

const owner = (name: string) => `[data-ui-primitive-value="${name}"]`
const navigationOwner = owner("navigation-menu")
const navigationContent = '[data-slot="navigation-menu-content"]'

export function menubarContext(element: HTMLElement, lookup: Lookup) {
  const menubarOwner = owner("menubar")
  const parent = element.parentElement?.closest(`${menubarOwner}, ${owner("menu")}`)
  if (parent?.matches(menubarOwner)) {
    return () => lookup(parent)?.api as MenubarApi | undefined
  }
}

export function toolbarContext(element: HTMLElement, lookup: Lookup) {
  const parent = element.parentElement?.closest(owner("toolbar"))
  if (!parent) return

  return () => {
    const api = lookup(parent)?.api as ToolbarApi | undefined
    const group = element.parentElement?.closest('[data-slot="toolbar-group"]')
    return api?.internal.scopeIn(!!group?.hasAttribute("data-disabled"))
  }
}

const navigationContentOwners = new WeakMap<Element, HTMLElement>()
const navigationContentKeys = new WeakMap<Element, string>()
const toolbarGroupDisabled = new WeakMap<Element, boolean>()

export const disclosure = {
  accordion: {
    primitive: accordion,
    presence: { panel: "detach" },
  },
  collapsible: {
    primitive: collapsible,
    presence: { panel: "detach" },
  },
  menubar: {
    primitive: menubar,
    defaults: { loop: true },
    mount({ element, getPrimitive }, instance) {
      for (const menu of element.querySelectorAll<HTMLElement>(owner("menu"))) {
        if (getPrimitive(menu) && menubarContext(menu, getPrimitive)?.() === instance.api) {
          rebindPrimitive(menu)
        }
      }
    },
  },
  "navigation-menu": {
    primitive: navigationMenu,
    bindPart(element, part) {
      if (part.slot !== "viewport") return
      const api = part.api as NavigationMenuApi
      // Scrolling during the entrance scale can leave a composited viewport
      // measured mid-transition. Let core place it once at its final size.
      return on(element, "transitionend", (event) => {
        if (event.target === element && event.propertyName === "scale" && api.getValue() !== null) {
          api.internal.surface().place()
        }
      })
    },
    presence: { content: "detach" },
    portal: ["content", "viewport"],
    options({ element, getPrimitive }) {
      const content = element.parentElement?.closest(navigationContent)
      const parent =
        content && (navigationContentOwners.get(content) ?? content.closest(navigationOwner))
      const api = parent ? (getPrimitive(parent)?.api as NavigationMenuApi | undefined) : undefined
      const item = content && navigationContentKeys.get(content)
      return api && item ? { parent: { api, item } } : {}
    },
    props({ element, slot, partElement, parentProps }, props) {
      if (slot !== "content") return {}
      const value =
        props.value ?? parentProps("item")?.value ?? navigationContentKeys.get(partElement)
      if (typeof value === "string") {
        navigationContentOwners.set(partElement, element)
        navigationContentKeys.set(partElement, value)
        return { value }
      }
      return {}
    },
    portalTarget(_context, instance, part, container) {
      if (part.slot !== "content") return container

      const api = instance.api as NavigationMenuApi
      const viewport = api.internal.viewportElement()
      if (!viewport) return container
      return api.internal.inViewport(String(part.props.value)) ? viewport : null
    },
  },
  stepper: {
    primitive: stepper,
    presence: { panel: "detach" },
  },
  tabs: {
    primitive: tabs,
    features: [tabsIndicator, tabsItemIcons],
    defaults: { loop: true },
    presence: { panel: "detach" },
  },
  toolbar: {
    primitive: toolbar,
    defaults: { loop: true },
    props({ slot }, props) {
      return ["button", "input"].includes(slot) && props.focusableWhenDisabled === undefined
        ? { focusableWhenDisabled: true }
        : {}
    },
    render(element, part) {
      if (part.slot !== "group") return

      const disabled = element.hasAttribute("data-disabled")
      const previous = toolbarGroupDisabled.get(element)
      toolbarGroupDisabled.set(element, disabled)
      if (previous === undefined || previous === disabled) return

      // Toggle owners read the toolbar scope through their options, so an
      // updated group must pass those options to the same instances again.
      element
        .querySelectorAll(
          `${owner("toggle-group")}, ${owner("toggle")}, ${owner("segmented-control")}`,
        )
        .forEach((control) => updateOptions(control, {}))
    },
  },
} satisfies PrimitiveCatalog
