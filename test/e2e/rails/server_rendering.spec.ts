import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

function driveTabs(page: Page) {
  return page.locator("#drive-tabs")
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("Rails HTML exposes selected tabs, names and panel visibility", async ({ page }) => {
    await page.goto("/lifecycle")
    const tabs = driveTabs(page)
    await expect(tabs.getByRole("tablist", { name: "Drive" })).toBeVisible()
    const selected = tabs.getByRole("tab", { name: "General", selected: true })
    await expect(selected).toHaveAttribute("tabindex", "0")
    const panel = tabs.getByRole("tabpanel", { name: "General" })
    await expect(panel).toBeVisible()
    expect(await selected.getAttribute("aria-controls")).toBe(await panel.getAttribute("id"))
    await expect(panel).toHaveAttribute("aria-labelledby", (await selected.getAttribute("id"))!)
    await expect(tabs.getByText("Security Drive settings")).toBeHidden()
  })

  test("native form submission uses initial Rails-rendered state", async ({ page }) => {
    await page.goto("/forms")
    await expect(page.getByRole("switch", { name: "Enable notifications" })).toHaveAttribute(
      "aria-checked",
      "true",
    )
    await expect(page.getByRole("checkbox", { name: "Email", exact: true })).toHaveAttribute(
      "aria-checked",
      "true",
    )
    await page.getByRole("button", { name: "Save settings" }).click()
    await expect(page.getByRole("heading", { name: "Settings saved" })).toBeVisible()
    expect(JSON.parse((await page.getByTestId("submitted-params").textContent())!)).toEqual({
      name: "Taylor",
      enabled: "on",
      profile_attributes: { channels: ["email"] },
    })
  })
})

test("delayed JavaScript keeps server-rendered ARIA stable until the adapter takes over", async ({
  page,
}) => {
  let release: () => void = () => {
    throw new Error("The JavaScript route was never initialized")
  }
  const held = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route("**/assets/application.js", async (route) => {
    await held
    await route.continue()
  })
  await page.goto("/lifecycle", { waitUntil: "commit" })
  const root = driveTabs(page)
  const general = root.getByRole("tab", { name: "General", selected: true })
  await expect(general).toBeVisible()
  await expect(page.locator("body")).not.toHaveAttribute("data-mounted", "")
  const id = await general.getAttribute("id")
  release()
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  await expect(general).toHaveAttribute("id", id!)
  await general.focus()
  await general.press("ArrowRight")
  await expect(root.getByRole("tab", { name: "Security", selected: true })).toBeFocused()
  await expect(root.getByRole("tabpanel", { name: "Security" })).toBeVisible()
})

test("examples expose valid labels and form controls to accessibility tooling", async ({
  page,
}) => {
  for (const path of ["/lifecycle", "/forms"]) {
    await page.goto(path)
    await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  }
})
