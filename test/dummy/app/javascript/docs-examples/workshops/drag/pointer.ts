import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  bindDrag,
  bindDragPreview,
  createAutoScroll,
  definePrimitive,
  type DragPreview,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const pointer = definePrimitive({
  name: "workshop-pointer-drag",
  state: () => ({ chapter: 1 }),
  api: ({ store }) => ({
    choose(chapter: number) {
      store.set({ chapter })
    },
  }),
  slots: (slot) => ({
    root: slot({}),
    chapter: slot<{ value: number }>({
      props: { value: "number" },
      attrs: ({ chapter }, { props }) => ({
        "aria-pressed": String(chapter === props.value),
      }),
      on: { click: (_, { api, props }) => api.choose(props.value) },
    }),
    marker: slot({
      attrs: ({ chapter }) => ({ "data-chapter": String(chapter) }),
      bind(el, { api }) {
        const abort = new AbortController()
        let stopDrag: (() => void) | undefined
        let preview: DragPreview | undefined
        let candidate: number | undefined
        let point: { x: number; y: number } | undefined
        const track = () => {
          if (!point) return
          const hit = el.ownerDocument.elementFromPoint(point.x, point.y)
          const chapter = hit?.closest<HTMLElement>("[data-drop-chapter]")
          candidate = chapter ? Number(chapter.dataset.dropChapter) : undefined
        }
        const scroll = createAutoScroll({ onScroll: track, edge: 26 })
        const reset = () => {
          scroll.stop()
          preview?.remove()
          preview = undefined
          point = undefined
          candidate = undefined
        }
        el.addEventListener(
          "pointerdown",
          (event) => {
            if (!event.isPrimary || event.button !== 0) return
            stopDrag?.()
            reset()
            const from = { x: event.clientX, y: event.clientY }
            stopDrag = bindDrag(el, event, {
              threshold: 5,
              cancelOnEscape: true,
              onStart() {
                preview = bindDragPreview(el, from)
              },
              onMove({ x, y }) {
                point = { x, y }
                preview?.move(x, y)
                scroll.update(x, y)
                track()
              },
              onEnd(_, canceled) {
                if (!canceled && candidate) api.choose(candidate)
                reset()
                stopDrag = undefined
              },
            })
          },
          { signal: abort.signal },
        )
        return () => {
          abort.abort()
          stopDrag?.()
          reset()
        }
      },
    }),
  }),
})

registerPrimitive("workshop-pointer-drag", pointer, {
  render(element, part) {
    if (part.slot !== "marker") return
    const text = `Bookmark at chapter ${element.dataset.chapter}`
    if (element.textContent !== text) element.textContent = text
  },
})
