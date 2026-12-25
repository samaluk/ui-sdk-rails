import { expect, test } from "@playwright/test"
import MarkdownIt from "markdown-it"

const markdown = new MarkdownIt()

test("published pages link to valid local resources and HTML fragments", async ({
  page,
  request,
  baseURL,
}) => {
  test.setTimeout(60_000)
  const local = new URL(baseURL!)
  const published = new URL(process.env.SITE_URL ?? "https://samaluk.github.io/ui-sdk-rails/")
  const sitemapResponse = await request.get("sitemap.xml")
  expect(sitemapResponse.ok()).toBeTruthy()
  const queue = await page.evaluate(
    (xml) => {
      const sitemap = new DOMParser().parseFromString(xml, "text/xml")
      const error = sitemap.querySelector("parsererror")
      if (error) throw new Error(error.textContent ?? "Invalid sitemap")
      return Array.from(sitemap.querySelectorAll("loc"), (loc) => loc.textContent!)
    },
    await sitemapResponse.text(),
  )
  queue.push(new URL("llms.txt", local).href, new URL("llms-full.txt", local).href)

  const targets = new Map<string, Set<string>>()
  const documents = new Map<string, Set<string>>()
  const failures: string[] = []
  function add(raw: string, source: URL) {
    const url = new URL(raw, source)
    if (url.origin !== published.origin && url.origin !== local.origin) return
    const path = url.pathname
    if (!path.startsWith(local.pathname)) {
      failures.push(`${source.pathname} points outside the site to ${path}`)
      return
    }
    if (!targets.has(path)) {
      targets.set(path, new Set())
      queue.push(new URL(path, local).href)
    }
    if (url.hash && path.endsWith("/"))
      targets.get(path)!.add(decodeURIComponent(url.hash.slice(1)))
  }

  const seeds = queue.splice(0)
  seeds.forEach((url) => add(url, local))
  for (const entry of queue) {
    const url = new URL(entry)
    const response = await request.get(url.href)
    if (!response.ok()) {
      failures.push(`${url.pathname} returned ${response.status()}`)
      continue
    }
    const type = response.headers()["content-type"] ?? ""
    if (!type.startsWith("text/html") && !/\.(?:md|txt)$/.test(url.pathname)) continue
    const body = await response.text()
    const isHTML = type.startsWith("text/html")
    const { ids, links } = await page.evaluate(
      (html) => {
        const template = document.createElement("template")
        template.innerHTML = html
        const fragment = template.content
        return {
          ids: Array.from(fragment.querySelectorAll("[id]"), (node) => node.id),
          links: Array.from(
            fragment.querySelectorAll("a[href], link[href], iframe[src], img[src], script[src]"),
            (element) => element.getAttribute("href") ?? element.getAttribute("src"),
          ),
        }
      },
      isHTML ? body : markdown.render(body),
    )
    if (isHTML) documents.set(url.pathname, new Set(ids))
    for (const link of links) {
      if (link) add(link, url)
    }
  }
  for (const [path, fragments] of targets) {
    for (const fragment of fragments) {
      if (!documents.get(path)?.has(fragment)) failures.push(`${path}#${fragment} has no target`)
    }
  }
  expect(failures).toEqual([])
})
