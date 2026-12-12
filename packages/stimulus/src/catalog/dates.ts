import type { PrimitiveInstance } from "@ui-sdk/core"
import {
  calendar,
  type CalendarDayState,
  type CalendarGridCell,
  type CalendarGridState,
  type CalendarHeadingState,
  type CalendarSelectState,
  type CalendarWeekdayState,
} from "@ui-sdk/core/calendar"
import { dateInput, type DateInputState } from "@ui-sdk/core/date-input"
import { datePicker, type DatePickerHintState } from "@ui-sdk/core/date-picker"
import { partState } from "@ui-sdk/core/renderer"
import { timeInput } from "@ui-sdk/core/time-input"
import type { Attributes, PrimitiveCatalog, PrimitiveContext } from "../registry"

type FieldOptions = { name?: string; disabled?: boolean; formDisabled?: boolean }

function parentField(context: PrimitiveContext) {
  return context.element.parentElement?.closest<HTMLElement>('[data-ui-primitive-value="field"]')
}

function readField(context: PrimitiveContext): FieldOptions {
  const parent = parentField(context)
  if (!parent) return {}
  const field = context.getPrimitive(parent)
  return field ? (field.get() as FieldOptions) : JSON.parse(parent.dataset.uiOptionsValue || "{}")
}

function fieldOptions(context: PrimitiveContext, options: Readonly<Attributes>): Attributes {
  const field = readField(context)
  return {
    name: options.name ?? field.name,
    disabled: options.disabled || field.disabled || field.formDisabled,
  }
}

function watchField(context: PrimitiveContext) {
  const field = parentField(context)
  let unsubscribe = () => {}
  let current = readField(context)
  const refresh = () => {
    const next = readField(context)
    if (
      next.name !== current.name ||
      next.disabled !== current.disabled ||
      next.formDisabled !== current.formDisabled
    ) {
      current = next
      context.updateOptions({})
    }
  }
  const observe = () => {
    unsubscribe()
    unsubscribe = context.getPrimitive(field ?? null)?.subscribe(refresh) ?? (() => {})
    refresh()
  }
  field?.addEventListener("ui:connect", observe)
  observe()
  return () => {
    unsubscribe()
    field?.removeEventListener("ui:connect", observe)
  }
}

function markPart(element: HTMLElement, slot: string, props: Attributes = {}) {
  element.dataset.uiPart = slot
  if (Object.keys(props).length) element.dataset.uiProps = JSON.stringify(props)
  return element
}

function place(parent: HTMLElement, child: HTMLElement, previous: HTMLElement | null) {
  const next = previous ? previous.nextElementSibling : parent.firstElementChild
  if (next !== child) parent.insertBefore(child, next)
}

function writeLabel(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text
}

function propsOf(element: HTMLElement): Attributes {
  return JSON.parse(element.dataset.uiProps || "{}") as Attributes
}

function updateGrid(
  table: HTMLTableElement,
  instance: PrimitiveInstance,
  grid: CalendarGridState,
  offset: number,
) {
  const weekdays = table.tHead?.rows[0]
  if (weekdays) {
    grid.weekdays.forEach((_, index) => {
      const heading = weekdays.cells[index]
      if (heading) {
        const props = { index, id: `${offset}-${index}` }
        const { label } = partState(instance.part("weekday", props, true)) as CalendarWeekdayState
        writeLabel(heading, label)
      }
    })
  }

  const weeks = table.tBodies[0]
  if (!weeks) return
  const rows = new Map([...weeks.rows].map((row) => [row.dataset.uiCalendarDate, row]))
  const cells = new Map(
    [...weeks.rows].flatMap((row) =>
      [...row.cells].map((cell) => [cell.dataset.uiCalendarDate, cell] as const),
    ),
  )

  let previousRow: HTMLElement | null = null
  for (const week of grid.weeks) {
    const date = week[0]!.date
    const row =
      rows.get(date) ??
      markPart(table.ownerDocument.createElement("tr"), "week", {
        id: `${offset}-${date}`,
      })
    row.dataset.uiCalendarDate = date
    rows.delete(date)
    place(weeks, row, previousRow)
    previousRow = row

    let previousCell: HTMLElement | null = null
    for (const day of week) {
      const key = calendarCellKey(day)
      const cell = cells.get(key) ?? createCell(table.ownerDocument, day, offset, key)
      cells.delete(key)
      place(row, cell, previousCell)
      previousCell = cell
      if (!day.hidden) {
        const { label } = partState(
          instance.part("day", { value: day.date, offset }, true),
        ) as CalendarDayState
        writeLabel(cell, label)
      }
    }
  }
  for (const cell of cells.values()) cell.remove()
  for (const row of rows.values()) row.remove()
}

function calendarCellKey({ date, hidden, outside }: CalendarGridCell) {
  if (hidden) return `hidden ${date}`
  return outside ? `outside ${date}` : date
}

function createCell(document: Document, day: CalendarGridCell, offset: number, key: string) {
  const cell = document.createElement("td")
  cell.dataset.uiCalendarDate = key
  if (day.hidden) {
    cell.setAttribute("role", "gridcell")
  } else {
    markPart(cell, "day", { value: day.date, offset })
  }
  return cell
}

