import { attrs, portalTarget } from "@ui-sdk/core/renderer"
import type { PrimitiveConfiguration } from "../registry"

const viewports = new WeakMap<HTMLElement, HTMLElement>()

/** Core sheet presentations put the viewport, rather than the panel, in the top layer. */
export const sheetViewport: NonNullable<PrimitiveConfiguration["portalTarget"]> = (
  { element },
  instance,
  part,
  container,
) => {
  const destination = portalTarget(container)
  const output = attrs(part)
  if (output["data-presentation"] !== "sheet" || output["data-nested"] !== undefined) {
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
