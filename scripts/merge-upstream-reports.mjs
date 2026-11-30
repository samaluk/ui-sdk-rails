import { readFileSync } from "node:fs"
import { basename } from "node:path"

const paths = process.argv.slice(2)
if (!paths.length) throw new Error("Pass one or more compatibility reports in execution order.")

const projects = new Set()
const files = new Map()
const cases = new Map()
let revision
const sources = []

for (const path of paths) {
  const report = JSON.parse(readFileSync(path, "utf8"))
  revision ??= report.revision
  if (!revision || report.revision !== revision) {
    throw new Error(`The upstream revision in ${path} differs from the first report.`)
  }
  const run = basename(path)
  sources.push({ path, result: report.result, errors: report.errors ?? [] })
  for (const project of report.projects) projects.add(project)
  for (const file of report.files) {
    if (!files.has(file.file) || file.status === "not applicable") files.set(file.file, file)
  }
  for (const test of report.cases) {
    const key = JSON.stringify([test.project, test.file, test.title])
    if (test.status !== "not run" || !cases.has(key)) cases.set(key, { ...test, run })
  }
}

const summary = {}
const byProject = {}
const byFile = new Map()
function count(counts, status) {
  counts[status] = (counts[status] ?? 0) + 1
}
for (const { file, project, status } of cases.values()) {
  count(summary, status)
  if (project) count((byProject[project] ??= {}), status)
  if (!byFile.has(file)) byFile.set(file, {})
  count(byFile.get(file), status)
}

const result = {
  revision,
  // Keep each run's outcome so an interrupted shard or a global error stays visible.
  result: sources.every(({ result }) => result === "passed") ? "passed" : "failed",
  reports: sources,
  projects: [...projects],
  summary,
  byProject,
  files: [...files.values()].map((entry) =>
    byFile.has(entry.file) ? { file: entry.file, outcomes: byFile.get(entry.file) } : entry,
  ),
  cases: [...cases.values()],
}
process.stdout.write(JSON.stringify(result, null, 2) + "\n")
