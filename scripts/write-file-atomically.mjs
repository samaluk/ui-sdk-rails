import { mkdir, rename, rm, writeFile } from "node:fs/promises"
import { dirname } from "node:path"

export async function writeFileAtomically(path, contents) {
  const temporary = `${path}.${process.pid}.tmp`
  await mkdir(dirname(path), { recursive: true })
  try {
    await writeFile(temporary, contents)
    await rename(temporary, path)
  } finally {
    await rm(temporary, { force: true })
  }
}
