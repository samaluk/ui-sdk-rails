# Core API reference

Find a browser API by the work it performs and check which package entry point exposes it.

The Rails adapter bundles the Core revision listed in the [architecture notes](../architecture.md). Individual behavior guides call out experimental APIs that can change with the pin.

## Choose an entry point

| Import from                          | Use it for                                                                                                                                                               |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@samaluk/ui-sdk-rails-stimulus`             | Register Stimulus, register primitive definitions, look up mounted instances, and update options. It also exports the supported popup controllers and platform services. |
| `@samaluk/ui-sdk-rails-stimulus/core`        | Define a primitive, compose behaviors, and use helpers exported by the bundled Core.                                                                                     |
| `@samaluk/ui-sdk-rails-stimulus/testing`     | Test Core state or browser interactions with the pinned testing helpers.                                                                                                 |
| `@samaluk/ui-sdk-rails-stimulus/adapter.css` | Load the adapter’s structural styles for the supported primitives.                                                                                                       |

The [utility export map](utilities.md) lists separately published upstream entry points such as text matching and date arithmetic. Share the bundled core for stateful behaviors, instance APIs, and services that participate in the primitive lifecycle.

## Define, render, and observe

- `definePrimitive` declares an option schema, initial state, API, and named parts. `createChange` reports a proposed state change and handles the controlled or uncontrolled setting. [Define a primitive](define-a-primitive.md) · [Handle changes](handle-changes.md)
- `registerPrimitive(name, definition, configuration?)` makes a definition available to `data-ui-primitive-value`. `registerUI(application)` installs the generic `ui` controller. [Render a primitive](render-a-primitive.md)
- `getPrimitive(root)` returns the mounted instance when one is available. `partState(part)` reads the state projected by a registered part. Observe changes with an instance subscription. The upstream `observe` entry point covers page-level observation. [Testing and observation](testing-and-observation.md)
- `updateOptions(root, patch)` passes programmatic options to a mounted primitive or stages them before connection. Listen to the primitive’s DOM change event to accept a proposed controlled value. [State and events](../guides/state-and-events.md)

## Find a behavior by interaction

| Interaction                                           | Start with                                                                                                                                                                               |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arrow keys in a row or a grid                         | [`createRovingFocus`](behaviors/create-roving-focus.md), [`createGridFocus`](behaviors/create-grid-focus.md)                                                                             |
| Type to locate an item or recover focus after removal | [`createTypeahead`](behaviors/create-typeahead.md), [`createFocusRecovery`](behaviors/create-focus-recovery.md)                                                                          |
| Choose items or extend a cell range                   | [`createSelection`](behaviors/create-selection.md), [`createCellRange`](behaviors/create-cell-range.md)                                                                                  |
| Build a searchable, long, or nested collection        | [`createListbox`](behaviors/create-listbox.md), [`createVirtualizer`](behaviors/create-virtualizer.md), [`createTreeCollection`](behaviors/create-tree-collection.md)                    |
| Rename or otherwise edit an item in place             | [`createInlineEdit`](behaviors/create-inline-edit.md)                                                                                                                                    |
| Reorder, transfer, or manipulate elements             | [`createReorder`](behaviors/create-reorder.md), [`createTransfer`](behaviors/create-transfer.md), [`createMove`](behaviors/create-move.md), [`createResize`](behaviors/create-resize.md) |
| Open and position an overlay                          | [`createPopup`](behaviors/create-popup.md), [`position`](behaviors/position.md)                                                                                                          |
| Animate the entry or size of content                  | [`animateIn`](behaviors/animate-in.md), [`bindPanel`](behaviors/bind-panel.md)                                                                                                           |
| Pan, zoom, or connect items on a canvas               | [`createViewport`](behaviors/create-viewport.md), [`createConnect`](behaviors/create-connect.md)                                                                                         |
| Register a keyboard action                            | [Shortcuts](behaviors/shortcuts.md)                                                                                                                                                      |

See the [behavior index](behaviors/README.md) for the complete catalog.

## Announce a completed action

Some browser helpers work independently of a primitive. Call `announce` after the action succeeds, such as when a button copies a sharing link. Keep the visible description and any focus behavior with the application action.

```ts
import { announce } from "@samaluk/ui-sdk-rails-stimulus/core"

export async function copySharingLink(url: string) {
  await navigator.clipboard.writeText(url)
  announce("Sharing link copied")
}
```
