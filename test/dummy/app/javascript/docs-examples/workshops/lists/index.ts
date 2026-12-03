import type { Application } from "@hotwired/stimulus"
import { EditableJobsController } from "./editable-grid"
import { registerSpatialToolbar } from "./spatial-toolbar"
import "./workshop.css"

export function registerListWorkshops(application: Application) {
  registerSpatialToolbar()
  application.register("workshop-editable-grid", EditableJobsController)
}
