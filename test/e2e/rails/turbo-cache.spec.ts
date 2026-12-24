import { expect, test, type Page } from "@playwright/test"

// Leave the page through Turbo Drive and record the snapshot Turbo will clone,
// after the adapter's before-cache listener has restored the server HTML.
async function leaveAndCapture(page: Page, selector: string) {
  await page.evaluate((selector) => {
    document.addEventListener(
      "turbo:before-cache",
      () => {
        const html = [...document.querySelectorAll(selector)].map((node) => node.outerHTML)
        sessionStorage.setItem("cached-parts", JSON.stringify(html))
      },
      { once: true },
    )
    const link = document.createElement("a")
    link.href = "/lifecycle/elsewhere"
    link.textContent = "Leave fixture"
    document.body.append(link)
  }, selector)
  await page.getByRole("link", { name: "Leave fixture" }).click()
  await expect(page.getByRole("heading", { name: "Second page" })).toBeVisible()
  const cached = await page.evaluate(() => JSON.parse(sessionStorage.getItem("cached-parts")!))
  await page.goBack()
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  return cached as string[]
}

test("menu shortcuts are generated again after Turbo restores a cached page", async ({ page }) => {
  await page.goto("/?fixture=menu")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const shortcut = page.locator('[data-ui-part="item"] > [data-ui-part="shortcut"]')
  await expect(shortcut).toHaveCount(2)

  const cached = await leaveAndCapture(page, '[data-ui-part="shortcut"]')
  expect(cached).toEqual([])
  await expect(shortcut).toHaveCount(2)
})

test("generated file rows stay out of the Turbo snapshot", async ({ page }) => {
  await page.goto("/?fixture=file-input")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const files = page.getByRole("list", { name: "Attached files" })
  await page.locator('#attachments input[type="file"]').setInputFiles({
    name: "notes.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("notes"),
  })
  await expect(files.getByText("notes.pdf")).toBeVisible()

  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  const cached = await leaveAndCapture(page, '.file-list > [data-ui-part="item"]')
  expect(cached).toEqual([])
  await expect(files.locator(':scope > [data-ui-part="item"]')).toHaveCount(0)
  expect(errors).toEqual([])
})

test("a generated field error is cleared before Turbo caches the page", async ({ page }) => {
  await page.goto("/?fixture=form")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const username = page.getByLabel("Username")
  const error = page.locator('[data-field-name="username"] [data-ui-part="error"]')
  await username.fill("ab")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(error).not.toBeEmpty()
  const message = (await error.textContent())!

  const cached = await leaveAndCapture(page, '[data-field-name="username"] [data-ui-part="error"]')
  expect(cached).toHaveLength(1)
  expect(cached[0]).not.toContain(message)
  await expect(error).toBeEmpty()
})

