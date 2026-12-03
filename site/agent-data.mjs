import { mkdir, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"

const intro = `# UI SDK Rails

> Accessible UI primitives for Rails, ViewComponent, Stimulus, and Turbo, built on Vercel UI SDK's TypeScript core.`

const workflow =
  "Match the gem and JavaScript adapter revisions. Rails renders initial HTML and form values, Stimulus binds interaction, and Turbo updates the page. Read the reference for the component you need, then check initial markup and keyboard behavior in the application."

const starterPaths = ["docs/installation.md", "docs/getting-started.md", "docs/usage.md"]
const normalize = (markdown) => `${markdown.trim()}\n`
const document = (...blocks) => normalize(blocks.filter(Boolean).join("\n\n"))
const sectionSlug = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

export async function writeAgentDocs({ outDir, siteUrl, pages }) {
  const base = new URL(`${siteUrl.replace(/\/$/, "")}/`)
  const url = (path) => new URL(path, base).href
  const groups = new Map()
  const files = new Map()

  function add(path, markdown) {
    if (files.has(path)) throw new Error(`Duplicate agent documentation route: ${path}`)
    files.set(path, markdown)
  }

  for (const { markdownPath, section, subgroup, title, description, markdown } of pages) {
    if (!/^docs\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.md$/.test(markdownPath)) {
      throw new Error(`Invalid Markdown route: ${markdownPath}`)
    }
    add(markdownPath, normalize(markdown))
    if (!groups.has(section)) groups.set(section, [])
    const line = `- [${title}](${url(markdownPath)})${description ? ` — ${description}` : ""}`
    groups.get(section).push({ markdownPath, subgroup, line })
  }

  const sections = []
  for (const [section, pages] of groups) {
    const path = `docs/${sectionSlug(section)}/llms.txt`
    const sectionIndex = `- [${section} Markdown index](${url(path)})`
    add(
      path,
      document(
        `# ${section} · UI SDK Rails`,
        `Return to the [Rails Markdown index](${url("docs/llms.txt")}) for setup and other sections.`,
        sectionEntries(pages),
      ),
    )

    const startingPoints = pages
      .filter(({ markdownPath }) => markdownPath.split("/").length === 2)
      .map(({ line }) => line)
    sections.push(`## ${section}\n\n${[sectionIndex, ...startingPoints].join("\n")}`)
  }

  const more = `## More context

- [All guides in one file](${url("llms-full.txt")}) for clients that need a single document
- [Agent skill](https://github.com/samaluk/ui-sdk-rails/tree/main/.agents/skills/ui-sdk-rails) for installation, composition, extension, and verification
- [Upstream UI SDK](https://ui-sdk.dev/docs/core) for TypeScript behavior concepts`

  add(
    "llms.txt",
    document(
      intro,
      `Start with the [Rails adapter context](${url("docs/llms.txt")}) or choose a section below.`,
      ...sections,
      more,
    ),
  )

  add(
    "docs/llms.txt",
    document(
      intro,
      workflow,
      "Use the revision checked into the application for detailed API questions.",
      ...sections,
      ...starterPaths
        .filter((path) => files.has(path))
        .map((path) => lowerHeadings(files.get(path))),
      more,
    ),
  )
  add(
    "llms-full.txt",
    document(intro, workflow, pages.map(({ markdown }) => markdown.trim()).join("\n\n---\n\n")),
  )

  await Promise.all(
    Array.from(files, async ([relativePath, markdown]) => {
      const path = join(outDir, relativePath)
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, markdown, "utf8")
    }),
  )
}

function sectionEntries(pages) {
  const groups = new Map()
  for (const { subgroup, line } of pages) {
    if (!groups.has(subgroup)) groups.set(subgroup, [])
    groups.get(subgroup).push(line)
  }
  return Array.from(groups, ([heading, entries]) =>
    heading ? `## ${heading}\n\n${entries.join("\n")}` : entries.join("\n"),
  ).join("\n\n")
}

function lowerHeadings(markdown) {
  return markdown
    .split(/(^```[^\n]*\n[\s\S]*?^```$)/gm)
    .map((fragment, index) => (index % 2 ? fragment : fragment.replace(/^(#{1,5}) /gm, "$1# ")))
    .join("")
    .trim()
}
