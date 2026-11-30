# frozen_string_literal: true

require_relative "../disclosure_attributes"

module UI
  # A trigger and one disclosure panel.
  class CollapsibleComponent < PrimitiveComponent
    include DisclosureAttributes

    primitive :collapsible
    part :trigger, as: :button
    part :panel, as: :div, props: %i[keep_mounted hidden_until_found]

    private

    def initial_attributes_for(slot, props)
      open = option(:open)
      open = option(:default_open, false) if open.nil?
      disabled = option(:disabled)
      attributes = open_attributes(open).merge("data-disabled" => disabled ? "" : nil)
      case slot
      when :trigger
        attributes.merge(
          role: "button",
          id: part_id(:trigger),
          "aria-expanded" => (open ? "true" : "false"),
          "aria-controls" => open ? part_id(:panel) : nil,
          "aria-disabled" => disabled ? "true" : nil
        )
      when :panel
        attributes.merge(
          id: part_id(:panel),
          hidden: panel_visibility(open, props[:hidden_until_found])
        )
      else
        attributes
      end
    end
  end
end
