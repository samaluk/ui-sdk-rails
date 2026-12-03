# Colors

Submit a CSS color from an accessible Rails picker and choose the format your application accepts.

Color Picker includes an editable CSS color field and supports channel inputs and swatches. Its `space:` option controls how people edit a color, `format:` controls serialization, and `gamut:` limits the result when configured. Upstream publishes standalone color utilities, including `parseColor`, `convertColor`, and `contrastRatio`, under `@ui-sdk/core/color`. [Color Picker component](../../primitives/visuals.md#color-picker)

## Accept a brand color as hex

Use the text field to offer keyboard editing, a swatch to preview the current color, and a hidden input to submit it through Rails. This example uses the `srgb` gamut and asks for a hex value.

```erb
<%= render UI::ColorPickerComponent.new(
  name: "theme[accent_color]",
  default_value: "#7c315b",
  format: :hex,
  gamut: :srgb,
  html: { aria: { label: "Theme accent color" } }
) do |picker| %>
  <%= picker.render_part(:swatch, html: { aria: { hidden: true } }) %>
  <label>Accent color hex value <%= picker.render_part(:input) %></label>
  <%= picker.render_part(:hidden_input) %>
<% end %>
```

Use `valuechange` for application previews and `valuecommit` to react once to an interaction. If Rails only accepts opaque six-digit hex colors, validate that exact format before using a submitted value. For themed text or controls, evaluate contrast against the actual foreground and background colors in each color scheme. Keep text labels and visible focus indicators alongside color cues. [Upstream color utilities](https://ui-sdk.dev/docs/core/color) · [Theme preferences](../behaviors/create-color-scheme.md)
