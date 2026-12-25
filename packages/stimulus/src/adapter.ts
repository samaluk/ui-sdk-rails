import { Controller, type Application } from "@hotwired/stimulus"
import type { Part, PrimitiveInstance, PropSpec } from "@ui-sdk/core"
import {
  applyRenderAttrs,
  attrs,
  bind,
  conditional,
  connect,
  noteEarlyText,
  portalTarget,
  present,
  releaseAttrs,
  renderedAt,
  renderVersion,
  schemaOf,
  selectedKeys,
  subscribe,
} from "@ui-sdk/core/renderer"
import { eventCallbacks, kebab, readAttribute, readJSON, sameOptions } from "./options"
import { forwardAttributes } from "./forward-attributes"
import { notifyMorphRefresh, withMorphDisposing } from "./morph-state"
import { definitionFor, type Attributes, type PartContext, type PrimitiveContext } from "./registry"

export { registerPrimitive, registerPrimitives } from "./registry"
export type {
  PartContext,
  PrimitiveCatalog,
  PrimitiveConfiguration,
  PrimitiveContext,
} from "./registry"

const roots = "[data-controller~='ui'][data-ui-primitive-value]"
const partSelector = "[data-ui-part]"
const remoteSelector = "[data-ui-for]"
const partAttribute = "data-ui-part"
const optsAttribute = "data-ui-options-value"
const instanceAttribute = "data-ui-instance-id"

type Definition = NonNullable<ReturnType<typeof definitionFor>>
type Attrs = Record<string, string | undefined>
type MoveMutation = { parent: Node; node: Node; added: boolean }
type Binding = {
  marker: HTMLElement
  target: HTMLElement
  slot: string
  props: Attributes
  record: Part
  callbacks: Attributes
  initial: Map<string, string | null>
  serverOwned: Set<string>
  serverSlot?: string
  last: Attrs
  forceWrite: boolean
  shown?: boolean
  channel: string
  version: number
  selected: ReturnType<typeof selectedKeys>
  connected: () => void
  watch: () => void
  unbind?: () => void
  anchor?: Comment
  destination?: Node
  updating: boolean
  dirty: boolean
}

const controllers = new WeakMap<Element, UIController>()
const optionsByElement = new WeakMap<Element, Attributes>()
const ids = new WeakMap<Element, string>()
const relocated = new WeakMap<HTMLElement, { owner: UIController; anchor: Comment }>()
let nextId = 0

function generatedId(element: Element) {
  let id = ids.get(element)
  if (!id) {
    id = `ui-${++nextId}`
    ids.set(element, id)
  }
  return id
}

function select(scope: ParentNode, selector: string | undefined) {
  if (!selector) return null
  try {
    return scope.querySelector<HTMLElement>(selector)
  } catch {
    return null
  }
}

function restoreNativeControl(element: HTMLElement) {
  if (element instanceof HTMLInputElement) {
    element.checked = element.defaultChecked
    element.indeterminate = false
    if (element.type === "file") element.value = ""
    else element.value = element.defaultValue
  } else if (element instanceof HTMLTextAreaElement) {
    element.value = element.defaultValue
  } else if (element instanceof HTMLSelectElement) {
    for (const option of element.options) option.selected = option.defaultSelected
    if (!element.multiple && element.selectedIndex < 0 && element.options.length) {
      element.selectedIndex = 0
    }
  }
}

function closestOwner(element: HTMLElement, selector: string) {
  const parentOf = (node: HTMLElement) =>
    relocated.get(node)?.anchor.parentElement ?? node.parentElement
  const seen = new Set<HTMLElement>([element])
  let parent = parentOf(element)
  while (parent && !seen.has(parent)) {
    if (parent.matches(selector)) return parent
    seen.add(parent)
    parent = parentOf(parent)
  }
  return null
}

export function getPrimitive(element: Element | null | undefined) {
  return element ? controllers.get(element)?.instance : undefined
}

/** Rebind an existing instance after a surrounding primitive becomes available. */
export function rebindPrimitive(element: Element) {
  controllers.get(element)?.rebind()
}

/** Add programmatic options before connecting, or patch them on an existing instance. */
export function updateOptions(element: Element, options: Attributes) {
  optionsByElement.set(element, { ...optionsByElement.get(element), ...options })
  controllers.get(element)?.refresh()
}

const remoteParts = new WeakMap<
  Document | ShadowRoot,
  { observer: MutationObserver; owners: Map<string, HTMLElement[]> }
>()

