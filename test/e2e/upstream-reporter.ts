import { execFileSync } from "node:child_process"
import { appendFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs"
import { basename, dirname, join } from "node:path"
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestError,
  TestResult,
} from "@playwright/test/reporter"
import exclusions from "./upstream-exclusions"

type Outcome =
  | "passing"
  | "failing"
  | "not implemented"
  | "not run"
  | "not applicable"
  | "upstream expected failure"
  | "upstream skip without reason"

function classify(test: TestCase): Outcome {
  if (!test.results.length || test.results.every(({ status }) => status === "interrupted")) {
    return "not run"
  }

  if (
    test.results.some(({ errors }) =>
      errors.some(({ message }) => /Fixture [\w-]+ returned HTTP 404/.test(message ?? "")),
    )
  ) {
    return "not implemented"
  }

  if (test.outcome() === "unexpected" || test.outcome() === "flaky") return "failing"
  if (test.expectedStatus === "failed" || test.annotations.some(({ type }) => type === "fixme")) {
    return "upstream expected failure"
  }
  if (test.outcome() !== "skipped") return "passing"

  // Fixme annotations returned above as upstream expected failures.
  const reasonedSkip = test.annotations.some(
    ({ type, description }) => type === "skip" && description,
  )
  return reasonedSkip ? "not applicable" : "upstream skip without reason"
}

function identity(test: TestCase) {
  return {
    file: basename(test.location.file),
    line: test.location.line,
    project: test.parent.project()?.name,
    title: test.titlePath().slice(3).join(" › "),
  }
}

function separatelyConfiguredSpecs() {
  const files = execFileSync(
    "git",
    [
      "-C",
      "vendor/ui",
      "ls-tree",
      "-r",
      "--name-only",
      "HEAD",
      "tests/docs",
      "tests/browser-build",
    ],
    { encoding: "utf8" },
  ).split("\n")
  return files
    .filter((file) => file.endsWith(".spec.ts"))
    .map((file) => ({
      file,
      status: "not applicable",
      reason: file.startsWith("tests/docs/")
        ? "Uses the Vercel documentation site's routes, examples or rendered content."
        : "Verifies the separately shipped Web Components browser bundle and custom elements.",
    }))
}

export default class UpstreamReporter implements Reporter {
  private config?: FullConfig
  private suite?: Suite
  private errors: TestError[] = []
  private path?: string

  onBegin(config: FullConfig, suite: Suite) {
    this.config = config
    this.suite = suite
    if (process.argv.includes("--list")) return
    const port = process.env.PLAYGROUND_PORT
    const suffix = port && port !== "5300" ? `-${port}` : ""
    this.path =
      process.env.UI_SDK_COMPATIBILITY_REPORT ?? `test/e2e/results/compatibility${suffix}.json`
    mkdirSync(dirname(this.path), { recursive: true })
    writeFileSync(`${this.path}.ndjson`, "")
  }

  onTestEnd(test: TestCase, result: TestResult) {
    if (!this.path) return
    appendFileSync(
      `${this.path}.ndjson`,
      JSON.stringify({
        ...identity(test),
        status: result.status,
        expected: test.expectedStatus,
        annotations: test.annotations,
        error: result.error?.message,
      }) + "\n",
    )
  }

  onError(error: TestError) {
    this.errors.push(error)
  }

  onEnd(result: FullResult) {
    const stage = process.env.UI_SDK_STAGED_TESTS
    if (!stage || !this.path || !this.suite) return

    const cases = this.suite.allTests().map((test) => ({
      ...identity(test),
      status: classify(test),
      annotations: test.annotations,
    }))

    const files = readdirSync(join(stage, "tests/specs"))
      .filter((file) => file.endsWith(".spec.ts"))
      .map((file) => {
        const fileCases = cases.filter((test) => test.file === file)
        const excluded = exclusions[file]
        if (excluded) return { file, status: "not applicable", reason: excluded }
        if (file === "agent.rules.spec.ts" && !process.env.UI_SDK_REFERENCE_URL) {
          return {
            file,
            status: "not run",
            reason:
              "Set UI_SDK_REFERENCE_URL to an independently running upstream playground for the cross-adapter comparisons.",
          }
        }
        if (!fileCases.length) return { file, status: "not run" }

        const outcomes = [...new Set(fileCases.map(({ status }) => status))]
        return { file, outcomes, tests: fileCases.length }
      })

    const summary: Partial<Record<Outcome, number>> = {}
    const byProject: Record<string, Partial<Record<Outcome, number>>> = {}
    for (const { project, status } of cases) {
      summary[status] = (summary[status] ?? 0) + 1
      if (project) {
        const outcomes = (byProject[project] ??= {})
        outcomes[status] = (outcomes[status] ?? 0) + 1
      }
    }

    writeFileSync(
      this.path,
      JSON.stringify(
        {
          revision: execFileSync("git", ["-C", "vendor/ui", "rev-parse", "HEAD"], {
            encoding: "utf8",
          }).trim(),
          result: result.status,
          projects: this.config?.projects.map(({ name }) => name),
          summary,
          byProject,
          files: [...files, ...separatelyConfiguredSpecs()],
          cases,
          errors: this.errors,
        },
        null,
        2,
      ) + "\n",
    )
    process.stdout.write(`\nUpstream compatibility report: ${this.path}\n`)
  }
}
