import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { browser, type Page } from "@anomaly/tear-browser"
import { assert, choice, expect, test, type Choice } from "@anomaly/tear/mbt"

const repoRoot = fileURLToPath(new URL("../../", import.meta.url))
const siteDir = resolve(repoRoot, process.env.TEAR_SITE_DIR ?? ".build/tear/site")

if (!existsSync(resolve(siteDir, "tear/index.html"))) {
  throw new Error(
    `Missing prepared Tear site at ${siteDir}. Run "node test/tear/prepare.mjs" first.`,
  )
}

const STREAM_OPERATIONS = [
  "tab_add",
  "tab_remove",
  "combobox_item_add",
  "combobox_item_remove",
  "dialog_replace",
  "dialog_remove",
  "dialog_restore",
  "combobox_replace",
  "morph_a",
  "morph_b",
] as const

type StreamOperation = (typeof STREAM_OPERATIONS)[number]

const railsStreams: Record<StreamOperation, string> = Object.fromEntries(
  STREAM_OPERATIONS.map((operation) => [
    operation,
    readFileSync(resolve(siteDir, `tear/stream/${operation}.html`), "utf8"),
  ]),
) as Record<StreamOperation, string>

type UIAct =
  | { op: "frame_tabs_click_other" }
  | { op: "frame_tabs_arrow_next" }
  | { op: "frame_dialog_open_pointer" }
  | { op: "frame_dialog_open_keyboard" }
  | { op: "frame_dialog_edit_note"; text: string }
  | { op: "frame_dialog_close_escape" }
  | { op: "frame_dialog_close_pointer" }
  | { op: "frame_combobox_open_pointer" }
  | { op: "frame_combobox_select_pointer"; value: "ada" | "maya" | "sam" }
  | { op: "frame_combobox_select_keyboard" }
  | { op: "frame_combobox_clear_pointer" }
  | { op: "frame_combobox_escape" }
  | { op: "workspace_tabs_click"; value: "general" | "security" | "advanced" }
  | { op: "workspace_tabs_arrow_next" }
  | { op: "workspace_tabs_arrow_prev" }
  | { op: "workspace_dialog_open_pointer" }
  | { op: "workspace_dialog_close_escape" }
  | { op: "workspace_dialog_close_pointer" }
  | { op: "workspace_combobox_open_pointer" }
  | { op: "workspace_combobox_toggle_pointer"; value: "ada" | "maya" | "sam" | "noah" }
  | { op: "workspace_combobox_select_keyboard" }
  | { op: "workspace_combobox_remove_chip_pointer" }
  | { op: "workspace_combobox_clear_pointer" }
  | { op: "turbo_frame_swap" }
  | { op: "stream_tab_add" }
  | { op: "stream_tab_remove" }
  | { op: "stream_combobox_item_add" }
  | { op: "stream_combobox_item_remove" }
  | { op: "stream_dialog_replace" }
  | { op: "stream_dialog_remove" }
  | { op: "stream_dialog_restore" }
  | { op: "stream_combobox_replace" }
  | { op: "turbo_morph"; revision: "a" | "b" }
  | { op: "turbo_drive_leave" }
  | { op: "turbo_drive_back" }

type SystemAct = { ui: UIAct }

function uiChoice(action: UIAct, weight = 1): Choice<SystemAct> {
  return choice<SystemAct>({ ui: action }, weight)
}

interface TabSnapshot {
  present: boolean
  connected: boolean
  tabs: { value: string; selected: boolean; tabIndex: number; focused: boolean }[]
  visiblePanels: string[]
  totalPanels: number
}

interface DialogSnapshot {
  present: boolean
  connected: boolean
  open: boolean
  title: string | null
  labelledByValid: boolean
  backdropVisible: boolean
  triggerFocused: boolean
  focusInsideDialog: boolean
  noteValue: string | null
}

interface ComboboxSnapshot {
  present: boolean
  connected: boolean
  expanded: boolean
  popupVisible: boolean
  inputValue: string
  activeDescendantValid: boolean
  selectedOptions: string[]
  availableOptions: string[]
  formValues: string[]
  formInputCount: number
  valueInputCount: number
  chipCount: number
  clearVisible: boolean
  summaryText: string
}

interface CacheSnapshot {
  connectedRoots: number
  visibleDialogs: number
  visibleBackdrops: number
  visibleComboboxPopups: number
  frameAssigneeFormValue: string | null
  workspaceReviewersFormValues: string[]
  frameDialogNoteValue: string | null
  inertElements: number
  expectedFrameAssignee: string
  expectedWorkspaceReviewers: string[]
  expectedFrameNote: string
}

interface StepEvent {
  type: string
  ownerId: string | null
  detail: string
}

interface UISnap {
  path: string
  mounted: boolean
  frameVersion: "one" | "two"
  morphRevision: "a" | "b"
  frameTabs: TabSnapshot
  workspaceTabs: TabSnapshot
  frameDialog: DialogSnapshot
  workspaceDialog: DialogSnapshot
  frameCombobox: ComboboxSnapshot
  workspaceCombobox: ComboboxSnapshot
  totalVisibleDialogs: number
  totalVisibleBackdrops: number
  totalVisibleComboboxPopups: number
  totalDialogContentNodes: number
  totalDialogBackdropNodes: number
  totalComboboxContentNodes: number
  activeElementConnected: boolean
  activeElementId: string | null
  activeElementRole: string | null
  inertCount: number
  ariaHiddenMainCount: number
  docListenerCount: number
  winListenerCount: number
  baselineDocListeners: number
  baselineWinListeners: number
  stepEvents: StepEvent[]
  lastCacheSnapshot: CacheSnapshot | null
  cacheSnapshotSeq: number
  morphPreservedRoot: boolean | null
}

interface ModelState {
  lastAction: UIAct["op"] | null
  lastCacheSeqChecked: number
  dialogOpenBeforeLastAction: boolean
}

