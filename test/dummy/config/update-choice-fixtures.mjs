import { writeFile } from "node:fs/promises"
import { variants as forms } from "../../../vendor/ui/apps/playground/src/fixtures/forms-kitchen-sink/variants.ts"
import {
  items,
  variants as toggles,
} from "../../../vendor/ui/apps/playground/src/fixtures/toggle-kitchen-sink/variants.ts"

const output = new URL("choice-fixtures.json", import.meta.url)
await writeFile(output, JSON.stringify({ forms, toggles, items }, null, 2) + "\n")
