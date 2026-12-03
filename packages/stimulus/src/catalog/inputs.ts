import { field, fieldGroup, fieldSet } from "@ui-sdk/core/field"
import { fileInput, formatFileSize, relativePath, type FileInputApi } from "@ui-sdk/core/file-input"
import { input, inputGroup, textarea } from "@ui-sdk/core/input"
import { label } from "@ui-sdk/core/label"
import { numberInput } from "@ui-sdk/core/number-input"
import { otpInput } from "@ui-sdk/core/otp-input"
import { passwordInput } from "@ui-sdk/core/password-input"
import {
  checkFieldOutside,
  fieldOutsideAttrs,
  fileKey,
  partState,
  schemaOf,
} from "@ui-sdk/core/renderer"
import type { Part } from "@ui-sdk/core"
import type { Attributes, PartContext, PrimitiveCatalog, PrimitiveContext } from "../registry"

function controlAttributes({ partElement }: PartContext) {
  if (!(partElement instanceof HTMLInputElement || partElement instanceof HTMLTextAreaElement)) {
    return {}
  }
  return {
    disabled: partElement.disabled,
    readOnly: partElement.readOnly,
    required: partElement.required,
  }
}

function compositeControl(
  { element, partElements }: PrimitiveContext,
  options: Readonly<Attributes>,
) {
  const control =
    partElements("control")[0] ?? element.querySelector<HTMLElement>('[data-ui-part="control"]')
  return {
    controlId: options.controlId ?? (control?.id || undefined),
    autoComplete: options.autoComplete ?? control?.getAttribute("autocomplete") ?? undefined,
  }
}

const otpCharTargets = new WeakMap<HTMLElement, HTMLElement | null>()
const otpPatterns = new WeakMap<HTMLElement, { source: string; pattern: unknown }>()
const otpPattern = schemaOf(otpInput).options.pattern

function decodeOTPOptions({ element }: PrimitiveContext, options: Readonly<Attributes>) {
  if (typeof options.pattern !== "string" || typeof otpPattern !== "function") return {}
  const parsed = otpPatterns.get(element)
  if (parsed?.source === options.pattern) return { pattern: parsed.pattern }
  const pattern: unknown = otpPattern(options.pattern)
  otpPatterns.set(element, { source: options.pattern, pattern })
  return { pattern }
}

function renderOTP(el: HTMLElement, part: Part) {
  if (part.slot !== "slot") return
  if (!otpCharTargets.has(el)) {
    otpCharTargets.set(
      el,
      el.querySelector<HTMLElement>("[data-ui-otp-char]") ?? (el.childElementCount ? null : el),
    )
  }
  const target = otpCharTargets.get(el)
  const { char } = partState(part) as { char: string | null }
  const text = char && el.hasAttribute("data-otp-mask") ? "•" : (char ?? "")
  if (target && target.textContent !== text) target.textContent = text
}

const generatedMessages = new WeakMap<HTMLElement, string>()

function renderField(el: HTMLElement, part: Part) {
  if (part.slot !== "error") return
  const previous = generatedMessages.get(el)
  const authored = el.textContent?.trim()
  if (el.childElementCount > 0 || (authored && previous !== el.textContent)) return
  const { message } = partState(part) as { message: string }
  if (el.textContent !== message) el.textContent = message
  generatedMessages.set(el, message)
}

// Clear generated messages so Turbo caches the server's text, not a stale one.
function clearFieldMessages({ partElements }: PrimitiveContext) {
  return () => {
    for (const el of partElements("error")) {
      if (generatedMessages.get(el) === el.textContent) el.textContent = ""
      generatedMessages.delete(el)
    }
  }
}

const fileFields = {
  name: (file: File) => file.name,
  size: (file: File) => formatFileSize(file.size),
  type: (file: File) => file.type,
  path: (file: File) => relativePath(file),
}

const fileByItem = new WeakMap<HTMLElement, File>()

const renderedFiles = new WeakMap<
  Element,
  { value: readonly File[]; items: Map<File, HTMLElement> }
>()

