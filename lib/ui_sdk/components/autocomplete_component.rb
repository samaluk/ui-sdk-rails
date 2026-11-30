# frozen_string_literal: true

require_relative "popup_list_markup"

module UI
  # Renders an input with optional suggestions while the user types.
  class AutocompleteComponent < PrimitiveComponent
    include PopupListMarkup

    primitive :autocomplete, as: :div, slot: nil
    form_value :default_value, control: :input
    part :label, as: :label
    part :input, as: :input
    part :trigger, as: :button
    part :clear, as: :button, props: %i[keep_mounted]
    part :content, as: :div,
                   props: %i[align side side_offset align_offset collision_padding arrow_padding
                             anchor container keep_mounted]
    part :viewport, as: :div
    part :header, as: :div
    part :list, as: :div
    part :item, as: :div, props: %i[value label keywords disabled group index]
    part :item_text, as: :span
    part :item_icon, as: :span
    part :group, as: :div, props: %i[id]
    part :group_label, as: :div, props: %i[id group]
    part :separator, as: :div
    part :empty, as: :div, props: %i[keep_mounted]
    part :status, as: :div
    part :arrow, as: :span

    private

    def initial_input_value
      option(:value) || option(:default_value)
    end

    def initial_attributes_for(slot, props)
      attributes = super
      return attributes unless slot == :input

      attributes.merge(name: option(:name), form: option(:form), required: option(:required))
    end
  end
end
