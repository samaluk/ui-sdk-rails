import { execFileSync } from "node:child_process"
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { dirname, join, posix, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { writeAgentDocs } from "./agent-data.mjs"
import { pages, sections } from "./content.mjs"
import { examples as componentExamples } from "./examples.mjs"
import { workshops } from "./workshop-examples.mjs"
import { createPages, escape, renderMarkdown } from "./page.mjs"

const root = fileURLToPath(new URL("../", import.meta.url))
const siteUrl = new URL(process.env.SITE_URL ?? "https://samaluk.github.io/ui-sdk-rails/")
if (!siteUrl.pathname.endsWith("/")) siteUrl.pathname += "/"
const base = siteUrl.pathname
const output = resolve(root, process.env.SITE_OUT_DIR ?? ".build/site")
const examples = [...componentExamples, ...workshops]
const examplesById = new Map(examples.map((entry) => [entry.id, entry]))
const routes = new Map(pages.map(({ file, slug }) => [file, slug]))
if (
  new Set(pages.map(({ slug }) => slug)).size !== pages.length ||
  routes.size !== pages.length ||
  examplesById.size !== examples.length
) {
  throw new Error("Documentation routes, source paths and example IDs must be unique")
}
const repository = "https://github.com/samaluk/ui-sdk-rails"
const site = createPages(siteUrl, sections, examples)

function linkFor(file, target, raw = false) {
  const hosted = "https://samaluk.github.io/ui-sdk-rails/"
  if (target.startsWith(hosted)) {
    const path = target.slice(hosted.length)
    return raw ? new URL(path, siteUrl).href : `${base}${path}`
  }
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(target)) return target
  if (target.startsWith("#")) {
    return raw ? new URL(`docs/${routes.get(file)}/${target}`, siteUrl).href : target
  }
  const [pathname, fragment = ""] = target.split("#")
  const resolved = posix.normalize(posix.join(posix.dirname(file), pathname))
  const slug = routes.get(resolved)
  if (slug) {
    if (!raw) return `${base}docs/${slug}/${fragment ? `#${fragment}` : ""}`
    const path = fragment ? `docs/${slug}/#${fragment}` : `docs/${slug}.md`
    return new URL(path, siteUrl).href
  }
  if (resolved === "README.md") return raw ? siteUrl.href : base
  const directory = !posix.extname(resolved) && !["LICENSE", "NOTICE"].includes(resolved)
  return `${repository}/${directory ? "tree" : "blob"}/main/${resolved}${fragment ? `#${fragment}` : ""}`
}

function agentMarkdown(source, file) {
  return source
    .split(/(^```[^\n]*\n[\s\S]*?^```$)/gm)
    .map((part, index) =>
      index % 2
        ? part
        : part.replace(/\]\(([^\s)]+)\)/g, (_, target) => `](${linkFor(file, target, true)})`),
    )
    .join("")
}

async function save(path, contents) {
  const target = join(output, path)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, contents)
}

async function copy(source, path) {
  const target = join(output, path)
  await mkdir(dirname(target), { recursive: true })
  await copyFile(source, target)
}

