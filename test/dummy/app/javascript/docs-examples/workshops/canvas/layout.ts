import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createMove,
  createResize,
  definePrimitive,
  elements,
  type MoveDraft,
  type MovePoint,
  type ResizeBox,
  type ResizeDraft,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const key = "metrics"
const column = 208
const minWidth = 124
const minHeight = 60
const nearColumn = (x: number) => Math.abs(x - column) <= 6

const layout = definePrimitive({
  name: "workshop-layout",
  state: () => ({
    box: { x: 16, y: 16, width: 140, height: 76 } as ResizeBox,
    positions: { [key]: { x: 16, y: 16 } } as Record<string, MovePoint>,
    moving: null as MoveDraft | null,
    resizing: null as ResizeDraft | null,
  }),
  api: (context) => {
    const { store } = context
    const bounds = () => {
      const board = elements(context, "board")[0]?.el
      return {
        left: 0,
        top: 0,
        right: board?.clientWidth ?? 250,
        bottom: board?.clientHeight ?? 155,
      }
    }
    const guide = () => ({ x1: column, x2: column, y1: 0, y2: bounds().bottom })
    const markAlignment = (draft: MoveDraft | ResizeDraft | null) => {
      context.element("column")?.toggleAttribute("data-aligned", !!draft?.guides?.length)
    }
    const move = createMove(context, {
      key: "positions",
      draft: "moving",
      step: () => 4,
      snap(offset) {
        const { x, width } = store.get().box
        const right = x + width
        if (nearColumn(right + offset.dx) && width <= column && column <= bounds().right) {
          return { ...offset, dx: column - right, guides: [guide()] }
        }
        return offset
      },
      onDraftChange: markAlignment,
      bounds: () => {
        const { width, height } = store.get().box
        const { right, bottom } = bounds()
        return {
          minX: 0,
          minY: 0,
          maxX: Math.max(0, right - width),
          maxY: Math.max(0, bottom - height),
        }
      },
      set(positions) {
        const point = positions[key]
        store.set({ box: { ...store.get().box, ...point }, positions })
        return true
      },
      label: () => "Metrics",
    })
    const resize = createResize(context, {
      draft: "resizing",
      boxes: (state) => ({ [key]: state.box }),
      bounds,
      step: () => 4,
      min: () => ({ width: minWidth, height: minHeight }),
      snap(box, { handle, event }) {
        const width = column - box.x
        if (
          handle.includes("e") &&
          !event.shiftKey &&
          nearColumn(box.x + box.width) &&
          width >= minWidth &&
          column <= bounds().right
        ) {
          return { ...box, width, guides: [guide()] }
        }
        return box
      },
      onDraftChange: markAlignment,
      set(boxes) {
        const frame = boxes[key]
        const { right, bottom } = bounds()
        // A frame drawn from a corner still needs room for both keyboard handles.
        const width = Math.max(frame.width, minWidth)
        const height = frame.width === frame.height ? width : Math.max(frame.height, minHeight)
        const box = {
          width,
          height,
          x: Math.max(0, Math.min(frame.x, right - width)),
          y: Math.max(0, Math.min(frame.y, bottom - height)),
        }
        store.set({ box, positions: { [key]: { x: box.x, y: box.y } } })
        return true
      },
      label: () => "Metrics",
    })
    return { move, resize }
  },
  slots: (slot) => ({
    board: slot({
      on: {
        pointerdown(event, { el, api }) {
          if (!el || event.target !== el) return
          const board = el.getBoundingClientRect()
          api.resize.surfacePointerdown(
            event,
            key,
            {
              x: event.clientX - board.left - el.clientLeft,
              y: event.clientY - board.top - el.clientTop,
            },
            el,
          )
        },
      },
    }),
    column: slot({
      attrs: () => ({ style: `left:${column}px` }),
      bind: (el) => () => el.removeAttribute("data-aligned"),
    }),
    card: slot({
      attrs: (state, { api }) => ({
        style: [
          api.resize.boxStyle(state, key),
          api.resize.style(state, key),
          api.move.style(state, key),
        ]
          .filter(Boolean)
          .join(";"),
      }),
    }),
    handle: slot({
      on: {
        pointerdown: (event, { api, el }) => el && api.move.pointerdown(event, key, el),
        keydown: (event, { api }) => api.move.keydown(event, key),
      },
    }),
    edge: slot({
      attrs: (_state, { api }) => api.resize.handleAttrs("se"),
      on: {
        pointerdown: (event, { api, el }) => el && api.resize.pointerdown(event, key, "se", el),
        keydown: (event, { api }) => api.resize.keydown(event, key, "se"),
      },
    }),
  }),
})

registerPrimitive("workshop-layout", layout, { rootPart: false })
