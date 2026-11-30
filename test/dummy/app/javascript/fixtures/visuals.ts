import { getPrimitive, updateOptions } from "@ui-sdk-rails/stimulus"
import type { PrimitiveInstance } from "@ui-sdk/core"
import { partState } from "@ui-sdk/core/renderer"
import type { ColorPickerApi } from "@ui-sdk/core/color-picker"
import type { OTPInputSlotState } from "@ui-sdk/core/otp-input"
import type { ImageCropperApi } from "@ui-sdk/core/image-cropper"

type Change<T = unknown> = CustomEvent<{ value: T; reason: string }>
type Crop = NonNullable<ReturnType<ImageCropperApi["getCrop"]>>

function status(root: Element, name: string, value: string) {
  const target = root.querySelector<HTMLOutputElement>(`output[aria-label="${name}"]`)
  if (target) target.value = value
}

function mountAvatar(root: HTMLElement, signal: AbortSignal) {
  const holder = root.querySelector("#first")
  const avatar = holder?.firstElementChild?.cloneNode(true) as HTMLElement | undefined
  if (!holder || !avatar) return
  holder.addEventListener(
    "loadingstatuschange",
    (event) => {
      const { value, reason } = (event as Change<string>).detail
      status(root, "Last action", `ada: ${value} (${reason})`)
    },
    { signal },
  )
  root.querySelector("#change")?.addEventListener(
    "click",
    () => {
      holder.querySelector("img")?.setAttribute("src", "/avatars/ada-2.png")
    },
    { signal },
  )
  root.querySelector("#remove")?.addEventListener(
    "click",
    () => {
      holder.querySelector("img")?.remove()
    },
    { signal },
  )
  root.querySelector("#remount")?.addEventListener(
    "click",
    () => {
      const copy = avatar.cloneNode(true) as HTMLElement
      const currentSource = holder.querySelector("img")?.getAttribute("src")
      if (currentSource) copy.querySelector("img")?.setAttribute("src", currentSource)
      else copy.querySelector("img")?.remove()
      holder.replaceChildren(copy)
    },
    { signal },
  )
}

function mountGauge(root: HTMLElement, name: string, signal: AbortSignal) {
  const isProgress = name === "progress"
  const element = root.querySelector<HTMLElement>(isProgress ? "#upload" : "#storage")
  if (!element) return
  const adjust = (change: (value: number) => number) => {
    const options = JSON.parse(element.dataset.uiOptionsValue || "{}") as { value: number }
    element.dataset.uiOptionsValue = JSON.stringify({ ...options, value: change(options.value) })
  }
  root.querySelector(isProgress ? "#advance" : "#fill")?.addEventListener(
    "click",
    () => {
      adjust((value) => (isProgress ? Math.min(100, value + 20) : value + 20))
    },
    { signal },
  )
  root.querySelector(isProgress ? "#restart" : "#reset")?.addEventListener(
    "click",
    () => {
      adjust(() => (isProgress ? 40 : 60))
    },
    { signal },
  )
}

function mountSlider(root: HTMLElement, signal: AbortSignal) {
  const cancel = new URLSearchParams(location.search).get("cancel")
  const committed = root.querySelector<HTMLOutputElement>('output[aria-label="Committed"]')
  root.addEventListener(
    "valuechange",
    (event) => {
      const name = (event.target as Element).getAttribute("name") ?? ""
      if (name === cancel) return event.preventDefault()
      const { value } = (event as Change).detail
      status(root, "Last action", `${name}:${String(value)}`)
      const element = event.target as HTMLElement
      if (name === "volume" && new URLSearchParams(location.search).has("controlled")) {
        const options = JSON.parse(element.dataset.uiOptionsValue || "{}") as object
        element.dataset.uiOptionsValue = JSON.stringify({ ...options, value })
      }
    },
    { signal },
  )
  root.addEventListener(
    "valuecommit",
    (event) => {
      const name = (event.target as Element).getAttribute("name") ?? ""
      const value = String((event as Change).detail.value)
      if (committed)
        committed.value = [committed.value, `${name}:${value}`].filter(Boolean).join(" ")
    },
    { signal },
  )
  root.querySelector("form")?.addEventListener(
    "submit",
    (event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget as HTMLFormElement)
      status(
        root,
        "Submitted",
        new URLSearchParams(Array.from(data, ([key, value]) => [key, String(value)])).toString(),
      )
    },
    { signal },
  )
}

function mountColorPicker(root: HTMLElement, signal: AbortSignal) {
  const cancel = new URLSearchParams(location.search).has("cancel")
  root.querySelector("#controller")?.addEventListener(
    "click",
    () => {
      const picker = getPrimitive(root.querySelector("#picker"))?.api as ColorPickerApi | undefined
      picker?.setValue("rebeccapurple")
    },
    { signal },
  )
  root.querySelector("form")?.addEventListener(
    "submit",
    (event) => {
      event.preventDefault()
      const entries = new FormData(event.currentTarget as HTMLFormElement)
      status(root, "Submitted", Array.from(entries, ([key, value]) => `${key}=${value}`).join("&"))
    },
    { signal },
  )
  root.addEventListener(
    "valuechange",
    (event) => {
      if (cancel) return event.preventDefault()
      const { value, reason } = (event as Change<string>).detail
      status(root, "Last action", `${value}:${reason}`)
    },
    { signal },
  )
  root.addEventListener(
    "valuecommit",
    (event) => {
      const { value, reason } = (event as Change<string>).detail
      status(root, "Committed", `${value}:${reason}`)
    },
    { signal },
  )
}