const initScript = (bug: string | null) => `(() => {
  const bug = ${JSON.stringify(bug)};
  const tracked = {
    doc: new Map(),
    win: new Map(),
  };

  function captureKey(options) {
    if (typeof options === "boolean") return options;
    return Boolean(options && options.capture);
  }

  function listenerKey(type, listener, options) {
    return { type, listener, capture: captureKey(options) };
  }

  function findIndex(list, type, listener, capture) {
    return list.findIndex(
      (entry) => entry.type === type && entry.listener === listener && entry.capture === capture,
    );
  }

  function instrument(target, bucket) {
    const origAdd = target.addEventListener.bind(target);
    const origRemove = target.removeEventListener.bind(target);

    target.addEventListener = function (type, listener, options) {
      // Planted historical defect: skip registering UIController's turbo:before-cache handler
      // so live overlays, connected flags, and edited form controls leak into Turbo's cache.
      if (
        bug === "skip-before-cache-restore" &&
        target === document &&
        type === "turbo:before-cache" &&
        typeof listener === "function" &&
        !listener.__tearDiagnostic
      ) {
        return;
      }
      if (listener) {
        const cap = captureKey(options);
        const list = bucket.get(type) || [];
        if (findIndex(list, type, listener, cap) === -1) {
          const entry = listenerKey(type, listener, options);
          list.push(entry);
          bucket.set(type, list);
          if (options && typeof options === "object" && options.signal) {
            options.signal.addEventListener(
              "abort",
              () => {
                const idx = findIndex(list, type, listener, cap);
                if (idx !== -1) list.splice(idx, 1);
              },
              { once: true },
            );
          }
          if (options && typeof options === "object" && options.once) {
            const wrapped = function (...args) {
              const idx = findIndex(list, type, listener, cap);
              if (idx !== -1) list.splice(idx, 1);
              return typeof listener === "function"
                ? listener.apply(this, args)
                : listener.handleEvent(args[0]);
            };
            entry.wrapped = wrapped;
            return origAdd(type, wrapped, options);
          }
        }
      }
      return origAdd(type, listener, options);
    };

    target.removeEventListener = function (type, listener, options) {
      if (listener) {
        const cap = captureKey(options);
        const list = bucket.get(type);
        if (list) {
          const idx = findIndex(list, type, listener, cap);
          if (idx !== -1) {
            const entry = list[idx];
            list.splice(idx, 1);
            if (entry.wrapped) return origRemove(type, entry.wrapped, options);
          }
        }
      }
      return origRemove(type, listener, options);
    };
  }

  instrument(document, tracked.doc);
  instrument(window, tracked.win);

  function countMap(map) {
    let total = 0;
    for (const list of map.values()) total += list.length;
    return total;
  }

  const state = {
    stepEvents: [],
    baselineDocListeners: 0,
    baselineWinListeners: 0,
    lastCacheSnapshot: null,
    cacheSnapshotSeq: 0,
    morphTabsBefore: null,
    counts() {
      return {
        doc: countMap(tracked.doc),
        win: countMap(tracked.win),
      };
    },
  };
  window.__tearHarness = state;

  for (const eventName of ["valuechange", "openchange"]) {
    document.addEventListener(
      eventName,
      (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const owner = target?.closest?.("[data-ui-instance-id]");
        let detail = "";
        try {
          detail = JSON.stringify(event.detail ?? null);
        } catch {
          detail = String(event.detail);
        }
        state.stepEvents.push({
          type: eventName,
          ownerId: owner?.getAttribute("data-ui-instance-id") ?? target?.id ?? null,
          detail,
        });
      },
      true,
    );
  }
})();`

async function applyRailsStream(page: Page, operation: StreamOperation) {
  await page.evaluate((html) => {
    document.body.insertAdjacentHTML("beforeend", html)
  }, railsStreams[operation])
}

