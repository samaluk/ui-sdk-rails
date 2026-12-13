import { confirm } from "@samaluk/ui-sdk-rails-stimulus"

document.querySelector("#docs-confirm")?.addEventListener("click", async () => {
  const confirmed = await confirm({
    title: "Archive this draft?",
    description: "You can restore it later.",
    confirmLabel: "Archive",
  })
  const result = document.querySelector<HTMLOutputElement>("#docs-confirm-result")
  if (result) result.value = confirmed ? "Draft archived." : "Draft is still active."
})