function describeCrop(crop: Crop) {
  const flips = `${crop.flipX ? " fx" : ""}${crop.flipY ? " fy" : ""}`
  return `${crop.x},${crop.y},${crop.width},${crop.height} r${crop.rotation}${flips}`
}

function mountImageCropper(root: HTMLElement, signal: AbortSignal) {
  const cancel = new URLSearchParams(location.search).has("cancel")
  root.querySelector("#controller")?.addEventListener(
    "click",
    () => {
      const cropper = getPrimitive(root.querySelector("#cropper"))?.api as
        ImageCropperApi | undefined
      cropper?.setCrop({ x: 0, y: 0, width: 100, height: 100 })
    },
    { signal },
  )
  root.addEventListener(
    "cropchange",
    (event) => {
      const { value, reason } = (event as Change<Crop>).detail
      if (cancel && reason !== "image-load") return event.preventDefault()
      status(root, "Last action", `${describeCrop(value)}:${reason}`)
    },
    { signal },
  )
  root.addEventListener(
    "cropcommit",
    (event) => {
      const { value, reason } = (event as Change<Crop>).detail
      status(root, "Committed", `${describeCrop(value)}:${reason}`)
    },
    { signal },
  )
}

export function mountVisuals(root: HTMLElement, name: string) {
  const abort = new AbortController()
  const { signal } = abort
  if (name === "avatar") mountAvatar(root, signal)
  if (name === "progress" || name === "meter") mountGauge(root, name, signal)
  if (name === "slider") mountSlider(root, signal)
  if (name === "color-picker") mountColorPicker(root, signal)
  if (name === "image-cropper") mountImageCropper(root, signal)
  if (name === "avatar-kitchen-sink") mountAvatarVariants(root, signal)
  if (name === "progress-kitchen-sink") mountProgressVariants(root, signal)
  if (name === "slider-kitchen-sink") mountSliderVariants(root, signal)
  if (name === "progress-render" || name === "meter-render") mountGaugeRender(root, name, signal)
  if (name === "slider-render") mountSliderRender(root, signal)
  return () => abort.abort()
}

export { mountVisuals as mount }

export function afterConnect(root: HTMLElement, name: string) {
  if (name === "progress-kitchen-sink" || name === "slider-kitchen-sink") {
    const set = (selector: string, options: Record<string, unknown>) => {
      const element = root.querySelector<HTMLElement>(selector)
      if (element) updateOptions(element, options)
    }
    set('[data-variant="format-function"] [data-ui-primitive-value="progress"]', {
      format: (value: number) => `${value} of 12 files`,
    })
    for (const variant of ["format-value-label", "format-value-label-indeterminate"]) {
      set(`[data-variant="${variant}"] [data-ui-primitive-value="progress"]`, {
        getValueLabel: (value: number | null, { max }: { max: number }) =>
          value === null ? "Waiting for files" : `${value} of ${max} files`,
      })
    }
    set('[data-variant="function"] [data-ui-primitive-value="slider"]', {
      format: (value: number) => `${value} of 5 stars`,
    })
    return
  }
  const gauge = root.querySelector<HTMLElement>(name === "progress" ? "#files" : "#requests")
  if (!gauge || (name !== "meter" && name !== "progress")) return
  const noun = name === "progress" ? "files" : "requests"
  updateOptions(gauge, {
    getValueLabel: (value: number, { max }: { max: number }) => `${value} of ${max} ${noun}`,
  })
}

function mountAvatarVariants(root: HTMLElement, signal: AbortSignal) {
  for (const card of root.querySelectorAll<HTMLElement>("[data-variant]")) {
    const avatar = card.querySelector<HTMLElement>('[data-ui-primitive-value="avatar"]')
    if (!avatar) continue
    const source = (src: string | null, remove = false) => {
      let image = avatar.querySelector("img")
      if (remove) {
        image?.remove()
        return
      }
      if (!image) {
        image = document.createElement("img")
        image.dataset.uiPart = "image"
        image.className = "avatar-image"
        image.alt = card.dataset.avatarAlt || ""
        if (src) image.src = src
        avatar.prepend(image)
      } else if (src) {
        image.src = src
      } else {
        image.removeAttribute("src")
      }
    }
    if (card.dataset.avatarArrives && card.dataset.avatarSource) {
      const timer = setTimeout(
        () => source(card.dataset.avatarSource!),
        Number(card.dataset.avatarArrives),
      )
      signal.addEventListener("abort", () => clearTimeout(timer), { once: true })
    }
    card.addEventListener(
      "click",
      (event) => {
        const button = (event.target as Element).closest<HTMLElement>("[data-avatar-action]")
        if (button)
          source(button.dataset.avatarNext || null, button.dataset.avatarAction === "remove image")
      },
      { signal },
    )
  }
}

