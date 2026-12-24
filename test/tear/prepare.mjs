import { execFileSync } from "node:child_process"
import { mkdir, rm, writeFile } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../../", import.meta.url))
const output = resolve(root, process.env.TEAR_SITE_DIR ?? ".build/tear/site")

await rm(output, { force: true, recursive: true })
await mkdir(join(output, "assets"), { recursive: true })

execFileSync(process.execPath, ["scripts/build.mjs", "--playground"], {
  cwd: root,
  env: { ...process.env, PLAYGROUND_ASSET_DIR: join(output, "assets") },
  stdio: "inherit",
})

const rendered = JSON.parse(
  execFileSync("bundle", ["exec", "ruby", "test/tear/export_site.rb"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 4 * 1024 * 1024,
  }),
)

await Promise.all(
  Object.entries(rendered).map(async ([relativePath, html]) => {
    const target = join(output, relativePath)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, html)
  }),
)
