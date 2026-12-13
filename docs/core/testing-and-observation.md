# Testing and observation

Verify core contracts, Rails-rendered HTML and browser behavior using the entry point that owns each layer.

Test the Rails response separately from the enhanced DOM. A rendered component spec can check the first accessible name, role, initial state and form values. Use browser tests for keyboard input, focus, form submission and Turbo navigation. For a custom primitive, test any binding that has cleanup by replacing its root or restoring a cached page.

## Test a primitive directly

Import the pinned core helpers from `@samaluk/ui-sdk-rails-stimulus/testing`. `mount` binds a test primitive independently of the Rails adapter. Use it for isolated behavior tests. `partAttrs`, `partState` and `partPresent` read the output of a named part. `checkServer` checks whether a core definition can render without reading browser state. Its markup string describes core slots, so Rails HTML still needs its own rendering test.

```ts
import { checkServer } from "@samaluk/ui-sdk-rails-stimulus/testing"
import { muteButton } from "./mute-button"

const html = checkServer(muteButton, { defaultMuted: true }, "<root>Mute</root>")
if (!html.includes('aria-pressed="true"')) {
  throw new Error("The mute toggle lost its initial pressed state")
}
```

Use `checkDirection` when a component's keyboard directions should mirror in right-to-left layouts. Use `setPlatform` in platform-specific core tests, then isolate platform overrides in a fresh browser context. These test helpers are experimental upstream and track the vendored revision.

## Test the Rails adapter in a browser

Wait for a primitive root to get `data-ui-connected` before exercising enhanced behavior. Test the same root with JavaScript disabled when the server output matters. Wait for the new document or frame to connect again after a Turbo round-trip.

```ts
import { expect, test } from "@playwright/test"

test("the meeting mute toggle accepts native keyboard activation", async ({ page }) => {
  await page.goto("/meeting")
  const mute = page.getByRole("button", { name: "Mute" })
  await expect(mute).toHaveAttribute("data-ui-connected", "")
  await expect(mute).toHaveAttribute("aria-pressed", "false")
  await mute.press("Space")
  await expect(mute).toHaveAttribute("aria-pressed", "true")
})
```

In a browser-side test entry point, use `checkPattern(root, "tabs")` or another supported pattern to check roles, references and keyboard behavior together. Open a popup before passing its root to a pattern check. This helper takes live DOM elements, so import it in the browser context when using Playwright.

## Observe one instance

Use its DOM events when you need a request's reason or cancellation. For committed state, subscribe to a connected instance and read the relevant part state. Return the subscription cleanup from the scope that subscribes.

```ts
import { getPrimitive } from "@samaluk/ui-sdk-rails-stimulus"
import { partState } from "@samaluk/ui-sdk-rails-stimulus/core"

function observeSlider(root: HTMLElement, read: (value: unknown) => void) {
  const instance = getPrimitive(root)
  if (!instance) return

  const write = () => read(partState(instance.part("root")))
  write()
  return instance.subscribe(write)
}
```

For a change log across components, import `observe` and `elementOf` from `@samaluk/ui-sdk-rails-stimulus`. Scope the observer to a view, start it before the components connect, and save its cleanup function. The [observation and history guide](../agents/observation-and-history.md) shows the Rails integration. [Pinned observation source](https://github.com/vercel-labs/ui/blob/7213cd402c7b42982bacd6d87ee654f97788a92f/packages/core/src/page/observe/observe.ts)

[Development commands](../development.md) · [Upstream conformance](https://samaluk.github.io/ui-sdk-rails/docs/conformance/)
