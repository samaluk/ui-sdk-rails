import type { Application } from "@hotwired/stimulus"
import { registerAdapter } from "./adapter"
import { choice } from "./catalog/choice"
import { collections } from "./catalog/collections"
import { dates } from "./catalog/dates"
import { disclosure } from "./catalog/disclosure"
import { inputs } from "./catalog/inputs"
import { lists } from "./catalog/lists"
import { menus } from "./catalog/menus"
import { platform } from "./catalog/platform"
import { popups } from "./catalog/popups"
import { visuals } from "./catalog/visuals"
import { registerPlatformControllers } from "./platform"
import { registerPrimitives } from "./registry"

export * from "./adapter"
export { comboboxConfiguration } from "./catalog/lists"
export * from "./platform"

export function registerUI(application: Application) {
  registerPrimitives({
    ...choice,
    ...collections,
    ...dates,
    ...disclosure,
    ...inputs,
    ...lists,
    ...menus,
    ...platform,
    ...popups,
    ...visuals,
  })
  registerAdapter(application)
  registerPlatformControllers(application)
}
