import { registerPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import {
  createConnect,
  createViewport,
  definePrimitive,
  elements,
  partState,
  type ConnectDraft,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const points: Record<string, { x: number; y: number }> = {
  feed: { x: 48, y: 88 },
  logs: { x: 196, y: 43 },
  alerts: { x: 196, y: 132 },
}
const labels: Record<string, string> = { feed: "Events", logs: "Audit log", alerts: "Alerts" }

function line(from: { x: number; y: number }, to: { x: number; y: number }) {
  const x = to.x - from.x
  const y = to.y - from.y
  return `left:${from.x}px;top:${from.y}px;width:${Math.hypot(x, y)}px;rotate:${Math.atan2(y, x)}rad`
}

const routing = definePrimitive({
  name: "workshop-routing",
  state: () => ({
    view: { x: 0, y: 0, zoom: 1 },
    draft: null as ConnectDraft | null,
    route: null as string | null,
  }),
  api: (context) => {
    const viewport = createViewport(context, {
      key: "view",
      minZoom: () => 0.65,
      maxZoom: () => 1.8,
      surface: () => elements(context, "surface")[0]?.el,
    })
    const connect = createConnect(context, {
      slot: "port",
      draft: "draft",
      point: (x, y) => viewport.toCanvas(x, y),
      canConnect: (from, to) => from === "feed" && to !== "feed",
      connect(_from, to) {
        context.store.set({ route: to })
        return true
      },
      label: (key) => labels[key],
    })
    return {
      connect,
      viewport,
      fitRoutes() {
        const ports = elements(context, "port").map(({ el }) => viewport.rectOf(el))
        if (!ports.length) return
        const toolbarHeight = context.element("view-tools")?.offsetHeight ?? 0
        viewport.fit(
          {
            left: Math.min(...ports.map((port) => port.left)),
            top: Math.min(...ports.map((port) => port.top)),
            right: Math.max(...ports.map((port) => port.right)),
            bottom: Math.max(...ports.map((port) => port.bottom)),
          },
          { padding: { top: 12, right: 12, bottom: toolbarHeight + 18, left: 12 } },
        )
      },
      routeTo(destination: string) {
        if (connect.active()) connect.cancel()
        if (connect.start("feed") && connect.target(destination)) connect.commit()
      },
    }
  },
  slots: (slot) => ({
    surface: slot({
      bind: (el, { api }) => api.viewport.bindPan(el),
      on: {
        pointerdown: (event, { api, el }) => {
          if (event.target === el) api.viewport.pointerdown(event)
        },
        keydown: (event, { api, el }) => {
          if (event.target === el) api.viewport.keydown(event)
        },
        wheel: (event, { api }) => api.viewport.wheel(event),
      },
    }),
    world: slot({ attrs: (state, { api }) => ({ style: api.viewport.style(state) }) }),
    port: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        "data-route-role": api.connect.role(state, key),
        style: `left:${points[key].x}px;top:${points[key].y}px`,
      }),
      on: {
        pointerdown: (event, { api, key, el }) => {
          if (key === "feed" && el) api.connect.pointerdown(event, key, el)
        },
        keydown: (event, { api }) => api.connect.keydown(event),
        click: (event, { api, key }) => {
          if (key === "feed" && event.detail === 0 && !api.connect.active()) api.connect.start(key)
        },
      },
    }),
    connection: slot({
      attrs: (state) =>
        state.route
          ? { style: line(points.feed, points[state.route]), hidden: undefined }
          : { hidden: "" },
    }),
    guide: slot({
      attrs: (state) =>
        state.draft
          ? { style: line(points[state.draft.from], state.draft), hidden: undefined }
          : { hidden: "" },
    }),
    "zoom-in": slot({ on: { click: (_event, { api }) => api.viewport.zoomBy(1.25) } }),
    "view-tools": slot({}),
    fit: slot({ press: ({ api }) => api.fitRoutes() }),
    reset: slot({
      on: { click: (_event, { api }) => api.viewport.setViewport({ x: 0, y: 0, zoom: 1 }) },
    }),
    destination: slot<{ value: string }>({
      props: { value: "string" },
      on: { click: (_event, { api, key }) => api.routeTo(key) },
    }),
    readout: slot({ state: (state) => ({ destination: state.route && labels[state.route] }) }),
  }),
})
registerPrimitive("workshop-routing", routing, {
  rootPart: false,
  render(element, part) {
    if (part.slot !== "readout") return
    const { destination } = partState(part) as { destination: string | null }
    const text = destination ? `Events → ${destination}` : "Choose a destination"
    if (element.textContent !== text) element.textContent = text
  },
})
