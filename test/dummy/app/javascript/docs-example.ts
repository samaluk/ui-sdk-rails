import { Application } from "@hotwired/stimulus"
import { registerUI } from "@ui-sdk-rails/stimulus"
import "@ui-sdk-rails/stimulus/adapter.css"
import "./docs-example-actions"
import "./docs-examples/dates.css"
import "./docs-examples/disclosure-menus.css"
import "./docs-examples/inputs.css"
import "./docs-examples/lists-platform.css"

const application = Application.start()
registerUI(application)