async function observePage(page: Page): Promise<UISnap> {
  return page.evaluate(() => {
    const isVisible = (el: Element | null): boolean => {
      if (!(el instanceof HTMLElement)) return false
      if (el.hidden || el.hasAttribute("hidden")) return false
      const style = getComputedStyle(el)
      return style.display !== "none" && style.visibility !== "hidden"
    }

    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null

    const inspectTabs = (id: string): TabSnapshot => {
      const root = document.getElementById(id)
      if (!root) {
        return { present: false, connected: false, tabs: [], visiblePanels: [], totalPanels: 0 }
      }
      const tabs = Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]')).map((el) => {
        const props = JSON.parse(el.getAttribute("data-ui-props") ?? "{}") as { value?: string }
        return {
          value: props.value ?? el.textContent?.trim().toLowerCase() ?? "",
          selected: el.getAttribute("aria-selected") === "true",
          tabIndex: el.tabIndex,
          focused: active === el,
        }
      })
      const panels = Array.from(root.querySelectorAll<HTMLElement>('[role="tabpanel"]'))
      const visiblePanels = panels
        .filter((panel) => isVisible(panel))
        .map((panel) => {
          const props = JSON.parse(panel.getAttribute("data-ui-props") ?? "{}") as {
            value?: string
          }
          return props.value ?? panel.id
        })
      return {
        present: true,
        connected: root.hasAttribute("data-ui-connected"),
        tabs,
        visiblePanels,
        totalPanels: panels.length,
      }
    }

    const inspectDialog = (id: string, noteSelector?: string): DialogSnapshot => {
      const owner = document.querySelector<HTMLElement>(`[data-ui-instance-id="${id}"]`)
      const content = document.getElementById(`${id}-content`)
      const trigger = document.getElementById(`${id}-trigger`)
      const backdrop =
        owner?.querySelector<HTMLElement>('[data-slot="dialog-backdrop"]') ??
        document.querySelector<HTMLElement>(
          `[data-slot="dialog-backdrop"][data-open], [data-ui-instance-id="${id}"] [data-slot="dialog-backdrop"]`,
        )
      if (!owner) {
        return {
          present: false,
          connected: false,
          open: false,
          title: null,
          labelledByValid: true,
          backdropVisible: false,
          triggerFocused: false,
          focusInsideDialog: false,
          noteValue: null,
        }
      }
      const open = isVisible(content)
      const labelledById = content?.getAttribute("aria-labelledby") ?? null
      const titleEl = labelledById ? document.getElementById(labelledById) : null
      const title = titleEl?.textContent?.trim() ?? null
      const labelledByValid = !open || Boolean(titleEl && titleEl.isConnected && title)
      const noteEl = noteSelector ? document.querySelector<HTMLInputElement>(noteSelector) : null
      return {
        present: true,
        connected: owner.hasAttribute("data-ui-connected"),
        open,
        title,
        labelledByValid,
        backdropVisible: open ? isVisible(backdrop) : false,
        triggerFocused: Boolean(trigger && active === trigger),
        focusInsideDialog: Boolean(open && content && active && content.contains(active)),
        noteValue: noteEl ? noteEl.value : null,
      }
    }

    const inspectCombobox = (id: string, formId: string, fieldName: string): ComboboxSnapshot => {
      const root = document.getElementById(id)
      const form = document.getElementById(formId) as HTMLFormElement | null
      if (!root) {
        return {
          present: false,
          connected: false,
          expanded: false,
          popupVisible: false,
          inputValue: "",
          activeDescendantValid: true,
          selectedOptions: [],
          availableOptions: [],
          formValues: [],
          formInputCount: 0,
          valueInputCount: 0,
          chipCount: 0,
          clearVisible: false,
          summaryText: "",
        }
      }
      const input = root.querySelector<HTMLInputElement>('[role="combobox"]')
      const listId = `${id}-list`
      const list = document.getElementById(listId)
      const content = list?.closest<HTMLElement>('[data-slot="combobox-content"]') ?? null
      const popupVisible = isVisible(content) && isVisible(list)
      const expanded = input?.getAttribute("aria-expanded") === "true"
      const activeId = input?.getAttribute("aria-activedescendant") ?? null
      const activeTarget = activeId ? document.getElementById(activeId) : null
      const activeDescendantValid =
        !activeId ||
        Boolean(
          activeTarget &&
          activeTarget.isConnected &&
          activeTarget.getAttribute("role") === "option",
        )
      const optionNodes = list
        ? Array.from(list.querySelectorAll<HTMLElement>('[role="option"]'))
        : []
      const availableOptions = optionNodes.map((el) => {
        const props = JSON.parse(el.getAttribute("data-ui-props") ?? "{}") as { value?: string }
        return props.value ?? ""
      })
      const selectedOptions = optionNodes
        .filter((el) => el.getAttribute("aria-selected") === "true")
        .map((el) => {
          const props = JSON.parse(el.getAttribute("data-ui-props") ?? "{}") as { value?: string }
          return props.value ?? ""
        })
      const formValues = form
        ? Array.from(new FormData(form).getAll(fieldName)).map((entry) => String(entry))
        : []
      const clearBtn = root.querySelector<HTMLElement>('[data-ui-part="clear"]')
      const summary = root.querySelector<HTMLElement>('[data-ui-part="value"]')
      return {
        present: true,
        connected: root.hasAttribute("data-ui-connected"),
        expanded,
        popupVisible,
        inputValue: input?.value ?? "",
        activeDescendantValid,
        selectedOptions,
        availableOptions,
        formValues,
        formInputCount: root.querySelectorAll('[data-ui-part="form-input"]').length,
        valueInputCount: root.querySelectorAll('[data-ui-part="value-input"]').length,
        chipCount: root.querySelectorAll('[data-ui-part="chip"]').length,
        clearVisible: isVisible(clearBtn),
        summaryText: summary?.textContent?.trim() ?? "",
      }
    }

    const harness = (
      window as unknown as {
        __tearHarness: {
          stepEvents: StepEvent[]
          baselineDocListeners: number
          baselineWinListeners: number
          lastCacheSnapshot: CacheSnapshot | null
          cacheSnapshotSeq: number
          morphTabsBefore: Element | null
          counts(): { doc: number; win: number }
        }
      }
    ).__tearHarness

    const counts = harness.counts()
    const frameHeading = document.querySelector<HTMLElement>("[data-frame-version]")
    const morphSection = document.getElementById("morph-workspace")
    const main = document.querySelector("main")

    const allDialogs = Array.from(document.querySelectorAll('[data-slot="dialog-content"]'))
    const allBackdrops = Array.from(document.querySelectorAll('[data-slot="dialog-backdrop"]'))
    const allComboboxPopups = Array.from(
      document.querySelectorAll('[data-slot="combobox-content"]'),
    )
    const morphPreservedRoot =
      harness.morphTabsBefore === null
        ? null
        : harness.morphTabsBefore === document.getElementById("workspace-tabs")

    return {
      path: location.pathname,
      mounted: document.body.hasAttribute("data-mounted"),
      frameVersion: frameHeading?.dataset.frameVersion === "two" ? "two" : "one",
      morphRevision: morphSection?.dataset.revision === "b" ? "b" : "a",
      frameTabs: inspectTabs("frame-tabs"),
      workspaceTabs: inspectTabs("workspace-tabs"),
      frameDialog: inspectDialog("frame-dialog", "#frame-dialog-note"),
      workspaceDialog: inspectDialog("workspace-dialog"),
      frameCombobox: inspectCombobox("frame-combobox", "frame-form", "workspace[assignee]"),
      workspaceCombobox: inspectCombobox(
        "workspace-combobox",
        "workspace-form",
        "review[reviewers][]",
      ),
      totalVisibleDialogs: allDialogs.filter(isVisible).length,
      totalVisibleBackdrops: allBackdrops.filter(isVisible).length,
      totalVisibleComboboxPopups: allComboboxPopups.filter(isVisible).length,
      totalDialogContentNodes: allDialogs.length,
      totalDialogBackdropNodes: allBackdrops.length,
      totalComboboxContentNodes: allComboboxPopups.length,
      activeElementConnected: active ? active.isConnected : true,
      activeElementId: active?.id || null,
      activeElementRole: active?.getAttribute("role") ?? null,
      inertCount: document.querySelectorAll("[inert]").length,
      ariaHiddenMainCount: main && main.getAttribute("aria-hidden") === "true" ? 1 : 0,
      docListenerCount: counts.doc,
      winListenerCount: counts.win,
      baselineDocListeners: harness.baselineDocListeners,
      baselineWinListeners: harness.baselineWinListeners,
      stepEvents: [...harness.stepEvents],
      lastCacheSnapshot: harness.lastCacheSnapshot,
      cacheSnapshotSeq: harness.cacheSnapshotSeq,
      morphPreservedRoot,
    }
  })
}

