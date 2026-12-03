import MarkdownIt from "markdown-it"
import { renderSetupPrompt } from "./setup-prompt.mjs"
import hljs from "highlight.js/lib/common"
import erb from "highlight.js/lib/languages/erb"

hljs.registerLanguage("erb", erb)

const repository = "https://github.com/samaluk/ui-sdk-rails"
const labels = {
  bash: "Shell",
  erb: "ERB",
  html: "HTML",
  css: "CSS",
  sh: "Shell",
  js: "JavaScript",
  ruby: "Ruby",
  ts: "TypeScript",
}
const markdown = new MarkdownIt({ linkify: true })
const defaultLink = markdown.renderer.rules.link_open

export const escape = (value) => markdown.utils.escapeHtml(String(value))

function codeBlock(
  source,
  language,
  caption = labels[language] ?? (language || "Code"),
  sourcePath,
) {
  const code = hljs.getLanguage(language)
    ? hljs.highlight(source, { language, ignoreIllegals: true }).value
    : escape(source)
  return `<figure class="code-frame"><figcaption><span>${sourcePath ? `<a href="${repository}/blob/main/${escape(sourcePath)}" title="${escape(sourcePath)}">${escape(caption)}</a>` : escape(caption)}</span><button type="button" class="copy" data-copy>Copy</button></figcaption><pre tabindex="0" role="region" aria-label="${escape(caption)} code"><code>${code}</code></pre></figure>`
}

markdown.renderer.rules.fence = (tokens, index) => {
  const { content, info } = tokens[index]
  return codeBlock(content.trimEnd(), info.trim().split(/\s+/)[0])
}

markdown.renderer.rules.link_open = (tokens, index, options, environment, renderer) => {
  const token = tokens[index]
  token.attrSet("href", environment.mapLink(token.attrGet("href")))
  return defaultLink
    ? defaultLink(tokens, index, options, environment, renderer)
    : renderer.renderToken(tokens, index, options)
}

markdown.renderer.rules.table_open = (tokens, index) => {
  const columns = []
  for (const token of tokens.slice(index + 1)) {
    if (token.type === "thead_close" || token.type === "table_close") break
    if (token.type === "inline") columns.push(token.content)
  }
  const label = columns.length ? `Table: ${columns.join(", ")}` : "Reference table"
  return `<div class="table-scroll" role="region" aria-label="${escape(label)}" tabindex="0"><table>\n`
}

markdown.renderer.rules.table_close = () => "</table></div>\n"

function idForHeading(value, used) {
  const base =
    value
      .toLowerCase()
      .replace(/[^\p{L}\p{N} _-]/gu, "")
      .replace(/\s+/g, "-") || "section"
  let id = base
  let count = 1
  while (used.has(id)) id = `${base}-${count++}`
  used.add(id)
  return id
}

