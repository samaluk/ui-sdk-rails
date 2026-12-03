import { expect, test } from "@playwright/test"

test("the shortcut and button share a toggle and removal releases the shortcut", async ({
  page,
}) => {
  await page.goto("./examples/workshop-shortcuts/")
  const button = page.getByRole("button", { name: "Pin note" })
  await expect(button).toHaveAttribute("data-ui-connected", "")
  await expect(button.locator("kbd")).not.toBeEmpty()
  const keys = await button.getAttribute("aria-keyshortcuts")
  expect(keys).toMatch(/^(Control|Meta)\+Alt\+M \1\+Alt\+P$/i)
  const apple = keys?.toLowerCase().startsWith("meta") ?? false
  await button.click()
  await expect(button).toHaveAttribute("aria-pressed", "true")
  const modified = `${apple ? "Meta" : "Control"}+Alt+m`
  await page.keyboard.press(modified)
  await expect(button).toHaveAttribute("aria-pressed", "false")
  await button.evaluate((element) => element.blur())
  await page.keyboard.press("p")
  await expect(button).toHaveAttribute("aria-pressed", "false")
  await page.keyboard.press(`${apple ? "Meta" : "Control"}+Alt+p`)
  await expect(button).toHaveAttribute("aria-pressed", "true")

  const note = page.getByRole("textbox", { name: "Note" })
  await note.fill("")
  await note.press("p")
  await expect(note).toHaveValue("p")
  await expect(button).toHaveAttribute("aria-pressed", "true")
  await note.press(modified)
  await expect(button).toHaveAttribute("aria-pressed", "true")

  const dispatchAfterRemoval = await button.evaluate(async (element, apple) => {
    element.remove()
    await new Promise((resolve) => setTimeout(resolve, 0))
    return document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "m",
        code: "KeyM",
        altKey: true,
        ctrlKey: !apple,
        metaKey: apple,
        bubbles: true,
        cancelable: true,
      }),
    )
  }, apple)
  expect(dispatchAfterRemoval).toBe(true)
})
