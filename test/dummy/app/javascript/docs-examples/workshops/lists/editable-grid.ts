import { Controller } from "@hotwired/stimulus"
import {
  createGridFocus,
  createInlineEdit,
  createVirtualizer,
  definePrimitive,
  type GridCell,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const rowCount = 500
const rowHeight = 40
const columnCount = 2

const jobs = definePrimitive({
  name: "editable-jobs",
  state: () => ({ active: null as GridCell | null, editing: null as string | null }),
  api(context) {
    const labels = new Map<string, string>()
    const value = (id: string) => labels.get(id) ?? `Job ${Number(id) + 1}`
    const virtualizer = createVirtualizer({
      count: () => rowCount,
      estimate: () => rowHeight,
      keep: () => {
        const active = context.store.get().active
        return active ? [active.row] : []
      },
    })
    const focus = createGridFocus(context, {
      key: "active",
      rows: () => rowCount,
      cols: () => columnCount,
      pageSize: () => 5,
      reveal: (cell) => virtualizer.scrollToIndex(cell.row),
    })
    const edit = createInlineEdit(context, {
      key: "editing",
      value,
      commit(id, text) {
        if (!text.trim()) return false
        labels.set(id, text.trim())
        return true
      },
    })
    return { value, virtualizer, focus, edit }
  },
  slots: () => ({}),
})

export class EditableJobsController extends Controller<HTMLElement> {
  private cleanup?: () => void

  connect() {
    const grid = this.element.querySelector<HTMLElement>('[role="grid"]')!
    const canvas = grid.querySelector<HTMLElement>('[role="rowgroup"]')!
    const status = this.element.querySelector<HTMLElement>('[role="status"]')!
    const authoredRows = [...canvas.children]
    const instance = jobs({ id: grid.id })
    const { value, virtualizer, focus, edit } = instance.api
    const rows = new Map<number, { element: HTMLElement; cells: HTMLElement[]; stop: () => void }>()
    const events = new AbortController()
    let editor: { input: HTMLInputElement; stop: () => void } | undefined

    function createRow(row: number) {
      const element = grid.ownerDocument.createElement("div")
      element.className = "workshop-grid-row"
      element.setAttribute("role", "row")
      element.setAttribute("aria-rowindex", String(row + 1))
      const cleanups: (() => void)[] = []
      const cells = Array.from({ length: columnCount }, (_, col) => {
        const cell = grid.ownerDocument.createElement("div")
        cell.setAttribute("role", "gridcell")
        cell.dataset.row = String(row)
        cell.dataset.col = String(col)
        cell.textContent = col === 0 ? value(String(row)) : "Queued"
        cleanups.push(focus.bind(cell, { row, col }))
        element.append(cell)
        return cell
      })
      return { element, cells, stop: () => cleanups.forEach((unbind) => unbind()) }
    }

    function renderRows() {
      const items = virtualizer.items()
      const visible = new Set(items.map(({ index }) => index))
      for (const [index, row] of rows) {
        if (visible.has(index)) continue
        row.stop()
        row.element.remove()
        rows.delete(index)
      }
      const state = instance.get()
      let anchor = canvas.firstElementChild
      for (const { index, start } of items) {
        let row = rows.get(index)
        if (!row) {
          row = createRow(index)
          rows.set(index, row)
        }
        if (row.element !== anchor) canvas.insertBefore(row.element, anchor)
        anchor = row.element.nextElementSibling
        row.element.style.top = `${start}px`
        row.cells.forEach((cell, col) => {
          cell.tabIndex = Number(focus.tabIndex(state, { row: index, col }))
        })
      }
    }

    function syncEditor() {
      const editing = edit.editing(instance.get())
      if (editor && editing === null) {
        const cell = editor.input.parentElement
        editor.stop()
        editor.input.remove()
        editor = undefined
        if (cell) {
          cell.textContent = value(cell.dataset.row!)
          status.textContent = `Label: ${cell.textContent}`
        }
      }
      if (editing === null || editor) return
      const cell = rows.get(Number(editing))?.cells[0]
      if (!cell) return
      const input = grid.ownerDocument.createElement("input")
      input.setAttribute("aria-label", "Job label")
      input.addEventListener("focusout", (event) => {
        if (input.isConnected) edit.end("focus-out", event)
      })
      cell.replaceChildren(input)
      editor = { input, stop: edit.bindInput(input) }
    }

    function cellOf(target: EventTarget | null) {
      if (!(target instanceof Element)) return
      const cell = target.closest<HTMLElement>('[role="gridcell"]')
      if (cell?.dataset.row === undefined) return
      return { row: Number(cell.dataset.row), col: Number(cell.dataset.col) }
    }

    grid.addEventListener(
      "click",
      (event) => {
        const cell = cellOf(event.target)
        if (cell && event.target !== editor?.input)
          focus.focus(cell, { reason: "item-press", event })
      },
      { signal: events.signal },
    )
    grid.addEventListener(
      "dblclick",
      (event) => {
        const cell = cellOf(event.target)
        if (cell?.col === 0 && event.target !== editor?.input)
          edit.dblclick(event, String(cell.row))
      },
      { signal: events.signal },
    )
    grid.addEventListener(
      "keydown",
      (event) => {
        const cell = cellOf(event.target)
        if (!cell) return
        if (event.target === editor?.input) {
          if (event.key === "Tab") {
            // Allow native Tab navigation after committing the edit.
            if (edit.end("focus-out", event)) focus.focus(cell)
          } else {
            edit.inputKeydown(event)
          }
        } else if (!focus.keydown(event) && cell.col === 0) {
          if (!focus.active()) focus.focus(cell)
          edit.keydown(event, String(cell.row))
        }
      },
      { signal: events.signal },
    )

    canvas.replaceChildren()
    canvas.style.height = `${virtualizer.size()}px`
    canvas.dataset.virtual = ""
    const disconnectVirtualizer = virtualizer.connect(grid)
    const unsubscribeVirtualizer = virtualizer.subscribe(renderRows)
    const unsubscribeState = instance.subscribe(() => {
      renderRows()
      syncEditor()
    })
    renderRows()

    this.cleanup = () => {
      events.abort()
      unsubscribeState()
      unsubscribeVirtualizer()
      disconnectVirtualizer()
      editor?.stop()
      for (const row of rows.values()) row.stop()
      instance.destroy()
      canvas.style.removeProperty("height")
      delete canvas.dataset.virtual
      canvas.replaceChildren(...authoredRows)
    }
  }

  disconnect() {
    this.cleanup?.()
    this.cleanup = undefined
  }
}