test("OTP forwards field attributes to the named input and restores authored markup for Turbo", async ({
  page,
}) => {
  await page.goto("/lifecycle")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<p id="code-hint">Enter four digits.</p><p id="code-error">Code expired.</p>
       <p id="code-details">Check the latest email.</p>
       <div id="otp" data-controller="ui" data-ui-primitive-value="otp-input"
            aria-label="Owner label" aria-describedby="code-hint" aria-invalid="true"
            aria-errormessage="code-error" aria-details="code-details" aria-busy="true"
            aria-required="true" aria-live="polite" autofocus>
         <input data-ui-part="control" aria-label="Verification code" aria-busy="false">
       </div>`,
    )
  })
  const owner = page.locator("#otp")
  const input = owner.getByRole("textbox")
  await expect(input).toHaveAccessibleName("Verification code")
  await expect(input).toHaveAccessibleDescription("Enter four digits.")
  await expect(input).toHaveAccessibleErrorMessage("Code expired.")
  await expect(input).toHaveAttribute("aria-details", "code-details")
  await expect(input).toHaveAttribute("aria-busy", "false")
  await expect(input).toHaveAttribute("aria-required", "true")
  await expect(input).toHaveAttribute("autofocus")
  await expect(owner).toHaveAttribute("aria-live", "polite")
  expect(
    await owner.evaluate((el) => el.getAttributeNames().filter((name) => name.startsWith("aria-"))),
  ).toEqual(["aria-live"])
  await owner.evaluate((el) => {
    el.setAttribute("aria-label", "Recovery code")
    el.setAttribute("aria-invalid", "false")
  })
  await expect(input).toHaveAccessibleName("Recovery code")
  await expect(input).toHaveAttribute("aria-invalid", "false")
  await input.evaluate((el) => el.setAttribute("aria-required", "false"))

  const [cachedOwner, cachedInput] = await leaveAndCapture(page, "#otp, #otp input")
  expect(cachedOwner).toContain('aria-label="Owner label"')
  expect(cachedOwner).toContain('aria-invalid="true"')
  expect(cachedInput).toContain('aria-label="Verification code"')
  expect(cachedInput).toContain('aria-required="false"')
  expect(cachedInput).not.toContain("aria-invalid")
  await expect(input).toHaveAccessibleName("Verification code")
  await expect(input).toHaveAccessibleErrorMessage("Code expired.")
  await expect(input).toHaveAttribute("aria-required", "false")
  await owner.evaluate((el) => el.setAttribute("aria-labelledby", "code-hint"))
  await expect(input).toHaveAccessibleName("Enter four digits.")
  await expect(owner).not.toHaveAttribute("aria-labelledby")
})

test("a Turbo Stream can insert or replace the native OTP control", async ({ page }) => {
  await page.goto("/lifecycle")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div id="otp" data-controller="ui" data-ui-primitive-value="otp-input"
            aria-label="Email code" aria-details="email-details"><div id="code-part"></div></div>`,
    )
  })
  const owner = page.locator("#otp")
  await expect(owner).toHaveAttribute("data-ui-connected")
  async function replaceControl(input: string) {
    await page.evaluate((input) => {
      document.body.insertAdjacentHTML(
        "beforeend",
        `<turbo-stream action="update" target="code-part"><template>
           <label data-ui-part="control" data-ui-bind="input">${input}</label>
         </template></turbo-stream>`,
      )
    }, input)
  }
  await replaceControl("<input>")
  await expect(owner.getByRole("textbox")).toHaveAccessibleName("Email code")
  await owner.evaluate((el) => el.setAttribute("aria-details", "new-details"))
  await expect(owner.getByRole("textbox")).toHaveAttribute("aria-details", "new-details")
  const first = await owner.getByRole("textbox").evaluateHandle((el) => el)
  await replaceControl('<input aria-label="SMS code">')
  const replacement = owner.getByRole("textbox", { name: "SMS code" })
  await expect(replacement).toHaveAttribute("aria-details", "new-details")
  expect(await first.evaluate((el) => el.getAttribute("aria-details"))).toBeNull()
  await owner.evaluate((el) => el.setAttribute("aria-required", "false"))
  await expect(replacement).toHaveAttribute("aria-required", "false")
})

test("an OTP input that owns its controller keeps its accessible name across Turbo visits", async ({
  page,
}) => {
  await page.goto("/lifecycle")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<input id="code" data-controller="ui" data-ui-primitive-value="otp-input" data-ui-part="control" aria-label="Code">',
    )
  })
  const input = page.getByRole("textbox", { name: "Code", exact: true })
  await expect(input).toHaveAttribute("data-ui-connected")
  await input.evaluate((el) => el.setAttribute("aria-label", "Recovery code"))
  const [cached] = await leaveAndCapture(page, "#code")
  expect(cached).toContain('aria-label="Recovery code"')
  await expect(page.getByRole("textbox", { name: "Recovery code" })).toHaveAttribute(
    "data-ui-connected",
  )
})

async function applyStream(page: Page, stream: string) {
  await page.evaluate((html) => document.body.insertAdjacentHTML("beforeend", html), stream)
  await expect(page.locator("turbo-stream")).toHaveCount(0)
}

test("morphing an OTP uses incoming control labels and clears removed server errors", async ({
  page,
}) => {
  await page.goto("/lifecycle")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")
  const markup = (label: string, invalid: boolean) =>
    `<div id="morph-otp" data-controller="ui" data-ui-primitive-value="otp-input"
          aria-label="${label}" ${invalid ? 'aria-invalid="true"' : ""}>
       <input id="morph-code" data-ui-part="control" aria-label="Native label">
     </div>`
  const initial = markup("Previous owner", true)
  await page.evaluate((html) => document.body.insertAdjacentHTML("beforeend", html), initial)
  const owner = page.locator("#morph-otp")
  const input = owner.getByRole("textbox")
  await expect(owner).toHaveAttribute("data-ui-connected")
  await expect(input).toHaveAccessibleName("Native label")
  await expect(input).toHaveAttribute("aria-invalid", "true")
  const original = await input.elementHandle()
  for (const incoming of [initial, markup("Current owner", false)]) {
    await applyStream(
      page,
      `<turbo-stream action="replace" method="morph" target="morph-otp">
      <template>${incoming}</template></turbo-stream>`,
    )
    await expect(input).toHaveAccessibleName("Native label")
    await expect(owner).not.toHaveAttribute("aria-label")
    expect(await original!.evaluate((node) => node === document.querySelector("#morph-code"))).toBe(
      true,
    )
  }
  await expect(input).not.toHaveAttribute("aria-invalid")
  await applyStream(
    page,
    `<turbo-stream action="replace" target="morph-code">
    <template><input data-ui-part="control"></template></turbo-stream>`,
  )
  await expect(input).toHaveAccessibleName("Current owner")
  await expect(input).not.toHaveAttribute("aria-invalid")
  const [cached] = await leaveAndCapture(page, "#morph-otp")
  expect(cached).toContain('aria-label="Current owner"')
  expect(cached).not.toContain("aria-invalid")
  await expect(input).toHaveAccessibleName("Current owner")
})

