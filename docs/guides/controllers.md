# Programmatic controllers

Open a popup from application code and respond to the reason it closed.

## Attach a core controller

A Stimulus controller can own a UI SDK controller handle. Create the handle through the Rails package’s core entry, then attach it to the primitive with `updateOptions`.

```ts
import { Controller } from "@hotwired/stimulus"
import { updateOptions } from "@samaluk/ui-sdk-rails-stimulus"
import { createDialogController } from "@samaluk/ui-sdk-rails-stimulus/core"

export default class extends Controller<HTMLElement> {
  static targets = ["dialog"]
  declare readonly dialogTarget: HTMLElement
  private readonly dialog = createDialogController<{ projectId: string }>()

  dialogTargetConnected(target: HTMLElement) {
    updateOptions(target, { controller: this.dialog })
  }

  async show(event: Event) {
    const trigger = event.currentTarget as HTMLButtonElement
    const projectId = trigger.dataset.projectId
    if (!projectId) return

    const { reason } = await this.dialog.open({ payload: { projectId } })
    if (reason !== "unmount") this.dispatch("closed", { detail: { reason, projectId } })
  }
}
```

Register this Stimulus controller as `project-details`. Add `data-controller="project-details"` to a wrapper around the buttons and dialog. Give each button `data-action="project-details#show"` and a `data-project-id`. On the Dialog component, use `html: { data: { project_details_target: "dialog" } }` so Stimulus attaches the handle when the dialog appears.

Use a shared handle to coordinate several actions with one popup. Render dynamic dialog content with application state, for example by loading a Turbo Frame with details for the chosen project. The payload belongs to the application.

## Wait for a result

A Dialog or Drawer controller’s `open()` promise resolves with how the popup closed. A close part can pass a `value:` which is available as `returnValue`. Use these details for application actions that should occur after dismissal. Use an ordinary native trigger when it already expresses the interaction. [Dialogs and popups](../primitives/popups.md#behavior-and-state)
