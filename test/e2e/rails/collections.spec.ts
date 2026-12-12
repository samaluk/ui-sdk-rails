import { expect, test } from "@playwright/test"

test("scroll area follows new content when the browser misses its resize", async ({ page }) => {
  await page.addInitScript(() => {
    const BrowserResizeObserver = window.ResizeObserver
    window.ResizeObserver = class extends BrowserResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        let measuredMessages = false
        super((entries, observer) => {
          const delivered = entries.filter(({ target }) => {
            if (!target.matches('[aria-label="Messages"] > [data-ui-part="content"]')) return true
            if (measuredMessages) return false
            measuredMessages = true
            return true
          })
          if (delivered.length) callback(delivered, observer)
        })
      }
    }
  })

  await page.goto("/?fixture=scroll-area")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const messages = page.getByRole("region", { name: "Messages" })
  await expect(messages).toHaveAttribute("data-at-end", "")
  await page.getByRole("button", { name: "Add message" }).evaluate((button) => button.click())
  await expect(messages.getByText("Message 21", { exact: true })).toBeAttached()
  await expect
    .poll(() => messages.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop))
    .toBeLessThan(1)
})

test("pagination restores its server-rendered range before Turbo caches the page", async ({
  page,
}) => {
  await page.goto("/?fixture=pagination")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")

  const navigation = page.getByRole("navigation", { name: "Results pages" })
  await page.getByRole("button", { name: "Go to page 7" }).click()
  await expect(navigation.locator('[aria-current="page"]')).toHaveText("7")

  // Record the markup Turbo will clone, after the adapter's before-cache listener.
  await page.evaluate(() => {
    document.addEventListener(
      "turbo:before-cache",
      () => {
        const range = [...document.querySelectorAll("[data-ui-range-page]")].map((node) =>
          node.textContent?.trim(),
        )
        const current = document.querySelector('[aria-current="page"]')?.textContent?.trim()
        sessionStorage.setItem("cached-pagination", JSON.stringify({ range, current }))
      },
      { once: true },
    )
    const link = document.createElement("a")
    link.href = "/lifecycle/elsewhere"
    link.textContent = "Leave pagination"
    document.body.append(link)
  })
  await page.getByRole("link", { name: "Leave pagination" }).click()
  await expect(page.getByRole("heading", { name: "Second page" })).toBeVisible()
  const snapshot = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("cached-pagination")!),
  )
  expect(snapshot).toEqual({
    range: Array.from({ length: 10 }, (_, index) => String(index + 1)),
    current: "1",
  })

  await page.goBack()
  await expect(navigation.locator('[aria-current="page"]')).toHaveText("1")
})

test("a mixed toggle keeps its server state and becomes pressed on Space", async ({ page }) => {
  await page.goto("/?fixture=toggle&framework=rails-ssr&mixed&hydrate=manual")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const toggle = page.getByRole("button", { name: "Bookmark" })
  await expect(toggle).toHaveAttribute("aria-pressed", "mixed")
  await expect(toggle).toHaveAttribute("data-mixed", "")
  await page.evaluate(() => (window as Window & { hydrate?: () => Promise<void> }).hydrate?.())
  await expect(toggle).toHaveAttribute("aria-pressed", "mixed")
  await toggle.press("Space")
  await expect(toggle).toHaveAttribute("aria-pressed", "true")
  await expect(toggle).toHaveAttribute("data-pressed", "")
  await expect(toggle).not.toHaveAttribute("data-mixed")
})

test("Select focuses its configured list and scrolls it with the hover arrows", async ({
  page,
}) => {
  const query = new URLSearchParams({
    fixture: "select",
    "scroll-arrows": "",
    initialFocus: "#fruit-select-list",
    finalFocus: "#controller",
  })
  await page.goto(`/?${query}`)
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  await page.getByRole("combobox", { name: "Fruit" }).click()

  const list = page.getByRole("listbox", { name: "Fruit" })
  const up = page.locator('[data-slot="select-scroll-up-arrow"]')
  const down = page.locator('[data-slot="select-scroll-down-arrow"]')
  await expect(list).toBeFocused()
  await expect(up).toBeHidden()
  await expect(down).toBeVisible()
  await down.hover()
  await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
  await expect(up).toBeVisible()

  await page.keyboard.press("Escape")
  await expect(list).toBeHidden()
  await expect(page.getByRole("button", { name: "Open with controller" })).toBeFocused()
})
