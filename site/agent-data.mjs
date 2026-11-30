import { mkdir, writeFile } from "node:fs/promises"
import { dirname, join, posix } from "node:path"

const intro = `# UI SDK Rails

> Accessible UI primitives for Rails, ViewComponent, Stimulus, and Turbo, built on Vercel UI SDK's TypeScript core.

Rails renders named parts and initial state. A shared Stimulus controller binds the behavior. Read Installation for setup, Using primitives for forms and Turbo, and only the component guides your task needs.`

function normalizeMarkdown(markdown) {
  return `${markdown.trim()}\n`
}

export async function writeAgentDocs({ outDir, siteUrl, pages }) {
  const base = new URL(`${siteUrl.replace(/\/$/, "")}/`)
  const groups = new Map()
  const seen = new Set()

  for (const page of pages) {
    const { markdownPath, section, title, description } = page
    if (
      !markdownPath.startsWith("docs/") ||
      !markdownPath.endsWith(".md") ||
      posix.normalize(markdownPath) !== markdownPath ||
      seen.has(markdownPath)
    ) {
      throw new Error(`Invalid or duplicate Markdown route: ${markdownPath}`)
    }
    seen.add(markdownPath)
    if (!groups.has(section)) groups.set(section, [])
    const url = new URL(markdownPath, base).href
    groups.get(section).push(`- [${title}](${url})${description ? ` — ${description}` : ""}`)
  }

  const sections = Array.from(groups, ([label, entries]) => [`## ${label}`, ...entries].join("\n"))
  const more = `## More context
- [All guides in one file](${new URL("llms-full.txt", base)}): Use when a client needs one document.
- [Agent skill](https://github.com/samaluk/ui-sdk-rails/tree/main/.agents/skills/ui-sdk-rails): Installation, composition, extension and verification workflows.
- [Upstream UI SDK](https://ui-sdk.dev/docs/core): TypeScript behavior concepts for custom primitives.`
  const index = normalizeMarkdown([intro, ...sections, more].join("\n\n"))
  const full = normalizeMarkdown(
    [intro, ...pages.map(({ markdown }) => markdown.trim())].join("\n\n---\n\n"),
  )
  const files = [
    ["llms.txt", index],
    ["llms-full.txt", full],
    ...pages.map(({ markdownPath, markdown }) => [markdownPath, normalizeMarkdown(markdown)]),
  ]

  await Promise.all(
    files.map(async ([relativePath, markdown]) => {
      const path = join(outDir, relativePath)
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, markdown, "utf8")
    }),
  )
}
