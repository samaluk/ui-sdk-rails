import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { createRequire } from "node:module"
import { relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../", import.meta.url))
const core = resolve(root, "vendor/ui/packages/core")
const build = resolve(root, ".build/core-types")
const workspace = resolve(root, "packages/stimulus")
const require = createRequire(import.meta.url)
const { exports: entries } = JSON.parse(readFileSync(resolve(core, "package.json"), "utf8"))

function digest(files, base = root) {
  const hash = createHash("sha256")
  for (const file of files) {
    const bytes = readFileSync(file)
    hash.update(JSON.stringify([relative(base, file), bytes.length]))
    hash.update(bytes)
  }
  return hash.digest("hex")
}

function filesIn(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => resolve(entry.parentPath, entry.name))
    .sort()
}

const stamp = resolve(root, ".build/core-types.sha256")
const inputs = digest([
  fileURLToPath(import.meta.url),
  require.resolve("typescript/package.json"),
  resolve(root, "package-lock.json"),
  resolve(core, "../../tsconfig.base.json"),
  resolve(core, "tsconfig.json"),
  resolve(core, "package.json"),
  ...filesIn(resolve(core, "src")),
])

if (
  !existsSync(stamp) ||
  !existsSync(build) ||
  readFileSync(stamp, "utf8") !== inputs + digest(filesIn(build), build)
) {
  mkdirSync(resolve(root, ".build"), { recursive: true })
  const staging = mkdtempSync(build + "-")
  try {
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
        staging,
      ],
      { cwd: root, stdio: "inherit" },
    )
    const outputs = digest(filesIn(staging), staging)
    rmSync(build, { recursive: true, force: true })
    renameSync(staging, build)
    writeFileSync(stamp, inputs + outputs)
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
}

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
