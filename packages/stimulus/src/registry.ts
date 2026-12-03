import type { Part, Primitive, PrimitiveInstance } from "@ui-sdk/core"
import type { Feature } from "@ui-sdk/core/renderer"

export type Attributes = Record<string, unknown>

export type PrimitiveContext = {
  element: HTMLElement
  id: string
  getPrimitive(element: Element | null): PrimitiveInstance | undefined
  /** Finds an ancestor in the authored tree, including across a portaled part. */
  closestOwner(selector: string): HTMLElement | null
  updateOptions(options: Attributes): void
  partElements(slot: string): HTMLElement[]
}

export type PartContext = PrimitiveContext & {
  slot: string
  partElement: HTMLElement
  parentProps(slot: string): Readonly<Attributes> | undefined
}

export type PrimitiveConfiguration = {
  rootPart?: string | false
  defaults?: Attributes
  options?: (context: PrimitiveContext, options: Readonly<Attributes>) => Attributes
  props?: (context: PartContext, props: Readonly<Attributes>) => Attributes
  features?: readonly Feature[]
  mount?: (context: PrimitiveContext, instance: PrimitiveInstance) => void | (() => void)
  /** DOM integration scoped to the same lifetime as a bound core part. */
  bindPart?: (element: HTMLElement, part: Part) => void | (() => void)
  render?: (element: HTMLElement, part: Part) => void
  /** Move these owner attributes onto the target of a single part. */
  forwardAttributes?: { slot: string; names: readonly string[] }
  /** Slots which compute attributes without DOM binding, events or live effects. */
  renderOnly?: readonly string[]
  presence?: "hidden" | "detach" | Record<string, "hidden" | "detach">
  portal?: readonly string[]
  portalTarget?: (
    context: PrimitiveContext,
    instance: PrimitiveInstance,
    part: Part,
    container: Element | null,
  ) => Element | null
  events?: Record<string, string | false>
}

export type PrimitiveEntry = Primitive | (PrimitiveConfiguration & { primitive: Primitive })
export type PrimitiveCatalog = Record<string, PrimitiveEntry>

const catalog = new Map<string, PrimitiveConfiguration & { primitive: Primitive }>()

export function registerPrimitive(
  name: string,
  primitive: Primitive,
  config: PrimitiveConfiguration = {},
) {
  catalog.set(name, { ...config, primitive })
}

export function registerPrimitives(entries: PrimitiveCatalog) {
  for (const [name, entry] of Object.entries(entries)) {
    if (typeof entry === "function") {
      registerPrimitive(name, entry)
    } else {
      registerPrimitive(name, entry.primitive, entry)
    }
  }
}

export function definitionFor(name: string) {
  return catalog.get(name)
}
