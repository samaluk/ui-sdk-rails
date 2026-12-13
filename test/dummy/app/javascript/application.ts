import { Application } from "@hotwired/stimulus"
import { registerUI } from "@samaluk/ui-sdk-rails-stimulus"
import "@samaluk/ui-sdk-rails-stimulus/adapter.css"
import { registerEmployeePicker } from "./employee-picker"
import "./playground.css"

// The shared upstream fixture environment targets the primitive adapter.
// The playground and Rails lifecycle suite also run Turbo Drive.
if (!new URLSearchParams(location.search).has("framework")) {
  await import("@hotwired/turbo")
}

const application = new Application()
registerUI(application)
registerEmployeePicker()

let currentRoot: HTMLElement | null = null
let preparing: HTMLElement | null = null
let cleanup: (() => void) | undefined
let started = false

await preparePage()

// A Turbo visit changes the fixture root without re-evaluating this module.
document.addEventListener("turbo:render", () => void preparePage())
document.addEventListener("turbo:before-cache", () => {
  document.body.removeAttribute("data-mounted")
})

async function preparePage() {
  const root = document.querySelector<HTMLElement>("#root")
  if (!root) return

  if (root === currentRoot) {
    if (started && preparing !== root) document.body.dataset.mounted = ""
    return
  }

  cleanup?.()
  cleanup = undefined
  currentRoot = root
  preparing = root

  const name = document.body.dataset.fixture
  const script = document.body.dataset.fixtureScript
  const fixture = name ? await import("./fixture-support") : undefined
  if (fixture) await fixture.prepare(application, root)

  const hooks = script ? await import(`./fixtures/${script}.ts`) : undefined
  if (currentRoot !== root) return
  if (hooks && name) cleanup = hooks.mount?.(root, name) || undefined

  let enhanced: Promise<void> | undefined
  const enhance = () => {
    enhanced ??= (async () => {
      if (!started) {
        await application.start()
        started = true
      }
      if (hooks && name) await hooks.afterConnect?.(root, name)
    })()
    return enhanced
  }

  // Some upstream SSR cases interact with server markup before enhancement.
  if (name && !started && new URLSearchParams(location.search).get("hydrate") === "manual") {
    Object.assign(window, { hydrate: enhance })
  } else {
    await enhance()
  }

  if (currentRoot === root) {
    preparing = null
    document.body.dataset.mounted = ""
  }
}
