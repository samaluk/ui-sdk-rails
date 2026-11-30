# frozen_string_literal: true

require_relative "../radio_choices"

module UI
  # One selection from a group of radios.
  class RadioGroupComponent < PrimitiveComponent
    include RadioChoices

    primitive :radio_group, slot: :group, as: :div, prefix: :radio
    form_value :default_value, control: :group

    part :item, slot: :root, as: :button, props: %i[value disabled]
    part :indicator, as: :span, props: %i[value keep_mounted]
    part :input, as: :input, props: %i[value disabled]

    private

    def initial_attributes_for(slot, props)
      case slot.to_s
      when "group"
        initial_group_attrs
      when "input"
        radio_input_attrs(props)
      when "indicator"
        checked = props[:value].to_s == initial_value
        checked_state_attributes(checked).merge(hidden: (!checked && !props[:keep_mounted]) || nil).compact
      else
        initial_radio_attrs(props)
      end
    end
  end
end
