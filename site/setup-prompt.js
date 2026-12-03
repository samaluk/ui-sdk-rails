for (const setup of document.querySelectorAll("[data-setup-prompt]")) {
  const variants = JSON.parse(setup.dataset.prompts)
  const options = setup.querySelector("[data-setup-options]")
  const project = setup.querySelector("[data-setup-project]")
  const assets = setup.querySelector("[data-setup-assets]")
  const output = setup.querySelector("[data-setup-output]")
  const actions = setup.querySelector("[data-setup-actions]")
  const copy = setup.querySelector("[data-setup-copy]")
  const status = setup.querySelector("[data-setup-status]")

  function update() {
    output.value = variants[`${project.value}:${assets.value}`]
    status.textContent = ""
  }

  options.addEventListener("change", update)
  update()
  copy.addEventListener("click", async () => {
    const prompt = output.value
    try {
      await navigator.clipboard.writeText(prompt)
      if (output.value === prompt) status.textContent = "Prompt copied."
    } catch {
      output.focus()
      output.select()
      status.textContent = "Prompt selected. Copy the selected text."
    }
  })
  options.hidden = false
  actions.hidden = false
}
