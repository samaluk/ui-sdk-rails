# Numbers

Format a Rails number for the reader while submitting a canonical value.

Use Number Input for localized editing, Slider for a bounded interactive value, and Progress or Meter to display a measurement. The browser behavior uses the pinned number utilities internally. The upstream standalone helpers, including `parseNumber`, `formatNumber`, and `stepValue`, live under `@ui-sdk/core/number`. [Number Input](../../primitives/inputs.md#number-input) · [Gauges and ranges](../../primitives/visuals.md)

## Display a localized amount

Give the visible control a label. Use the same currency, decimal precision, and locale in the Rails display and browser formatter. The Number Input sends the canonical value separately from its display text.

```erb
<% amount = 1480.50 %>
<label for="deposit-control">Security deposit</label>
<%= render UI::NumberInputComponent.new(
  id: "deposit",
  name: "lease[deposit]",
  default_value: amount,
  display_value: number_to_currency(amount, unit: "€", separator: ",", delimiter: ".", format: "%n %u"),
  locale: "de-DE",
  format: { style: "currency", currency: "EUR" },
  min: 0,
  step: 0.01
) do |number| %>
  <%= number.render_part(:control) %>
<% end %>
```

Here the visible control reads `1.480,50 €`. The submitted string represents `1480.5`. Validate range and precision in Rails, and store money in a decimal column or as integer minor units. Use Rails number helpers when displaying values on the server and native `Intl.NumberFormat` for additional browser readouts. For updating a control from JavaScript, pass the numeric value in `updateOptions`. [State and events](../../usage.md#state-and-dom-events) · [Upstream number utilities](https://ui-sdk.dev/docs/core/number)
