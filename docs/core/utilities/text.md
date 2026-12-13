# Text and locale

Read the page's locale and wait for committed text before querying a Rails search endpoint.

The Rails core entry point exports `pageLocale`, `userLocale`, `toLocale`, `isComposing`, `createTypeahead`, `labelOf`, and `createInputHistory`. These cover locale selection, input composition, and the text interactions used in the packaged list and menu components. [Lists and search](../../primitives/lists.md)

## Search after composition

Set `lang` on the document or on the Rails region using the search. This example calls the application search callback when text is committed, including when the user confirms a word with an input method editor. It leaves composing text in the input until completion and avoids querying twice when a browser sends both a composition-end and an input event for the same text.

```ts
import { isComposing, pageLocale } from "@samaluk/ui-sdk-rails-stimulus/core"

export function watchSearch(
  input: HTMLInputElement,
  search: (query: string, locale: string) => void,
) {
  const lifetime = new AbortController()
  let previous = input.value

  const send = (event: Event) => {
    if (isComposing({ nativeEvent: event }) || input.value === previous) return
    previous = input.value
    search(previous, pageLocale(input) ?? "en")
  }

  input.addEventListener("input", send, { signal: lifetime.signal })
  input.addEventListener("compositionend", send, { signal: lifetime.signal })
  return () => lifetime.abort()
}
```

Return the cleanup from a custom binding or call it on Stimulus disconnect. When the callback fetches Rails results, cancel obsolete requests and keep the input focus in place while updating results. To normalize a Rails-style locale tag such as `pt_BR`, use `toLocale("pt_BR")` before giving the value to `Intl`.

For a menu that jumps to an item by its existing label, use typeahead. For scored fuzzy matching and decorated matches, upstream publishes `fuzzyScore`, `matchRanges`, and `matchSegments` through its separate `@ui-sdk/core/text-match` path. The Rails package uses its bundled component behavior when a component performs matching. [Typeahead behavior](../behaviors/create-typeahead.md) · [Upstream text utilities](https://ui-sdk.dev/docs/core/text)
