import { Application } from "@hotwired/stimulus"
import { registerUI } from "@ui-sdk-rails/stimulus"
import "@ui-sdk-rails/stimulus/adapter.css"

const application = Application.start()
registerUI(application)
