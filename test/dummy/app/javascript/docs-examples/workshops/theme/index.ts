import { Controller, type Application } from "@hotwired/stimulus"
import { registerPreferences } from "@samaluk/ui-sdk-rails-stimulus"
import { createColorScheme, createLocalStorage } from "@samaluk/ui-sdk-rails-stimulus/core"
import "./theme.css"

const scheme = createColorScheme({
  defaultValue: "system",
  storage: createLocalStorage("ui-sdk-rails-docs-theme"),
})

class ThemeController extends Controller {
  static targets = ["choice", "resolved"]

  declare readonly choiceTarget: HTMLSelectElement
  declare readonly resolvedTarget: HTMLOutputElement

  private unsubscribe?: () => void

  connect() {
    const render = () => {
      const { value, resolved } = scheme.get()
      this.choiceTarget.value = value
      this.resolvedTarget.value = resolved === "unknown" ? "System" : resolved
    }

    this.unsubscribe = scheme.subscribe(render)
    render()
  }

  disconnect() {
    this.unsubscribe?.()
  }

  choose() {
    const value = this.choiceTarget.value
    if (value === "system" || value === "light" || value === "dark") {
      scheme.set(value)
    }
  }
}

export function registerThemeWorkshop(application: Application) {
  registerPreferences("docs-theme", [scheme])
  application.register("theme-workshop", ThemeController)
}
