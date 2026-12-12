import type { Application } from "@hotwired/stimulus"

const coreModules = {
  layers: () => import("@ui-sdk/core/internal/foundation/platform/layers"),
  modal: () => import("@ui-sdk/core/internal/foundation/popups/modal"),
  popup: () => import("@ui-sdk/core/internal/foundation/popups/popup"),
  position: () => import("@ui-sdk/core/internal/foundation/platform/position"),
  presence: () => import("@ui-sdk/core/internal/foundation/motion/presence"),
  style: () => import("@ui-sdk/core/internal/foundation/platform/style"),
}

export async function prepare(application: Application, root: HTMLElement) {
  const search = new URLSearchParams(location.search)
  const errors: string[] = []
  const serverHtml = root.innerHTML
  const form = root.querySelector("form")
  const entries = form
    ? Array.from(new FormData(form), ([name, value]) => [
        name,
        typeof value === "string" ? value : value.name,
      ])
    : []
  Object.assign(window, {
    __serverForm: form ? new URLSearchParams(entries).toString() : undefined,
    __serverHtml: serverHtml,
    __serverHTML: serverHtml,
    __serverMarkup: serverHtml,
    __hydrationErrors: errors,
    loadCoreModule: (name: keyof typeof coreModules) => coreModules[name](),
    loadTesting: () => import("@ui-sdk/core/testing"),
  })
  application.handleError = (error, message, detail) => {
    errors.push(`${message}: ${error.message}`)
    console.error(message, error, detail)
  }

  await Promise.all([
    search.has("sr") &&
      import("@guidepup/virtual-screen-reader").then(({ virtual }) =>
        Object.assign(window, { virtual }),
      ),
    search.has("agent") &&
      import("@ui-sdk/core/agent").then(({ createAgent }) =>
        Object.assign(window, { __agent: createAgent() }),
      ),
    search.has("presentation") &&
      !search.has("lazy") &&
      import("@ui-sdk/core/internal/foundation/popups/sheet-presentation"),
  ])
}
