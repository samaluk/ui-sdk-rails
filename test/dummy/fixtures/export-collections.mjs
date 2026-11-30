import { execFileSync } from "node:child_process"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"

const fixtureRoot = fileURLToPath(new URL("./", import.meta.url))
const repoRoot = fileURLToPath(new URL("../../..", import.meta.url))
const upstream = join(repoRoot, "vendor/ui")
const coreTests = join(upstream, "tests")
const temp = await mkdtemp(join(tmpdir(), "rails-collection-fixtures-"))
const bundles = {
  ...Object.fromEntries(
    ["carousel", "pagination", "scroll-area", "resizable", "timeline", "waterfall"].map((name) => [
      `${name}-variants`,
      {
        importName: "variants",
        value: "variants",
        source: join(upstream, "apps/playground/src/fixtures", `${name}-kitchen-sink/variants.ts`),
      },
    ]),
  ),
  "waterfall-items": {
    importName: "waterfallFixture",
    value: "waterfallFixture.items",
    source: join(coreTests, "fixtures/waterfall.ts"),
  },
}

try {
  for (const [name, { importName, value, source }] of Object.entries(bundles)) {
    const outfile = join(temp, `${name}.cjs`)
    await build({
      stdin: {
        contents: `import { ${importName} } from ${JSON.stringify(source)}
          console.log(JSON.stringify(${value}, null, 2))`,
        loader: "ts",
        resolveDir: repoRoot,
      },
      alias: { tests: coreTests },
      bundle: true,
      outfile,
      platform: "node",
    })
    await writeFile(join(fixtureRoot, `${name}.json`), execFileSync(process.execPath, [outfile]))
  }
} finally {
  await rm(temp, { recursive: true, force: true })
}
