import agent from "./workshops/agent.mjs"
import canvas from "./workshops/canvas.mjs"
import drag from "./workshops/drag.mjs"
import layer from "./workshops/layer.mjs"
import lists from "./workshops/lists.mjs"
import mute from "./workshops/mute.mjs"
import shortcuts from "./workshops/shortcuts.mjs"
import theme from "./workshops/theme.mjs"
import treeFeed from "./workshops/tree-feed.mjs"
import { exampleSources } from "./examples.mjs"

export const workshops = [
  ...mute,
  ...agent,
  ...shortcuts,
  ...lists,
  ...drag,
  ...canvas,
  ...treeFeed,
  ...theme,
  ...layer,
].map(({ id, companions = [], ...example }) => ({
  ...example,
  id,
  group: "workshops",
  sources: exampleSources(id, companions),
}))