export const uiHost = browser<void, UIAct, UISnap>({
  dir: siteDir,
  url: "/tear",
  initScript: (ctx) => initScript(ctx.bug),
  async start(page) {
    await page.evaluate(() => {
      const harness = (
        window as unknown as {
          __tearHarness: {
            baselineDocListeners: number
            baselineWinListeners: number
            counts(): { doc: number; win: number }
          }
        }
      ).__tearHarness
      const counts = harness.counts()
      harness.baselineDocListeners = counts.doc
      harness.baselineWinListeners = counts.win
    })
  },
  async act(page, action) {
    await page.evaluate(() => {
      const harness = (
        window as unknown as {
          __tearHarness: { stepEvents: StepEvent[]; morphTabsBefore: Element | null }
        }
      ).__tearHarness
      harness.stepEvents = []
      harness.morphTabsBefore = null
    })

    switch (action.op) {
      case "frame_tabs_click_other": {
        const unselected = page.locator('#frame-tabs [role="tab"][aria-selected="false"]').first()
        await unselected.click()
        break
      }
      case "frame_tabs_arrow_next": {
        const selected = page.locator('#frame-tabs [role="tab"][aria-selected="true"]').first()
        await selected.focus()
        await page.keyboard.press("ArrowRight")
        break
      }
      case "frame_dialog_open_pointer": {
        await page.locator("#frame-dialog-trigger").click()
        break
      }
      case "frame_dialog_open_keyboard": {
        await page.locator("#frame-dialog-trigger").focus()
        await page.keyboard.press("Enter")
        break
      }
      case "frame_dialog_edit_note": {
        await page.locator("#frame-dialog-note").fill(action.text)
        break
      }
      case "frame_dialog_close_escape": {
        await page.keyboard.press("Escape")
        break
      }
      case "frame_dialog_close_pointer": {
        await page.locator("#frame-dialog-close").click()
        break
      }
      case "frame_combobox_open_pointer": {
        await page.locator("#frame-combobox-trigger").click()
        break
      }
      case "frame_combobox_select_pointer": {
        const input = page.locator('#frame-combobox [role="combobox"]')
        if ((await input.getAttribute("aria-expanded")) !== "true") {
          await page.locator("#frame-combobox-trigger").click()
        }
        const option = page
          .locator(`#frame-combobox-list [role="option"]`)
          .filter({
            hasText:
              action.value === "ada"
                ? "Ada Chen"
                : action.value === "maya"
                  ? "Maya Ochoa"
                  : "Sam Patel",
          })
          .first()
        await option.click()
        break
      }
      case "frame_combobox_select_keyboard": {
        const input = page.locator('#frame-combobox [role="combobox"]')
        await input.focus()
        if ((await input.getAttribute("aria-expanded")) !== "true") {
          await page.keyboard.press("ArrowDown")
        }
        await page.keyboard.press("ArrowDown")
        await page.keyboard.press("Enter")
        break
      }
      case "frame_combobox_clear_pointer": {
        await page.locator("#frame-combobox-clear").click()
        break
      }
      case "frame_combobox_escape": {
        await page.locator('#frame-combobox [role="combobox"]').focus()
        await page.keyboard.press("Escape")
        break
      }
      case "workspace_tabs_click": {
        const label =
          action.value === "general"
            ? "General"
            : action.value === "security"
              ? "Security"
              : "Advanced"
        await page.locator("#workspace-tabs").getByRole("tab", { name: label }).click()
        break
      }
      case "workspace_tabs_arrow_next": {
        const selected = page.locator('#workspace-tabs [role="tab"][aria-selected="true"]').first()
        await selected.focus()
        await page.keyboard.press("ArrowRight")
        break
      }
      case "workspace_tabs_arrow_prev": {
        const selected = page.locator('#workspace-tabs [role="tab"][aria-selected="true"]').first()
        await selected.focus()
        await page.keyboard.press("ArrowLeft")
        break
      }
      case "workspace_dialog_open_pointer": {
        await page.locator("#workspace-dialog-trigger").click()
        break
      }
      case "workspace_dialog_close_escape": {
        await page.keyboard.press("Escape")
        break
      }
      case "workspace_dialog_close_pointer": {
        await page.locator("#workspace-dialog-close").click()
        break
      }
      case "workspace_combobox_open_pointer": {
        await page.locator("#workspace-combobox-trigger").click()
        break
      }
      case "workspace_combobox_toggle_pointer": {
        const input = page.locator('#workspace-combobox [role="combobox"]')
        if ((await input.getAttribute("aria-expanded")) !== "true") {
          await page.locator("#workspace-combobox-trigger").click()
        }
        const label =
          action.value === "ada"
            ? "Ada Chen"
            : action.value === "maya"
              ? "Maya Ochoa"
              : action.value === "sam"
                ? "Sam Patel"
                : "Noah Kim"
        await page.locator("#workspace-combobox-list").getByRole("option", { name: label }).click()
        break
      }
      case "workspace_combobox_select_keyboard": {
        const input = page.locator('#workspace-combobox [role="combobox"]')
        await input.focus()
        if ((await input.getAttribute("aria-expanded")) !== "true") {
          await page.keyboard.press("ArrowDown")
        }
        await page.keyboard.press("ArrowDown")
        await page.keyboard.press("Enter")
        break
      }
      case "workspace_combobox_remove_chip_pointer": {
        await page.locator('#workspace-combobox [data-ui-part="chip-remove"]').first().click()
        break
      }
      case "workspace_combobox_clear_pointer": {
        await page.locator("#workspace-combobox-clear").click()
        break
      }
      case "turbo_frame_swap": {
        const currentVersion = await page
          .locator("[data-frame-version]")
          .getAttribute("data-frame-version")
        const targetVersion = currentVersion === "one" ? "two" : "one"
        const hasOpenModal = await page.evaluate(() =>
          Array.from(document.querySelectorAll<HTMLElement>('[data-slot="dialog-content"]')).some(
            (el) => !el.hidden && getComputedStyle(el).display !== "none",
          ),
        )
        if (hasOpenModal) {
          await page.evaluate((next) => {
            document.getElementById("workspace-frame")?.setAttribute("src", `/tear/frame/${next}`)
          }, targetVersion)
        } else {
          await page.locator("#frame-swap-link").click()
        }
        break
      }
      case "stream_tab_add": {
        await applyRailsStream(page, "tab_add")
        break
      }
      case "stream_tab_remove": {
        await applyRailsStream(page, "tab_remove")
        break
      }
      case "stream_combobox_item_add": {
        await applyRailsStream(page, "combobox_item_add")
        break
      }
      case "stream_combobox_item_remove": {
        await applyRailsStream(page, "combobox_item_remove")
        break
      }
      case "stream_dialog_replace": {
        await applyRailsStream(page, "dialog_replace")
        break
      }
      case "stream_dialog_remove": {
        await applyRailsStream(page, "dialog_remove")
        break
      }
      case "stream_dialog_restore": {
        await applyRailsStream(page, "dialog_restore")
        break
      }
      case "stream_combobox_replace": {
        await applyRailsStream(page, "combobox_replace")
        break
      }
      case "turbo_morph": {
        await page.evaluate(() => {
          const harness = (
            window as unknown as { __tearHarness: { morphTabsBefore: Element | null } }
          ).__tearHarness
          harness.morphTabsBefore = document.getElementById("workspace-tabs")
        })
        await applyRailsStream(page, action.revision === "a" ? "morph_a" : "morph_b")
        break
      }
      case "turbo_drive_leave": {
        await page.evaluate(() => {
          const isVisible = (el: Element | null): boolean => {
            if (!(el instanceof HTMLElement)) return false
            if (el.hidden || el.hasAttribute("hidden")) return false
            const style = getComputedStyle(el)
            return style.display !== "none" && style.visibility !== "hidden"
          }
          const frameVersion =
            document.querySelector<HTMLElement>("[data-frame-version]")?.dataset.frameVersion ===
            "two"
              ? "two"
              : "one"
          const workspaceForm = document.getElementById("workspace-form") as HTMLFormElement | null
          const workspaceRev = workspaceForm?.dataset.revision ?? "a"
          const expectedWorkspaceReviewers =
            workspaceRev === "b" ? ["maya"] : workspaceRev === "replaced" ? ["sam"] : ["ada"]
          const expectedFrameAssignee = frameVersion === "two" ? "maya" : "ada"
          const expectedFrameNote = frameVersion === "two" ? "Note two" : "Note one"

          const listener = (() => {
            const frameForm = document.getElementById("frame-form") as HTMLFormElement | null
            const wsForm = document.getElementById("workspace-form") as HTMLFormElement | null
            const noteEl = document.getElementById("frame-dialog-note") as HTMLInputElement | null
            const harness = (
              window as unknown as {
                __tearHarness: {
                  lastCacheSnapshot: CacheSnapshot | null
                  cacheSnapshotSeq: number
                }
              }
            ).__tearHarness
            harness.cacheSnapshotSeq += 1
            harness.lastCacheSnapshot = {
              connectedRoots: document.querySelectorAll("[data-ui-connected]").length,
              visibleDialogs: Array.from(
                document.querySelectorAll('[data-slot="dialog-content"]'),
              ).filter(isVisible).length,
              visibleBackdrops: Array.from(
                document.querySelectorAll('[data-slot="dialog-backdrop"]'),
              ).filter(isVisible).length,
              visibleComboboxPopups: Array.from(
                document.querySelectorAll('[data-slot="combobox-content"]'),
              ).filter(isVisible).length,
              frameAssigneeFormValue: frameForm
                ? (new FormData(frameForm).get("workspace[assignee]") as string | null)
                : null,
              workspaceReviewersFormValues: wsForm
                ? Array.from(new FormData(wsForm).getAll("review[reviewers][]")).map(String)
                : [],
              frameDialogNoteValue: noteEl ? noteEl.getAttribute("value") : null,
              inertElements: document.querySelectorAll("[inert]").length,
              expectedFrameAssignee,
              expectedWorkspaceReviewers,
              expectedFrameNote,
            }
          }) as EventListener & { __tearDiagnostic?: boolean }
          listener.__tearDiagnostic = true
          document.addEventListener("turbo:before-cache", listener, { once: true })
        })

        const hasOpenModal = await page.evaluate(() =>
          Array.from(document.querySelectorAll<HTMLElement>('[data-slot="dialog-content"]')).some(
            (el) => !el.hidden && getComputedStyle(el).display !== "none",
          ),
        )
        if (hasOpenModal) {
          await page.evaluate(() => {
            ;(document.getElementById("tear-elsewhere-link") as HTMLAnchorElement | null)?.click()
          })
        } else {
          await page.locator("#tear-elsewhere-link").click()
        }
        break
      }
      case "turbo_drive_back": {
        await page.evaluate(() => {
          history.back()
        })
        break
      }
    }
  },
  observe: observePage,
})

