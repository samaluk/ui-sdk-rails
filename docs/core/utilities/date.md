# Dates

Keep dates in ISO form while allowing Rails and the browser to localize the display.

Calendar, Date Picker, Date Input, and Time Input share the pinned core's date handling. The standalone arithmetic and parsing utilities, such as `addDays`, `monthGrid`, and `parseDate`, live under the upstream `@ui-sdk/core/date` path. Use the components' options, form inputs, and events from Rails and Stimulus. [Calendar and date inputs](../../primitives/dates.md)

## Set the bounds for an arrival date

A booking's arrival day is a calendar date. Rails can compute the boundaries using `Date` values in the application time zone. Serialize them as ISO strings for the control.

```erb
<% first_arrival = Date.current + 2 %>
<%= render UI::DateInputComponent.new(
  name: "booking[arrival_on]",
  default_value: first_arrival.iso8601,
  min: first_arrival.iso8601,
  max: (first_arrival + 90).iso8601,
  locale: "es-CL",
  required: true,
  html: { aria: { label: "Arrival date" } }
) %>
```

The segmented input can display localized values while the named form input submits `YYYY-MM-DD`. Validate the submitted date and current booking rules in Rails. Use a `date` column for a day and a timestamp with a time-zone policy for a specific instant. A wall-clock time from Time Input uses `HH:mm`. Combine it with the intended date and time zone on the server when scheduling an event. [Upstream date utilities](https://ui-sdk.dev/docs/core/date)
