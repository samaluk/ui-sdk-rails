import { Application } from "@hotwired/stimulus"
import { registerUI } from "@samaluk/ui-sdk-rails-stimulus"
import "@samaluk/ui-sdk-rails-stimulus/adapter.css"
import "./docs-example-actions"
import "./docs-examples/dates.css"
import "./docs-examples/disclosure-menus.css"
import "./docs-examples/inputs.css"
import "./docs-examples/lists-platform.css"

import "./docs-examples/workshops/canvas/index"
import "./docs-examples/workshops/drag/index"
import "./docs-examples/workshops/layer/index"
import "./docs-examples/workshops/mute/index"
import "./docs-examples/workshops/shortcuts/index"
import { registerAgentWorkshop } from "./docs-examples/workshops/agent/index"
import { registerListWorkshops } from "./docs-examples/workshops/lists/index"
import { registerThemeWorkshop } from "./docs-examples/workshops/theme/index"
import { registerTreeFeedWorkshops } from "./docs-examples/workshops/tree-feed/index"

const application = Application.start()
registerUI(application)
registerAgentWorkshop(application)
registerListWorkshops(application)
registerThemeWorkshop(application)
registerTreeFeedWorkshops(application)
