import { expect, test } from "@playwright/test"

function rowsFor(markdown: string, heading: string) {
  const section = markdown.split(`\n## ${heading}\n`)[1]?.split("\n## ")[0]
  return section
    ?.split("\n")
    .filter((line) => line.startsWith("|"))
    .join("\n")
}

test("component Markdown exposes the actual catalog option kinds and defaults", async ({
  request,
}) => {
  const tabs = await request.get("docs/components/tabs.md")
  expect(tabs.ok()).toBeTruthy()
  expect(rowsFor(await tabs.text(), "Behavior options")).toBe(
    [
      "| Option | Schema kind | Adapter default | Notes |",
      "| --- | --- | --- | --- |",
      "| `activation` | `string` | — | — |",
      "| `controller` | Component-specific value | — | Pass a controller instance in JavaScript. |",
      "| `defaultValue` | `string` | — | — |",
      "| `hiddenUntilFound` | `boolean` | — | — |",
      "| `loop` | `boolean` | `true` | — |",
      "| `orientation` | `string` | — | — |",
      "| `value` | `string` | — | — |",
    ].join("\n"),
  )

  const menu = await request.get("docs/components/menu.md")
  expect(menu.ok()).toBeTruthy()
  const menuOptions = rowsFor(await menu.text(), "Behavior options")
  expect(menuOptions).toContain("| `modal` | Custom attribute parser | — | — |")
  expect(menuOptions).toContain("| `delay` | `number` | — | — |")

  const pagination = await request.get("docs/components/pagination.md")
  expect(pagination.ok()).toBeTruthy()
  expect(rowsFor(await pagination.text(), "Behavior options")).toContain(
    "| `getHref` | Component-specific value | — | Pass a page URL builder in JavaScript. |",
  )
})

test("component event reference follows the adapter's renamed and suppressed callbacks", async ({
  request,
}) => {
  const triggerMenu = await request.get("docs/components/trigger-menu.md")
  expect(triggerMenu.ok()).toBeTruthy()
  expect(rowsFor(await triggerMenu.text(), "DOM events")).toBe(
    [
      "| Event | Dispatches from |",
      "| --- | --- |",
      "| `dismissattempt` | Owner |",
      "| `highlight` | Owner |",
      "| `itemselect` | Owner |",
      "| `openchange` | Owner |",
      "| `openchangecomplete` | Owner |",
      "| `querychange` | Owner |",
      "| `itemselect` | `item` part |",
    ].join("\n"),
  )

  const textarea = await request.get("docs/components/textarea.md")
  expect(textarea.ok()).toBeTruthy()
  expect(rowsFor(await textarea.text(), "DOM events")).toBe(
    ["| Event | Dispatches from |", "| --- | --- |", "| `valuechange` | Owner |"].join("\n"),
  )
})

test("component option tables scroll independently on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto("./docs/components/combobox/")
  const table = page.getByRole("region", {
    name: "Table: Option, Schema kind, Adapter default, Notes",
  })
  await expect(table.getByRole("columnheader", { name: "Schema kind" })).toBeVisible()
  expect(await table.evaluate((region) => region.scrollWidth)).toBeGreaterThan(
    await table.evaluate((region) => region.clientWidth),
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await table.focus()
  await table.press("ArrowRight")
  await expect.poll(() => table.evaluate((region) => region.scrollLeft)).toBeGreaterThan(0)
})
