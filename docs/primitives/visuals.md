# Images, gauges and ranges

All parts accept native HTML attributes, including `class:`, `aria:` and `data:`. Use `as:` to choose a tag that supports the part's semantics. Parts in the examples use `render_part` to arrange nested HTML and `with_…` for simple slots.

## Avatar

An avatar keeps a native image in the document while the browser loads it. The fallback appears until the image loads, or stays if it fails. A replacement source keeps a previously loaded image visible until the replacement is ready.

```erb
<%= render UI::AvatarComponent.new do |avatar| %>
  <% avatar.with_image(src: employee.photo_url, alt: employee.name, loading: "lazy") %>
  <% avatar.with_fallback(employee.initials, delay: 200) %>
<% end %>
```

Pass native image attributes such as `srcset`, `crossorigin` and `referrerpolicy` directly to `image`. The browser reports `loadingstatuschange` with `detail.value` set to `idle`, `loading`, `loaded` or `error` and `detail.reason` describing the source change or image event. The server renders the fallback text and the image's alt text. An image's visual and accessibility state follows its load status after connection.

## Progress and meter

Use `UI::ProgressComponent` for work underway and `UI::MeterComponent` for a bounded measurement. Supply `value:`, `min:` and `max:` as numbers. Omit the progress value for an indeterminate indicator. A meter without a value reads as its minimum. Use a `label` part or an explicit accessible name.

```erb
<%= render UI::ProgressComponent.new(id: "upload", value: 45) do |progress| %>
  <% progress.with_label("Uploading") %>
  <% progress.with_value(class: "readout") %>
  <% progress.with_track(class: "track") do %>
    <%= progress.render_part(:indicator, class: "fill") %>
  <% end %>
<% end %>
```

The server supplies the initial roles, range and accessible label. An empty `value` part receives the formatted reading after connection. Put text or markup into the part to control its content. The default format is a percent of the configured range. `format:` may be an `Intl.NumberFormat` option object and `locale:` accepts a language tag. Format strings and formulas requiring JavaScript can be supplied through JavaScript options. To update the reading from Turbo, send new root options. To update it immediately from JavaScript, assign a new `data-ui-options-value` object retaining the other options on that root.

## Slider

A slider uses native range inputs for focus and accessible interaction. Give each thumb its zero-based index and give each input an accessible name. A single slider can use a conventional `label for` with the input's generated ID. A model-backed `field:` supplies the Rails name and the first thumb's ID. For a range, name the group and give each thumb a specific label.

```erb
<%= render UI::SliderComponent.new(id: "price", name: "filters[price]",
  default_value: [20, 80], min: 0, max: 100, step: 5,
  html: { aria: { label: "Price" } }) do |slider| %>
  <%= slider.render_part(:value) %>
  <%= slider.render_part(:control) do %>
    <%= slider.render_part(:track, class: "track") do %>
      <%= slider.render_part(:indicator, class: "fill") %>
      <% ["Minimum price", "Maximum price"].each_with_index do |label, index| %>
        <%= slider.render_part(:thumb, index: index, class: "thumb") do %>
          <%= slider.render_part(:thumb_input, aria: { label: label }) %>
        <% end %>
      <% end %>
    <% end %>
  <% end %>
  <%= slider.render_part(:input) %>
<% end %>
```

The `input` part submits the current state and handles form reset through the engine. It sends one scalar value (for example, `50`) or a single slash-separated range (for example, `20/80`) under the configured name. Keep the range inputs unnamed to avoid duplicate form entries. A Rails field value can be a number, an array of numbers or a slash-separated string. Native values, bounds, initial position and the initial submission are present in server HTML. The thumbs need CSS dimensions. The track's box defines the usable pointer range.

The engine supports `orientation:`, `disabled:`, `read_only:`, `large_step:`, `min_steps_between_thumbs:`, `format:` and `locale:`. Keyboard arrows move one step. Shift with an arrow and Page Up or Page Down move by the large step. Home and End go to the bounds allowed by neighboring thumbs. Handle `valuechange` to observe or cancel a change and `valuecommit` when a drag or key sequence completes. Applications using `value:` should update it in response to accepted changes.

