const result = document.querySelector<HTMLOutputElement>("#docs-command-result")
const command = result?.closest('[data-ui-primitive-value="command"]')
const actions: Record<string, string> = {
  "create-project": "Create project",
  "find-file": "Find a file",
  "open-settings": "Open settings",
}

command?.addEventListener("action", (event) => {
  const action = (event as CustomEvent<{ value: string }>).detail.value
  if (result && Object.hasOwn(actions, action)) result.value = `Ran: ${actions[action]}`
})