function remotePartsFor(tree: Document | ShadowRoot, id: string) {
  let index = remoteParts.get(tree)
  if (index && !index.observer.takeRecords().length) return index.owners.get(id) ?? []

  if (!index) {
    const release = () => {
      observer.disconnect()
      if (remoteParts.get(tree)?.observer === observer) remoteParts.delete(tree)
    }
    const observer = new MutationObserver(release)
    observer.observe(tree, { subtree: true, childList: true, attributeFilter: ["data-ui-for"] })
    queueMicrotask(release)
    index = { observer, owners: new Map() }
    remoteParts.set(tree, index)
  }
  const { owners } = index
  owners.clear()
  for (const part of tree.querySelectorAll<HTMLElement>(remoteSelector)) {
    const owner = part.getAttribute("data-ui-for")!
    const parts = owners.get(owner)
    if (parts) parts.push(part)
    else owners.set(owner, [part])
  }
  return owners.get(id) ?? []
}

type DocumentScope = {
  controllers: Map<UIController, string>
  observer: MutationObserver
}
const documentScopes = new WeakMap<Document, DocumentScope>()

function watchDocument(controller: UIController, doc: Document, id: string, morph: EventListener) {
  let scope = documentScopes.get(doc)
  if (!scope) {
    const controllers = new Map<UIController, string>()
    const observer = new MutationObserver((mutations) => {
      const changed = new Set<string>()
      const inspect = (node: Node) => {
        if (!(node instanceof Element)) return
        const external = node.closest(remoteSelector)?.getAttribute("data-ui-for")
        if (external) changed.add(external)
        for (const el of node.querySelectorAll(remoteSelector)) {
          const owner = el.getAttribute("data-ui-for")
          if (owner) changed.add(owner)
        }
      }
      for (const mutation of mutations) {
        if (mutation.type === "attributes") {
          if (mutation.oldValue) changed.add(mutation.oldValue)
          inspect(mutation.target)
        } else {
          const owner = (mutation.target as Element)
            .closest?.(remoteSelector)
            ?.getAttribute("data-ui-for")
          if (owner) changed.add(owner)
          mutation.addedNodes.forEach(inspect)
          mutation.removedNodes.forEach(inspect)
        }
      }
      for (const [controller, key] of controllers) {
        controller.checkShadowConnection()
        if (changed.has(key)) controller.scheduleRefresh()
      }
    })
    observer.observe(doc.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ["data-ui-for"],
    })
    doc.addEventListener("turbo:before-morph-element", morph)
    doc.addEventListener("turbo:morph-element", morph)
    scope = { observer, controllers }
    documentScopes.set(doc, scope)
  }
  scope.controllers.set(controller, id)
  return () => {
    scope.controllers.delete(controller)
    if (!scope.controllers.size) {
      doc.removeEventListener("turbo:before-morph-element", morph)
      doc.removeEventListener("turbo:morph-element", morph)
      scope.observer.disconnect()
      documentScopes.delete(doc)
    }
  }
}

type HashSnapshot = { users: number; changed: () => boolean; stop: () => void }
const hashSnapshots = new WeakMap<Document, HashSnapshot>()

function watchHashSnapshots(doc: Document) {
  let snapshot = hashSnapshots.get(doc)
  const view = doc.defaultView
  if (!view) return undefined
  if (!snapshot) {
    let location = new URL(view.location.href)
    const rememberLocation = () => {
      location = new URL(view.location.href)
    }
    const scope: HashSnapshot = {
      users: 0,
      changed() {
        const next = new URL(view.location.href)
        return (
          next.origin === location.origin &&
          next.pathname === location.pathname &&
          next.search === location.search &&
          next.hash !== location.hash
        )
      },
      stop() {
        view.removeEventListener("hashchange", rememberLocation)
        doc.removeEventListener("turbo:visit", rememberLocation)
        doc.removeEventListener("turbo:load", rememberLocation)
      },
    }
    view.addEventListener("hashchange", rememberLocation)
    doc.addEventListener("turbo:visit", rememberLocation)
    doc.addEventListener("turbo:load", rememberLocation)
    snapshot = scope
    hashSnapshots.set(doc, scope)
  }
  const scope = snapshot
  scope.users++
  return () => {
    if (--scope.users === 0) {
      scope.stop()
      hashSnapshots.delete(doc)
    }
  }
}

export class UIController extends Controller<HTMLElement> {
  instance?: PrimitiveInstance

