import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

test("core types reuse complete output and recover from changed inputs and failed builds", (t) => {
  mkdirSync(".build", { recursive: true })
  const root = mkdtempSync(".build/test-core-")
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const core = join(root, "vendor/ui/packages/core")
  const script = join(root, "scripts/core-types.mjs")
  const source = join(core, "src/index.ts")
  const output = join(root, ".build/core-types/index.d.ts")
  const base = join(root, "vendor/ui/tsconfig.base.json")
  const build = () => execFileSync(process.execPath, [script], { stdio: "pipe" })
  for (const dir of ["scripts", "packages/stimulus", "vendor/ui/packages/core/src"]) {
    mkdirSync(join(root, dir), { recursive: true })
  }
  copyFileSync("scripts/core-types.mjs", script)
  copyFileSync("package-lock.json", join(root, "package-lock.json"))
  writeFileSync(join(core, "package.json"), JSON.stringify({ exports: { ".": "./src/index.ts" } }))
  writeFileSync(
    join(core, "tsconfig.json"),
    JSON.stringify({ extends: "../../tsconfig.base.json", include: ["src"] }),
  )
  writeFileSync(
    base,
    JSON.stringify({ compilerOptions: { types: [], lib: ["es5"], skipLibCheck: true } }),
  )
  writeFileSync(source, "export const value = 1")
  build()
  assert.match(readFileSync(output, "utf8"), /value = 1/)
  const modified = statSync(output).mtimeMs
  build()
  assert.equal(statSync(output).mtimeMs, modified)

  writeFileSync(source, "export const value = 2")
  build()
  assert.match(readFileSync(output, "utf8"), /value = 2/)
  writeFileSync(join(root, ".build/core-types/obsolete.d.ts"), "export {}")
  rmSync(output)
  build()
  assert.match(readFileSync(output, "utf8"), /value = 2/)

  assert.throws(() => statSync(join(root, ".build/core-types/obsolete.d.ts")), { code: "ENOENT" })
  writeFileSync(base, JSON.stringify({ compilerOptions: { invalidOption: true } }))
  assert.throws(build, (error) => error.stdout.toString().includes("invalidOption"))
  assert.match(readFileSync(output, "utf8"), /value = 2/)
})
