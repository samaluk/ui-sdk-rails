# Contributing to UI SDK Rails

Clone the repository and run `bin/setup`. Run `bin/playground` to open the
Rails playground at `http://127.0.0.1:5300`.

Use [GitHub issues](https://github.com/samaluk/ui-sdk-rails/issues) for bug
reports and feature requests. A reproducible report includes your Ruby, Rails,
Node and browser versions, the affected component, and its rendered markup or
a small example.

## Code and verification

- Keep markup and initial state in ViewComponent, browser lifecycle in
  Stimulus, and reusable behavior in the pinned upstream core.
- Use the [development guide](docs/development.md) to choose the tests for a
  change. Run `bin/test-upstream <component>` for changes to a primitive and
  `bin/test-e2e` for Rails lifecycle or form changes.
- Keep the upstream checkout read-only. The [conformance guide](test/e2e/UPSTREAM.md)
  describes the fixture adapter and how to update the pin.

## Documentation

Edit the Markdown in `docs/` and update general navigation in `site/content.mjs`
or learning pages in `site/learning-paths.mjs`. Follow the
[documentation maintenance guide](docs/development.md#maintain-the-documentation)
when updating the behavior reference or workshop examples.
Register component previews in the matching `site/example-groups/` manifest.
Use a ViewComponent template in `test/dummy/app/views/docs_examples/`. The
site displays that same template in the example's code panel. List companion
Ruby or JavaScript files in the manifest when the example needs them.

```sh
npm run build:site
npm run test:site
npm run preview:site
```

The local preview runs at `http://127.0.0.1:5360/ui-sdk-rails/`. The build
exports standalone HTML, assets and agent Markdown to `.build/site`. Set
`SITE_URL` consistently for the build and preview when serving the site under
another URL. The GitHub Pages workflow tests the export before deployment.
