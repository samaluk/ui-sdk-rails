# frozen_string_literal: true

require_relative "../disclosure_attributes"

module UI
  # A landmark with site links and expandable navigation panels.
  class NavigationMenuComponent < PrimitiveComponent
    include DisclosureAttributes

    primitive :navigation_menu, as: :nav
    part :list, as: :ul
    part :item, as: :li, props: [:value]
    part :trigger, as: :button, props: %i[value disabled], inherit: { value: :item }
    POPUP_PROPS = %i[side align side_offset align_offset collision_padding arrow_padding anchor container].freeze

    part :content, as: :div, props: %i[value keep_mounted hidden_until_found] + POPUP_PROPS, inherit: { value: :item }
    part :link, as: :a, props: %i[current close_on_select]
    part :link_icon, as: :span
    part :viewport, as: :div, props: POPUP_PROPS
    part :indicator, as: :div, props: [:follow_hover]

    private

    def initial_attributes_for(slot, props)
      value = props[:value]
      selected = option(:value) || option(:default_value)
      open = !selected.nil? && selected.to_s == value.to_s
      case slot
      when :root, :list
        { "data-orientation" => option(:orientation) || "horizontal" }
      when :item
        open_attributes(open)
      when :trigger
        open_attributes(open).merge(
          id: part_id(:trigger, value),
          "aria-expanded" => open.to_s,
          "aria-controls" => open ? part_id(:content, value) : nil,
          disabled: !!props[:disabled]
        )
      when :content
        open_attributes(open).merge(
          id: part_id(:content, value),
          hidden: panel_visibility(open, props[:hidden_until_found])
        )
      when :link
        { "aria-current" => props[:current] ? "page" : nil }
      when :link_icon, :indicator
        { "aria-hidden" => "true" }
      when :viewport
        { hidden: selected.nil? ? "" : nil }
      else
        super
      end
    end
  end
end
