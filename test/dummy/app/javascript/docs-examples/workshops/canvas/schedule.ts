import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createSpans,
  definePrimitive,
  elements,
  type Span,
  type SpansDraft,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const review = { id: "review", track: "today", start: 10, end: 12 }
const catalog = definePrimitive({
  name: "workshop-schedule",
  state: () => ({ appointments: [{ ...review }] as Span[], draft: null as SpansDraft | null }),
  api: (context) => ({
    schedule: createSpans(context, {
      key: "appointments",
      draft: "draft",
      axis: "x",
      min: () => 9,
      max: () => 17,
      step: () => 0.5,
      label: (span) => `Design review, ${span.start} to ${span.end}`,
      set(appointments) {
        context.store.set({ appointments })
        if (appointments.length === 0) elements(context, "reset")[0]?.el.focus()
        return true
      },
    }),
    reset() {
      context.store.set({ appointments: [{ ...review }] })
    },
  }),
  slots: (slot) => ({
    track: slot({ bind: (el, { api }) => api.schedule.bindTrack(el, review.track) }),
    review: slot({
      attrs: (state, { api }) => {
        const span = api.schedule.spans(state)[0]
        return span
          ? {
              ...api.schedule.spanAttrs(state, review.id),
              hidden: undefined,
              style: api.schedule.spanStyle(span),
              "aria-label": `Design review, ${span.start} to ${span.end}`,
            }
          : { hidden: "" }
      },
      bind: (el, { api }) => api.schedule.bindSpan(el, review.id),
      on: {
        pointerdown: (event, { api }) => api.schedule.spanPointerdown(event, review.id),
        keydown: (event, { api }) => api.schedule.keydown(event, review.id),
      },
    }),
    reset: slot({ on: { click: (_event, { api }) => api.reset() } }),
  }),
})
registerPrimitive("workshop-schedule", catalog, { rootPart: false })
