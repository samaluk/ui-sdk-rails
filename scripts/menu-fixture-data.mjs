import { resolve } from "node:path"
import { build } from "esbuild"
import { writeFileAtomically } from "./write-file-atomically.mjs"

/** Read fixture descriptions from the same pin as the upstream tests. */
export async function writeMenuFixtureData(root) {
  const fixtures = resolve(root, "vendor/ui/apps/playground/src/fixtures")
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { variants as menu } from "./menu-kitchen-sink/variants.ts"
        import {
          variants as select, listOf, valuePlaceholder, defaultValueOf, recentItems, sampleValue,
        } from "./select-kitchen-sink/variants.ts"
        export default {
          menu,
          select: select.map((variant) => ({
            ...variant,
            items: listOf(variant),
            valuePlaceholder: valuePlaceholder(variant),
            defaultValue: defaultValueOf(variant),
            sample: sampleValue(variant),
            emptyItems: variant.recent ? recentItems : undefined,
          })),
        }
      `,
      resolveDir: fixtures,
      loader: "ts",
    },
    platform: "node",
    bundle: true,
    format: "esm",
    write: false,
  })
  const url = `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
  const { default: data } = await import(url)
  const path = resolve(root, "test/dummy/tmp/kitchen-sink.json")
  await writeFileAtomically(path, JSON.stringify(data))
}
