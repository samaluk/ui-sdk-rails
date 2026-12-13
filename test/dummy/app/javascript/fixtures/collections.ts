import { getPrimitive, updateOptions } from "@samaluk/ui-sdk-rails-stimulus"
import type { TypesOf } from "@ui-sdk/core"
import type { CarouselApi } from "@ui-sdk/core/carousel"
import type { pagination } from "@ui-sdk/core/pagination"
import type { ResizableApi } from "@ui-sdk/core/resizable"
import type { scrollArea } from "@ui-sdk/core/scroll-area"
import type { TimelineApi } from "@ui-sdk/core/timeline"
import type { TreeApi } from "@ui-sdk/core/tree"
import type { WaterfallApi } from "@ui-sdk/core/waterfall"

type Detail<Value> = { value: Value; reason: string }
type Selection = string | string[] | null
type PaginationApi = TypesOf<typeof pagination>["api"]
type ScrollAreaApi = TypesOf<typeof scrollArea>["api"]

function changeOptions(element: HTMLElement, options: Record<string, unknown>) {
  updateOptions(element, options)
}

export function mountCollections(root: HTMLElement, fixture: string) {
  const controller = new AbortController()
  const { signal } = controller
  const params = new URLSearchParams(window.location.search)
  const owner = (name: string) =>
    root.querySelector<HTMLElement>(`[data-ui-primitive-value="${name}"]`)!
  const output = (name = "Last action") =>
    root.querySelector<HTMLOutputElement>(`output[aria-label="${name}"]`)!
  const click = (selector: string, listener: () => void) =>
    root.querySelector(selector)?.addEventListener("click", listener, { signal })
  const event = <Value>(
    type: string,
    listener: (detail: Detail<Value>, event: CustomEvent<Detail<Value>>) => void,
  ) => {
    root.addEventListener(
      type,
      (event) => {
        const custom = event as CustomEvent<Detail<Value>>
        listener(custom.detail, custom)
      },
      { signal },
    )
  }
  const observe = (element: HTMLElement, filter: string[], callback: () => void) => {
    const observer = new MutationObserver(callback)
    observer.observe(element, { attributes: true, subtree: true, attributeFilter: filter })
    signal.addEventListener("abort", () => observer.disconnect(), { once: true })
    callback()
  }

  if (fixture.endsWith("-kitchen-sink")) {
    mountKitchen(root, fixture, signal)
    return () => controller.abort()
  }

  if (fixture === "tree" || fixture === "tree-links") {
    const tree = owner("tree")
    const api = () => getPrimitive(tree)?.api as TreeApi | undefined
    if (fixture === "tree-links") {
      window.addEventListener(
        "hashchange",
        () => {
          const current = decodeURIComponent(location.hash.slice(1)) || "usage"
          changeOptions(tree, { current })
          output().value = current
        },
        { signal },
      )
    } else {
      click('[data-call="expandAll"]', () => api()?.expandAll())
      click('[data-call="collapseAll"]', () => api()?.collapseAll())
      click('[data-call="reveal"]', () => api()?.reveal("dialog.tsx"))
      const report =
        (kind: string) =>
        ({ value }: Detail<Selection>) => {
          output().value = `${kind} ${Array.isArray(value) ? value.join(",") || "none" : (value ?? "none")}`
        }
      event("valuechange", report("selected"))
      event("checkedchange", report("checked"))
      event("action", report("action"))
      event<string[]>("expandedchange", (detail, change) => {
        const cancel = params.get("cancel")
        if (cancel && detail.value.includes(cancel) && !api()?.isExpanded(cancel)) {
          change.preventDefault()
        } else {
          report("expanded")(detail)
        }
      })
    }
  } else if (fixture === "carousel" || fixture === "carousel-render") {
    const carousel = owner("carousel")
    const media = params.get("disabled-media")
    if (media) {
      const matching = window.matchMedia(media)
      const update = () => changeOptions(carousel, { disabled: matching.matches })
      matching.addEventListener("change", update, { signal })
      update()
    }
    click("#controller", () => (getPrimitive(carousel)?.api as CarouselApi | undefined)?.setPage(4))
    click("#prop", () => changeOptions(carousel, { page: 3 }))
    event<number>("pagechange", ({ value, reason }, change) => {
      if (value === Number(params.get("cancel"))) {
        change.preventDefault()
        return
      }
      if (params.has("controlled")) changeOptions(carousel, { page: value })
      output().value = String(value)
      const reasonOutput = output("Last reason")
      if (reasonOutput) reasonOutput.value = reason
    })
    event<number>("pagechangecomplete", ({ value }) => {
      const rested = output("Rested on")
      if (rested) rested.value = String(value)
    })
    if (fixture === "carousel-render") {
      const next = carousel.querySelector<HTMLButtonElement>('[data-ui-part="next"]')!
      observe(carousel, ["data-active", "aria-disabled"], () => {
        carousel.querySelectorAll(".carousel-slide").forEach((slide) => {
          slide.classList.toggle("is-active", slide.hasAttribute("data-active"))
        })
        const label =
          next.getAttribute("aria-disabled") === "true" ? "No more photos" : "Next photo"
        if (next.textContent !== label) next.textContent = label
      })
    }
  } else if (fixture === "pagination" || fixture === "pagination-render") {
    const pagination = owner("pagination")
    click("#go", () => (getPrimitive(pagination)?.api as PaginationApi | undefined)?.setPage(7))
    click("#prop", () => changeOptions(pagination, { page: 3 }))
    event<number>("pagechange", ({ value, reason }, change) => {
      const canceled = fixture === "pagination-render" ? 4 : Number(params.get("cancel"))
      if (value === canceled) {
        change.preventDefault()
        return
      }
      if (params.has("controlled")) changeOptions(pagination, { page: value })
      output().value =
        fixture === "pagination-render" ? `page: ${value}` : `page: ${value} (${reason})`
    })
    if (fixture === "pagination-render") {
      const render = () => {
        for (const link of pagination.querySelectorAll<HTMLElement>(".pagination-link")) {
          const current = link.getAttribute("aria-current") === "page"
          link.classList.toggle("is-active", current)
          link.classList.toggle("is-inactive", !current)
          if (current && !link.querySelector(".current-page-mark")) {
            const mark = document.createElement("span")
            mark.setAttribute("aria-hidden", "true")
            mark.className = "current-page-mark"
            mark.textContent = " •"
            link.append(mark)
          } else if (!current) {
            link.querySelector(".current-page-mark")?.remove()
          }
        }
      }
      observe(pagination, ["aria-current"], render)
    }
  } else if (fixture === "resizable") {
    const editor = owner("resizable")
    const api = () => getPrimitive(editor)?.api as ResizableApi | undefined
    const format = (group: string, { value, reason }: Detail<number[]>) =>
      `${group}:${value.map(Math.round).join(",")}:${reason}`
    click('[data-action="collapse"]', () => api()?.collapse("sidebar"))
    click('[data-action="expand"]', () => api()?.expand("sidebar"))
    click('[data-action="resize"]', () => api()?.resize("preview", "200px"))
    event<number[]>("layoutchange", (detail, change) => {
      const group = (change.target as HTMLElement).id
      if (group === editor.id && params.has("cancel")) {
        change.preventDefault()
        return
      }
      if (group === editor.id && params.has("controlled") && !params.has("ignore")) {
        changeOptions(editor, { layout: detail.value })
      }
      output().value = format(group, detail)
    })
    event<number[]>("layoutcommit", (detail, change) => {
      const committed = output("Committed")
      committed.value = [committed.value, format((change.target as HTMLElement).id, detail)]
        .filter(Boolean)
        .join(" ")
    })
  } else if (fixture === "resizable-render") {
    const resize = owner("resizable")
    const files = resize.querySelector<HTMLElement>('[aria-label="Files"]')!
    const editor = resize.querySelector<HTMLElement>('[aria-label="Editor"]')!
    const filesState = files.querySelector(".panel-state")!
    const editorSize = editor.querySelector(".panel-size")!
    const counters = { renders: 0 }
    Object.assign(window, { panelRenders: counters })
    observe(resize, ["data-collapsed", "style"], () => {
      const state = files.hasAttribute("data-collapsed") ? "Collapsed" : "Open"
      if (filesState.textContent !== state) {
        counters.renders++
        filesState.textContent = state
      }
      const size = parseFloat(editor.style.getPropertyValue("--resizable-panel-size"))
      if (Number.isFinite(size)) editorSize.textContent = String(Math.round(size))
    })
    event<number[]>(
      "layoutcommit",
      ({ value }) => (output().value = `layout:${value.map(Math.round)}`),
    )
  } else if (fixture === "scroll-area-render") {
    const area = owner("scroll-area")
    const status = area.querySelector(".render-status")!
    const counts = { root: 0 }
    Object.assign(window, { renders: counts })
    observe(area, ["data-at-end"], () => {
      const state = area.hasAttribute("data-at-end") ? "At end" : "Reading"
      if (status.textContent !== state) {
        counts.root++
        status.textContent = state
      }
    })
  } else if (fixture === "scroll-area") {
    const content = root.querySelector<HTMLElement>(
      '[aria-label="Messages"] [data-ui-part="content"]',
    )!
    const append = (image: boolean) => {
      const message = document.createElement("p")
      message.className = "scroll-area-message"
      message.textContent = `Message ${content.children.length + 1}`
      if (image) {
        const placeholder = document.createElement("span")
        placeholder.setAttribute("role", "img")
        placeholder.setAttribute("aria-label", "Image")
        placeholder.style.cssText = "display:block;height:0"
        message.append(placeholder)
      }
      content.append(message)
    }
    click("#add", () => append(false))
    click("#image", () => append(true))
    click("#stream", () =>
      content.lastElementChild?.append(" and more words arrive while the answer streams in"),
    )
    click("#load", () => {
      content
        .querySelectorAll<HTMLElement>('[role="img"]')
        .forEach((image) => (image.style.height = "160px"))
    })
  } else if (fixture === "timeline") {
    const timeline = owner("timeline")
    const template = timeline.querySelector<HTMLTemplateElement>("template[data-added-event]")!
    const items = () =>
      Array.from(timeline.querySelectorAll<HTMLElement>(':scope > [data-ui-part="item"]'))
    click("#add", () => timeline.prepend(template.content.cloneNode(true)))
    click("#reverse", () => timeline.append(...items().reverse()))
    click("#focus", () =>
      (getPrimitive(timeline)?.api as TimelineApi | undefined)?.focus("shipped"),
    )
    click("#advance", () => {
      const list = items()
      const props = list.map(
        (item) => JSON.parse(item.dataset.uiProps ?? "{}") as { status?: string },
      )
      const next = props.findIndex(({ status }) => status === "current") + 1
      list.forEach((item, index) => {
        const status = index < next ? "complete" : index === next ? "current" : "upcoming"
        item.dataset.uiProps = JSON.stringify({ ...props[index], status })
      })
    })
  } else if (fixture === "waterfall") {
    const waterfall = owner("waterfall")
    const api = () => getPrimitive(waterfall)?.api as WaterfallApi | undefined
    click('[data-call="expandAll"]', () => api()?.expandAll())
    click('[data-call="collapseAll"]', () => api()?.collapseAll())
    click('[data-call="reveal"]', () => api()?.reveal("flags"))
    click('[data-call="zoom"]', () => changeOptions(waterfall, { range: [500, 1000] }))
    event<Selection>("valuechange", ({ value }) => (output().value = `selected ${value ?? "none"}`))
    event<string[]>("expandedchange", ({ value }, change) => {
      const cancel = params.get("cancel")
      if (cancel && value.includes(cancel) && !api()?.isExpanded(cancel)) {
        change.preventDefault()
        return
      }
      output().value = `expanded ${value.join(",") || "none"}`
    })
  }
  return () => controller.abort()
}

