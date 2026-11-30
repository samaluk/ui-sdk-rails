import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../", import.meta.url))
const core = resolve(root, "vendor/ui/packages/core")
const build = resolve(root, ".build/core-types")
const workspace = resolve(root, "packages/stimulus")
const require = createRequire(import.meta.url)
const { exports: entries } = JSON.parse(readFileSync(resolve(core, "package.json"), "utf8"))

execFileSync(
  process.execPath,
  [
    require.resolve("typescript/bin/tsc"),
    "-p",
    resolve(core, "tsconfig.json"),
    "--declaration",
    "--emitDeclarationOnly",
    "--noEmit",
    "false",
    "--rootDir",
    resolve(core, "src"),
    "--outDir",
    build,
  ],
  { cwd: root, stdio: "inherit" },
)

const paths = Object.fromEntries(
  Object.entries(entries)
    .filter(([, source]) => source.endsWith(".ts"))
    .map(([name, source]) => [
      "@ui-sdk/core" + name.slice(1),
      [relative(workspace, resolve(build, source.replace(/^\.\/src\//, "").replace(/\.ts$/, "")))],
    ]),
)

writeFileSync(
  resolve(workspace, "tsconfig.core-paths.json"),
  JSON.stringify({ compilerOptions: { paths } }, null, 2) + "\n",
)