function matchMonths(context: PrimitiveContext, instance: PrimitiveInstance) {
  const content = context.partElements("content")[0] ?? context.element
  const container = content.querySelector<HTMLElement>("[data-ui-calendar-months]")
  if (!container) return
  const { months = 1 } = instance.get() as { months?: number }
  const tables = container.querySelectorAll(":scope > [data-ui-calendar-grid]")
  for (let offset = tables.length; offset < months; offset++) {
    const document = container.ownerDocument
    const table = document.createElement("table")
    table.className = "calendar-grid"
    table.dataset.uiCalendarGrid = ""
    markPart(table, "grid", { offset, id: String(offset) })
    const row = table.createTHead().insertRow()
    markPart(row, "weekdays", { id: String(offset) })
    for (let index = 0; index < 7; index++) {
      row.append(
        markPart(document.createElement("th"), "weekday", {
          index,
          id: `${offset}-${index}`,
        }),
      )
    }
    table.createTBody()
    container.append(table)
  }
  for (let offset = months; offset < tables.length; offset++) tables[offset]?.remove()
}

function calendarMount(context: PrimitiveContext, instance: PrimitiveInstance) {
  const { element } = context
  const gridStates = new WeakMap<HTMLElement, CalendarGridState>()
  const selectStates = new WeakMap<HTMLSelectElement, CalendarSelectState>()
  const parts = (slot: string, selector: string) =>
    [
      ...new Set([
        ...context.partElements(slot),
        ...element.querySelectorAll<HTMLElement>(selector),
        ...context
          .partElements("content")
          .flatMap((content) => [...content.querySelectorAll<HTMLElement>(selector)]),
      ]),
    ].filter((part) => part.matches(selector))

  const refresh = () => {
    matchMonths(context, instance)
    for (const heading of parts("heading", "[data-ui-calendar-text]")) {
      const { label } = partState(instance.part("heading", {}, true)) as CalendarHeadingState
      writeLabel(heading, label)
    }
    for (const slot of ["month-select", "year-select"]) {
      for (const element of parts(slot, `[data-ui-calendar-select][data-ui-part="${slot}"]`)) {
        if (!(element instanceof HTMLSelectElement)) continue
        const state = partState(instance.part(slot, {}, true)) as CalendarSelectState
        if (state !== selectStates.get(element)) {
          const options = state.options.map((entry) => {
            const option = new Option(entry.label, String(entry.value))
            option.disabled = entry.disabled
            return option
          })
          element.replaceChildren(...options)
          selectStates.set(element, state)
        }
        element.value = String(state.value)
      }
    }
    for (const table of parts("grid", "[data-ui-calendar-grid]")) {
      if (!(table instanceof HTMLTableElement) || !table.isConnected) continue
      const offset = Number(propsOf(table).offset ?? 0)
      const grid = partState(
        instance.part("grid", { offset, id: String(offset) }, true),
      ) as CalendarGridState
      if (grid !== gridStates.get(table)) {
        gridStates.set(table, grid)
        updateGrid(table, instance, grid, offset)
      }
    }

    if (instance.name === "date-picker") {
      for (const hint of parts("hint", "[data-ui-date-picker-hint]")) {
        const { placeholder } = partState(instance.part("hint", {}, true)) as DatePickerHintState
        writeLabel(hint, placeholder)
      }
    }
  }

  refresh()
  return instance.subscribe(refresh)
}

function segmentsMount(context: PrimitiveContext, instance: PrimitiveInstance) {
  const { element } = context
  let signature = ""
  const refresh = () => {
    const { segments } = partState(instance.part("root", {}, true)) as DateInputState
    const next = segments
      .map((piece) => (piece.editable ? piece.key : `${piece.key}:${piece.text}`))
      .join("|")
    if (next === signature) return
    signature = next

    const existing = new Map(
      [...element.querySelectorAll<HTMLElement>(":scope > [data-ui-date-segment]")].map((node) => [
        node.dataset.uiDateSegment,
        node,
      ]),
    )
    let previous = element.querySelector<HTMLElement>(':scope > [data-ui-part="hidden-input"]')
    for (const piece of segments) {
      const part =
        existing.get(piece.key) ??
        markPart(
          element.ownerDocument.createElement(piece.editable ? "input" : "span"),
          "segment",
          { segment: { key: piece.key }, id: piece.key },
        )
      existing.delete(piece.key)
      part.dataset.uiDateSegment = piece.key
      if (!piece.editable) writeLabel(part, piece.text)
      place(element, part, previous)
      previous = part
    }
    for (const obsolete of existing.values()) obsolete.remove()
  }
  refresh()
  const unsubscribe = instance.subscribe(refresh)
  const unwatch = watchField(context)
  return () => {
    unwatch()
    unsubscribe()
  }
}

function pickerMount(context: PrimitiveContext, instance: PrimitiveInstance) {
  const calendar = calendarMount(context, instance)
  const field = watchField(context)
  const preventInvalidImplicitSubmit = (event: KeyboardEvent) => {
    const input = event.target
    if (
      event.key === "Enter" &&
      input instanceof HTMLInputElement &&
      input.hasAttribute("data-invalid") &&
      context.partElements("input").includes(input)
    ) {
      // Core has committed the text. Keep the user in the picker instead of
      // opening native form validation UI over its calendar trigger.
      event.preventDefault()
    }
  }
  context.element.addEventListener("keydown", preventInvalidImplicitSubmit)
  return () => {
    context.element.removeEventListener("keydown", preventInvalidImplicitSubmit)
    field()
    calendar()
  }
}

export const dates: PrimitiveCatalog = {
  calendar: {
    primitive: calendar,
    defaults: { showOutsideDays: true },
    mount: calendarMount,
  },
  "date-input": { primitive: dateInput, options: fieldOptions, mount: segmentsMount },
  "time-input": { primitive: timeInput, options: fieldOptions, mount: segmentsMount },
  "date-picker": {
    primitive: datePicker,
    defaults: { showOutsideDays: true, closeOnSelect: true, dismissible: true },
    options: fieldOptions,
    mount: pickerMount,
    portal: ["content", "viewport"],
  },
}
