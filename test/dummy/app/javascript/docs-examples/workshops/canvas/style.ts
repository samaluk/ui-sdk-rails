import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createArea,
  createPreview,
  definePrimitive,
  type AreaValue,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const themes = ["lagoon", "clay", "grove"]
const editor = definePrimitive({
  name: "workshop-style",
  state: () => ({
    preview: null as string | null,
    theme: "lagoon",
    point: { x: 45, y: 45 } as AreaValue,
  }),
  api: (context) => ({
    preview: createPreview(context, {
      key: "preview",
      slot: "sample",
      label: (key) => key,
      value: () => context.store.get().theme,
      choose(key) {
        if (!themes.includes(key)) return false
        context.store.set({ theme: key })
        return true
      },
    }),
    area: createArea(context, {
      value: (state) => state.point,
      x: () => ({ min: 0, max: 100, step: 5, label: "Horizontal" }),
      y: () => ({ min: 0, max: 100, step: 5, label: "Vertical" }),
      set(point) {
        context.store.set({ point })
        return true
      },
    }),
  }),
  slots: (slot) => ({
    sample: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({ "aria-pressed": String(state.theme === key) }),
      on: {
        pointerenter: (event, { key, api }) =>
          api.preview.show(key, { reason: "item-hover", event }),
        pointerleave: (event, { api }) => api.preview.clear({ reason: "focus-out", event }),
        focus: (event, { key, api }) => api.preview.show(key, { reason: "list-navigation", event }),
        blur: (event, { api }) => api.preview.clear({ reason: "focus-out", event }),
        keydown: (event, { key, api }) => api.preview.keydown(event, key),
        click: (event, { key, api }) => api.preview.choose(key, { event }),
      },
    }),
    tile: slot({
      attrs: (state) => ({ "data-theme": state.preview ?? state.theme }),
      on: { pointerdown: (event, { api, el }) => el && api.area.pointerdown(event, el) },
    }),
    thumb: slot({
      attrs: (state, { api }) => ({
        ...api.area.thumbAttrs(state),
        style: api.area.thumbStyle(state),
      }),
      on: { keydown: (event, { api }) => api.area.keydown(event) },
    }),
  }),
})

registerPrimitive("workshop-style", editor, { rootPart: false })
