import { writeFile } from "node:fs/promises"

const catalog = {}
for (const name of ["dialog", "popover", "drawer", "hover-card", "tooltip"]) {
  const { variants, authors, rows, toolbar } = await import(
    `../vendor/ui/apps/playground/src/fixtures/${name}-kitchen-sink/variants.ts`
  )
  catalog[name] = { variants, authors, rows, toolbar }
}
const path = new URL("../test/dummy/config/fixtures/popup_kitchen_sinks.json", import.meta.url)
await writeFile(path, JSON.stringify(catalog, null, 2) + "\n")
