# Architecture

## Upstream source

The gitlink in `vendor/ui` pins the behavior engine, framework implementations,
fixture data and Playwright specifications. The code uses Apache 2.0. See
[LICENSE](../LICENSE) and [NOTICE](../NOTICE).

The core separates behavior definitions from presentation. `definePrimitive`
creates a factory with option and slot schemas. Each instance has a store,
an API, and keyed slot records. Widgets combine state, focus, selection,
positioning and form behaviors through those records. A record may define
attributes, reactive live attributes, activation, event handlers, visibility,
and browser bind and cleanup hooks. `createChange` calls back before
committing changes, and controlled options supply values through `setOptions`.

The React, Vue, Solid and Svelte adapters map instance options and slot
records to their respective renderers and reactivity models. The Web adapter
is the closest reference for Rails because it discovers parts in markup,
resolves inherited props, applies attributes directly, and lets core bind to
native buttons and inputs. Its deployment and connection logic is built
around custom-element upgrade callbacks and ElementInternals. The Rails
adapter uses Stimulus for connection and native inputs for forms. Core owns
event behavior and keyboard, focus and popup mechanics.

The core can compute initial attributes and state without a DOM. Its framework
adapters use those entry points to produce SSR markup and reconcile it during
hydration. Rails declares initial HTML state in ViewComponent. It does not
need a server-side JavaScript runtime. The client adapter diffs attributes
against that HTML, retaining the original values so Turbo can cache the
server state.

## Adapter boundary

The generic controller locates owned parts, builds a core instance, passes
props, subscribes to targeted rendering updates, and delegates attribute
writes and behavior binding to core. Changes with cancellation hooks are
exposed as cancelable DOM events. Catalog entries supply part aliases,
initial defaults, native DOM projections of data-driven parts, and links
between cooperating primitives. The Ruby gem exposes the primitive and
part DSL independently of the JavaScript package.

Core's `@ui-sdk/core/renderer` export documents itself as internal. It is
the seam upstream's framework adapters use for schema, binding, subscriptions
and attribute ownership. The adapter confines use of it to browser rendering
and catalog projections. Review this boundary when updating the gitlink.

## Conformance

Upstream loads a named fixture from the playground via the root URL. It waits
for the accessible Before button and `body[data-mounted]`. The Rails dummy app
serves the same contract and exposes `loadTesting()` from the same core bundle
as the widgets. This allows the upstream pattern checker and interactions to
observe the real DOM and engine. The external Playwright configuration adds
Rails projects. The fixture gate changes and exclusions are recorded next to
the harness in [test/e2e](../test/e2e).
