# frozen_string_literal: true

module UI
  # An accessible separator or a purely decorative rule.
  class SeparatorComponent < PrimitiveComponent
    primitive :separator, as: :div

    private

    def initial_attributes_for(_slot, _props)
      orientation = option(:orientation).to_s == "vertical" ? "vertical" : "horizontal"
      {
        role: (option(:decorative) ? "none" : "separator"),
        "aria-orientation" => (orientation unless option(:decorative)),
        "data-orientation" => orientation
      }.compact
    end
  end
end