function mountKitchen(root: HTMLElement, fixture: string, signal: AbortSignal) {
  const name = fixture.replace(/-kitchen-sink$/, "")
  for (const card of root.querySelectorAll<HTMLElement>("[data-variant]")) {
    const owner = card.querySelector<HTMLElement>(`[data-ui-primitive-value="${name}"]`)!
    if (name === "carousel" || name === "pagination") {
      owner.addEventListener(
        "pagechange",
        (event) => {
          const { value } = (event as CustomEvent<Detail<number>>).detail
          if (card.dataset.variant === "cancel") event.preventDefault()
          if (card.dataset.variant === "controlled") updateOptions(owner, { page: value })
        },
        { signal },
      )
    } else if (name === "resizable") {
      for (const kind of ["change", "commit"]) {
        card.addEventListener(
          `layout${kind}`,
          (event) => {
            const { value, reason } = (event as CustomEvent<Detail<number[]>>).detail
            if (event.target === owner && kind === "change" && card.dataset.controlled === "true") {
              updateOptions(owner, { layout: value })
            }
            const output = card.querySelector<HTMLOutputElement>(`[data-${kind}]`)!
            output.value = `${value.map(Math.round).join(",")} (${reason})`
          },
          { signal },
        )
      }
    } else if (name === "waterfall") {
      if (owner.dataset.format === "seconds") {
        updateOptions(owner, { format: (ms: number) => `${(ms / 1000).toFixed(2)} s` })
      } else if (owner.dataset.format === "narrow") {
        updateOptions(owner, {
          format: { style: "unit", unit: "millisecond", unitDisplay: "narrow" },
        })
      }
      if (owner.dataset.barLabel === "timing") {
        updateOptions(owner, {
          getBarLabel: (item: { label: string }, details: { duration: string }) =>
            `${item.label} took ${details.duration}`,
        })
      }
    }

    card.querySelectorAll<HTMLElement>("[data-collection-call]").forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          const api = getPrimitive(owner)?.api
          const call = button.dataset.collectionCall
          const value = button.dataset.value
          if (!api) return
          switch (call) {
            case "focus":
              ;(api as TimelineApi).focus(value)
              break
            case "setPage":
              ;(api as CarouselApi | PaginationApi).setPage(Number(value))
              break
            case "addMessage": {
              const content = owner.querySelector('[data-ui-part="content"]')!
              const message = document.createElement("p")
              message.className = "scroll-area-message"
              message.textContent = `Message ${content.children.length + 1}`
              content.append(message)
              break
            }
            case "scrollToStart":
              ;(api as ScrollAreaApi).scrollToStart()
              break
            case "scrollToEnd":
              ;(api as ScrollAreaApi).scrollToEnd()
              break
            case "expandAll":
              ;(api as WaterfallApi).expandAll()
              break
            case "collapseAll":
              ;(api as WaterfallApi).collapseAll()
              break
            case "reveal":
              ;(api as WaterfallApi).reveal(value!)
              break
            case "collapse":
              ;(api as ResizableApi).collapse(
                owner.querySelector<HTMLElement>('[data-ui-part="panel"]')!.id,
              )
              break
            case "expand":
              ;(api as ResizableApi).expand(
                owner.querySelector<HTMLElement>('[data-ui-part="panel"]')!.id,
              )
              break
            case "resize":
              ;(api as ResizableApi).resize(
                Array.from(owner.querySelectorAll<HTMLElement>('[data-ui-part="panel"]')).at(-1)!
                  .id,
                "160px",
              )
              break
            case "layout":
              updateOptions(owner, { layout: JSON.parse(value!) })
              break
            case "togglePanel": {
              const template = card.querySelector<HTMLTemplateElement>("template")!
              const nodes = Array.from(template.content.cloneNode(true).childNodes)
              owner.append(...nodes)
              button.setAttribute("disabled", "")
              break
            }
          }
        },
        { signal },
      )
    })
  }
}

export { mountCollections as mount }
