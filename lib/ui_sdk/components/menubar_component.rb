# frozen_string_literal: true

module UI
  # An application menu bar that contains Menu components.
  class MenubarComponent < PrimitiveComponent
    primitive :menubar

    private

    def initial_attributes_for(_slot, _props)
      orientation = option(:orientation) || "horizontal"
      { role: "menubar", "aria-orientation" => orientation, "data-orientation" => orientation,
        "data-disabled" => option(:disabled) ? "" : nil }
    end
  end
end
