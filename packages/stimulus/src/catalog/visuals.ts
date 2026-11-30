import type { Part } from "@ui-sdk/core"
import { avatar } from "@ui-sdk/core/avatar"
import { colorPicker } from "@ui-sdk/core/color-picker"
import { imageCropper } from "@ui-sdk/core/image-cropper"
import { meter } from "@ui-sdk/core/meter"
import { progress } from "@ui-sdk/core/progress"
import { partState } from "@ui-sdk/core/renderer"
import { slider } from "@ui-sdk/core/slider"
import type { Attributes, PartContext, PrimitiveContext } from "../registry"

const automaticText = new WeakMap<HTMLElement, string>()

function renderValue(element: HTMLElement, part: Part) {
  if (part.slot !== "value") return
  const previous = automaticText.get(element)
  if (
    element.childElementCount ||
    (previous !== element.textContent && element.textContent?.trim())
  ) {
    automaticText.delete(element)
    return
  }
  const { text } = partState(part) as { text: string }
  automaticText.set(element, text)
  if (element.textContent !== text) element.textContent = text
}

function mountReadout(context: PrimitiveContext) {
  return () => {
    for (const element of context.partElements("value")) {
      if (automaticText.get(element) === element.textContent) element.textContent = ""
      automaticText.delete(element)
    }
  }
}

function sliderProps(context: PartContext, props: Readonly<Attributes>) {
  if (context.slot !== "thumb" && context.slot !== "thumb-input") return {}
  const selector = '[data-ui-part="thumb"]'
  const explicit = props.index ?? context.parentProps("thumb")?.index
  let index = explicit
  if (index === undefined) {
    const thumb = context.partElement.closest(selector)
    const thumbs = Array.from(context.element.querySelectorAll(selector)).filter(
      (candidate) => candidate.closest("[data-ui-primitive-value]") === context.element,
    )
    index = thumb ? Math.max(0, thumbs.indexOf(thumb)) : 0
  }
  // Core's focus and selected updates look up both records by the index key.
  return { index, id: String(index) }
}

export const visuals = {
  avatar,
  "color-picker": { primitive: colorPicker, presence: "hidden" },
  "image-cropper": { primitive: imageCropper, presence: "hidden" },
  meter: { primitive: meter, render: renderValue, mount: mountReadout },
  progress: { primitive: progress, render: renderValue, mount: mountReadout },
  slider: { primitive: slider, props: sliderProps, render: renderValue, mount: mountReadout },
} as const
