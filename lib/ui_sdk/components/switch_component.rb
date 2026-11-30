# frozen_string_literal: true

require_relative "../checkable_component"

module UI
  # An on/off switch with an optional thumb part.
  class SwitchComponent < CheckableComponent
    primitive :switch, slot: nil, as: :span

    part :thumb, as: :span

    private

    def checkable_role
      "switch"
    end

    def render_content
      render_checkable(safe_join([content, *ui_parts]))
    end
  end
end
