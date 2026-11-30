# frozen_string_literal: true

require_relative "../checkable_component"

module UI
  # A checkbox with checked and indeterminate states.
  class CheckboxComponent < CheckableComponent
    primitive :checkbox, slot: nil, as: :span

    part :indicator, as: :span, props: [:keep_mounted]

    private

    def render_content
      render_checkable(safe_join([content, *ui_parts]))
    end

    def initial_attributes_for(slot, props)
      attributes = super
      return attributes unless slot.to_s == "indicator" && checked_state == false && !props[:keep_mounted]

      attributes.merge(hidden: true)
    end
  end
end