function mountProgressVariants(root: HTMLElement, signal: AbortSignal) {
  const steps: Record<string, (value: number | null) => number | null> = {
    "advance +20": (value) => Math.min(100, (value ?? 0) + 20),
    restart: () => 0,
    indeterminate: () => null,
    complete: () => 100,
  }
  root.addEventListener(
    "click",
    (event) => {
      const control = (event.target as Element).closest<HTMLElement>("[data-progress-step]")
      const bar = control
        ?.closest("[data-variant]")
        ?.querySelector<HTMLElement>('[data-ui-primitive-value="progress"]')
      if (!control || !bar) return
      const options = JSON.parse(bar.dataset.uiOptionsValue || "{}") as { value: number | null }
      bar.dataset.uiOptionsValue = JSON.stringify({
        ...options,
        value: steps[control.dataset.progressStep!](options.value),
      })
    },
    { signal },
  )
}

function mountSliderVariants(root: HTMLElement, signal: AbortSignal) {
  root.addEventListener("submit", (event) => event.preventDefault(), { signal })
  root.addEventListener(
    "valuecommit",
    (event) => {
      const card = (event.target as Element).closest("[data-variant]")
      const output = card?.querySelector<HTMLOutputElement>("[data-commit]")
      const { value, reason } = (event as Change).detail
      if (output) output.value = `${String(value)} (${reason})`
    },
    { signal },
  )
  root.addEventListener(
    "click",
    (event) => {
      const control = (event.target as Element).closest<HTMLElement>(
        "[data-slider-preset], [data-slider-focus]",
      )
      const slider = control
        ?.closest("[data-variant]")
        ?.querySelector('[data-ui-primitive-value="slider"]')
      if (!control || !slider) return
      const api = getPrimitive(slider)?.api as
        | {
            setValue(value: number | number[]): void
            focus(index: number): void
          }
        | undefined
      if (control.dataset.sliderPreset) api?.setValue(JSON.parse(control.dataset.sliderPreset))
      else api?.focus(slider.querySelectorAll('[data-ui-part="thumb"]').length - 1)
    },
    { signal },
  )
}

function watchParts(
  element: HTMLElement,
  signal: AbortSignal,
  project: (instance: PrimitiveInstance) => void,
) {
  let stop: (() => void) | undefined
  const connect = () => {
    const instance = getPrimitive(element)
    if (!instance) return
    stop?.()
    stop = instance.subscribe(() => project(instance))
    project(instance)
  }
  element.addEventListener("ui:connect", connect, { signal })
  signal.addEventListener("abort", () => stop?.(), { once: true })
  connect()
}

function mountGaugeRender(root: HTMLElement, name: string, signal: AbortSignal) {
  const isProgress = name === "progress-render"
  const bar = root.querySelector<HTMLElement>(isProgress ? "#export" : "#memory")
  const text = bar?.querySelector<HTMLElement>('[data-ui-part="value"]')
  if (!bar || !text) return
  watchParts(bar, signal, (instance) => {
    const { value, text: formatted } = partState(instance.part("value")) as {
      value: number
      text: string
    }
    const message = `${formatted} ${isProgress ? "done" : "used"}`
    if (text.textContent !== message) text.textContent = message
    if (isProgress) bar.classList.toggle("is-complete", value === 100)
    else {
      bar.classList.toggle("is-ok", value < 80)
      bar.classList.toggle("is-high", value >= 80)
    }
  })
  if (name === "progress-render") {
    const otp = root.querySelector<HTMLElement>("#render-pin")
    if (otp)
      watchParts(otp, signal, (instance) => {
        otp.querySelectorAll<HTMLElement>('[data-ui-part="slot"]').forEach((slot, index) => {
          const state = partState(instance.part("slot", { index })) as OTPInputSlotState
          const content = slot.firstElementChild
          const text = state.char ?? "·"
          if (content && content.textContent !== text) content.textContent = text
          slot.classList.toggle("is-active", state.active)
        })
      })
  }
  root.querySelector(isProgress ? "#finish" : "#fill")?.addEventListener(
    "click",
    () => {
      updateOptions(bar, { value: isProgress ? 100 : 90 })
    },
    { signal },
  )
}

function mountSliderRender(root: HTMLElement, signal: AbortSignal) {
  root.addEventListener(
    "valuechange",
    (event) => {
      const element = event.target as HTMLElement
      if (element.dataset.uiPrimitiveValue === "slider") {
        const value = String((event as Change).detail.value)
        status(root, "Last action", `brightness:${value}`)
        const text = element.querySelector(".slider-value")
        const thumb = element.querySelector(".thumb-label")
        if (text) text.textContent = `Brightness ${value}`
        if (thumb) thumb.textContent = value
      } else if (element.dataset.uiPrimitiveValue === "number-input") {
        const button = element.querySelector('[data-ui-part="increment"]')
        if (button && Number((event as Change).detail.value) === 9) button.textContent = "At most"
      }
    },
    { signal },
  )
}
