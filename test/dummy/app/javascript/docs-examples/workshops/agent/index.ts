import { Controller, type Application } from "@hotwired/stimulus"
import { createAgent, updateOptions } from "@samaluk/ui-sdk-rails-stimulus"
import "./agent.css"

const draftLabel = "Draft project name"
const suggestion = "Apollo roadmap"

function validDraft(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 80
}

export function registerAgentWorkshop(application: Application) {
  if (!document.querySelector('[data-controller="workshop-agent"]')) return

  let allowedRef: string | undefined
  const assistant = createAgent({
    allow: ({ ref, component, label, action, args }) =>
      ref === allowedRef &&
      component === "input" &&
      label === draftLabel &&
      action === "setValue" &&
      args.length === 1 &&
      validDraft(args[0]),
  })

  function draft() {
    const matches = assistant
      .snapshot()
      .filter(
        (entry) => !entry.offPage && entry.label === draftLabel && entry.component === "input",
      )
    return matches.length === 1 ? matches[0] : undefined
  }

  class AgentWorkshopController extends Controller<HTMLElement> {
    static targets = ["result"]

    declare readonly resultTarget: HTMLElement
    private lifetime?: AbortController

    connect() {
      this.lifetime = new AbortController()
    }

    disconnect() {
      this.lifetime?.abort()
    }

    read() {
      const current = draft()
      this.resultTarget.textContent = current
        ? `Assistant read “${current.value}”.`
        : "The assistant could not identify the draft."
    }

    async suggest() {
      await this.change("setValue", [suggestion])
    }

    async clear() {
      await this.change("clear", [])
    }

    acceptDraft(event: CustomEvent<{ value: unknown }>) {
      if (!(event.target instanceof HTMLInputElement)) return
      const { value } = event.detail
      if (validDraft(value)) {
        updateOptions(event.target, { value })
      } else {
        event.preventDefault()
      }
    }

    private async change(action: string, args: unknown[]) {
      const current = draft()
      if (!current?.actions.includes(action)) {
        this.resultTarget.textContent = "This action is unavailable."
        return
      }

      const signal = this.lifetime?.signal
      allowedRef = current.ref
      const result = await assistant.act(
        { steps: [{ ref: current.ref, action, args }] },
        { signal },
      )
      if (signal?.aborted) return

      this.resultTarget.textContent = result.ok
        ? `Assistant updated the draft to “${draft()?.value}”.`
        : (result.error?.message ?? "The draft did not change.")
    }
  }

  application.register("workshop-agent", AgentWorkshopController)
}
