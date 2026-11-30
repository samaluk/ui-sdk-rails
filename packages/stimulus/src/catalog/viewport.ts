import { attrs, portalTarget } from "@ui-sdk/core/renderer"
import type { PrimitiveConfiguration } from "../registry"

const viewports = new WeakMap<HTMLElement, HTMLElement>()
const floatingStyles = [
  "position",
  "top",
  "right",
  "bottom",
  "left",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "position-anchor",
  "position-try-fallbacks",
  "position-visibility",
]
type AuthoredStyle = [name: string, value: string, priority: string]
const authoredStyles = new WeakMap<HTMLElement, AuthoredStyle[]>()

export function prepareSheetPosition(element: HTMLElement | undefined, sheet: boolean) {
  if (!element) return
  if (!sheet && !authoredStyles.has(element)) {
    authoredStyles.set(
      element,
      floatingStyles.map((name) => [
        name,
        element.style.getPropertyValue(name),
        element.style.getPropertyPriority(name),
      ]),
    )
  } else if (sheet && element.dataset.presentation !== "sheet") {
    // Floating placement leaves its last geometry on the element for exit.
    // A sheet reuses the element but measures from the authored styles and
    // puts only its viewport in the top layer.
    element.removeAttribute("popover")
    for (const [name, value, priority] of authoredStyles.get(element) ?? []) {
      element.style.setProperty(name, value, priority)
    }
  }
}

/** Core sheet presentations put the viewport, rather than the panel, in the top layer. */
export const sheetViewport: NonNullable<PrimitiveConfiguration["portalTarget"]> = (
  { element, partElements },
  instance,
  part,
  container,
) => {
  const destination = portalTarget(container)
  const output = attrs(part)
  const sheet = output["data-presentation"] === "sheet"
  prepareSheetPosition(partElements(part.slot)[0], sheet)
  if (!sheet || output["data-nested"] !== undefined) {
    return destination as HTMLElement | null
  }
  let viewport = viewports.get(element)
  if (!viewport) {
    viewport = element.ownerDocument.createElement("div")
    viewport.dataset.slot = `${instance.name}-viewport`
    viewports.set(element, viewport)
  }
  const parent = destination ?? element
  if (viewport.parentNode !== parent) parent.appendChild(viewport)
  return viewport
}

export function removeSheetViewport(element: HTMLElement) {
  const viewport = viewports.get(element)
  if (viewport) {
    // On disposal the adapter still restores the content to its server location.
    queueMicrotask(() => viewport.remove())
    viewports.delete(element)
  }
}
