const source = "test/dummy/app/javascript/docs-examples/workshops/tree-feed"
const companions = [`${source}/index.ts`, `${source}/tree-feed.css`]

export default [
  {
    id: "workshop-tree-checks",
    title: "Choose reports to export",
    summary:
      "Select one report to make the folder mixed, then select the folder to check both reports.",
    height: 242,
    behaviors: ["create-tree-collection", "tree-checked-states"],
    companions,
  },
  {
    id: "workshop-message-feed",
    title: "Follow deployment messages",
    summary: "Add a message, scroll up to pause following, then jump to the latest entry.",
    height: 258,
    behaviors: ["create-stick-to-bottom"],
    companions,
  },
]
