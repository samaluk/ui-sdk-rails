# frozen_string_literal: true

require_relative "list_form_fields"

module UI
  # Renders a button and popup list for selecting form values.
  class SelectComponent < PrimitiveComponent
    include ListFormFields

    primitive :select, as: :div

    part :label, as: :label
    part :trigger, as: :button, props: %i[disabled named]
    part :value, as: :span, props: %i[placeholder max_labels text]
    part :clear, as: :button, props: %i[keep_mounted]
    part :input, as: :input
    part :content, as: :div,
                   props: %i[
                     side align side_offset align_offset collision_padding arrow_padding
                     container anchor align_item_with_trigger initial_focus final_focus keep_mounted
                   ]
    part :viewport, as: :div
    part :list, as: :div
    part :item, as: :div, props: %i[value label disabled index group]
    part :item_text, as: :span, props: %i[id text write]
    part :item_indicator, as: :span, props: %i[id item keep_mounted]
    part :item_icon, as: :span
    part :value_icon, as: :span
    part :group, as: :div, props: %i[id]
    part :group_label, as: :div, props: %i[group]
    part :separator, as: :div
    part :empty, as: :div, props: %i[stash]
    part :status, as: :div
    part :select_all, as: :div, props: %i[id group]
    part :arrow, as: :span
    part :scroll_up_arrow, as: :div
    part :scroll_down_arrow, as: :div
    part :form_input, as: :textarea
    part :value_input, as: :input, props: %i[value]

    form_value :default_value, control: :trigger

    def initialize(initial_list: false, **)
      @initial_list = initial_list
      super(**)
    end

    private

    def initial_attributes_for(slot, props)
      opened = option(:open).nil? ? option(:default_open).present? : option(:open).present?
      selected = list_value_keys
      case slot
      when :label
        { id: "#{id}-label", for: "#{id}-trigger" }
      when :trigger
        { id: "#{id}-trigger", role: "combobox", type: "button",
          disabled: props[:disabled] || option(:disabled),
          aria: { expanded: opened, haspopup: "listbox", labelledby: props[:named] ? nil : "#{id}-label",
                  controls: if opened
                              "#{id}-#{@initial_list ? 'list' : 'content'}"
                            end, required: option(:required) ? true : nil,
                  readonly: option(:read_only) ? true : nil } }
      when :content
        { id: "#{id}-content", hidden: !opened, role: @initial_list ? nil : "listbox",
          aria: { labelledby: @initial_list ? nil : "#{id}-label",
                  multiselectable: !@initial_list && option(:multiple) ? true : nil } }
      when :list
        # The core parks focus here if the focused option leaves the list.
        { id: "#{id}-list", role: "listbox", tabindex: -1,
          aria: { labelledby: "#{id}-label", multiselectable: option(:multiple) ? true : nil } }
      when :item
        { role: "option", tabindex: -1,
          aria: { selected: selected.include?(list_value_key(props[:value])),
                  disabled: props[:disabled] ? true : nil } }
      when :item_indicator, :item_icon, :value_icon, :arrow
        { aria: { hidden: true } }
      when :scroll_up_arrow, :scroll_down_arrow
        { aria: { hidden: true }, hidden: true }
      when :group
        { role: "group" }
      when :clear
        { type: "button", hidden: selected.empty? || option(:disabled).present? || option(:read_only).present? }
      else
        super
      end
    end
  end
end
