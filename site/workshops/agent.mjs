const source = "test/dummy/app/javascript/docs-examples/workshops/agent"

export default [
  {
    id: "workshop-agent",
    title: "An assistant edits a draft",
    summary: "Read the draft, apply a permitted suggestion, and see the policy reject clearing it.",
    height: 175,
    behaviors: [],
    companions: [`${source}/index.ts`, `${source}/agent.css`],
  },
]
