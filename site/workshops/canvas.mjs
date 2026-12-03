const directory = "test/dummy/app/javascript/docs-examples/workshops/canvas"
const workshop = (id, title, summary, height, behaviors) => ({
  id: `workshop-${id}`,
  title,
  summary,
  height,
  behaviors,
  companions: [`${directory}/${id}.ts`, `${directory}/workshops.css`],
})

export default [
  workshop(
    "layout",
    "Dashboard card layout",
    "Move and resize a dashboard card with a pointer or keyboard.",
    255,
    ["create-move", "create-resize"],
  ),
  workshop(
    "schedule",
    "Design review schedule",
    "Move an appointment along a workday, resize it, or restore the starting schedule.",
    227,
    ["create-spans"],
  ),
  workshop(
    "inbox",
    "Design inbox",
    "Swipe a message to reveal actions and press or hold Snooze to adjust its reminder.",
    215,
    ["create-swipe-actions", "bind-hold"],
  ),
  workshop(
    "style",
    "Artwork color and highlight",
    "Preview a color theme and move a two-axis highlight with the pointer or arrow keys.",
    288,
    ["create-area", "create-preview"],
  ),
  workshop(
    "routing",
    "Event routing canvas",
    "Pan and zoom an event canvas, then connect the source to a destination.",
    327,
    ["create-viewport", "create-connect"],
  ),
]
