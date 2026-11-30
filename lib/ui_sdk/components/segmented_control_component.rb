# frozen_string_literal: true

require_relative "../radio_choices"

module UI
  # A radio group that can follow selection with a measured indicator.
  class SegmentedControlComponent < PrimitiveComponent
    include RadioChoices

    primitive :segmented_control, as: :div
    form_value :default_value, control: :root

    part :item, as: :button, props: %i[value disabled]
    part :indicator, as: :span, props: [:follow_hover]
    part :input, as: :input, props: %i[value disabled]

    private

    def initial_attributes_for(slot, props)
      orientation = option(:orientation).to_s == "vertical" ? "vertical" : "horizontal"
      case slot.to_s
      when "root"
        initial_group_attrs.merge("aria-orientation" => orientation, "data-orientation" => orientation)
      when "input"
        radio_input_attrs(props)
      when "indicator"
        { role: "presentation", "data-orientation" => orientation, "data-activation-direction" => "none" }
      else
        initial_radio_attrs(props)
      end
    end
  end
end