export function renderMarkdown(source, mapLink) {
  const environment = { mapLink }
  const tokens = markdown.parse(source.replace(/^# [^\n]+\n+/, ""), environment)
  const headings = []
  const blocks = [{ id: undefined, start: 0 }]
  const used = new Set()
  for (const [index, token] of tokens.entries()) {
    if (token.type !== "heading_open") continue
    const inline = tokens[index + 1]
    const title = inline.children.map(({ content }) => content).join("")
    const id = idForHeading(title, used)
    token.attrSet("id", id)
    headings.push({ title, id, level: Number(token.tag[1]) })
    if (token.tag === "h2" && token.level === 0) blocks.push({ id, start: index })
  }
  const fragments = blocks.map(({ id, start }, index) => ({
    id,
    html: markdown.renderer.render(
      tokens.slice(start, blocks[index + 1]?.start),
      markdown.options,
      environment,
    ),
  }))
  return { fragments, headings }
}

export function createPages(siteUrl, sections, examples) {
  const base = new URL(siteUrl).pathname
  const href = (path = "") => `${base}${path}`
  const doc = (slug) => href(`docs/${slug}/`)
  const firstDoc = sections[0].pages[0].slug
  const pages = sections.flatMap(({ pages: entries }) => entries)
  const byId = new Map(examples.map((example) => [example.id, example]))
  const families = sections.find(({ title }) => title === "Component families").pages
  const entryBySlug = new Map(pages.map((entry) => [entry.slug, entry]))
  const navLink = ({ slug, title }, current) =>
    `<li><a href="${doc(slug)}"${current === slug ? ' aria-current="page"' : ""}>${escape(title)}</a></li>`
  function docsSidebar(current) {
    return sections
      .map(({ title, pages: entries }) => {
        const groups = Map.groupBy(entries, (entry) => entry.subgroup ?? "")
        const expanded =
          title === "Getting started" || entries.some((entry) => entry.slug === current)
        const children = Array.from(groups, ([group, items]) => {
          const links = `<ul>${items.map((entry) => navLink(entry, current)).join("")}</ul>`
          if (!group) return links
          return `<details class="nav-group"${items.some(({ slug }) => slug === current) ? " open" : ""}><summary>${escape(group)}</summary>${links}</details>`
        }).join("")
        return `<details class="nav-section"${expanded ? " open" : ""}><summary>${escape(title)}</summary>${children}</details>`
      })
      .join("")
  }

  const brand = `<a href="${href()}" class="brand" aria-label="UI SDK Rails home"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><span>UI SDK <strong>Rails</strong></span></a>`
  const external = '<span aria-hidden="true">↗</span>'

  function layout({ title, description, path, active, content, bodyClass = "" }) {
    const canonical = new URL(path, siteUrl).href
    const nav = [
      ["Docs", href("docs/"), "docs"],
      ["Examples", href("examples/"), "examples"],
      ["Agents", doc("agents"), "agents"],
    ]
      .map(
        ([label, url, key]) =>
          `<a href="${url}"${active === key ? ' aria-current="true"' : ""}>${label}</a>`,
      )
      .join("")
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(description)}">
  <meta name="theme-color" content="#faf9f6">
  <link rel="canonical" href="${escape(canonical)}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(canonical)}">
  <link rel="icon" type="image/png" href="${href("site-assets/icon.png")}">
  <link rel="alternate" type="text/plain" href="${href("llms.txt")}" title="Documentation index for agents">
  <link rel="stylesheet" href="${href("site-assets/site.css")}">
  <script type="module" src="${href("site-assets/site.js")}"></script>
  ${["docs/installation/", "docs/agents/"].includes(path) ? `<script type="module" src="${href("site-assets/setup-prompt.js")}"></script>` : ""}
  <title>${escape(title)}</title>
</head>
<body class="${bodyClass}" data-search-index="${href("search.json")}">
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="masthead"><div class="masthead-inner">${brand}<nav aria-label="Primary">${nav}</nav>
    <button type="button" class="search-trigger" aria-haspopup="dialog" data-search-open>Search <kbd>/</kbd></button>
    <a class="source-link" href="${repository}">GitHub ${external}</a></div></header>
  ${content}
  <footer class="footer"><div class="footer-inner">${brand}<p><a href="${href("licenses/LICENSE.txt")}">Apache 2.0</a> · Built on <a href="https://ui-sdk.dev/">Vercel UI SDK ${external}</a></p><nav aria-label="Footer"><a href="${href("licenses/NOTICE.txt")}">Attribution</a><a href="${href("llms.txt")}">llms.txt</a><a href="${repository}">Source ${external}</a></nav></div></footer>
  <dialog class="search-dialog" aria-labelledby="search-title" data-search>
    <form method="dialog" class="search-heading"><h2 id="search-title">Search Rails docs</h2><button type="submit" aria-label="Close search">Close</button></form>
    <label class="visually-hidden" for="docs-query">Search components and guides</label>
    <input id="docs-query" type="search" placeholder="Try ‘Turbo’ or ‘Combobox’" data-search-query autofocus>
    <p class="visually-hidden" role="status" data-search-status></p><ul data-search-results></ul>
  </dialog>
</body>
</html>`
  }

  function frame(example, { height = example.height, lazy = true } = {}) {
    return `<iframe class="preview-frame" src="${href(`examples/${example.id}/`)}" title="${escape(example.title)} live preview" height="${height}"${lazy ? ' loading="lazy"' : ""}></iframe>`
  }

  function exampleCard(example, namespace, currentSlug) {
    const id = `${namespace}-${example.id}`
    const reference = `components/${example.id}`
    const title =
      entryBySlug.has(reference) && currentSlug !== reference
        ? `<a class="example-reference" href="${doc(reference)}">${escape(example.title)}</a>`
        : escape(example.title)
    const source = example.sources
      .map(({ code, language, file, path }, index) => {
        const figure = codeBlock(code, language, file, path)
        if (example.sources.length === 1) return figure
        return `<details class="example-file"${index === 0 ? " open" : ""}><summary>${escape(file)}</summary>${figure}</details>`
      })
      .join("")
    return `<section class="example" id="example-${example.id}" aria-labelledby="${id}-heading">
      <div class="example-heading"><div><h3 class="example-title" id="${id}-heading">${title}</h3><p>${escape(example.summary)}</p></div><a href="${href(`examples/${example.id}/`)}" aria-label="Open ${escape(example.title)} example on its own">Open ${external}</a></div>
      <div class="example-workbench" data-example>
        <div class="example-toolbar" aria-label="${escape(example.title)} example view"><button type="button" data-show="preview" aria-controls="${id}-preview" aria-pressed="true">Preview</button><button type="button" data-show="source" aria-controls="${id}-source" aria-pressed="false">View code</button><button type="button" data-reset-example aria-label="Reset ${escape(example.title)} preview">Reset</button></div>
        <div id="${id}-preview" data-panel="preview">${frame(example)}</div>
        <div id="${id}-source" data-panel="source" hidden>${source}</div>
      </div>
    </section>`
  }

  function home() {
    const tabs = byId.get("tabs")
    return layout({
      title: "UI SDK Rails · Accessible UI, native to Rails",
      description:
        "Headless, accessible UI primitives for ViewComponent, Stimulus, and Turbo, powered by Vercel UI SDK.",
      path: "",
      bodyClass: "home-page",
      content: `<main id="main">
        <section class="hero shell"><div class="hero-copy">
          <p class="eyebrow"><span class="status-dot"></span> Vercel UI SDK for Ruby on Rails</p>
          <h1>Accessible UI,<br>native to Rails<span>.</span></h1>
          <p>Headless primitives for ViewComponent, Stimulus, and Turbo. Render the markup in Rails and let the UI SDK handle focus, selection, and keyboard interactions.</p>
          <div class="hero-actions"><a class="button primary" href="${doc(firstDoc)}">Read the docs <span aria-hidden="true">→</span></a><a class="button secondary" href="${href("examples/")}">Explore examples</a></div>
        </div><div class="hero-demo">
          <div class="hero-grid" aria-hidden="true"></div>
          <div class="stage"><div class="stage-top"><span class="stage-file"><i aria-hidden="true"></i> settings.html.erb</span><span class="live"><i aria-hidden="true"></i> Live preview</span></div>
            ${frame(tabs, { height: Math.min(tabs.height, 252), lazy: false })}
            <div class="stage-bottom"><span>Try the arrow keys after selecting a tab.</span><a href="${href("examples/#example-tabs")}">View code ${external}</a></div>
          </div>
        </div></section>
        <div class="shell stack" aria-label="Adapter layers"><span><b>ViewComponent</b> HTML</span><span aria-hidden="true">→</span><span><b>Stimulus</b> Lifecycle</span><span aria-hidden="true">→</span><span><b>UI SDK</b> Behavior</span></div>
        <section class="shell home-section" aria-labelledby="feel-heading"><div class="section-intro"><div><p class="eyebrow">Examples</p><h2 id="feel-heading">Start with a working component.</h2></div><a class="text-link" href="${href("examples/")}">Browse all examples <span aria-hidden="true">→</span></a></div>
          <div class="feature-examples">${["switch", "dialog"].map((id) => exampleCard(byId.get(id), "home")).join("")}</div>
        </section>
        <section class="shell home-reference" aria-labelledby="reference-heading"><h2 id="reference-heading">Explore the reference</h2>${learningLinks(["components", "guides", "core/behaviors"])}</section>
        <section class="shell agent-callout" aria-labelledby="agents-heading"><div><p class="eyebrow">For coding agents</p><h2 id="agents-heading">Start with the Rails skill.</h2><p>The skill points your agent to the installation guide, the component reference it needs, and the checks for keyboard, forms, and Turbo behavior.</p><a class="text-link" href="${doc("agents")}">Build with an agent <span aria-hidden="true">→</span></a></div>
          ${codeBlock("npx skills@latest add samaluk/ui-sdk-rails --skill ui-sdk-rails", "bash")}</section>
      </main>`,
    })
  }

  function gallery() {
    const groups = families
      .map(({ slug, title }) => ({
        slug,
        title,
        examples: examples.filter((example) => example.group === slug),
      }))
      .filter((group) => group.examples.length)
    groups.push({
      slug: "workshops",
      title: "Behavior workshops",
      examples: examples.filter((example) => example.group === "workshops"),
    })
    return layout({
      title: "Examples · UI SDK Rails",
      description: "Try working Rails UI SDK examples and copy their ViewComponent source.",
      path: "examples/",
      active: "examples",
      content: `<main id="main" class="shell gallery"><header class="gallery-heading"><p class="eyebrow">ViewComponent examples</p><h1>Examples</h1><p>Try each component with a pointer or keyboard and open its ERB source.</p></header>
        <nav class="example-jumps" aria-label="Example categories"><ul>${groups.map(({ slug, title }) => `<li><a href="#${slug}">${escape(title)}</a></li>`).join("")}</ul></nav>
        ${groups.map(({ slug, title, examples: entries }) => `<section class="example-group" id="${slug}" aria-labelledby="${slug}-heading"><div class="example-group-heading"><h2 id="${slug}-heading">${escape(title)}</h2><a href="${doc(slug === "workshops" ? "core/behaviors" : slug)}">Reference ${external}</a></div><div class="feature-examples">${entries.map((example) => exampleCard(example, "gallery")).join("")}</div></section>`).join("")}</main>`,
    })
  }

  function documentation(entry, sectionTitle, { fragments, headings }) {
    const { slug, title, description, file } = entry
    const shownHeadings = headings.filter(({ level }) => level === 2 || level === 3)
    const index = pages.indexOf(entry)
    const previous = pages[index - 1]
    const next = pages[index + 1]
    const jump = (item, kind) =>
      item ? `<a href="${doc(item.slug)}"><span>${kind}</span>${escape(item.title)}</a>` : ""
    const overviewExamples = (entry.examples ?? []).map((id) => {
      if (!byId.has(id)) throw new Error(`Unknown example ${id} on ${slug}`)
      return byId.get(id)
    })
    const componentExamples = examples.filter((example) => example.group === slug)
    for (const { id, section } of componentExamples) {
      if (section && !fragments.some((fragment) => fragment.id === section)) {
        throw new Error(`No heading ${section} for example ${id} in ${file}`)
      }
    }
    const prompt = ["installation", "agents"].includes(slug) ? renderSetupPrompt(siteUrl) : ""
    const jumps = componentExamples.length
      ? `<nav class="example-jumps" aria-label="Live examples"><ul>${componentExamples.map(({ id, title }) => `<li><a href="#example-${id}">${escape(title)}</a></li>`).join("")}</ul></nav>`
      : ""
    const article = fragments
      .map(
        ({ id, html }) =>
          `${html}${slug === "agents" && id === "set-up-a-rails-project" ? prompt : ""}${componentExamples
            .filter(({ section }) => section === id)
            .map((example) => exampleCard(example, "docs", slug))
            .join("")}`,
      )
      .join("")

    return layout({
      title: `${title} · UI SDK Rails`,
      description,
      path: `docs/${slug}/`,
      active: sectionTitle === "Agents" ? "agents" : "docs",
      content: `<div class="docs-layout shell">
        <aside class="docs-sidebar"><nav class="sticky" aria-label="Documentation"><a class="docs-home" href="${href("docs/")}">Documentation</a>${docsSidebar(slug)}</nav></aside>
        <details class="mobile-docs"><summary>Documentation menu</summary><nav aria-label="Documentation"><a class="docs-home" href="${href("docs/")}">Documentation</a>${docsSidebar(slug)}</nav></details>
        <main class="doc-main" id="main"><header class="doc-header"><p class="eyebrow">${escape(sectionTitle)}</p><h1>${escape(title)}</h1><p>${escape(description)}</p>
          <div class="doc-tools">${prompt ? '<a href="#setup-prompt">Setup prompt</a>' : ""}<a href="${href(`docs/${slug}.md`)}">Markdown</a><a href="${repository}/${entry.editFile ? "blob" : "edit"}/main/${entry.editFile ?? file}">${entry.editFile ? "View source" : "Edit on GitHub"} ${external}</a></div></header>
          ${jumps}${slug === "installation" ? prompt : ""}${overviewExamples.map((example) => exampleCard(example, "docs", slug)).join("")}<article class="prose${entry.directory ? " directory" : ""}">${article}</article>
          <nav class="doc-next" aria-label="Continue reading">${jump(previous, "Previous")}${jump(next, "Next")}</nav>
        </main>
        ${shownHeadings.length ? `<aside class="doc-outline"><nav class="sticky" aria-label="On this page"><h2>On this page</h2><ul>${overviewExamples.map(({ id, title }) => `<li><a href="#example-${id}">${escape(title)} example</a></li>`).join("")}${shownHeadings.map(({ title, id, level }) => `<li class="outline-${level}"><a href="#${id}">${escape(title)}</a></li>`).join("")}</ul></nav></aside>` : ""}
      </div>`,
    })
  }

  function learningLinks(slugs) {
    return `<ul class="learning-links">${slugs
      .map((slug) => {
        const { title, description } = entryBySlug.get(slug)
        return `<li><a href="${doc(slug)}"><strong>${escape(title)} <span aria-hidden="true">→</span></strong><span>${escape(description)}</span></a></li>`
      })
      .join("")}</ul>`
  }

  function overview() {
    return layout({
      title: "Documentation · UI SDK Rails",
      description:
        "Learn the Rails adapter, look up a ViewComponent, or compose core behaviors into a custom primitive.",
      path: "docs/",
      active: "docs",
      content: `<main id="main" class="shell docs-overview"><header class="gallery-heading"><h1>Documentation</h1><p>Build accessible Rails interfaces with ViewComponent, Stimulus, and the UI SDK behavior core.</p></header>
      ${learningLinks([firstDoc, "installation", "components", "guides", "core", "core/behaviors", "agents", "compatibility"])}
      </main>`,
    })
  }

  function notFound() {
    return layout({
      title: "Page not found · UI SDK Rails",
      description: "Find a guide or example in the UI SDK Rails documentation.",
      path: "404.html",
      content: `<main class="shell gallery" id="main"><h1>Page not found</h1><p><a class="text-link" href="${doc(firstDoc)}">Read the documentation <span aria-hidden="true">→</span></a></p></main>`,
    })
  }

  return { home, overview, gallery, documentation, notFound }
}