function createFileItem(list: HTMLElement, template: HTMLTemplateElement | null, file: File) {
  const doc = list.ownerDocument
  const element = template?.content.firstElementChild?.cloneNode(true) as HTMLElement | undefined
  const item = element ?? doc.createElement(list.matches("ul, ol") ? "li" : "div")
  fileByItem.set(item, file)
  item.dataset.uiPart = "item"
  item.dataset.uiProps = JSON.stringify({ value: fileKey(file) })
  if (!element) {
    const name = doc.createElement("span")
    name.dataset.file = "name"
    const remove = doc.createElement("button")
    remove.type = "button"
    remove.dataset.uiPart = "item-remove"
    remove.textContent = "×"
    item.append(name, remove)
  }
  for (const field of item.querySelectorAll<HTMLElement>("[data-file]")) {
    const read = fileFields[field.dataset.file as keyof typeof fileFields]
    if (read) field.textContent = read(file)
  }
  return item
}

function renderFileList(list: HTMLElement, part: Part) {
  if (part.slot !== "list") return
  const api = part.api as FileInputApi
  const value = api.getValue()
  const previous = renderedFiles.get(list)
  if (
    previous?.value === value &&
    value.every((file) => previous.items.get(file)?.parentElement === list)
  )
    return

  const template = list.querySelector<HTMLTemplateElement>(":scope > template")
  const items = new Map(previous?.items)
  for (const [file, item] of items) {
    if (!value.includes(file)) {
      item.remove()
      items.delete(file)
    }
  }
  let after: HTMLElement | null = template
  for (const file of value) {
    const item = items.get(file) ?? createFileItem(list, template, file)
    items.set(file, item)
    if (item.parentElement !== list || item.previousElementSibling !== after) {
      if (after) after.after(item)
      else list.prepend(item)
    }
    after = item
  }
  renderedFiles.set(list, { value, items })
}

// Generated rows have no File after a Turbo restore, so keep them out of the cache.
function removeFileRows({ partElements }: PrimitiveContext) {
  return () => {
    for (const list of partElements("list")) {
      for (const item of renderedFiles.get(list)?.items.values() ?? []) item.remove()
      renderedFiles.delete(list)
    }
  }
}

export const inputs: PrimitiveCatalog = {
  input: { primitive: input, props: controlAttributes },
  textarea: { primitive: textarea, props: controlAttributes, events: { onSubmit: false } },
  "input-group": { primitive: inputGroup, rootPart: "group", presence: "detach" },
  "password-input": { primitive: passwordInput, options: compositeControl },
  "number-input": {
    primitive: numberInput,
    options: compositeControl,
    portal: ["scrub-area-cursor"],
  },
  "otp-input": {
    primitive: otpInput,
    options: decodeOTPOptions,
    props: ({ slot }, props) =>
      slot === "slot" && props.index !== undefined ? { id: `slot-${props.index}` } : {},
    renderOnly: ["group", "separator"],
    render: renderOTP,
    forwardAttributes: {
      slot: "control",
      names: [
        "aria-label",
        "aria-labelledby",
        "aria-describedby",
        "aria-invalid",
        "aria-busy",
        "aria-required",
        "aria-errormessage",
        "aria-details",
        "autofocus",
      ],
    },
  },
  "file-input": {
    primitive: fileInput,
    render: renderFileList,
    mount: removeFileRows,
    props(context) {
      if (context.slot !== "item" && context.slot !== "item-remove") return {}
      const item = context.partElement.closest<HTMLElement>('[data-ui-part="item"]')
      return item && fileByItem.has(item) ? { file: fileByItem.get(item) } : {}
    },
  },
  label,
  "field-label": {
    primitive: label,
    mount: ({ element }) => checkFieldOutside(element, "label"),
    render: (el) => {
      const slot = fieldOutsideAttrs("label")["data-slot"]
      if (el.getAttribute("data-slot") !== slot) el.setAttribute("data-slot", slot)
    },
  },
  field: { primitive: field, render: renderField, mount: clearFieldMessages, presence: "hidden" },
  "field-set": { primitive: fieldSet, rootPart: "set" },
  "field-group": { primitive: fieldGroup, rootPart: "group" },
}
