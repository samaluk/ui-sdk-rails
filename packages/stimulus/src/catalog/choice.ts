import { button } from "@ui-sdk/core/button"
import { checkbox, checkboxGroup } from "@ui-sdk/core/checkbox"
import { radioGroup } from "@ui-sdk/core/radio"
import { rating } from "@ui-sdk/core/rating"
import { segmentedControl } from "@ui-sdk/core/segmented-control"
import { separator } from "@ui-sdk/core/separator"
import { switchPrimitive } from "@ui-sdk/core/switch"
import { toggle, toggleGroup } from "@ui-sdk/core/toggle"
import type { PrimitiveCatalog, PrimitiveContext } from "../registry"
import { toolbarContext } from "./disclosure"

function ancestorApi({ element, getPrimitive }: PrimitiveContext, name: string) {
  return () =>
    getPrimitive(element.parentElement?.closest(`[data-ui-primitive-value="${name}"]`) ?? null)?.api
}

export const choice = {
  button: {
    primitive: button,
    options: ({ element }, options) => ({
      type:
        options.type ??
        (element instanceof HTMLButtonElement
          ? (element.getAttribute("type") ?? "button")
          : undefined),
    }),
  },
  checkbox: {
    primitive: checkbox,
    rootPart: false,
    presence: { indicator: "detach" },
    options: (context) => ({ group: ancestorApi(context, "checkbox-group") }),
  },
  "checkbox-group": { primitive: checkboxGroup, rootPart: "group" },
  "radio-group": {
    primitive: radioGroup,
    rootPart: "group",
    defaults: { loop: true },
    presence: { indicator: "detach" },
  },
  rating: {
    primitive: rating,
    renderOnly: ["item"],
    options: ({ element }) => {
      const label = element.dataset.uiRatingLabel
      return label === undefined ? {} : { getValueLabel: () => label }
    },
  },
  "segmented-control": {
    primitive: segmentedControl,
    defaults: { loop: true },
    options: (context) => ({ toolbar: toolbarContext(context.element, context.getPrimitive) }),
  },
  separator,
  switch: { primitive: switchPrimitive, rootPart: false },
  toggle: {
    primitive: toggle,
    options: (context) => ({
      group: ancestorApi(context, "toggle-group"),
      toolbar: toolbarContext(context.element, context.getPrimitive),
    }),
  },
  "toggle-group": {
    primitive: toggleGroup,
    rootPart: "group",
    defaults: { deselectable: true, loop: true },
    options: (context) => ({ toolbar: toolbarContext(context.element, context.getPrimitive) }),
  },
} satisfies PrimitiveCatalog
