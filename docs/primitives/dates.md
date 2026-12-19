# Calendar, Date Input, Time Input, and Date Picker

The date components use ISO dates and times in their configuration, events, and form parameters. The browser formats displays and parses typed values with the upstream UI SDK. The gem renders native tables and inputs using ViewComponent.

## Calendar

```erb
<%= render UI::CalendarComponent.new(
  default_value: "2026-10-19",
  months: 2,
  selects: true,
  html: { class: "booking-calendar" }
) %>
```

Enable `mode: :multiple` for independent dates or `mode: :range` for a pair. Set `min` and `max` to ISO dates for bounds, `unavailable: { weekday: [0, 6] }` for weekends, or `unavailable: ["2026-10-31"]` for specific dates. A range can also have `min_days` and `max_days`.

`default_month` sets the first displayed month. `page_by: :page` advances by all displayed months. `fixed_weeks`, `week_starts_on`, `show_outside_days`, `locale`, `disabled`, and `read_only` configure the calendar. Use `weekday_format: "two-letter"` in Calendar or Date Picker for headers like Su and Mo. Core uses the short names in locales where two letters would repeat. Set `today` for reproducible screenshots and tests.

The component renders a native table for each month with live headings, column headers, week rows, and date cells. To compose your own markup, use `with_heading`, `with_previous`, `with_next`, `with_month_select`, `with_year_select`, `with_grid`, `with_weekdays`, `with_weekday`, `with_week`, and `with_day` or call `render_part` inside a block. Supply `offset:` to distinguish months and `value:` to give a day its ISO date. Applications that author individual cells own their markup updates when the visible month changes.

## Date Input and Time Input

```erb
<%= form_with model: @meeting do |form| %>
  <%= render UI::DateInputComponent.new(
    field: UI::FormField.new(form, :start_on),
    required: true,
    html: { aria: { label: "Start date" } }
  ) %>
  <%= render UI::TimeInputComponent.new(
    name: "meeting[start_time]",
    default_value: "09:30",
    hour_cycle: 24,
    html: { aria: { label: "Start time" } }
  ) %>
  <%= form.submit %>
<% end %>
```

Date Input accepts `YYYY-MM-DD`, or `YYYY-MM-DDTHH:mm` with `granularity: :minute`. Time Input accepts `HH:mm`. The displayed time follows `locale` and `hour_cycle`, while submission uses 24-hour ISO time. Both inputs accept `default_value` and `value`, along with `read_only`, `disabled`, `required`, and an optional `form` ID. Date Input also accepts `min`, `max`, and `unavailable`.

Each editable unit is a native text input with an accessible spinbutton role. The browser adapter keeps the units in the order required by the locale and binds physical keys, pasted text, and input methods through the upstream primitive. A hidden native input submits the ISO value under the requested name. To label a composite, use `aria-label` or put it inside `UI::FieldComponent` with a label part.

## Date Picker

Date Picker couples a text field with a popup calendar. Type a date and press Enter or Tab to commit it, or open the calendar from the trigger or with Alt+Down.

```erb
<%= render UI::DatePickerComponent.new(
  mode: :range,
  start_name: "stay[check_in]",
  end_name: "stay[check_out]",
  min_days: 2,
  default_value: %w[2026-10-19 2026-10-23]
) do |picker| %>
  <%= picker.render_picker(
    input: { aria: { label: "Check in" } },
    end_input: { aria: { label: "Check out" } },
    clear: "Clear dates"
  ) do %>
    <%= picker.render_part(:preset, "First week of November", value: %w[2026-11-01 2026-11-07]) %>
  <% end %>
<% end %>
```

In single mode use `name` or a `UI::FormField`. For separate range parameters use `start_name` and `end_name`. `render_picker` accepts HTML attributes for `input`, `end_input`, `hint`, and `content`. It renders the associated inputs, the trigger, the format hint, the popup calendar, and any content you supply. A text label tied to the start input can use `for: "#{picker.id}-start"`.

For custom layouts, the picker exposes `input`, `hidden_input`, `trigger`, `clear`, `hint`, `content`, `preset`, `viewport`, and the calendar parts. A range uses an input and a backing hidden input for each end. Pass `end: true` for the second pair. The picker also supports the calendar's date restrictions and `default_open`, `open`, `close_on_select`, and `dismissible`.

## Events and imperative actions

Listen on the primitive owner for the bubbling `valuechange` event. Its detail includes `value` and `reason`. Calendar and Date Picker also emit `monthchange`, and Date Picker emits `openchange`. Use `preventDefault()` on cancelable changes. With controlled values, update the component's options to accept a proposed change.

Picking a calendar date or preset and using Clear also dispatch native `input` and `change` events from the Date Picker's backing form input. Typing dispatches events from the visible input.

Use `getPrimitive(element)?.api` for imperative operations. Calendar and Date Picker include `getValue`, `setValue`, `getMonth`, `setMonth`, `previous`, `next`, and `focus`. The segmented inputs include `getValue`, `setValue`, `clear`, and `focus`.

## Before JavaScript connects

The calendar includes its initial month, selection, and tab stop. Date Input and Time Input include their accessible segments and ISO form defaults. Date Picker includes its visible input, hidden ISO field, and an initially hidden calendar unless opened by its options. Native forms can submit server-rendered initial values. Segment editing, conversion to ISO, date navigation, and popup actions require JavaScript. The default Ruby markup uses English date labels and ordering. Stimulus updates labels and segments to the upstream locale when it connects.
