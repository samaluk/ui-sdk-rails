# frozen_string_literal: true

module UI
  # Renders a popup of actions and related checkable choices.
  class MenuComponent < PrimitiveComponent
    primitive :menu, as: :div, slot: nil

    part :trigger, as: :button, props: %i[id disabled focusable_when_disabled payload shortcut]
    part :content, as: :div,
                   props: %i[
                     side align side_offset align_offset collision_padding arrow_padding
                     container anchor final_focus keep_mounted
                   ]
    part :viewport, as: :div
    part :arrow, as: :span
    part :item, as: :div, props: %i[id value label disabled destructive shortcut close_on_select]
    part :group, as: :div, props: %i[id]
    part :group_label, as: :div, props: %i[group]
    part :separator, as: :div
    part :shortcut, as: :span
    part :context_trigger, as: :div, props: %i[id disabled payload]
    part :checkbox_item, as: :div, props: %i[value label disabled checked default_checked close_on_select]
    part :radio_group, as: :div, props: %i[id name unnamed value default_value]
    part :radio_item, as: :div, props: %i[group value label disabled close_on_select]
    part :item_indicator, as: :span, props: %i[id item item_key group keep_mounted]
    part :item_icon, as: :span, props: %i[item]

    def initialize(initial_trigger_attributes: {}, **)
      @initial_trigger_attributes = initial_trigger_attributes
      super(**)
    end

    private

    def initial_attributes_for(slot, props)
      opened = option(:open).nil? ? option(:default_open).present? : option(:open).present?
      case slot
      when :trigger
        { id: "#{id}-trigger", type: "button", disabled: props[:disabled],
          aria: { haspopup: "menu", expanded: opened,
                  controls: opened ? "#{id}-content" : nil } }.deep_merge(@initial_trigger_attributes)
      when :content
        { id: "#{id}-content", role: "menu", tabindex: -1, hidden: !opened,
          aria: { labelledby: "#{id}-trigger" },
          data: { ui_presence: option(:submenu) ? "detach" : nil } }
      when :item
        { role: "menuitem", tabindex: -1, aria: { disabled: props[:disabled] ? true : nil } }
      when :checkbox_item
        checked = props[:checked].nil? ? props[:default_checked].present? : props[:checked]
        { role: "menuitemcheckbox", tabindex: -1, aria: { checked: checked } }
      when :radio_item
        { role: "menuitemradio", tabindex: -1 }
      when :group, :radio_group
        { role: "group" }
      when :separator
        { role: "separator", aria: { orientation: "horizontal" } }
      when :item_indicator, :item_icon, :shortcut, :arrow
        { aria: { hidden: true } }
      else
        super
      end
    end
  end
end
