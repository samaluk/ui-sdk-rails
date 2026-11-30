import type { Application } from "@hotwired/stimulus"
import { PreferencesController } from "./preferences"
import { OverlayHostController } from "./overlays"

export { configureOverlayHost, OverlayHostController, type OverlayHostSettings } from "./overlays"
export { PreferencesController, registerPreferences } from "./preferences"
export { configureToastRegion, type ToastContent, type ToastRegionSettings } from "./toast"

// These services use the same core as the bound primitives.
export { createToaster, toast } from "@ui-sdk/core/toast"
export { confirm, createConfirm } from "@ui-sdk/core/dialog"
export { createOverlays, overlays } from "@ui-sdk/core/overlays"
export { createAgent, agentTools, registerTools } from "@ui-sdk/core/agent"
export { createHistory, describeEntry, stageChanges } from "@ui-sdk/core/history"
export { observe, elementOf, withSource } from "@ui-sdk/core/observe"
export {
  registerShortcut,
  shortcuts,
  formatShortcut,
  ariaKeyshortcuts,
  matchesShortcut,
} from "@ui-sdk/core/shortcuts"
export { createPreference, preferencesScript } from "@ui-sdk/core"

export function registerPlatformControllers(application: Application): void {
  application.register("ui-overlays", OverlayHostController)
  application.register("ui-preferences", PreferencesController)
}