function checkTabs(tabs: TabSnapshot, label: string) {
  if (!tabs.present) return
  assert(tabs.connected, `${label}-connected`, `${label} root must be connected`)
  if (tabs.tabs.length === 0) return

  const selected = tabs.tabs.filter((tab) => tab.selected)
  expect(selected.length, `${label}-single-selected`).toEqual(1)
  const focusable = tabs.tabs.filter((tab) => tab.tabIndex === 0)
  expect(focusable.length, `${label}-single-roving-tabindex`).toEqual(1)
  expect(focusable[0]?.value, `${label}-roving-matches-selected`).toEqual(selected[0]?.value)
  expect(tabs.visiblePanels, `${label}-single-visible-panel`).toEqual([selected[0]!.value])
}

function checkDialog(dialog: DialogSnapshot, label: string) {
  if (!dialog.present) return
  assert(dialog.connected, `${label}-connected`, `${label} owner must be connected`)
  assert(
    dialog.labelledByValid,
    `${label}-accessible-name`,
    `Open ${label} must resolve aria-labelledby to a connected title`,
  )
  if (dialog.open) {
    assert(
      dialog.focusInsideDialog,
      `${label}-focus-trapped`,
      `Open modal ${label} must hold document.activeElement inside its content`,
    )
    assert(
      dialog.backdropVisible,
      `${label}-backdrop-visible`,
      `Open modal ${label} must display its backdrop`,
    )
  }
}

