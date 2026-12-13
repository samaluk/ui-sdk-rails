# Storage

Keep browser preferences across visits and let Rails render cookie-backed defaults.

Choose storage by lifetime and ownership. The helpers are available from `@samaluk/ui-sdk-rails-stimulus/core` and store strings.

| Helper | Lifetime and scope | First paint |
| --- | --- | --- |
| `createLocalStorage` | Survives navigation and shares changes across tabs on the same origin. | Rails renders a default until the browser reads storage. |
| `createSessionStorage` | Survives reloads in the current tab. | Rails renders a default until the browser reads storage. |
| `createCookieStorage` | Sent with matching requests until expiry. Defaults to a year on the root path. | Rails can use the cookie value in the first response. |

Use a preference for an allowlisted display setting such as table density. Use Rails models or sessions when an application value must follow the user across devices or drive server-side behavior. [createPreference](../behaviors/create-preference.md)

## Keep a tab-local draft

A Stimulus controller can restore a text draft when a form first connects and save it on input. The example lets Rails supply the initial form value and an application-defined storage key unique to the record. Choose the key scope for the current user and record.

```ts
import { Controller } from "@hotwired/stimulus"
import { createSessionStorage, type ValueStorage } from "@samaluk/ui-sdk-rails-stimulus/core"

export class DraftController extends Controller<HTMLTextAreaElement> {
  static values = { key: String }
  declare keyValue: string
  private storage?: ValueStorage

  connect() {
    this.storage = createSessionStorage(this.keyValue)
    const draft = this.storage.get()
    if (draft !== null) this.element.value = draft
  }

  save() {
    return this.storage?.set(this.element.value) ?? false
  }
}
```

Register this class as `draft` and attach `data-controller="draft"`, `data-draft-key-value`, and `data-action="input->draft#save"` to the textarea. Use drafts for text that can stay on the device. On successful submission, clear the corresponding key as part of the application flow. A failed read returns `null`, and a failed write can return `false`. Keep the current input usable when storage is unavailable.

For multiple viewers of one value, read `get()` before subscribing and call the unsubscribe function on disconnect. Writes through a helper with the same storage kind and ID notify listeners in the page. Local storage also hears changes in other tabs.

## Render from a cookie

Use the same cookie name and vocabulary in Ruby and TypeScript. Render the attribute from a validated cookie value.

```erb
<% density = cookies[:project_density].presence_in(%w[comfortable compact]) || "comfortable" %>
<section data-density="<%= density %>">
  <%= render "projects/table" %>
</section>
```

Use `createCookieStorage("project_density")` as the preference storage in the browser. Core writes a plain browser cookie, so read it through Rails' plain cookie jar. For signed, encrypted, or HttpOnly state, keep the write on the Rails side and pass any browser-readable display value separately. Cookie options include `path`, `maxAge`, `sameSite`, and `secure`. Set the caching policy to reflect whether the response varies by visitor.

For a browser-only value you need before enhancement, generate `storage.script({ attribute, values })` at build time and place the resulting classic script immediately after the target element with the app's CSP nonce. The script writes only allowlisted values. A live preference can then keep the attribute and control in sync. [Upstream Storage guide](https://ui-sdk.dev/docs/core/storage)
