const projects = {
  existing:
    "Work in my existing Rails application. Inspect the Gemfile, JavaScript entry point, lockfiles, and Rails layout first. Reuse the application's established asset setup and Stimulus application.",
  new: "Create a Rails application in this workspace using a Rails and Ruby version supported by the installation guide. Use the selected JavaScript setup when creating it, and keep Turbo enabled.",
}

const javascript = {
  bundler:
    "Use jsbundling-rails or the existing ESM bundler. Install the matching adapter archive, load adapter.css in the app's stylesheet pipeline, and register UI SDK on the existing Stimulus application.",
  importmap:
    "Use importmap-rails. Serve the complete matching adapter dist directory, including chunks, pin its entry points and Stimulus, load adapter.css in the layout, and register UI SDK on the existing Stimulus application.",
}

export function railsSetupPrompt(siteUrl, { project = "existing", assets = "bundler" } = {}) {
  const url = (path) => new URL(path, siteUrl).href
  return [
    "Set up UI SDK Rails in this workspace.",
    projects[project],
    javascript[assets],
    `Follow ${url("docs/installation.md")} for the exact setup commands. Use the same source revision for the Bundler gem and the built JavaScript adapter. Keep the locked dependencies reproducible.`,
    `Read ${url("docs/llms.txt")} to find the relevant component page. Render a first Tabs example using ViewComponent and give its tablist an accessible name. Verify the default panel in server-rendered HTML and arrow-key navigation in the browser.`,
    "Use the project's existing styles. Report the files changed and the checks you ran.",
  ].join("\n\n")
}

function escape(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;")
}

export function renderSetupPrompt(siteUrl) {
  const initial = railsSetupPrompt(siteUrl)
  const variants = Object.fromEntries(
    Object.keys(projects).flatMap((project) =>
      Object.keys(javascript).map((assets) => [
        `${project}:${assets}`,
        railsSetupPrompt(siteUrl, { project, assets }),
      ]),
    ),
  )

  return `<section id="setup-prompt" class="setup-prompt" aria-label="Rails setup prompt" data-setup-prompt data-prompts="${escape(JSON.stringify(variants))}">
  <div class="setup-prompt-options" data-setup-options hidden>
    <label>Rails project <select data-setup-project><option value="existing">Existing app</option><option value="new">New app</option></select></label>
    <label>JavaScript setup <select data-setup-assets><option value="bundler">JavaScript bundler</option><option value="importmap">Importmap</option></select></label>
  </div>
  <label class="setup-prompt-output">Prompt <textarea rows="9" readonly data-setup-output>${escape(initial)}</textarea></label>
  <div class="setup-prompt-actions" data-setup-actions hidden>
    <button type="button" data-setup-copy>Copy prompt</button>
    <span role="status" data-setup-status></span>
  </div>
</section>`
}
