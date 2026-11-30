import { cp, readFile, rm } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"
import { writeMenuFixtureData } from "./menu-fixture-data.mjs"
import { writeFileAtomically } from "./write-file-atomically.mjs"

const root = fileURLToPath(new URL("../", import.meta.url))
const upstream = resolve(root, "vendor/ui/packages/core")
const workspace = resolve(root, "packages/stimulus")
const coreManifest = JSON.parse(await readFile(resolve(upstream, "package.json"), "utf8"))
const { exports: coreExports } = coreManifest
const development = process.argv.includes("--playground")
const pinnedCore = {
  name: "pinned-ui-sdk-core",
  setup(build) {
    build.onResolve({ filter: /^@ui-sdk\/core(?:\/|$)/ }, ({ path }) => {
      const entry = "." + path.slice("@ui-sdk/core".length)
      const target =
        coreExports[entry] ??
        (entry.startsWith("./internal/") &&
          coreExports["./internal/*"]?.replace("*", entry.slice(11)))
      return target ? { path: resolve(upstream, target) } : undefined
    })
    build.onResolve({ filter: /^@ui-sdk-rails\/stimulus(?:\/|$)/ }, ({ path }) => {
      if (path.endsWith("/adapter.css")) {
        return { path: resolve(workspace, "src/adapter.css") }
      }
      if (path.endsWith("/web.css")) {
        return { path: resolve(upstream, coreExports["./web.css"]) }
      }
      const entry = path.split("/")[2] ?? "index"
      return { path: resolve(workspace, "src", entry + ".ts") }
    })
  },
}

const shared = {
  absWorkingDir: root,
  bundle: true,
  format: "esm",
  target: ["es2022"],
  plugins: [pinnedCore],
  sourcemap: development,
  legalComments: "eof",
  tsconfigRaw: {},
  logLevel: "info",
}

if (development) {
  await writeMenuFixtureData(root)
  const assetDirectory = resolve(root, "test/dummy/public/assets")
  const { outputFiles } = await build({
    ...shared,
    entryPoints: [
      "test/dummy/app/javascript/application.ts",
      "test/dummy/app/javascript/fixtures.css",
      "test/dummy/app/javascript/fixture-theme.css",
    ],
    outdir: assetDirectory,
    conditions: ["development"],
    splitting: true,
    chunkNames: "chunks/[name]-[hash]",
    jsx: "automatic",
    write: false,
  })
  const chunks = outputFiles.filter(({ path }) => dirname(path) !== assetDirectory)
  const entries = outputFiles.filter(({ path }) => dirname(path) === assetDirectory)
  // Keep every dependency readable before a running server can see a new entry point.
  await Promise.all(chunks.map(({ path, contents }) => writeFileAtomically(path, contents)))
  await Promise.all(entries.map(({ path, contents }) => writeFileAtomically(path, contents)))
} else {
  await rm(resolve(workspace, "dist"), { recursive: true, force: true })
  await build({
    ...shared,
    entryPoints: ["index", "adapter", "core", "testing"].map((entry) =>
      resolve(workspace, "src", entry + ".ts"),
    ),
    external: ["@hotwired/stimulus"],
    minify: true,
    outdir: resolve(workspace, "dist"),
    splitting: true,
    chunkNames: "chunks/[name]-[hash]",
  })
  await Promise.all([
    cp(resolve(upstream, coreExports["./web.css"]), resolve(workspace, "dist/web.css")),
    cp(resolve(workspace, "src/adapter.css"), resolve(workspace, "dist/adapter.css")),
    cp(resolve(root, "LICENSE"), resolve(workspace, "LICENSE")),
    cp(resolve(root, "NOTICE"), resolve(workspace, "NOTICE")),
  ])
}