  private definition?: Definition
  private primitiveContext?: PrimitiveContext
  private observer?: MutationObserver
  private observeOptions?: MutationObserverInit
  private documentCleanup?: () => void
  private hashSnapshotCleanup?: () => void
  private mountCleanup?: () => void
  private forwarded?: ReturnType<typeof forwardAttributes>
  private bindings = new Map<HTMLElement, Binding>()
  private schema: Record<string, Record<string, PropSpec>> = {}
  private authoredNames = new Set<string>()
  private ownOptions: Attributes = {}
  private effectiveOptions: Attributes = {}
  private callbacks: Attributes = {}
  private enabled = false
  private queued = false
  private morphPending = false
  private refreshing = false
  private revision = 0
  private mountName?: string
  private optionsJSON?: string | null
  private parsedOptions: Attributes = {}
  private parsedProps = new WeakMap<HTMLElement, { raw: string | null; value: Attributes }>()
  private serverAttributes = new WeakMap<HTMLElement, Map<string, string | null>>()
  private written = new WeakMap<HTMLElement, Map<string, string | null>>()
  private moves: MoveMutation[] = []

  private shadowObserver?: MutationObserver

  connect() {
    noteEarlyText()
    this.shadowObserver?.disconnect()
    this.shadowObserver = undefined
    this.enabled = true
    controllers.set(this.element, this)
    const doc = this.element.ownerDocument
    // A controller kept alive in a shadow root reconnects without disconnecting.
    this.hashSnapshotCleanup?.()
    this.hashSnapshotCleanup = watchHashSnapshots(doc)
    doc.addEventListener("turbo:before-cache", this.beforeCache)
    doc.addEventListener("turbo:render", this.afterRender)
    this.refresh()
  }

