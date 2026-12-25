import assert from "node:assert/strict"
import { after, before, test } from "node:test"
import { JSDOM } from "jsdom"

const window = new JSDOM("<!doctype html><body></body>", {
  pretendToBeVisual: true,
}).window

for (const name of [
  "CustomEvent",
  "DocumentFragment",
  "Element",
  "Event",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLSelectElement",
  "HTMLTextAreaElement",
  "KeyboardEvent",
  "MouseEvent",
  "MutationObserver",
  "Node",
  "ShadowRoot",
  "document",
  "navigator",
]) {
  Object.defineProperty(globalThis, name, { configurable: true, value: window[name] })
}
globalThis.window = window

const { Application } = await import("@hotwired/stimulus")
const { createChange, definePrimitive } = await import("../dist/core.js")
const { getPrimitive, registerAdapter, registerPrimitive, updateOptions } =
  await import("../dist/adapter.js")

let bound = 0
const primitive = definePrimitive({
  name: "test-disclosure",
  options: { open: "boolean", defaultOpen: "boolean", onOpenChange: "callback" },
  state: (options) => ({ open: options.open ?? options.defaultOpen ?? false }),
  sync: (options) => (options.open === undefined ? {} : { open: options.open }),
  api: (context) => {
    const change = createChange(context)
    return {
      toggle(event) {
        change("open", !context.store.get().open, { reason: "trigger-press", event })
      },
    }
  },
  slots: (slot) => ({
    trigger: slot({
      attrs: (state) => ({ "aria-expanded": String(state.open) }),
      press: ({ api }, event) => api.toggle(event),
      bind: () => {
        bound++
        return () => bound--
      },
    }),
    panel: slot({
      present: (state) => state.open,
      attrs: (state) => ({ hidden: state.open ? undefined : "" }),
    }),
    native: slot({}),
  }),
})
const projectedTriggers = new Set()
registerPrimitive("test-disclosure", primitive, {
  presence: { panel: "detach" },
  bindPart(element, part) {
    if (part.slot !== "trigger") return
    assert.equal(projectedTriggers.has(element), false)
    projectedTriggers.add(element)
    return () => projectedTriggers.delete(element)
  },
})

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const application = new Application()
registerAdapter(application)
before(() => application.start())
after(async () => {
  document.body.replaceChildren()
  await settle()
  application.stop()
  window.close()
})

function append(id, options = {}) {
  const root = document.createElement("div")
  Object.assign(root, { id })
  Object.assign(root.dataset, {
    controller: "ui",
    uiPrimitiveValue: "test-disclosure",
    uiOptionsValue: JSON.stringify(options),
  })
  root.innerHTML = `<button type="button" aria-expanded="false" data-ui-ssr-attributes="aria-expanded" data-ui-part="trigger">Toggle</button>
    <section data-ui-part="panel" hidden>Content</section>`
  document.body.append(root)
  return root
}

async function remove(...roots) {
  roots.forEach((root) => root.remove())
  await settle()
  assert.equal(bound, 0)
  assert.equal(projectedTriggers.size, 0)
}

test("cancels a change, reuses parts, isolates instances and cleans up", async () => {
  const first = append("first")
  const second = append("second")
  await settle()
  assert.equal(bound, 2)
  const trigger = first.querySelector("button")
  assert.equal(first.querySelector("section"), null)
  const cancel = (event) => event.preventDefault()
  first.addEventListener("openchange", cancel, { once: true })
  trigger.click()
  assert.equal(getPrimitive(first).get().open, false)
  trigger.click()
  assert.equal(first.querySelector("section").hidden, false)
  assert.equal(getPrimitive(second).get().open, false)
  trigger.click()
  assert.equal(first.querySelector("section"), null)
  await remove(first, second)
  assert.equal(getPrimitive(first), undefined)
})

test("accepts controlled options before and during connection", async () => {
  const root = append("controlled")
  updateOptions(root, { open: true })
  await settle()
  const instance = getPrimitive(root)
  const trigger = root.querySelector("button")
  assert.equal(trigger.getAttribute("aria-expanded"), "true")
  trigger.click()
  assert.equal(instance.get().open, true)
  updateOptions(root, { open: false })
  assert.equal(instance.get().open, false)
  assert.equal(getPrimitive(root), instance)
  await remove(root)
})

