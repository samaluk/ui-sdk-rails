import { readFileSync, readdirSync } from "node:fs"
import { resolve } from "node:path"

function run(args) {
  if (args.length !== 1)
    throw new Error("Usage: node scripts/check-docs-upstream.mjs <upstream-checkout>")

  const metadataPath = resolve(args[0], "apps/docs/content/docs/core/behaviors/meta.json")
  const metadata = JSON.parse(readFileSync(metadataPath, "utf8"))
  if (
    !Array.isArray(metadata?.pages) ||
    !metadata.pages.every((page) => typeof page === "string")
  ) {
    throw new Error(`Expected a pages array of strings in ${metadataPath}`)
  }

  const upstream = new Set(
    metadata.pages.filter((page) => page !== "index" && !/^---.*---$/.test(page)),
  )
  const referenceDirectory = new URL("../docs/core/behaviors/", import.meta.url)
  const rails = new Set(
    readdirSync(referenceDirectory)
      .filter((file) => file !== "README.md" && file.endsWith(".md"))
      .map((file) => file.slice(0, -3)),
  )
  const missing = [...upstream].filter((slug) => !rails.has(slug))
  const railsOnly = [...rails].filter((slug) => !upstream.has(slug))

  if (missing.length || railsOnly.length) {
    if (missing.length) console.error(`Missing from Rails docs: ${missing.join(", ")}`)
    if (railsOnly.length) console.error(`Rails-only behavior pages: ${railsOnly.join(", ")}`)
    process.exitCode = 1
    return
  }

  console.log(`Rails and upstream document the same ${upstream.size} behavior slugs.`)
}

try {
  run(process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
