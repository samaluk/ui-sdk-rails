import { expect, test, type Page } from "@playwright/test"

function tabset(page: Page, id: string) {
  const root = page.locator(`#${id}`)
  const general = root.getByRole("tab", { name: "General" })
  const security = root.getByRole("tab", { name: "Security" })
  return { root, general, security }
}

test.beforeEach(async ({ page }) => {
  await page.goto("/lifecycle")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
})

test("Turbo Drive restoration resets local state and reconnects one listener", async ({ page }) => {
  const { general, security } = tabset(page, "drive-tabs")
  for (const _visit of [1, 2, 3]) {
    await security.click()
    await expect(security).toHaveAttribute("aria-selected", "true")
    await page.getByRole("link", { name: "Go elsewhere" }).click()
    await expect(page.getByRole("heading", { name: "Second page" })).toBeVisible()
    await page.goBack()
    await expect(general).toHaveAttribute("aria-selected", "true")
  }
  const calls = await page.evaluate(() => {
    const observed = { value: 0 }
    document.querySelector("#drive-tabs")!.addEventListener("valuechange", () => observed.value++)
    document.querySelector<HTMLButtonElement>('#drive-tabs [role="tab"]:last-child')!.click()
    return observed.value
  })
  expect(calls).toBe(1)
  await expect(security).toHaveAttribute("aria-selected", "true")
})

test("replacing a frame removes its live modal and mounts incoming defaults", async ({ page }) => {
  const frame = page.locator("#settings-frame")
  const { general, security } = tabset(page, "frame-tabs")
  await expect(general).toHaveAttribute("aria-selected", "true")
  await frame.getByRole("button", { name: "Open frame dialog" }).click()
  await expect(page.getByRole("dialog", { name: "Frame one dialog" })).toBeVisible()
  await frame.evaluate((element) => element.setAttribute("src", "/lifecycle/frame/two"))
  await expect(page.getByRole("heading", { name: "Frame two", exact: true })).toBeVisible()
  await expect(page.getByRole("dialog", { name: "Frame one dialog" })).toHaveCount(0)
  await expect(security).toHaveAttribute("aria-selected", "true")
  await frame.getByRole("button", { name: "Open frame dialog" }).click()
  await expect(page.getByRole("dialog", { name: "Frame two dialog" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog", { name: "Frame two dialog" })).toHaveCount(0)
  await expect(frame.getByRole("button", { name: "Open frame dialog" })).toBeFocused()
  await page.getByRole("link", { name: "Go elsewhere" }).click()
  await expect(page.getByRole("heading", { name: "Second page" })).toBeVisible()
})

test("Stream append and prepend preserve independent existing instances", async ({ page }) => {
  await tabset(page, "tabs-replaceable").security.click()
  await page.getByRole("button", { name: "Append", exact: true }).click()
  await expect(page.locator("#stream-append")).toBeVisible()
  await page.getByRole("button", { name: "Prepend", exact: true }).click()
  await expect(page.locator("#stream-tabs > div")).toHaveCount(3)
  expect(
    await page.locator("#stream-tabs > div").evaluateAll((nodes) => nodes.map((node) => node.id)),
  ).toEqual(["stream-prepend", "stream-replaceable", "stream-append"])
  await expect(tabset(page, "tabs-replaceable").security).toHaveAttribute("aria-selected", "true")
  await expect(tabset(page, "tabs-prepend").general).toHaveAttribute("aria-selected", "true")
  await tabset(page, "tabs-append").security.click()
  await expect(tabset(page, "tabs-append").security).toHaveAttribute("aria-selected", "true")
  await expect(tabset(page, "tabs-prepend").general).toHaveAttribute("aria-selected", "true")
})

test("Stream replace, remove, and update dispose old roots and activate new roots", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Replace", exact: true }).click()
  await expect(page.locator("#stream-replaceable")).toHaveCount(0)
  const replacement = tabset(page, "tabs-replace")
  await replacement.security.click()
  await expect(replacement.security).toHaveAttribute("aria-selected", "true")
  await page.reload()
  // The removal check below only proves disposal once Stimulus has connected.
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const detachedTrigger = await tabset(page, "tabs-replaceable").security.elementHandle()
  await page.getByRole("button", { name: "Remove", exact: true }).click()
  await expect(page.locator("#stream-tabs > div")).toHaveCount(0)
  const states = await detachedTrigger!.evaluate((button) => {
    const before = button.getAttribute("aria-selected")
    button.click()
    return [before, button.getAttribute("aria-selected")]
  })
  expect(states[0]).toBe(states[1])
  await page.getByRole("button", { name: "Update", exact: true }).click()
  const updated = tabset(page, "tabs-update")
  await expect(updated.general).toHaveAttribute("aria-selected", "true")
  await updated.security.click()
  await expect(updated.security).toHaveAttribute("aria-selected", "true")
})

test("Turbo morph preserves the root and synchronizes changed server options", async ({ page }) => {
  const unchanged = tabset(page, "drive-tabs")
  const changed = tabset(page, "morph-tabs")
  await unchanged.security.click()
  const original = await changed.root.elementHandle()
  await expect(changed.general).toHaveAttribute("aria-selected", "true")
  await page.getByRole("button", { name: "Refresh by morphing" }).click()
  await expect(page.locator("#revision")).toHaveText("updated")
  expect(await original!.evaluate((root) => root === document.querySelector("#morph-tabs"))).toBe(
    true,
  )
  await expect(unchanged.security).toHaveAttribute("aria-selected", "true")
  await expect(changed.security).toHaveAttribute("aria-selected", "true")
  await changed.general.click()
  await expect(changed.general).toHaveAttribute("aria-selected", "true")
})

test("Streams register and unregister parts without replacing their owner", async ({ page }) => {
  const { root, general } = tabset(page, "dynamic-tabs")
  const original = await root.elementHandle()
  await page.getByRole("button", { name: "Add advanced tab" }).click()
  const advanced = root.getByRole("tab", { name: "Advanced" })
  await advanced.click()
  await expect(advanced).toHaveAttribute("aria-selected", "true")
  await expect(root.getByRole("tabpanel", { name: "Advanced" })).toHaveText("Advanced settings")
  await general.click()
  await page.getByRole("button", { name: "Remove advanced tab" }).click()
  await expect(advanced).toHaveCount(0)
  await expect(root.locator("#dynamic-panel")).toHaveCount(0)
  expect(
    await original!.evaluate((owner) => owner === document.querySelector("#dynamic-tabs")),
  ).toBe(true)
  await expect(general).toHaveAttribute("aria-selected", "true")
  await page.getByRole("button", { name: "Add advanced tab" }).click()
  await advanced.click()
  await expect(root.getByRole("tabpanel", { name: "Advanced" })).toBeVisible()
  await page.getByRole("button", { name: "Remove advanced tab" }).click()
  await expect(general).toHaveAttribute("aria-selected", "true")
})
