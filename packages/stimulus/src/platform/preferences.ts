import { Controller } from "@hotwired/stimulus"
import type { PreferenceLike } from "@ui-sdk/core"

const preferences = new Map<string, readonly PreferenceLike[]>()

/** Register a set of preferences before Stimulus connects its scope. */
export function registerPreferences(name: string, entries: readonly PreferenceLike[]): void {
  preferences.set(name, [...entries])
}

/** Render a registered preference list on a Rails-rendered scope. */
export class PreferencesController extends Controller<HTMLElement> {
  static values = { name: String }
  declare nameValue: string

  private unsubscribe: (() => void)[] = []

  connect(): void {
    this.subscribe()
  }

  nameValueChanged(): void {
    if (this.element.isConnected) this.subscribe()
  }

  disconnect(): void {
    for (const stop of this.unsubscribe) stop()
    this.unsubscribe = []
  }

  private subscribe(): void {
    this.disconnect()
    for (const preference of preferences.get(this.nameValue) ?? []) {
      const destination = preference.global
        ? this.element.ownerDocument.documentElement
        : this.element
      const write = () => destination.setAttribute(preference.attribute, preference.get().value)
      this.unsubscribe.push(preference.subscribe(write))
      write()
    }
  }
}
