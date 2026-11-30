import { writeFile } from "node:fs/promises"

const groups = ["form", "number-input", "otp-input", "file-input", "password-input"]
const tables = Object.fromEntries(
  await Promise.all(
    groups.map(async (name) => {
      const source = new URL(
        `../vendor/ui/apps/playground/src/fixtures/${name}-kitchen-sink/variants.ts`,
        import.meta.url,
      )
      const { variants, formats, patternAttribute } = await import(source.href)
      return [
        name,
        variants.map((variant) => ({
          ...variant,
          ...(variant.format ? { format: formats[variant.format] } : {}),
          ...(variant.pattern ? { pattern: patternAttribute(variant.pattern) } : {}),
        })),
      ]
    }),
  ),
)
await writeFile(
  new URL("../test/dummy/config/input_fixture_variants.json", import.meta.url),
  JSON.stringify(tables, null, 2) + "\n",
)
