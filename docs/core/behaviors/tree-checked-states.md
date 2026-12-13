# treeCheckedStates

Compute checked, unchecked and mixed branch states from a tree and its checked values.

Use the helpers when checking a folder should include its contents, such as choosing a group of reports to export. UI SDK computes the branch state from your values and the hierarchy. Use the packaged Tree when it already covers the interaction. [Tree component guide](../../primitives/collections.md#tree)

## Pick a storage strategy

- `leaf` stores checked leaves. This is the default and works well when Rails submits individual record IDs.
- `trunk` stores outermost completely checked branches along with standalone checked nodes. A branch can represent the whole folder.
- `branch` stores every fully checked node, including both branches and leaves.
- `independent` checks each node individually. A parent's value is separate from its children.

```ts
import {
  createTreeCollection, toggleTreeChecked, treeCheckedStates,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const tree = createTreeCollection([
  { key: "reports", parent: null },
  { key: "march", parent: "reports" },
  { key: "april", parent: "reports" },
])
const checked = ["march"]
const previous = treeCheckedStates(tree, checked)
console.log(previous("reports")) // "indeterminate"

const next = toggleTreeChecked(tree, checked, "reports", { strategy: "leaf" })
console.log(next) // ["march", "april"]
```

For a custom projection, translate `"indeterminate"` to `aria-checked="mixed"` or set the native checkbox's `indeterminate` property. Use `checkable` to keep disabled nodes and their descendants unchanged. Validate submitted IDs or branches on the server against the records the current user may access. A key for an unloaded branch represents its available leaves once the data arrives. [Upstream behavior reference](https://ui-sdk.dev/docs/core/behaviors/tree-checked-states)
