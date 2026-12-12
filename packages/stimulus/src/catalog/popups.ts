import { alertDialog } from "@ui-sdk/core/alert-dialog"
import { dialog } from "@ui-sdk/core/dialog"
import { drawer } from "@ui-sdk/core/drawer"
import { hoverCard } from "@ui-sdk/core/hover-card"
import { popover } from "@ui-sdk/core/popover"
import { tooltip } from "@ui-sdk/core/tooltip"
import { portalTarget, tooltipArrow, tooltipShortcut } from "@ui-sdk/core/renderer"
import type { PrimitiveCatalog, PrimitiveConfiguration } from "../registry"
import { eventCallbacks } from "../options"
import { prepareSheetPosition } from "./viewport"

const dialogOptions: PrimitiveConfiguration["options"] = (_context, options) => ({
  closeOnOutsidePress: options.modal !== false,
  ...options,
})

const bindDrawerMotion: PrimitiveConfiguration["bindPart"] = (element, part) => {
  if (
    part.slot !== "content" ||
    typeof element.animate !== "function" ||
    typeof element.getAnimations !== "function"
  )
    return

  const originalAnimate = element.animate
  const originalGetAnimations = element.getAnimations
  const started = new WeakSet<Animation>()
  const animate: HTMLElement["animate"] = (...args) => {
    const animation = originalAnimate.apply(element, args)
    started.add(animation)
    queueMicrotask(() => started.delete(animation))
    return animation
  }
  const getAnimations: HTMLElement["getAnimations"] = (...args) => {
    const animations = originalGetAnimations.apply(element, args)
    if (!element.hasAttribute("data-ending-style")) return animations
    const timeline = element.ownerDocument.timeline
    const now = timeline?.currentTime
    if (typeof now !== "number") return animations
    for (const animation of animations) {
      if (!started.has(animation) || animation.timeline !== timeline) continue
      const { startTime, playState } = animation
      if (playState === "running" && typeof startTime === "number" && startTime < now) {
        animation.startTime = now
      }
    }
    return animations
  }
  element.animate = animate
  element.getAnimations = getAnimations
  return () => {
    if (element.animate === animate) element.animate = originalAnimate
    if (element.getAnimations === getAnimations) element.getAnimations = originalGetAnimations
  }
}

const closeActionEvents = new WeakMap<HTMLElement, ReturnType<typeof eventCallbacks>>()
const actionProps: PrimitiveConfiguration["props"] = ({ slot, partElement }, props) => {
  if (slot !== "close") return {}
  const enabled = props.action === true || partElement.hasAttribute("data-ui-action")
  if (!enabled) return { action: undefined }
  if (typeof props.action === "function") return {}
  let callbacks = closeActionEvents.get(partElement)
  if (!callbacks) {
    callbacks = eventCallbacks(partElement, { action: "action" }, undefined)
    closeActionEvents.set(partElement, callbacks)
  }
  return callbacks
}

// The core positions a sheet against its viewport. An authored viewport can
// wrap content for SSR, and automatic presentation adds one only when needed.
const generatedViewports = new WeakMap<HTMLElement, HTMLElement>()
const cleanupViewport: PrimitiveConfiguration["mount"] =
  ({ element }) =>
  () => {
    generatedViewports.get(element)?.remove()
    generatedViewports.delete(element)
  }
const movedIntoViewport = new WeakSet<HTMLElement>()
const sheetPortal: PrimitiveConfiguration["portalTarget"] = (
  context,
  instance,
  part,
  container,
) => {
  if (part.slot === "viewport") {
    if (part.props.inline) return null
    return portalTarget(container) as Element | null
  }
  if (part.slot !== "content") return portalTarget(container) as Element | null
  if (part.props.inline) return null
  const element = context.partElements(part.slot)[0]
  let viewport = context.partElements("viewport").at(0)
  if (
    instance.name === "dialog" &&
    viewport &&
    viewport !== generatedViewports.get(context.element) &&
    viewport.contains(element ?? null)
  ) {
    return null
  }
  const state = instance.get()
  const sheet =
    typeof state === "object" &&
    state !== null &&
    "presentation" in state &&
    state.presentation === "sheet"
  prepareSheetPosition(element, sheet)
  if (!sheet) return portalTarget(container) as Element | null
  if (!viewport) {
    viewport = Array.from(
      context.element.querySelectorAll<HTMLElement>('[data-ui-part="viewport"]'),
    ).find((element) => element.closest("[data-ui-primitive-value]") === context.element)
  }
  if (!viewport) {
    viewport = context.element.ownerDocument.createElement("div")
    viewport.dataset.uiPart = "viewport"
    viewport.dataset.slot = `${instance.name}-viewport`
    context.element.append(viewport)
    generatedViewports.set(context.element, viewport)
  }
  if (!element) return portalTarget(container) as Element | null
  if (viewport.contains(element) && !movedIntoViewport.has(element)) return null
  movedIntoViewport.add(element)
  return viewport
}

export const popups = {
  "alert-dialog": {
    primitive: alertDialog,
    rootPart: false,
    defaults: { dismissible: true },
    props: actionProps,
    portal: ["backdrop", "content"],
  },
  dialog: {
    primitive: dialog,
    rootPart: false,
    defaults: { modal: true, dismissible: true },
    options: dialogOptions,
    props: (context, props) =>
      context.slot === "viewport"
        ? { placed: context.partElement !== generatedViewports.get(context.element) }
        : actionProps(context, props),
    portal: ["backdrop", "viewport", "content"],
    portalTarget: sheetPortal,
    mount: cleanupViewport,
  },
  drawer: {
    primitive: drawer,
    rootPart: false,
    defaults: { modal: true, dismissible: true, expandOnScroll: true },
    options: dialogOptions,
    props: actionProps,
    bindPart: bindDrawerMotion,
    portal: ["backdrop", "viewport"],
  },
  "hover-card": {
    primitive: hoverCard,
    rootPart: false,
    portal: ["content"],
  },
  popover: {
    primitive: popover,
    rootPart: false,
    defaults: { dismissible: true },
    portal: ["viewport", "content"],
    portalTarget: sheetPortal,
    mount: cleanupViewport,
  },
  tooltip: {
    primitive: tooltip,
    features: [tooltipArrow, tooltipShortcut],
    rootPart: false,
    defaults: { closeOnPress: true },
    portal: ["content"],
  },
} satisfies PrimitiveCatalog
