import { writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"

const root = fileURLToPath(new URL("../", import.meta.url))
const kitchens = ["autocomplete", "combobox", "command", "listbox"]
const source = await build({
  stdin: {
    contents: [
      ...kitchens.map(
        (name) =>
          `import * as ${name} from "./vendor/ui/apps/playground/src/fixtures/${name}-kitchen-sink/variants.ts"`,
      ),
      `export default { ${kitchens.join(", ")} }`,
    ].join("\n"),
    resolveDir: root,
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
})
const encoded = Buffer.from(source.outputFiles[0].contents).toString("base64")
const { default: definitions } = await import(`data:text/javascript;base64,${encoded}`)
const fixture = Object.fromEntries(
  Object.entries(definitions).map(([name, entry]) => {
    const unique = new Map()
    const collections = []
    const variants = entry.variants.map((variant) => {
      const items = (entry.listOf ?? entry.variantData)(variant)
      const json = JSON.stringify(items)
      if (!unique.has(json)) {
        unique.set(json, collections.length)
        collections.push(items)
      }
      return {
        ...variant,
        collection: unique.get(json),
        initialValue: entry.defaultValueOf?.(variant),
        pages: entry.pagesOf?.(items),
        recentItems: variant.recent ? entry.recentCountries : undefined,
      }
    })
    return [name, { variants, collections }]
  }),
)
await writeFile(
  new URL("../test/dummy/config/fixtures/list-kitchens.json", import.meta.url),
  JSON.stringify(fixture) + "\n",
)
