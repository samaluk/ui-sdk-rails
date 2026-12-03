import { registerPrimitive } from "@ui-sdk-rails/stimulus"
import {
  createMove,
  createResize,
  definePrimitive,
  elements,
  type MoveDraft,
  type MovePoint,
  type ResizeBox,
  type ResizeDraft,
} from "@ui-sdk-rails/stimulus/core"

const key = "metrics"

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
    const move = createMove(context, {
      key: "positions",
      draft: "moving",
      step: () => 4,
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
      min: () => ({ width: 124, height: 60 }),
      set(boxes) {
        const box = boxes[key]
        store.set({ box, positions: { [key]: { x: box.x, y: box.y } } })
        return true
      },
      label: () => "Metrics",
    })
    return { move, resize }
  },
  slots: (slot) => ({
    board: slot({}),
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
