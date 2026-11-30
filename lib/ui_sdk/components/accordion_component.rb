# frozen_string_literal: true

require_relative "../disclosure_attributes"

module UI
  # A group of independently named disclosure panels.
  class AccordionComponent < PrimitiveComponent
    include DisclosureAttributes

    primitive :accordion
    part :item, as: :div, props: %i[value disabled]
    part :header, as: :h3, props: [:value], inherit: { value: :item }
    part :trigger, as: :button, props: %i[value disabled], inherit: { value: :item }
    part :panel, as: :div, props: %i[value keep_mounted hidden_until_found], inherit: { value: :item }

    private

    def initial_attributes_for(slot, props)
      value = props[:value]
      open = Array(option(:value) || option(:default_value)).map(&:to_s).include?(value.to_s)
      disabled = option(:disabled) || props[:disabled] || parent_part_props(:item)&.dig(:disabled)
      attributes = { "data-disabled" => disabled ? "" : nil }
      return attributes if slot == :root

      attributes.merge!(open_attributes(open))
      case slot
      when :trigger
        initial_trigger_attributes(value, open, disabled, attributes)
      when :panel
        findable = props.fetch(:hidden_until_found) { option(:hidden_until_found) }
        attributes.merge(
          role: "region",
          id: part_id(:panel, value),
          "aria-labelledby" => part_id(:trigger, value),
          hidden: panel_visibility(open, findable)
        )
      else
        attributes
      end
    end

    def initial_trigger_attributes(value, open, disabled, attributes)
      panel_in_page = open || option(:keep_mounted) || option(:hidden_until_found)
      locked = open && option(:collapsible) == false
      attributes.merge(
        role: "button",
        id: part_id(:trigger, value),
        "aria-expanded" => open.to_s,
        "aria-controls" => panel_in_page ? part_id(:panel, value) : nil,
        "aria-disabled" => disabled || locked ? "true" : nil
      )
    end
  end
end
