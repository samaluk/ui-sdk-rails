# Style a component

Style Rails-rendered parts and their live state with CSS selectors and custom properties.

Start with your own class names in ViewComponent. Use semantic state attributes for styling when they already describe the state. The Mute button can use its Rails-rendered `aria-pressed` value throughout its lifecycle. [Build a component](build-a-component.md)

```css
.mute {
  padding: 0.45rem 1rem;
  border: 1px solid currentColor;
  border-radius: 0.375rem;
  background: transparent;
  color: inherit;
  font: inherit;
}

.mute[aria-pressed="true"] {
  border-color: #194e70;
  background: #194e70;
  color: #fff;
}

.mute:focus-visible {
  outline: 2px solid CanvasText;
  outline-offset: 3px;
}
```

## Select a part

Use an application class for styles tied to a specific view and `data-slot` for styles shared across a primitive. Core names its `root` slot with the primitive prefix and appends the slot name for other parts. For instance, `data-slot="tabs-panel"` identifies a Tabs panel. The adapter uses `data-ui-part` to connect authored elements, including parts moved to a portal. Put popup styles on the popup's own class or slot rather than relying on selectors that require its original ancestor.

## Style state

Look at the component reference or rendered markup for its state attributes. Test both states and the keyboard focus ring. When a state is already exposed as ARIA, style `[aria-pressed="true"]` or `[aria-selected="true"]`. Core uses presence attributes such as `[data-disabled]` in components that expose those tokens. The string `"false"` is truthy for an attribute-presence CSS selector, so use exact selectors for ARIA booleans.

## Work with layout and motion

Use the component's documented CSS variables where available, such as `--available-height` on positioned popup content. For a custom part, set a CSS variable from its own state-derived `attrs` or through a binding that cleans up after itself. Keep the first paint consistent by rendering values that affect initial geometry in Ruby.

Where a primitive exposes `data-starting-style` and `data-ending-style`, CSS can provide the transition and core handles presence. Include a `prefers-reduced-motion` rule. Respect hidden markup so closed parts stay inaccessible even when utility classes set a `display` value. The adapter stylesheet includes the HTML hidden rule used by the examples.

[Styling and animation in Rails](../guides/styling-and-animation.md) · [Handle changes](handle-changes.md)
