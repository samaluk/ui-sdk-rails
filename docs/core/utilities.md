# Core utilities

Find the text, locale, storage, platform and mobile helpers available through the Rails package.

The Rails TypeScript package includes a pinned build of Vercel UI SDK Core. Import from `@samaluk/ui-sdk-rails-stimulus/core` to share the adapter's core instance. The table identifies utility families that have their own entry points in the upstream distribution and clarifies which helpers you can import from the Rails archive.

## Where to import each utility

| Family | Available from `@samaluk/ui-sdk-rails-stimulus/core` | Separate upstream entry point |
| --- | --- | --- |
| [Text and locale](utilities/text.md) | `createTypeahead`, `isTypeaheadKey`, `labelOf`, `isComposing`, `createInputHistory`, `pageLocale`, `toLocale`, `userLocale` | `@ui-sdk/core/text-match` has `fuzzyScore`, `matchRanges`, and `matchSegments`. |
| [Number](utilities/number.md) | Use an existing Slider, Number Input, Progress, or Meter for UI. | `@ui-sdk/core/number` has `formatNumber`, `parseNumber`, `roundTo`, and `stepFromKey`. |
| [Date](utilities/date.md) | Use the Rails Calendar, Date Picker, Date Input, or Time Input. | `@ui-sdk/core/date` has `parseDate`, `formatDate`, `addDays`, and `monthGrid`. |
| [Color](utilities/color.md) | Use the Rails Color Picker for interactive editing. | `@ui-sdk/core/color` has `parseColor`, `convertColor`, `toGamut`, and `contrastRatio`. |
| [Image](utilities/image.md) | Use the Rails Image Cropper for the editing UI. | `@ui-sdk/core/image` has `cropImage` for producing a file from crop coordinates. |
| [Storage](utilities/storage.md) | `createLocalStorage`, `createSessionStorage`, `createCookieStorage`, `createPreference`, `preferencesScript` | These helpers are in the upstream root entry point. |
| [Platform](utilities/platform.md) | `isRTL`, `createPointerKind`, `pointerKindOf`, `isFocusFromKeyboard`, `supportsTopLayer`, `formatShortcut`, `ariaKeyshortcuts`, `matchesShortcut` | `@samaluk/ui-sdk-rails-stimulus/testing` provides `setPlatform` for tests. |
| [Mobile](utilities/mobile.md) | `bindViewport`, `bindAvoidKeyboard`, `inputHints`, `matchesSheet` | The viewport binders track the visual viewport and on-screen keyboard. |

The separate upstream utility entry points in the table are available in the source revision that Rails pins. The Rails archive exposes the core root exports plus selected APIs. Treat these upstream subpaths as separate dependencies when you need an individual utility. See the [upstream pinned export map](https://github.com/vercel-labs/ui/blob/7213cd402c7b42982bacd6d87ee654f97788a92f/packages/core/package.json) for the exact paths.

## Locale and input composition

Use the language of the rendered section when formatting a browser-only readout. Respect input method composition before reacting to an input event. The example accepts an input and a listener responsible for application search.

```ts
import { isComposing, pageLocale } from "@samaluk/ui-sdk-rails-stimulus/core"

function watchQuery(
  input: HTMLInputElement,
  search: (query: string, locale: string) => void,
) {
  const lifecycle = new AbortController()
  input.addEventListener("input", (event) => {
    if (!isComposing({ nativeEvent: event })) search(input.value, pageLocale(input) ?? "en")
  }, { signal: lifecycle.signal })
  return () => lifecycle.abort()
}
```

Set the page language from Rails so server labels and browser formatting match. Use form values that preserve the domain value, such as ISO calendar dates or canonical numeric values. Keep server validation independent of the localized display.

## Storage and viewport bindings

Use browser storage for view preferences and persist shared application state through Rails models or sessions. Local storage survives a page visit. Session storage belongs to a tab. For an initial render driven by a cookie, read the same cookie in Rails and render the corresponding data attribute on the first response. Consider cookie path and expiry when sharing a preference across parts of a site.

Connect viewport helpers in a Stimulus scope that owns the CSS variables. Their returned cleanup releases the binding and removes the attributes or styles it wrote.

```ts
import { bindViewport } from "@samaluk/ui-sdk-rails-stimulus/core"

const stop = bindViewport(popupElement)
// Call on disconnect, or return stop from a primitive part's bind hook.
stop()
```

[Preferences](behaviors/create-preference.md) · [Input hints](behaviors/input-hints.md) · [Testing and observation](testing-and-observation.md)
