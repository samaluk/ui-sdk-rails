import { toast } from "@samaluk/ui-sdk-rails-stimulus"

document.querySelector("#docs-show-toast")?.addEventListener("click", () => {
  toast.success("Changes saved", { description: "Your draft is up to date." })
})
