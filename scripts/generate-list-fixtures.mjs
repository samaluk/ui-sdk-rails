import { writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"

const names = ["autocomplete", "combobox", "command", "listbox"]
const root = fileURLToPath(new URL("../", import.meta.url))
const imports = names.map(
  (name) => `import { ${name}Fixture } from "./vendor/ui/tests/fixtures/${name}.ts"`,
)
const data = names.map((name) => `${name}: ${name}Fixture`).join(", ")
const result = await build({
  stdin: {
    contents: [...imports, `export default { ${data} }`].join("\n"),
    resolveDir: root,
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
})
const source = Buffer.from(result.outputFiles[0].contents).toString("base64")
const { default: fixtures } = await import(`data:text/javascript;base64,${source}`)
await writeFile(
  new URL("../test/dummy/config/fixtures/lists.json", import.meta.url),
  JSON.stringify(fixtures, null, 2) + "\n",
)