async function exportExamples() {
  const temporary = await mkdtemp(join(root, ".build/site-assets-"))
  try {
    execFileSync(process.execPath, ["scripts/build.mjs", "--docs-examples"], {
      cwd: root,
      env: { ...process.env, PLAYGROUND_ASSET_DIR: temporary },
      stdio: "inherit",
    })
    const rendered = JSON.parse(
      execFileSync(
        "bundle",
        ["exec", "ruby", "site/export_examples.rb", ...examples.map(({ id }) => id)],
        {
          cwd: root,
          encoding: "utf8",
          maxBuffer: 4 * 1024 * 1024,
        },
      ),
    )
    const files = await readdir(temporary, { recursive: true, withFileTypes: true })
    await Promise.all([
      ...examples.map(({ id }) =>
        save(
          `examples/${id}/index.html`,
          rendered[id]
            .replace(/\b(src|href)="\/(?!\/)/g, `$1="${base}`)
            .replace(/(&quot;src&quot;:&quot;)\/(?!\/)/g, `$1${base}`),
        ),
      ),
      ...files
        .filter((file) => file.isFile())
        .map((file) => {
          const source = join(file.parentPath, file.name)
          return copy(source, `assets/${source.slice(temporary.length + 1)}`)
        }),
      ...["docs-examples.css", "avatars/ada.png", "fixtures/cropper-squares.svg"].map((asset) =>
        copy(resolve(root, "test/dummy/public", asset), asset),
      ),
    ])
  } finally {
    await rm(temporary, { force: true, recursive: true })
  }
}

await mkdir(resolve(root, ".build"), { recursive: true })
const agentPages = []
const index = []
for (const { title: section, pages: entries } of sections) {
  for (const entry of entries) {
    const { slug, title, description, file } = entry
    const source = entry.source ?? (await readFile(resolve(root, file), "utf8"))
    const body = source.replace(/^(# [^\n]+\n\n)([^\n]+)\n/, (match, heading, intro) =>
      intro.replaceAll("`", "") === description ? heading : match,
    )
    const document = renderMarkdown(body, (link) => linkFor(file, link))
    await save(`docs/${slug}/index.html`, site.documentation(entry, section, document))
    const samples = (entry.examples ?? []).map((id) => {
      const example = examplesById.get(id)
      if (!example) throw new Error(`Unknown example ${id} in ${file}`)
      const url = new URL(`examples/${id}/`, siteUrl).href
      return [
        `## Example source · ${example.title}`,
        `[Open the live example](${url})`,
        ...example.sources.map(
          ({ path, code, language }) => `### ${path}\n\n\`\`\`${language}\n${code}\n\`\`\``,
        ),
      ].join("\n\n")
    })
    agentPages.push({
      title,
      description,
      section,
      subgroup: entry.subgroup,
      markdownPath: `docs/${slug}.md`,
      markdown: [agentMarkdown(source, file), ...samples].join("\n\n"),
    })
    const headings = document.headings.map(({ title }) => title).join(" ")
    index.push({
      title,
      description,
      href: `${base}docs/${slug}/`,
      search: `${title} ${slug} ${description} ${headings} ${entry.subgroup ?? ""}`.toLowerCase(),
    })
  }
}

const previews = examples.map(({ id, title, summary }) => ({
  title: `${title} example`,
  description: summary,
  href: `${base}examples/#example-${id}`,
  search: `${title} ${summary} live example`.toLowerCase(),
}))
const destinations = ["", "docs/", "examples/", ...pages.map(({ slug }) => `docs/${slug}/`)]

await Promise.all([
  exportExamples(),
  writeAgentDocs({ outDir: output, siteUrl: siteUrl.href, pages: agentPages }),
  save("index.html", site.home()),
  save("examples/index.html", site.gallery()),
  save("404.html", site.notFound()),
  save("docs/index.html", site.overview()),
  save("search.json", JSON.stringify([...index, ...previews])),
  save(".nojekyll", ""),
  copy(resolve(root, "LICENSE"), "licenses/LICENSE.txt"),
  copy(resolve(root, "NOTICE"), "licenses/NOTICE.txt"),
  save("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${new URL("sitemap.xml", siteUrl).href}\n`),
  save(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${destinations.map((path) => `<url><loc>${escape(new URL(path, siteUrl).href)}</loc></url>`).join("")}</urlset>\n`,
  ),
  ...["site.css", "site.js", "setup-prompt.js", "icon.png"].map((file) =>
    copy(resolve(root, "site", file), `site-assets/${file}`),
  ),
  copy(
    resolve(root, "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"),
    "site-assets/geist.woff2",
  ),
  copy(
    resolve(root, "node_modules/@fontsource-variable/geist/LICENSE"),
    "site-assets/geist-LICENSE.txt",
  ),
])

console.log(
  `Built ${pages.length} documentation pages and ${examples.length} live Rails examples at ${output}`,
)
