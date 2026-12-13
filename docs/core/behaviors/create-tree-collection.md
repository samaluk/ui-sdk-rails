# createTreeCollection

Query a tree's hierarchy, sibling positions and visible rows from stable node keys.

Use the Tree component for a Rails file browser. Reach for its collection helpers when a custom renderer also needs to open ancestors of a selected file, process a batch action, or render a flat window of visible rows. [Tree component guide](../../primitives/collections.md#tree)

## Build from Rails data

Give each node a stable, unique value across the tree. Omit `children` for leaves and pass an empty array for a folder whose children will load when it expands.

```ts
import {
  createTreeCollection, treeDataNodes, visibleTreeRows,
  type TreeItemData,
} from "@samaluk/ui-sdk-rails-stimulus/core"

const items: TreeItemData[] = [
  { value: "reports", label: "Reports", children: [
    { value: "report-17", label: "March revenue", href: "/reports/17" },
  ] },
  { value: "inbox", label: "Inbox", children: [] },
]
const tree = createTreeCollection(treeDataNodes(items))
const expanded = tree.ancestors("report-17")
const rows = visibleTreeRows(items, expanded)
const position = tree.position("report-17")
```

`tree.position(key)` returns a one-based index and sibling count. For a custom flat projection these map to `aria-posinset` and `aria-setsize`, with `tree.level(key)` supplying `aria-level`. `tree.children(null)` reads the roots. `tree.visible(expanded)` reads visible keys in tree order, and `visibleTreeRows` includes the records and their flat indexes. For file paths, `treeFromPaths` builds the nested records.

Rebuild the collection when a Turbo update or a lazy fetch changes the input data. Keep expanded, focused and selected keys in their respective state fields. If a selected row survives replacement, matching Rails and browser keys let the component preserve its identity. [Upstream behavior reference](https://ui-sdk.dev/docs/core/behaviors/create-tree-collection)
