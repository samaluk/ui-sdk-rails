# createStickToBottom

Follow new log entries until the reader scrolls away from the end.

Attach the behavior to the scrollable region in a chat or job log. Turbo Streams can add message rows inside the region as they arrive. The behavior tracks the viewport and leaves the reader in place when they scroll back.

## Add a jump control

Use a named region with `tabindex="0"` so keyboard users can reach and scroll it. A chat transcript can use `role="log"` with an accessible name. Place the jump button outside the scroller.

```ts
import { createStickToBottom } from "@samaluk/ui-sdk-rails-stimulus/core"

export function followLog(scroller: HTMLElement, jump: HTMLButtonElement) {
  const stick = createStickToBottom()
  const render = () => {
    jump.hidden = stick.get().atBottom && jump !== jump.ownerDocument.activeElement
  }
  const jumpToLatest = () => stick.scrollToBottom()
  const disconnect = stick.connect(scroller)
  const unsubscribe = stick.subscribe(render)

  jump.addEventListener("click", jumpToLatest)
  jump.addEventListener("blur", render)
  render()

  return () => {
    jump.removeEventListener("click", jumpToLatest)
    jump.removeEventListener("blur", render)
    unsubscribe()
    disconnect()
  }
}
```

Keep the outer scroll container stable when streaming updates to the list. On a Frame replacement, call the returned cleanup and connect to the new container. The helper follows on connect by default. Pass `initial: false` when the browser or application restores an earlier position.

Use `atBottom` for distance from the end, `following` to check whether the next update will scroll, and `unseen` for content added while following is paused. The default threshold is 24 pixels. Appending while following and scrolling back through earlier records are distinct interactions. Test both with the keyboard. [Upstream behavior reference](https://ui-sdk.dev/docs/core/behaviors/create-stick-to-bottom)
