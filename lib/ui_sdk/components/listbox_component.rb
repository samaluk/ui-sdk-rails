# frozen_string_literal: true

require_relative "list_form_fields"

module UI
  # Renders a selectable list with single or multiple selection.
  class ListboxComponent < PrimitiveComponent
    include ListFormFields

    primitive :listbox, as: :div
    form_value :default_value
    part :item, as: :div, props: %i[value label keywords disabled index group]
    part :item_indicator, as: :span, props: %i[item keep_mounted]
    part :item_icon, as: :span
    part :group, as: :div, props: %i[id]
    part :group_label, as: :div, props: %i[id group]
    part :separator, as: :div
    part :form_input, as: :textarea
    part :value_input, as: :input, props: %i[value]

    def initialize(initial_tab_stop: nil, **)
      @initial_tab_stop = initial_tab_stop
      super(**)
    end

    private

    def initial_attributes_for(slot, props)
      case slot
      when :root
        { role: "listbox", tabindex: option(:virtual_focus) && !option(:disabled) ? "0" : "-1",
          aria: { multiselectable: option(:multiple) ? "true" : nil,
                  orientation: option(:orientation) || "vertical",
                  disabled: option(:disabled) ? "true" : nil,
                  readonly: option(:read_only) ? "true" : nil,
                  required: option(:required) ? "true" : nil } }
      when :item
        key = list_value_key(props[:value])
        selected_keys = list_value_keys
        selected = selected_keys.include?(key)
        @initial_tab_stop ||= key if selected_keys.empty? && !props[:disabled] && props[:value]
        stop = @initial_tab_stop || selected_keys.first
        focusable = !option(:virtual_focus) && !option(:disabled) && !props[:disabled] &&
                    list_value_key(stop) == key
        { role: "option", tabindex: focusable ? "0" : "-1",
          aria: { selected: selected.to_s, disabled: props[:disabled] ? "true" : nil } }
      when :item_indicator
        selected = list_value_keys.include?(list_value_key(props[:item]))
        { hidden: !props[:keep_mounted] && !selected, aria: { hidden: "true" } }
      when :separator
        { role: "presentation" }
      else
        super
      end
    end
  end
end
