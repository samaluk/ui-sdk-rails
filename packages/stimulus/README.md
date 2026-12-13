# @samaluk/ui-sdk-rails-stimulus

Connects server-rendered UI to Vercel UI SDK behavior through Stimulus 3.2.

```js
import { registerUI } from "@samaluk/ui-sdk-rails-stimulus"
import "@samaluk/ui-sdk-rails-stimulus/adapter.css"

registerUI(application)
```

Use **ui-sdk-rails** for the corresponding ViewComponents, or use ordinary
HTML with `data-controller="ui"`, `data-ui-primitive-value`, and named
`data-ui-part` elements.

The `/adapter` entry point lets you register a custom catalog with
`registerAdapter` and `registerPrimitive`. For custom definitions, import
the behavior API from `/core` to share the same pinned core with the adapter.
`/testing` exposes upstream's test helpers. `web.css` contains the upstream
Web examples' base styles. The package includes its ESM chunks and
TypeScript declarations.

Open the [local documentation index](docs/llms.txt) and
[coding agent skill](skills/ui-sdk-rails/SKILL.md) under
`node_modules/@samaluk/ui-sdk-rails-stimulus` for the installed revision. Try the
[interactive Rails previews](https://samaluk.github.io/ui-sdk-rails/examples/) online.
[UI SDK Rails](https://github.com/samaluk/ui-sdk-rails)
