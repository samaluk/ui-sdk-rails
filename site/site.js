document.addEventListener("click", async (event) => {
  const toggle = event.target.closest("[data-show]")
  if (toggle) {
    const workbench = toggle.closest("[data-example]")
    for (const button of workbench.querySelectorAll("[data-show]")) {
      button.setAttribute("aria-pressed", String(button === toggle))
    }
    for (const panel of workbench.querySelectorAll("[data-panel]")) {
      panel.hidden = panel.dataset.panel !== toggle.dataset.show
    }
  }

  const reset = event.target.closest("[data-reset-example]")
  if (reset) {
    const workbench = reset.closest("[data-example]")
    const frame = workbench.querySelector("iframe")
    frame.replaceWith(frame.cloneNode(false))
    workbench.querySelector('[data-show="preview"]').click()
  }

  const copy = event.target.closest("[data-copy]")
  if (copy) {
    const code = copy.closest("figure").querySelector("code")
    try {
      await navigator.clipboard.writeText(code.textContent)
      copy.textContent = "Copied"
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      copy.textContent = "Selected"
    }
    setTimeout(() => (copy.textContent = "Copy"), 1700)
  }
})

const dialog = document.querySelector("[data-search]")
const query = dialog.querySelector("[data-search-query]")
const results = dialog.querySelector("[data-search-results]")
const status = dialog.querySelector("[data-search-status]")
const openButton = document.querySelector("[data-search-open]")
let index

function renderResults() {
  if (!index) return
  const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const queryText = terms.join(" ")
  const matches = index.filter((entry) => terms.every((term) => entry.search.includes(term)))
  if (queryText) {
    const rank = ({ title }) => {
      const normalized = title.toLowerCase()
      if (normalized === queryText) return 0
      if (normalized.startsWith(queryText)) return 1
      return normalized.includes(queryText) ? 2 : 3
    }
    matches.sort((a, b) => rank(a) - rank(b))
  }
  status.textContent = matches.length ? `${matches.length} matching pages` : "No matching pages"
  const rows = matches.slice(0, 18).map(({ title, description, href }) => {
    const row = document.createElement("li")
    const link = document.createElement("a")
    link.href = href
    const name = document.createElement("strong")
    name.textContent = title
    const summary = document.createElement("span")
    summary.textContent = description
    link.append(name, summary)
    row.append(link)
    return row
  })
  if (!rows.length) {
    const row = document.createElement("li")
    row.className = "search-empty"
    row.textContent = "No results. Try a component or guide name."
    rows.push(row)
  }
  results.replaceChildren(...rows)
}

async function openSearch() {
  if (dialog.open) return
  dialog.showModal()
  if (!index) {
    status.textContent = "Loading search index"
    try {
      const response = await fetch(document.body.dataset.searchIndex)
      if (!response.ok) throw new Error("Search index unavailable")
      index = await response.json()
    } catch {
      status.textContent = "Search is unavailable"
      const row = document.createElement("li")
      row.className = "search-empty"
      row.textContent =
        "Search is temporarily unavailable. The documentation menu is still available."
      results.replaceChildren(row)
      return
    }
  }
  renderResults()
}

openButton.addEventListener("click", openSearch)
query.addEventListener("input", renderResults)
query.addEventListener("keydown", (event) => {
  const first = results.querySelector("a")
  if (!first || !["ArrowDown", "Enter"].includes(event.key)) return
  event.preventDefault()
  if (event.key === "Enter") first.click()
  else first.focus()
})
document.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.altKey || event.ctrlKey || event.metaKey) return
  if (dialog.open || event.target.closest("input, textarea, [contenteditable]")) return
  event.preventDefault()
  void openSearch()
})