Set `thumb_alignment: :edge` to keep thumbs inside the track at the bounds.
The default centers each thumb on its value, including at the track's ends.

## Color picker

Use a named `UI::ColorPickerComponent` group with a color `input`, an `area` holding an `area_thumb`, and any number of channel `slider` parts holding `slider_thumb` parts. Give the text input a label. A channel can be `hue`, `saturation`, `brightness`, `lightness`, `red`, `green`, `blue`, `chroma` or `alpha`, depending on the selected space. Set `space:` to `hsv`, `hsl`, `srgb` or `oklch`. An `area_canvas` paints channels without a gradient. Set `format:` and `gamut:` to control the submitted CSS color.

```erb
<%= render UI::ColorPickerComponent.new(name: "theme[color]",
  default_value: "#3b82f6", html: { aria: { label: "Brand color" } }) do |picker| %>
  <%= picker.render_part(:area, class: "color-area") do %>
    <%= picker.render_part(:area_thumb, class: "thumb") %>
  <% end %>
  <%= picker.render_part(:slider, channel: "hue", class: "channel") do %>
    <%= picker.render_part(:slider_thumb, class: "thumb") %>
  <% end %>
  <%= picker.render_part(:input, aria: { label: "Color value" }) %>
  <%= picker.render_part(:hidden_input) %>
<% end %>
```

Optional parts include `channel_input`, `swatch`, `swatches` with `swatch_item(value: ...)` children, and `eye_dropper` on supported browsers. The `hidden_input` provides native form submission and reset handling. With no JavaScript, the field submits the initial configured color. Color editing and validation connect in Stimulus. The default HSV display can render a hex color's initial hue and gradient directly on the server. Other color spaces and CSS color syntaxes are initialized by the core. The picker dispatches `valuechange` and `valuecommit` events.

After connection, the hue slider exposes `--color-slider-spectrum` for a track that stays vivid as the selected color becomes darker or less saturated. A custom track can use `background: var(--color-slider-spectrum, var(--color-slider-background))` to retain the ordinary channel gradient as a fallback.

## Image cropper

The viewport contains a native `image`, a movable `selection` with an optional `grid`, and sibling `handle` parts at positions such as `"nw"`, `"se"` and `"e"`. The handles are siblings so assistive technology can reach them separately from the selection slider. Add `zoom`, `rotate` and `flip` controls outside the viewport. Specify the source with `src:` and name the root group and image.

```erb
<%= render UI::ImageCropperComponent.new(src: photo_url, aspect_ratio: 1,
  html: { aria: { label: "Profile photo crop" } }) do |cropper| %>
  <%= cropper.render_part(:viewport, class: "crop-viewport") do %>
    <%= cropper.render_part(:image, alt: "Profile photo") %>
    <%= cropper.render_part(:selection, class: "crop-selection") do %>
      <%= cropper.render_part(:grid) %>
    <% end %>
    <%= cropper.render_part(:handle, position: "se", class: "crop-handle") %>
  <% end %>
  <%= cropper.render_part(:zoom) %>
  <%= cropper.render_part(:rotate, "Rotate clockwise") %>
  <%= cropper.render_part(:flip, "Mirror horizontally") %>
<% end %>
```

A bounded viewport and visible selection and handle styles make the pointer controls usable. The engine computes crop coordinates in source-image pixels after the native image loads. It supports `default_crop:`, `aspect_ratio:`, `shape:` and `mode:`. The server renders the source and an initial busy state while keeping the crop selection out of the way. Listen for `cropchange` and `cropcommit` to persist the coordinates or update an application-owned form field. The cropper edits coordinates and orientation. Image processing and upload belong to the application.

The dummy app has examples at `/?fixture=avatar`, `/?fixture=progress`, `/?fixture=meter`, `/?fixture=slider`, `/?fixture=color-picker` and `/?fixture=image-cropper`. Regenerate the supplemental kitchen-sink data from the pin with `node scripts/visual-fixture-data.mjs`.