function checkCombobox(combobox: ComboboxSnapshot, label: string, multiple: boolean) {
  if (!combobox.present) return
  assert(combobox.connected, `${label}-connected`, `${label} root must be connected`)
  expect(combobox.expanded, `${label}-expanded-matches-popup`).toEqual(combobox.popupVisible)
  assert(
    combobox.activeDescendantValid,
    `${label}-activedescendant-valid`,
    `${label} aria-activedescendant must reference a connected option`,
  )
  expect(combobox.formInputCount, `${label}-single-form-input`).toEqual(1)

  if (multiple) {
    const sortedForm = [...combobox.formValues].sort()
    const sortedSelected = [...combobox.selectedOptions].sort()
    if (sortedForm.every((value) => combobox.availableOptions.includes(value))) {
      expect(sortedForm, `${label}-formdata-matches-selection`).toEqual(sortedSelected)
    }
    expect(combobox.valueInputCount, `${label}-hidden-input-count`).toEqual(
      combobox.formValues.length,
    )
    expect(combobox.chipCount, `${label}-chip-count-matches-form`).toEqual(
      combobox.formValues.length,
    )
  } else {
    const selected = combobox.selectedOptions[0] ?? ""
    const formValue = combobox.formValues[0] ?? ""
    expect(formValue, `${label}-formdata-matches-selection`).toEqual(selected)
  }
}

