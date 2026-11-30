# frozen_string_literal: true

module UI
  # A horizontal or vertical group of interactive controls.
  class ToolbarComponent < PrimitiveComponent
    primitive :toolbar
    part :button, as: :button, props: %i[disabled focusable_when_disabled group_disabled]
    part :link, as: :a, props: [:group_disabled]
    part :input, as: :input, props: %i[disabled focusable_when_disabled group_disabled]
    part :group, as: :div, props: [:disabled]
    part :separator, as: :span

    private

    def initial_attributes_for(slot, props)
      orientation = option(:orientation) || "horizontal"
      disabled = option(:disabled) || props[:group_disabled] || props[:disabled]
      case slot
      when :root
        { role: "toolbar", "aria-orientation" => orientation, "data-disabled" => disabled ? "" : nil }
      when :group
        { role: "group", "data-disabled" => disabled ? "" : nil }
      when :separator
        across = orientation.to_s == "horizontal" ? "vertical" : "horizontal"
        { role: "separator", "aria-orientation" => across, "data-orientation" => across }
      else
        aria_disabled = disabled && props.fetch(:focusable_when_disabled, true)
        attributes = { "aria-disabled" => aria_disabled ? "true" : nil, "data-disabled" => disabled ? "" : nil }
        attributes[:readonly] = aria_disabled && slot == :input
        attributes[:disabled] = disabled && !aria_disabled && slot != :link
        attributes
      end
    end
  end
end
