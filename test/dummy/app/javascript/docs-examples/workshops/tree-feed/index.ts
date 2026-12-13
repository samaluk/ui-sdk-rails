import { Controller, type Application } from "@hotwired/stimulus"
import {
  createStickToBottom,
  createTreeCollection,
  toggleTreeChecked,
  treeCheckedStates,
  type StickToBottom,
  type TreeCollection,
} from "@samaluk/ui-sdk-rails-stimulus/core"
import "./tree-feed.css"

class TreeChecksController extends Controller<HTMLFieldSetElement> {
  static targets = ["choice", "status"]
  declare readonly choiceTargets: HTMLInputElement[]
  declare readonly statusTarget: HTMLElement

  private tree!: TreeCollection
  private checked: string[] = []

  connect() {
    this.tree = createTreeCollection(
      this.choiceTargets.map((choice) => ({
        key: choice.value,
        parent: choice.dataset.parent ?? null,
        branch: choice.hasAttribute("data-branch"),
      })),
    )
    this.checked = this.choiceTargets
      .filter((choice) => choice.checked && !this.tree.isBranch(choice.value))
      .map((choice) => choice.value)
    this.render()
  }

  choose({ target }: Event) {
    if (!(target instanceof HTMLInputElement)) return
    this.checked = toggleTreeChecked(this.tree, this.checked, target.value)
    this.render()
  }

  private render() {
    const stateOf = treeCheckedStates(this.tree, this.checked)
    for (const choice of this.choiceTargets) {
      const state = stateOf(choice.value)
      choice.checked = state === true
      choice.indeterminate = state === "indeterminate"
    }
    const count = this.checked.length
    this.statusTarget.textContent =
      count === 0
        ? "No reports selected."
        : `${count} ${count === 1 ? "report" : "reports"} selected.`
  }
}

class MessageFeedController extends Controller<HTMLElement> {
  static targets = ["log", "messages", "jump", "status"]
  declare readonly logTarget: HTMLElement
  declare readonly messagesTarget: HTMLOListElement
  declare readonly jumpTarget: HTMLButtonElement
  declare readonly statusTarget: HTMLElement

  private stick?: StickToBottom
  private stop?: () => void

  connect() {
    const stick = createStickToBottom({ onChange: () => this.refresh() })
    this.stick = stick
    this.stop = stick.connect(this.logTarget)
    this.refresh()
  }

  disconnect() {
    this.stop?.()
    this.stop = undefined
    this.stick = undefined
  }

  append() {
    const entry = this.element.ownerDocument.createElement("li")
    const checkCount = this.messagesTarget.querySelectorAll("[data-deployment-check]").length
    entry.dataset.deploymentCheck = ""
    entry.textContent = `Deployment check ${checkCount + 1} passed`
    this.messagesTarget.append(entry)
  }

  jumpToLatest() {
    this.stick?.scrollToBottom()
  }

  refresh() {
    const state = this.stick?.get()
    if (!state) return
    this.jumpTarget.hidden =
      state.atBottom && this.jumpTarget !== this.element.ownerDocument.activeElement
    this.statusTarget.textContent = state.unseen
      ? "New messages below."
      : state.following
        ? "Following latest messages."
        : "Following paused."
  }
}

export function registerTreeFeedWorkshops(application: Application) {
  application.register("workshop-tree-checks", TreeChecksController)
  application.register("workshop-message-feed", MessageFeedController)
}
