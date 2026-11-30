# frozen_string_literal: true

require_relative "list_form_fields"
require_relative "popup_list_markup"

module UI
  # Renders an editable list selector with optional multiple values.
  class ComboboxComponent < PrimitiveComponent
    include ListFormFields
    include PopupListMarkup

    primitive :combobox, as: :div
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
    part :item_indicator, as: :span, props: %i[item keep_mounted]
    part :item_icon, as: :span
    part :value_icon, as: :span
    part :group, as: :div, props: %i[id]
    part :group_label, as: :div, props: %i[id group]
    part :separator, as: :div
    part :empty, as: :div, props: %i[keep_mounted]
    part :status, as: :div
    part :value, as: :span, props: %i[max_labels]
    part :arrow, as: :span
    part :form_input, as: :textarea
    part :value_input, as: :input, props: %i[value]
    part :chips, as: :div
    part :chip, as: :div, props: %i[value]
    part :chip_remove, as: :button, props: %i[value]
    part :chips_overflow, as: :span, props: %i[text]
    part :create, as: :div, props: %i[min_length text]
    part :select_all, as: :div, props: %i[id group]

    def initialize(initial_label: nil, **)
      @initial_label = initial_label
      super(**)
    end

    private

    def initial_input_value
      option(:query) || option(:default_query) ||
        (option(:multiple) ? "" : (@initial_label || option(:value) || option(:default_value)))
    end

    def initial_selection?(value)
      list_value_keys.include?(list_value_key(value))
    end

    def initial_attributes_for(slot, props)
      case slot
      when :chip_remove
        { type: "button", tabindex: "-1" }
      when :chip
        { role: "group", tabindex: "-1" }
      when :chips
        { role: "toolbar", aria: { orientation: "horizontal" } }
      when :item_indicator
        selected = props[:item] && initial_selection?(props[:item])
        { hidden: !selected && !props[:keep_mounted], aria: { hidden: "true" } }
      else
        super
      end
    end
  end
end