  disconnect() {
    const scope = this.element.getRootNode()
    if (
      this.enabled &&
      this.element.matches(roots) &&
      scope instanceof ShadowRoot &&
      this.element.isConnected
    ) {
      // Stimulus observes the light DOM. Keep an existing instance if its
      // subtree moves into a connected shadow root.
      this.shadowObserver?.disconnect()
      this.shadowObserver = new MutationObserver(() => this.checkShadowConnection())
      this.shadowObserver.observe(scope, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["data-controller", "data-ui-primitive-value"],
      })
      return
    }
    this.finishDisconnect()
  }

  checkShadowConnection() {
    if (this.shadowObserver && (!this.element.isConnected || !this.element.matches(roots))) {
      this.finishDisconnect()
    }
  }

  private finishDisconnect() {
    this.shadowObserver?.disconnect()
    this.shadowObserver = undefined
    this.enabled = false
    const doc = this.element.ownerDocument
    this.hashSnapshotCleanup?.()
    this.hashSnapshotCleanup = undefined
    doc.removeEventListener("turbo:before-cache", this.beforeCache)
    doc.removeEventListener("turbo:render", this.afterRender)
    this.dispose()
    controllers.delete(this.element)
  }

  private beforeCache = () => {
    // A native hash change can trigger a Turbo snapshot without a Turbo render.
    if (hashSnapshots.get(this.element.ownerDocument)?.changed()) return
    const elements = new Set([...this.bindings.values()].map((part) => part.target))
    this.enabled = false
    this.dispose()
    for (const element of elements) restoreNativeControl(element)
  }

  private afterRender = () => {
    if (!this.enabled && this.element.isConnected) {
      this.enabled = true
      this.refresh()
    }
  }

  private static routeMorph(event: Event) {
    const target = event.target
    if (!(target instanceof Element)) return
    const before = event.type === "turbo:before-morph-element"
    const visit = (element: Element) => {
      const controller = controllers.get(element)
      if (before) controller?.beforeMorph(target)
      else controller?.afterMorph()
    }
    visit(target)
    if (target.firstElementChild) target.querySelectorAll(roots).forEach(visit)
    if (!before) {
      for (let parent = target.parentElement; parent; parent = parent.parentElement) visit(parent)
    }
  }

  private forwardMorph = (event: Event) => {
    if (!(event.target instanceof Element)) return
    if (event.type === "turbo:morph-element") this.forwarded?.afterMorph(event.target)
    else if (this.forwarded?.beforeMorph(event.target)) this.scheduleRefresh()
  }

  private beforeMorph(target: Element) {
    for (const part of this.bindings.values()) {
      if (part.anchor && target.contains(part.anchor)) {
        this.stopBinding(part)
        this.move(part, null)
      }
    }
  }

  private afterMorph() {
    if (this.morphPending) return
    // Reapply live state after Turbo has written server attributes onto the same nodes.
    this.morphPending = true
    queueMicrotask(() => {
      this.morphPending = false
      if (!this.enabled || !this.element.isConnected) return
      const previous = this.instance
      this.refresh(true)
      if (this.instance && !this.element.hasAttribute("data-ui-connected")) {
        this.element.setAttribute("data-ui-connected", "")
      }
      if (this.instance && this.instance === previous) {
        notifyMorphRefresh(this.element)
      }
      for (const part of this.bindings.values()) {
        part.forceWrite = true
        this.sync(part)
      }
    })
  }

  scheduleRefresh() {
    if (this.queued || !this.enabled) return
    this.queued = true
    const revision = this.revision
    queueMicrotask(() => {
      this.queued = false
      if (revision === this.revision) this.refresh()
    })
  }

  refresh(fromMorph = false) {
    if (!this.enabled || !this.element.isConnected) return
    if (this.refreshing) {
      this.scheduleRefresh()
      return
    }
    this.refreshing = true
    try {
      const name = this.element.getAttribute("data-ui-primitive-value")
      const definition = name ? definitionFor(name) : undefined
      if (!definition) {
        this.dispose()
        throw new Error(`Unknown UI primitive "${name}"`)
      }
      const source = schemaOf(definition.primitive)
      const id =
        this.element.getAttribute(instanceAttribute) ||
        this.primitiveContext?.id ||
        this.element.id ||
        generatedId(this.element)
      const newInstance = this.definition !== definition || id !== this.primitiveContext?.id
      if (newInstance && this.instance) this.dispose(!fromMorph)

      const options = this.readOptions(source.options)
      if (!newInstance && this.defaultsChanged(options)) this.dispose(!fromMorph)
      if (!this.instance) {
        this.mount(name!, definition, source, id, options)
      } else {
        this.ownOptions = options
        this.updateStateOptions()
        this.reconcile()
      }
    } finally {
      this.refreshing = false
    }
  }

  rebind() {
    const bound = [...this.bindings.values()].filter((part) => part.unbind)
    for (const part of bound) part.updating = true
    try {
      for (const part of bound) this.stopBinding(part)
    } finally {
      for (const part of bound) part.updating = false
    }
    for (const part of bound) this.sync(part)
  }

  private readOptions(schema: Record<string, PropSpec>) {
    const raw = this.element.getAttribute(optsAttribute)
    if (this.optionsJSON !== raw) {
      this.parsedOptions = readJSON(this.element, optsAttribute)
      this.optionsJSON = raw
    }
    return {
      ...this.readSchema(this.element, schema),
      ...this.parsedOptions,
      ...optionsByElement.get(this.element),
    }
  }

  private readSchema(el: HTMLElement, schema: Record<string, PropSpec>) {
    const entries: Attributes = {}
    for (const [name, spec] of Object.entries(schema)) {
      if (name === "id" || typeof spec === "object") continue
      const attr = kebab(name)
      const value = readAttribute(spec, name, this.authoredAttribute(el, attr))
      if (value !== undefined) entries[name] = value
    }
    return entries
  }

  private authoredAttribute(el: HTMLElement, name: string) {
    const current = el.getAttribute(name)
    const written = this.written.get(el)
    if (written?.has(name) && written.get(name) === current) {
      return this.serverAttributes.get(el)?.get(name) ?? null
    }
    return current
  }

  private defaultsChanged(options: Attributes) {
    const defaults = (values: Attributes) =>
      Object.fromEntries(Object.entries(values).filter(([key]) => /^default[A-Z]/.test(key)))
    return !sameOptions(defaults(this.ownOptions), defaults(options))
  }

  private mount(
    name: string,
    definition: Definition,
    source: ReturnType<typeof schemaOf>,
    id: string,
    options: Attributes,
  ) {
    this.mountName = name
    this.definition = definition
    this.schema = { ...source.slots }
    for (const feature of definition.features ?? []) {
      for (const [slot, spec] of Object.entries(feature.slots)) {
        this.schema[slot] = { ...this.schema[slot], ...spec.props }
      }
    }
    this.primitiveContext = {
      element: this.element,
      id,
      getPrimitive,
      closestOwner: (selector) => closestOwner(this.element, selector),
      updateOptions: (options) => updateOptions(this.element, options),
      partElements: (slot) =>
        [...this.bindings.values()].filter((part) => part.slot === slot).map((part) => part.target),
    }
    this.ownOptions = options
    this.callbacks = eventCallbacks(this.element, source.options, definition.events)
    this.updateStateOptions()
    const instance = definition.primitive(this.effectiveOptions)
    this.instance = instance
    definition.features?.forEach((feature) => instance.use(feature))

    const schemas = [source.options, ...Object.values(this.schema)]
    this.authoredNames = new Set([
      "id",
      ...schemas.flatMap((schema) => Object.keys(schema).map(kebab)),
    ])
    this.observeOptions = {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        ...new Set([
          ...this.authoredNames,
          "data-controller",
          "data-ui-primitive-value",
          optsAttribute,
          instanceAttribute,
          partAttribute,
          "data-ui-props",
          "data-ui-bind",
          "data-ui-for",
          "data-ui-presence",
          // Native spellings that differ from kebab-cased option names.
          "readonly",
          "autocomplete",
        ]),
      ],
    }
    this.observer = new MutationObserver((changes) => this.onMutations(changes))
    this.observer.observe(this.element, this.observeOptions)
    this.documentCleanup = watchDocument(
      this,
      this.element.ownerDocument,
      id,
      UIController.routeMorph,
    )
    if (definition.forwardAttributes) {
      const doc = this.element.ownerDocument
      doc.addEventListener("turbo:before-morph-element", this.forwardMorph)
      doc.addEventListener("turbo:morph-element", this.forwardMorph)
      this.forwarded = forwardAttributes(this.element, definition.forwardAttributes.names)
    }
    this.reconcile()
    this.mountCleanup = definition.mount?.(this.primitiveContext, instance) ?? undefined
    this.element.setAttribute("data-ui-connected", "")
    this.element.dispatchEvent(new CustomEvent("ui:connect", { bubbles: true }))
  }

  private onMutations(changes: MutationRecord[]) {
    const moves = this.moves
    this.moves = []
    if (changes.some((change) => this.needsRefresh(change, moves))) this.scheduleRefresh()
  }

  private needsRefresh(change: MutationRecord, moves: MoveMutation[]) {
    if (change.type === "childList") {
      const relevant = (node: Node, added: boolean) => {
        const index = moves.findIndex(
          (move) => move.node === node && move.parent === change.target && move.added === added,
        )
        if (index !== -1) {
          moves.splice(index, 1)
          return false
        }
        if (node.nodeType === Node.COMMENT_NODE)
          return [...this.bindings.values()].some((part) => part.anchor === node)
        return (
          node instanceof Element &&
          (node.matches(partSelector) ||
            node.querySelector(partSelector) !== null ||
            (change.target instanceof Element && change.target.closest("[data-ui-bind]") !== null))
        )
      }
      return (
        Array.from(change.addedNodes, (node) => relevant(node, true)).some(Boolean) ||
        Array.from(change.removedNodes, (node) => relevant(node, false)).some(Boolean)
      )
    }
    const el = change.target as HTMLElement
    const name = change.attributeName!
    const written = this.written.get(el)
    return !written?.has(name) || written.get(name) !== el.getAttribute(name)
  }

  private updateStateOptions() {
    const initial = { ...this.definition?.defaults, ...this.ownOptions }
    const additions = this.definition?.options?.(this.primitiveContext!, initial)
    const effective = { ...this.callbacks, ...initial, ...additions, id: this.primitiveContext!.id }
    if (!sameOptions(effective, this.effectiveOptions)) {
      this.effectiveOptions = effective
      this.instance?.setOptions(effective)
    }
  }

  private belongs(marker: HTMLElement) {
    let parent: HTMLElement | null = marker
    while (parent) {
      if (parent.hasAttribute("data-ui-for")) {
        return parent.getAttribute("data-ui-for") === this.primitiveContext?.id
      }
      if (parent.matches(roots)) return parent === this.element
      const relocation = relocated.get(parent)
      if (relocation) return relocation.owner === this
      parent = parent.parentElement
    }
    return false
  }

  private markers() {
    const markers = new Set<HTMLElement>([this.element])
    const include = (root: HTMLElement) => {
      if (root.matches(partSelector)) markers.add(root)
      for (const part of root.querySelectorAll<HTMLElement>(partSelector)) markers.add(part)
    }
    include(this.element)
    const tree = this.element.getRootNode() as Document | ShadowRoot
    for (const external of remotePartsFor(tree, this.primitiveContext!.id)) include(external)
    for (const part of this.bindings.values()) {
      if (
        part.anchor?.parentElement &&
        this.belongs(part.anchor.parentElement) &&
        part.target.parentNode === part.destination
      ) {
        markers.add(part.marker)
        include(part.target)
      }
    }
    return [...markers].filter((marker) => this.belongs(marker))
  }

  private slotFor(marker: HTMLElement) {
    if (marker.hasAttribute(partAttribute)) return marker.getAttribute(partAttribute) || null
    if (marker !== this.element) return null
    return this.definition?.rootPart ?? ("root" in this.schema ? "root" : null)
  }

  private propsFor(marker: HTMLElement, target: HTMLElement, slot: string, callbacks: Attributes) {
    const schema = this.schema[slot]
    const raw = marker.getAttribute("data-ui-props")
    let parsed = this.parsedProps.get(marker)
    if (!parsed || parsed.raw !== raw) {
      parsed = { raw, value: readJSON(marker, "data-ui-props") }
      this.parsedProps.set(marker, parsed)
    }
    const props = { ...callbacks, ...this.readSchema(marker, schema), ...parsed.value }
    const parentProps = (name: string) => {
      let parent = this.bindings.get(marker)?.anchor?.parentElement ?? marker.parentElement
      while (parent) {
        const part = this.bindings.get(parent)
        if (part?.slot === name) return part.props
        if (parent === this.element) break
        parent = parent.parentElement
      }
      return undefined
    }
    for (const [name, spec] of Object.entries(schema)) {
      if (props[name] !== undefined || typeof spec !== "object") continue
      const [parent, key = name] = spec.from.split(".")
      const inherited = parentProps(parent)?.[key]
      if (inherited !== undefined) props[name] = inherited
    }
    if (props.id === undefined && schema.id) {
      const id = this.authoredAttribute(target, "id")
      if (
        id &&
        !(target.getAttribute("data-ui-ssr-attributes") ?? "").split(/\s+/).includes("id")
      ) {
        props.id = id
      } else if (schema.id === "id") {
        props.id = generatedId(target)
      }
    }
    const context: PartContext = {
      ...this.primitiveContext!,
      slot,
      partElement: marker,
      parentProps,
    }
    return { ...props, ...this.definition?.props?.(context, props) }
  }

  private reconcile() {
    const markers = this.markers()
    const active = new Set(markers)
    let removed = false
    for (const [marker, part] of this.bindings) {
      if (!active.has(marker)) {
        this.release(part, true)
        removed = true
      }
    }

    for (const marker of markers) {
      const slot = this.slotFor(marker)
      const target = marker.hasAttribute("data-ui-bind")
        ? select(marker, marker.getAttribute("data-ui-bind") ?? undefined)
        : marker
      let binding = this.bindings.get(marker)
      if (binding && (binding.slot !== slot || binding.target !== target)) {
        this.release(binding)
        removed = true
        binding = undefined
      }
      if (!slot || !target) continue
      if (!(slot in this.schema)) {
        throw new Error(`UI primitive "${this.mountName}" has no "${slot}" part`)
      }
      const callbacks =
        binding?.callbacks ?? eventCallbacks(target, this.schema[slot], this.definition?.events)
      const props = this.propsFor(marker, target, slot, callbacks)
      if (binding && !sameOptions(binding.props, props)) {
        if (binding.props.id !== props.id || binding.props.value !== props.value) {
          this.release(binding)
          binding = undefined
        } else {
          binding.props = props
          this.updateRecord(binding)
        }
      }
      if (!binding) this.add(marker, target, slot, props, callbacks)
    }
    if (removed) this.observeParts()
    const forwarding = this.definition?.forwardAttributes
    if (forwarding) {
      const control = [...this.bindings.values()].find((part) => part.slot === forwarding.slot)
      this.forwarded?.setTarget(control?.marker, control?.target)
    }
  }

  private observeParts() {
    const { observer, observeOptions } = this
    if (!observer || !observeOptions) return
    const pending = observer.takeRecords()
    observer.disconnect()
    observer.observe(this.element, observeOptions)
    for (const { marker, target } of this.bindings.values()) {
      if (target !== marker && !this.element.contains(target))
        observer.observe(target, observeOptions)
      if (!this.element.contains(marker)) observer.observe(marker, observeOptions)
    }
    if (pending.length) this.onMutations(pending)
  }

  private add(
    marker: HTMLElement,
    target: HTMLElement,
    slot: string,
    props: Attributes,
    callbacks: Attributes,
  ) {
    const record = this.instance!.part(slot, props)
    const serverOwned = new Set((target.dataset.uiSsrAttributes ?? "").split(/\s+/))
    const serverSlot = serverOwned.has("data-slot") ? target.dataset.slot : undefined
    const binding: Binding = {
      marker,
      target,
      slot,
      props,
      callbacks,
      record,
      initial: new Map(serverSlot ? [["data-slot", serverSlot]] : []),
      serverOwned,
      serverSlot,
      last: {},
      forceWrite: false,
      channel: `stimulus:${generatedId(this.element)}:${generatedId(marker)}`,
      version: renderVersion(this.instance!),
      selected: selectedKeys(record),
      connected: () => {},
      watch: () => {},
      updating: true,
      dirty: false,
    }
    this.bindings.set(marker, binding)
    if (!this.element.contains(marker)) this.observer?.observe(marker, this.observeOptions!)
    binding.connected = connect(record, target)
    binding.watch = this.watch(binding)
    binding.updating = false
    this.sync(binding)
  }

  private updateRecord(binding: Binding) {
    const record = this.instance!.part(binding.slot, binding.props)
    const selected = selectedKeys(record)
    if (record !== binding.record || selected !== binding.selected) {
      binding.watch()
      binding.record = record
      binding.selected = selected
      binding.watch = this.watch(binding)
    }
    this.sync(binding)
  }

  private watch(binding: Binding) {
    return subscribe(binding.record, (liveOnly) => {
      if (!this.instance) return
      const version = renderVersion(this.instance)
      if (present(binding.record) !== binding.shown || (!liveOnly && version !== binding.version)) {
        binding.version = version
        this.sync(binding)
      } else if (liveOnly && binding.shown && !binding.updating) {
        this.definition?.render?.(binding.target, binding.record)
      }
    })
  }

  private sync(binding: Binding) {
    if (binding.updating) {
      binding.dirty = true
      return
    }
    binding.updating = true
    try {
      do {
        binding.dirty = false
        this.render(binding)
      } while (binding.dirty && this.bindings.get(binding.marker) === binding)
    } finally {
      binding.updating = false
    }
  }

  private write(binding: Binding, values: Attrs) {
    const { target, last, initial, channel, serverOwned, forceWrite } = binding
    binding.forceWrite = false
    if (!forceWrite && binding.serverSlot && binding.serverSlot === values["data-slot"]) {
      delete values["data-slot"]
    } else {
      binding.serverSlot = undefined
    }
    if (!forceWrite && sameOptions(last, values)) return
    let baseline = this.serverAttributes.get(target)
    if (!baseline) this.serverAttributes.set(target, (baseline = new Map()))
    let written = this.written.get(target)
    if (!written) this.written.set(target, (written = new Map()))
    const names = new Set([...Object.keys(last), ...Object.keys(values)])
    for (const name of names) {
      const restore = serverOwned.has(name) || name === "hidden"
      const read = this.authoredNames.has(name)
      if ((!restore || initial.has(name)) && (!read || baseline.has(name))) continue
      const current = target.getAttribute(name)
      if (restore && !initial.has(name)) initial.set(name, current)
      if (read && !baseline.has(name)) baseline.set(name, current)
      if (
        serverOwned.has(name) &&
        current !== null &&
        current !== values[name] &&
        !written.has(name)
      ) {
        target.removeAttribute(name)
      }
    }
    applyRenderAttrs(target, values, channel)
    for (const name of names) {
      if (!this.authoredNames.has(name)) continue
      if (written.has(name) && last[name] === values[name]) continue
      const current = target.getAttribute(name)
      if (current === values[name] || (current === null && values[name] === undefined)) {
        written.set(name, current)
      }
    }
    binding.last = values
  }

  private render(binding: Binding) {
    const { marker, target, record, slot } = binding
    const shown = present(record)
    binding.shown = shown
    if (shown) {
      const container = this.targetFor(binding)
      if ((binding.destination ?? null) !== container) {
        this.stopBinding(binding)
        this.move(binding, container)
      }
      const output = attrs(record)
      if (marker !== target && target.hasAttribute(partAttribute)) delete output["data-slot"]
      if (output.hidden === undefined && (conditional(record) || "hidden" in output)) {
        if (!binding.initial.has("hidden"))
          binding.initial.set("hidden", target.getAttribute("hidden"))
        target.removeAttribute("hidden")
      }
      this.write(binding, output)
      if (!binding.unbind && !this.definition?.renderOnly?.includes(slot)) {
        const unbind = bind(record, target)
        binding.unbind = unbind
        const cleanup = this.definition?.bindPart?.(target, record)
        if (cleanup) {
          binding.unbind = () => {
            try {
              cleanup()
            } finally {
              unbind()
            }
          }
        }
      }
      this.definition?.render?.(target, record)
    } else {
      this.write(binding, { ...attrs(record), hidden: "" })
      this.stopBinding(binding)
      const presence = this.definition?.presence
      if (
        (marker.getAttribute("data-ui-presence") ??
          (typeof presence === "object" ? presence[slot] : presence)) === "detach"
      ) {
        if (!(binding.destination instanceof DocumentFragment)) {
          this.move(binding, target.ownerDocument.createDocumentFragment())
        }
      } else {
        this.move(binding, null)
      }
    }
  }

  private targetFor(binding: Binding) {
    if (!this.definition?.portal?.includes(binding.slot)) return null
    const { container } = this.effectiveOptions
    const requested = binding.props.container ?? container
    const scope = this.element.getRootNode() as Document | ShadowRoot
    const withinScope = (node: Element | DocumentFragment | null) =>
      node?.isConnected && node.getRootNode() !== scope ? null : node
    const target = typeof requested === "string" ? select(scope, requested) : requested
    const destination = withinScope(
      target instanceof Element || target instanceof DocumentFragment ? target : null,
    )
    if (binding.target.parentNode === destination) return binding.destination ?? null
    if (binding.target.contains(destination)) return null
    // Keep the popup in the trigger's tree so its ARIA ID references resolve.
    return withinScope(
      this.definition.portalTarget
        ? this.definition.portalTarget(
            this.primitiveContext!,
            this.instance!,
            binding.record,
            destination as Element | null,
          )
        : portalTarget(destination),
    )
  }

  private move(binding: Binding, destination: Node | null) {
    if ((binding.destination ?? null) === destination) return
    const startingBatch = this.moves.length === 0
    if (binding.anchor) {
      if (binding.target.parentNode) this.noteMove(binding.target.parentNode, binding.target, false)
      if (binding.anchor.parentNode) {
        this.noteMove(binding.anchor.parentNode, binding.anchor, false)
        this.noteMove(binding.anchor.parentNode, binding.target, true)
        binding.anchor.replaceWith(binding.target)
      } else binding.target.remove()
      binding.anchor = undefined
      binding.destination = undefined
      relocated.delete(binding.target)
    }
    if (destination && binding.target.parentNode) {
      const anchor = binding.target.ownerDocument.createComment(`ui:${binding.slot}`)
      this.noteMove(binding.target.parentNode, binding.target, false)
      this.noteMove(binding.target.parentNode, anchor, true)
      this.noteMove(destination, binding.target, true)
      binding.target.replaceWith(anchor)
      destination.appendChild(binding.target)
      binding.anchor = anchor
      binding.destination = destination
      relocated.set(binding.target, { owner: this, anchor })
      renderedAt(binding.target, () => binding.anchor)
      this.observer?.observe(binding.target, this.observeOptions!)
    }
    if (startingBatch && this.moves.length) {
      // The observer delivers the structural writes before this checkpoint.
      const batch = this.moves
      queueMicrotask(() => {
        if (this.moves === batch) this.moves = []
      })
    }
  }

  private noteMove(parent: Node, node: Node, added: boolean) {
    if (!this.observer) return
    this.moves.push({ parent, node, added })
  }

  private stopBinding(binding: Binding) {
    const unbind = binding.unbind
    binding.unbind = undefined
    unbind?.()
  }

  private release(binding: Binding, removed = false, restore = true) {
    this.bindings.delete(binding.marker)
    binding.watch()
    this.stopBinding(binding)
    binding.connected()
    if (removed) binding.anchor?.remove()
    this.move(binding, null)
    releaseAttrs(binding.target, binding.channel, binding.target.isConnected ? [] : ["src"])
    if (restore) {
      for (const [name, initial] of binding.initial) {
        if (binding.serverOwned.has(name) || name === "hidden") {
          if (initial === null) binding.target.removeAttribute(name)
          else if (binding.target.getAttribute(name) !== initial)
            binding.target.setAttribute(name, initial)
        }
      }
    }
    this.written.delete(binding.target)
    this.serverAttributes.delete(binding.target)
  }

  private dispose(restore = true) {
    const finish = () => {
      this.revision++
      this.observer?.disconnect()
      this.observer = undefined
      this.moves = []
      this.documentCleanup?.()
      this.documentCleanup = undefined
      this.mountCleanup?.()
      this.mountCleanup = undefined
      if (this.forwarded) {
        const doc = this.element.ownerDocument
        doc.removeEventListener("turbo:before-morph-element", this.forwardMorph)
        doc.removeEventListener("turbo:morph-element", this.forwardMorph)
        this.forwarded.disconnect()
        this.forwarded = undefined
      }
      for (const part of this.bindings.values()) this.release(part, false, restore)
      this.instance?.destroy()
      this.instance = undefined
      this.primitiveContext = undefined
      this.definition = undefined
      this.effectiveOptions = {}
      this.element.removeAttribute("data-ui-connected")
    }
    if (restore) finish()
    else withMorphDisposing(this.element, finish)
  }
}

export function registerAdapter(application: Application) {
  application.register("ui", UIController)
}