test("discovers remote and nested parts, then unregisters removed parts", async () => {
  const outer = append("parent")
  const inner = append("child")
  outer.append(inner)
  const trigger = document.createElement("button")
  trigger.dataset.uiFor = "parent"
  trigger.dataset.uiPart = "trigger"
  outer.firstElementChild.remove()
  document.body.append(trigger)
  await settle()
  assert.equal(bound, 2)
  assert.ok(projectedTriggers.has(trigger))
  trigger.click()
  assert.equal(getPrimitive(outer).get().open, true)
  assert.equal(getPrimitive(inner).get().open, false)
  trigger.remove()
  await settle()
  assert.equal(bound, 1)
  assert.ok(!projectedTriggers.has(trigger))
  await remove(outer)
})

test("synchronous updates share remote discovery until markup or ownership changes", async (t) => {
  const first = append("first")
  const second = append("second")
  await settle()
  const query = t.mock.method(document, "querySelectorAll")
  updateOptions(first, {})
  updateOptions(second, {})
  assert.equal(
    query.mock.calls.filter(({ arguments: [selector] }) => selector === "[data-ui-for]").length,
    1,
  )

  const trigger = document.createElement("button")
  trigger.dataset.uiPart = "trigger"
  trigger.dataset.uiFor = "first"
  document.body.append(trigger)
  updateOptions(first, {})
  assert.ok(projectedTriggers.has(trigger))
  trigger.dataset.uiFor = "second"
  updateOptions(first, {})
  assert.ok(!projectedTriggers.has(trigger))
  updateOptions(second, {})
  trigger.click()
  assert.equal(getPrimitive(first).get().open, false)
  assert.equal(getPrimitive(second).get().open, true)
  await remove(first, second, trigger)
})

test("restores server HTML before Turbo caches it", async () => {
  const root = append("cached")
  const field = document.createElement("input")
  field.dataset.uiPart = "native"
  field.defaultValue = "From Rails"
  root.append(field)
  await settle()
  field.value = "Edited after connect"
  const trigger = root.querySelector("button")
  trigger.click()
  assert.equal(trigger.getAttribute("aria-expanded"), "true")
  document.dispatchEvent(new Event("turbo:before-cache"))
  assert.equal(getPrimitive(root), undefined)
  assert.ok(!projectedTriggers.has(trigger))
  assert.equal(trigger.getAttribute("aria-expanded"), "false")
  assert.equal(root.querySelector("section").hidden, true)
  assert.equal(field.value, "From Rails")
  document.dispatchEvent(new Event("turbo:render"))
  assert.equal(getPrimitive(root).get().open, false)
  assert.equal(bound, 1)
  assert.ok(projectedTriggers.has(trigger))
  await remove(root)
})

test("keeps a moved instance in a shadow tree and releases it with the host", async () => {
  const root = append("moved")
  await settle()
  const instance = getPrimitive(root)
  const host = document.createElement("div")
  const shadow = host.attachShadow({ mode: "open" })
  document.body.append(host)
  shadow.append(root)
  await settle()
  assert.equal(getPrimitive(root), instance)
  root.querySelector("button").click()
  assert.equal(instance.get().open, true)
  await remove(host)
  assert.equal(getPrimitive(root), undefined)
})

test("restores data-ui-connected when a Turbo morph strips it from a preserved root", async () => {
  const root = append("morphed")
  await settle()
  const instance = getPrimitive(root)
  assert.equal(root.hasAttribute("data-ui-connected"), true)
  root.removeAttribute("data-ui-connected")
  root.dispatchEvent(new Event("turbo:morph-element", { bubbles: true }))
  await settle()
  assert.equal(getPrimitive(root), instance)
  assert.equal(root.hasAttribute("data-ui-connected"), true)
  await remove(root)
})

test("a morph refreshes enclosing and enclosed roots and leaves siblings alone", async () => {
  const outer = append("outer")
  const inner = append("inner")
  const sibling = append("sibling")
  const region = document.createElement("div")
  outer.append(region)
  region.append(inner)
  await settle()

  for (const root of [outer, inner, sibling]) root.removeAttribute("data-ui-connected")
  region.dispatchEvent(new Event("turbo:morph-element", { bubbles: true }))
  await settle()
  assert.equal(outer.hasAttribute("data-ui-connected"), true)
  assert.equal(inner.hasAttribute("data-ui-connected"), true)
  assert.equal(sibling.hasAttribute("data-ui-connected"), false)
  await remove(outer, sibling)
})

test("additional disclosures share the document's Turbo morph listeners", async (t) => {
  const first = append("first")
  await settle()
  const add = t.mock.method(document, "addEventListener")
  const second = append("second")
  await settle()
  assert.equal(second.hasAttribute("data-ui-connected"), true)
  assert.equal(
    add.mock.calls.some(({ arguments: [type] }) => type.endsWith("morph-element")),
    false,
  )
  await remove(first, second)
})
