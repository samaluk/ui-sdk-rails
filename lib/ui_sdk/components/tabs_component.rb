# frozen_string_literal: true

require_relative "../disclosure_attributes"

module UI
  # A named collection of tabs with their panels and optional indicator.
  class TabsComponent < PrimitiveComponent
    include DisclosureAttributes

    primitive :tabs
    part :list, as: :div
    part :tab, as: :button, props: %i[value disabled]
    part :tab_icon, as: :span
    part :indicator, as: :div, props: [:follow_hover]
    part :panel, as: :div, props: %i[value keep_mounted hidden_until_found]

    def initialize(first_enabled_value: nil, **arguments)
      @first_enabled_value = first_enabled_value
      super(**arguments)
    end

    private

    def initial_attributes_for(slot, props)
      orientation = option(:orientation) || "horizontal"
      attributes = { "data-orientation" => orientation, "data-activation-direction" => "none" }
      case slot
      when :list
        attributes.merge(role: "tablist", "aria-orientation" => orientation.to_s == "vertical" ? orientation : nil)
      when :tab
        initial_tab_attributes(props, attributes)
      when :panel
        initial_panel_attributes(props, attributes)
      when :tab_icon
        { "aria-hidden" => "true" }
      when :indicator
        attributes.merge(role: "presentation", "aria-hidden" => "true")
      else
        attributes
      end
    end

    def initial_tab_attributes(props, attributes)
      value = props[:value]
      selected = initial_selected?(value)
      disabled = props[:disabled]
      attributes.merge(
        role: "tab",
        id: part_id(:tab, value),
        tabindex: selected ? "0" : "-1",
        "aria-selected" => selected.to_s,
        "aria-disabled" => disabled ? "true" : nil,
        "aria-controls" => selected ? part_id(:panel, value) : nil,
        "data-selected" => selected ? "" : nil,
        "data-disabled" => disabled ? "" : nil
      )
    end

    def initial_panel_attributes(props, attributes)
      value = props[:value]
      selected = initial_selected?(value)
      findable = props.fetch(:hidden_until_found) { option(:hidden_until_found) }
      attributes.merge(
        role: "tabpanel",
        id: part_id(:panel, value),
        "aria-labelledby" => part_id(:tab, value),
        hidden: panel_visibility(selected, findable),
        "data-selected" => selected ? "" : nil
      )
    end

    def initial_selected?(value)
      selected = option(:value) || option(:default_value) || @first_enabled_value ||
                 configured_parts(:tab).find { |props| !props[:disabled] }&.fetch(:value, nil)
      !selected.nil? && selected.to_s == value.to_s
    end
  end
end
