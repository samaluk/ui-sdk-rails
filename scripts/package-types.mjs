import { cp, readFile, readdir, writeFile } from "node:fs/promises"
import { accessSync } from "node:fs"
import { dirname, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../", import.meta.url))
const dist = resolve(root, "packages/stimulus/dist")
const core = resolve(dist, "core-types")
const { exports: entries, imports } = JSON.parse(
  await readFile(resolve(root, "vendor/ui/packages/core/package.json"), "utf8"),
)

await cp(resolve(root, ".build/core-types"), core, { recursive: true })
const dts = (path) => path.replace(/^\.\/src\//, "").replace(/\.ts$/, "")
const search = /((?:\bfrom\s*|\bimport\s*\(\s*)["'])([^"']+)(["'])/g

function resolvedImport(file, specifier) {
  const from = dirname(file)
  let target
  if (specifier.startsWith("@ui-sdk/core")) {
    const key = "." + specifier.slice("@ui-sdk/core".length)
    const path =
      entries[key] ??
      (key.startsWith("./internal/") && entries["./internal/*"]?.replace("*", key.slice(11)))
    if (path) target = resolve(core, dts(path))
  } else if (specifier in imports && file.startsWith(core)) {
    target = resolve(core, dts(imports[specifier].default))
  } else if (specifier.startsWith(".")) {
    const path = resolve(from, specifier.replace(/\.js$/, ""))
    try {
      accessSync(path + ".d.ts")
      target = path
    } catch {
      target = resolve(path, "index")
    }
  }
  if (!target) return specifier

  const name = relative(from, target)
  return (name.startsWith(".") ? name : "./" + name) + ".js"
}

for (const name of await readdir(dist, { recursive: true })) {
  if (!name.endsWith(".d.ts")) continue
  const file = resolve(dist, name)
  const source = await readFile(file, "utf8")
  const output = source.replace(
    search,
    (_, prefix, specifier, suffix) => prefix + resolvedImport(file, specifier) + suffix,
  )
  if (source !== output) await writeFile(file, output)
}