test("a replaced Rails-rendered OTP control inherits its field label", async ({ page }) => {
  await page.goto("/?fixture=otp-input")
  const owner = page.locator("#code")
  await expect(owner).toHaveAttribute("data-ui-connected")
  await expect(owner.getByRole("textbox")).toHaveAccessibleName("Verification code")
  await applyStream(
    page,
    `<turbo-stream action="replace" target="code-control">
    <template><input data-ui-part="control" id="replacement-code"></template></turbo-stream>`,
  )
  await expect(page.locator("#replacement-code")).toHaveAccessibleName("Verification code")
})

test("a Rails OTP wrapper binds field attributes to the nested input", async ({ page }) => {
  await page.goto("/lifecycle")
  const owner = page.locator("#wrapped-otp")
  const input = owner.getByRole("textbox")
  await expect(owner).toHaveAttribute("data-ui-connected")
  await expect(input).toHaveAccessibleName("Access code")
  await expect(input).toHaveAttribute("aria-label", "Access code")
  await expect(input).toHaveAttribute("aria-invalid", "true")
  await expect(owner.locator("[data-ui-bind]")).not.toHaveAttribute("aria-invalid")
  await applyStream(
    page,
    `<turbo-stream action="replace" target="inner-code">
    <template><input aria-label="Recovery code"></template></turbo-stream>`,
  )
  await expect(input).toHaveAccessibleName("Recovery code")
  await expect(input).toHaveAttribute("aria-invalid", "true")
})

test("morphing keeps data-ui-connected and updates multi-select Combobox cache defaults", async ({
  page,
}) => {
  await page.goto("/tear")
  await expect(page.locator("body")).toHaveAttribute("data-mounted", "")

  const dialogOwner = page.locator('[data-ui-instance-id="workspace-dialog"]')
  await expect(dialogOwner).toHaveAttribute("data-ui-connected", "")

  // Morphing to revision b keeps the dialog instance alive and updates Combobox defaultValue to ["maya"].
  const morphB = await page.evaluate(async () => (await fetch("/tear/stream/morph_b")).text())
  await applyStream(page, morphB)
  await expect(page.locator("#morph-revision")).toHaveText("b")
  await expect(dialogOwner).toHaveAttribute("data-ui-connected", "")

  // Selecting an additional reviewer on revision b, then morphing with the same revision, preserves live state.
  await page.locator("#workspace-combobox-trigger").click()
  await page.locator("#workspace-combobox-list").getByRole("option", { name: "Sam Patel" }).click()
  const readReviewers = () =>
    page.evaluate(() =>
      new FormData(document.getElementById("workspace-form") as HTMLFormElement)
        .getAll("review[reviewers][]")
        .map(String)
        .sort(),
    )
  const readChipValues = () =>
    page.evaluate(() =>
      Array.from(
        document.querySelectorAll<HTMLElement>('#workspace-combobox [data-ui-part="chip"]'),
      )
        .map((chip) => (JSON.parse(chip.dataset.uiProps ?? "{}") as { value?: string }).value ?? "")
        .sort(),
    )
  await expect.poll(readReviewers).toEqual(["maya", "sam"])
  await expect.poll(readChipValues).toEqual(["maya", "sam"])

  await applyStream(page, morphB)
  await expect.poll(readReviewers).toEqual(["maya", "sam"])
  await expect.poll(readChipValues).toEqual(["maya", "sam"])

  // Leaving the page must cache revision b's server hidden input and chip ("maya"), not revision a's ("ada").
  const cachedInputs = await leaveAndCapture(
    page,
    '#workspace-combobox input[data-ui-part="value-input"]',
  )
  expect(cachedInputs).toHaveLength(1)
  expect(cachedInputs[0]).toContain('value="maya"')
  await expect.poll(readChipValues).toEqual(["maya"])
})
