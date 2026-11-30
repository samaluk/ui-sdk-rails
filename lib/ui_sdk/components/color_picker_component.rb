# frozen_string_literal: true

require_relative "../color_picker_presentation"

module UI
  # Composable controls for viewing and editing a CSS color.
  class ColorPickerComponent < PrimitiveComponent
    include ColorPickerPresentation

    primitive :color_picker, as: :div
    part :area, as: :div, props: %i[x y]
    part :area_thumb, as: :div, props: %i[x y], inherit: { x: :area, y: :area }
    part :area_canvas, as: :canvas, props: %i[x y], inherit: { x: :area, y: :area }
    part :slider, as: :div, props: %i[channel orientation]
    part :slider_thumb, as: :div, props: %i[channel orientation], inherit: { channel: :slider, orientation: :slider }
    part :input, as: :input
    part :channel_input, as: :input, props: [:channel]
    part :swatch, as: :span
    part :eye_dropper, as: :button
    part :swatches, as: :div
    part :swatch_item, as: :button, props: [:value]
    part :hidden_input, as: :input

    form_value :default_value, control: :input

    private

    def initial_attributes_for(slot, props)
      case slot
      when :root
        super.merge(role: "group")
      when :area
        super.merge(style: initial_area_style(props))
      when :slider_thumb
        super.merge(initial_color_slider(props))
      when :area_canvas
        super.merge(aria: { hidden: "true" })
      when :input
        super.merge(type: "text", value: initial_color, disabled: option(:disabled), readonly: option(:read_only))
      when :hidden_input
        super.merge(
          type: "hidden", name: option(:name), value: initial_color,
          form: option(:form), disabled: option(:disabled)
        )
      else
        super
      end
    end

    def initial_color
      option(:value) || option(:default_value) || "#000000"
    end
  end
end