export default test<SystemAct, ModelState, { ui: typeof uiHost }>({
  id: "rails-turbo-lifecycle",
  description:
    "Explore dialog, tabs, and combobox interactions across Turbo frames, streams, morphs, and cache restoration",
  maxSteps: 18,
  horizonMs: 500,
  bug: "skip-before-cache-restore",
  hosts: { ui: uiHost },
  state: () => ({
    lastAction: null,
    lastCacheSeqChecked: 0,
    dialogOpenBeforeLastAction: false,
  }),
  choices(w): Choice<SystemAct>[] {
    const snap = w.snapshots.ui

    // When on /tear/elsewhere, navigate back via history.back() to exercise Turbo cache restoration.
    if (snap.path === "/tear/elsewhere") {
      return [uiChoice({ op: "turbo_drive_back" }, 1)]
    }

    const modalOpen = snap.frameDialog.open || snap.workspaceDialog.open
    const list: Choice<SystemAct>[] = []

    if (snap.frameDialog.open) {
      list.push(
        uiChoice({ op: "frame_dialog_close_escape" }, 3),
        uiChoice({ op: "frame_dialog_close_pointer" }, 3),
        uiChoice({ op: "frame_dialog_edit_note", text: `Edited ${w.step}` }, 2),
      )
    } else if (snap.workspaceDialog.open) {
      list.push(
        uiChoice({ op: "workspace_dialog_close_escape" }, 3),
        uiChoice({ op: "workspace_dialog_close_pointer" }, 3),
      )
    } else {
      list.push(
        uiChoice({ op: "frame_tabs_click_other" }, 2),
        uiChoice({ op: "frame_tabs_arrow_next" }, 2),
        uiChoice({ op: "frame_dialog_open_pointer" }, 2),
        uiChoice({ op: "frame_dialog_open_keyboard" }, 2),
        uiChoice({ op: "frame_combobox_open_pointer" }, 2),
        uiChoice({ op: "frame_combobox_select_pointer", value: "ada" }, 1),
        uiChoice({ op: "frame_combobox_select_pointer", value: "maya" }, 1),
        uiChoice({ op: "frame_combobox_select_pointer", value: "sam" }, 1),
        uiChoice({ op: "frame_combobox_select_keyboard" }, 2),
        uiChoice({ op: "workspace_tabs_click", value: "general" }, 1),
        uiChoice({ op: "workspace_tabs_click", value: "security" }, 1),
        uiChoice({ op: "workspace_tabs_arrow_next" }, 2),
        uiChoice({ op: "workspace_tabs_arrow_prev" }, 1),
        uiChoice({ op: "workspace_combobox_open_pointer" }, 2),
        uiChoice({ op: "workspace_combobox_toggle_pointer", value: "ada" }, 1),
        uiChoice({ op: "workspace_combobox_toggle_pointer", value: "maya" }, 1),
        uiChoice({ op: "workspace_combobox_toggle_pointer", value: "sam" }, 1),
        uiChoice({ op: "workspace_combobox_select_keyboard" }, 2),
      )

      if (snap.frameCombobox.clearVisible) {
        list.push(uiChoice({ op: "frame_combobox_clear_pointer" }, 2))
      }
      if (snap.frameCombobox.expanded) {
        list.push(uiChoice({ op: "frame_combobox_escape" }, 2))
      }
      if (snap.workspaceTabs.tabs.some((tab) => tab.value === "advanced")) {
        list.push(uiChoice({ op: "workspace_tabs_click", value: "advanced" }, 2))
      }
      if (snap.workspaceDialog.present) {
        list.push(uiChoice({ op: "workspace_dialog_open_pointer" }, 2))
      }
      if (snap.workspaceCombobox.availableOptions.includes("noah")) {
        list.push(uiChoice({ op: "workspace_combobox_toggle_pointer", value: "noah" }, 2))
      }
      if (snap.workspaceCombobox.chipCount > 0) {
        list.push(uiChoice({ op: "workspace_combobox_remove_chip_pointer" }, 2))
      }
      if (snap.workspaceCombobox.clearVisible) {
        list.push(uiChoice({ op: "workspace_combobox_clear_pointer" }, 1))
      }
    }

    const turboWeight = modalOpen ? 3 : 2
    list.push(
      uiChoice({ op: "turbo_frame_swap" }, turboWeight),
      uiChoice({ op: "turbo_morph", revision: "a" }, 1),
      uiChoice({ op: "turbo_morph", revision: "b" }, 1),
      uiChoice({ op: "turbo_drive_leave" }, turboWeight),
      uiChoice({ op: "stream_combobox_replace" }, 1),
    )

    if (snap.workspaceTabs.tabs.some((tab) => tab.value === "advanced")) {
      list.push(uiChoice({ op: "stream_tab_remove" }, 2))
    } else {
      list.push(uiChoice({ op: "stream_tab_add" }, 2))
    }

    if (snap.workspaceCombobox.availableOptions.includes("noah")) {
      list.push(uiChoice({ op: "stream_combobox_item_remove" }, 2))
    } else {
      list.push(uiChoice({ op: "stream_combobox_item_add" }, 2))
    }

    if (snap.workspaceDialog.present) {
      list.push(
        uiChoice({ op: "stream_dialog_replace" }, turboWeight),
        uiChoice({ op: "stream_dialog_remove" }, 1),
      )
    } else {
      list.push(uiChoice({ op: "stream_dialog_restore" }, 3))
    }

    return list
  },
  act(w, action) {
    const snap = w.snapshots.ui
    w.state.dialogOpenBeforeLastAction = snap.frameDialog.open || snap.workspaceDialog.open
    w.state.lastAction = action.ui.op
    w.hosts.ui.send(action.ui)
  },
  reply(w) {
    const snap = w.snapshots.ui
    if (snap.cacheSnapshotSeq > w.state.lastCacheSeqChecked) {
      w.state.lastCacheSeqChecked = snap.cacheSnapshotSeq
    }
  },
  check(w) {
    const snap = w.snapshots.ui

    assert(snap.mounted, "page-mounted", "Page body must be marked data-mounted")
    assert(
      snap.activeElementConnected,
      "active-element-connected",
      "document.activeElement must stay connected to the document",
    )

    if (snap.path === "/tear/elsewhere") {
      // On the second page, zero overlays or inert attributes from /tear may remain.
      expect(snap.totalVisibleDialogs, "elsewhere-no-dialogs").toEqual(0)
      expect(snap.totalVisibleBackdrops, "elsewhere-no-backdrops").toEqual(0)
      expect(snap.totalVisibleComboboxPopups, "elsewhere-no-combobox-popups").toEqual(0)
      expect(snap.totalDialogContentNodes, "elsewhere-no-dialog-nodes").toEqual(0)
      expect(snap.totalComboboxContentNodes, "elsewhere-no-combobox-nodes").toEqual(0)
      expect(snap.inertCount, "elsewhere-no-inert").toEqual(0)
      expect(snap.ariaHiddenMainCount, "elsewhere-no-aria-hidden-main").toEqual(0)

      // Inspect the DOM Turbo actually cached on turbo:before-cache.
      assert(
        snap.lastCacheSnapshot !== null,
        "cache-snapshot-captured",
        "Expected turbo:before-cache snapshot to be captured on Drive visit",
      )
      const cached = snap.lastCacheSnapshot!
      expect(cached.connectedRoots, "cache-clears-connected-roots").toEqual(0)
      expect(cached.visibleDialogs, "cache-hides-open-dialogs").toEqual(0)
      expect(cached.visibleBackdrops, "cache-hides-open-backdrops").toEqual(0)
      expect(cached.visibleComboboxPopups, "cache-hides-combobox-popups").toEqual(0)
      expect(cached.inertElements, "cache-clears-inert").toEqual(0)
      expect(cached.frameAssigneeFormValue, "cache-restores-single-combobox-form").toEqual(
        cached.expectedFrameAssignee,
      )
      expect(
        [...cached.workspaceReviewersFormValues].sort(),
        "cache-restores-multi-combobox-form",
      ).toEqual([...cached.expectedWorkspaceReviewers].sort())

      w.collect("turbo-drive-leave")
      if (w.state.dialogOpenBeforeLastAction) w.collect("turbo-drive-leave-with-open-dialog")
      return
    }

    // Back on /tear.
    checkTabs(snap.frameTabs, "frame-tabs")
    checkTabs(snap.workspaceTabs, "workspace-tabs")
    checkDialog(snap.frameDialog, "frame-dialog")
    checkDialog(snap.workspaceDialog, "workspace-dialog")
    checkCombobox(snap.frameCombobox, "frame-combobox", false)
    checkCombobox(snap.workspaceCombobox, "workspace-combobox", true)

    if (
      w.state.lastAction === "frame_dialog_close_escape" ||
      w.state.lastAction === "frame_dialog_close_pointer"
    ) {
      assert(
        snap.frameDialog.triggerFocused,
        "frame-dialog-restores-focus",
        "Closing frame dialog must restore focus to its trigger",
      )
    }
    if (
      w.state.lastAction === "workspace_dialog_close_escape" ||
      w.state.lastAction === "workspace_dialog_close_pointer"
    ) {
      assert(
        snap.workspaceDialog.triggerFocused,
        "workspace-dialog-restores-focus",
        "Closing workspace dialog must restore focus to its trigger",
      )
    }

    const openDialogCount = Number(snap.frameDialog.open) + Number(snap.workspaceDialog.open)
    const presentDialogCount =
      Number(snap.frameDialog.present) + Number(snap.workspaceDialog.present)
    expect(snap.totalVisibleDialogs, "no-orphaned-visible-dialogs").toEqual(openDialogCount)
    expect(snap.totalVisibleBackdrops, "no-orphaned-visible-backdrops").toEqual(openDialogCount)
    expect(snap.totalDialogContentNodes, "no-orphaned-dialog-content-nodes").toEqual(
      presentDialogCount,
    )
    expect(snap.totalDialogBackdropNodes, "no-orphaned-dialog-backdrop-nodes").toEqual(
      presentDialogCount,
    )

    const presentComboboxCount =
      Number(snap.frameCombobox.present) + Number(snap.workspaceCombobox.present)
    const openComboboxCount =
      Number(snap.frameCombobox.popupVisible) + Number(snap.workspaceCombobox.popupVisible)
    expect(snap.totalVisibleComboboxPopups, "no-orphaned-visible-combobox-popups").toEqual(
      openComboboxCount,
    )
    expect(snap.totalComboboxContentNodes, "no-orphaned-combobox-content-nodes").toEqual(
      presentComboboxCount,
    )

    if (openDialogCount === 0) {
      expect(snap.inertCount, "no-stale-inert-after-dialog-disposal").toEqual(0)
      expect(snap.ariaHiddenMainCount, "no-stale-aria-hidden-main").toEqual(0)
    }

    if (w.state.lastAction === "turbo_morph") {
      expect(snap.morphPreservedRoot, "morph-preserves-tabs-root").toEqual(true)
    }

    if (w.state.lastAction === "turbo_drive_back") {
      expect(snap.frameDialog.open, "restore-closes-frame-dialog").toEqual(false)
      expect(snap.workspaceDialog.open, "restore-closes-workspace-dialog").toEqual(false)
      expect(snap.frameCombobox.formValues, "restore-resets-frame-combobox-form").toEqual([
        snap.frameVersion === "two" ? "maya" : "ada",
      ])
      w.collect("turbo-drive-restore")
    }

    const valueChangesByOwner = new Map<string, number>()
    const openChangesByOwnerAndDetail = new Map<string, number>()
    for (const ev of snap.stepEvents) {
      if (ev.type === "valuechange") {
        const key = `${ev.ownerId}:valuechange`
        valueChangesByOwner.set(key, (valueChangesByOwner.get(key) ?? 0) + 1)
      } else if (ev.type === "openchange") {
        const key = `${ev.ownerId}:openchange:${ev.detail}`
        openChangesByOwnerAndDetail.set(key, (openChangesByOwnerAndDetail.get(key) ?? 0) + 1)
      }
    }
    for (const [key, count] of valueChangesByOwner) {
      assert(
        count <= 1,
        "single-valuechange-per-interaction",
        `Expected at most 1 valuechange for ${key} in one step, saw ${count}`,
      )
    }
    for (const [key, count] of openChangesByOwnerAndDetail) {
      assert(
        count <= 1,
        "no-duplicate-openchange-per-interaction",
        `Expected at most 1 identical openchange for ${key} in one step, saw ${count}`,
      )
    }

    if (openDialogCount === 0 && openComboboxCount === 0) {
      const docGrowth = snap.docListenerCount - snap.baselineDocListeners
      const winGrowth = snap.winListenerCount - snap.baselineWinListeners
      assert(
        docGrowth <= 6,
        "no-document-listener-leak",
        `Document listeners grew by ${docGrowth} above baseline (${snap.baselineDocListeners} -> ${snap.docListenerCount})`,
      )
      assert(
        winGrowth <= 6,
        "no-window-listener-leak",
        `Window listeners grew by ${winGrowth} above baseline (${snap.baselineWinListeners} -> ${snap.winListenerCount})`,
      )
    }

    if (snap.frameDialog.open || snap.workspaceDialog.open) w.collect("dialog-open")
    if (snap.frameCombobox.expanded || snap.workspaceCombobox.expanded) w.collect("combobox-open")
    if (w.state.lastAction === "turbo_frame_swap") {
      w.collect("turbo-frame-swap")
      if (w.state.dialogOpenBeforeLastAction) w.collect("turbo-frame-swap-with-open-dialog")
    }
    if (w.state.lastAction === "turbo_morph") {
      w.collect("turbo-morph")
      if (w.state.dialogOpenBeforeLastAction) w.collect("turbo-morph-with-open-dialog")
    }
    if (w.state.lastAction === "stream_tab_remove") w.collect("stream-tab-remove")
    if (w.state.lastAction === "stream_combobox_item_remove") {
      w.collect("stream-combobox-item-remove")
    }
    if (w.state.lastAction === "stream_dialog_replace") {
      w.collect("stream-dialog-replace")
      if (w.state.dialogOpenBeforeLastAction) w.collect("stream-dialog-replace-while-open")
    }
  },
})
