# frozen_string_literal: true

module UI
  # A group of toggles sharing roving focus and selection.
  class ToggleGroupComponent < PrimitiveComponent
    primitive :toggle_group, slot: :group, as: :div, prefix: :toggle

    def initialize(initial_tab_stop: true, **)
      @initial_tab_stop = initial_tab_stop
      super(**)
    end

    def choice(value:, disabled: false, **, &)
      selection = Array(option(:value) || option(:default_value)).map(&:to_s)
      @first_enabled ||= value.to_s unless disabled
      pressed = selection.include?(value.to_s)
      stop = selection.first || @first_enabled if @initial_tab_stop
      render(
        ToggleComponent.new(
          **, value: value, disabled: disabled,
              initial_pressed: pressed, initial_tabindex: (value.to_s == stop && !disabled ? "0" : "-1")
        ),
        &
      )
    end

    private

    def initial_attributes_for(_slot, _props)
      orientation = option(:orientation).to_s == "vertical" ? "vertical" : "horizontal"
      {
        role: "group",
        "data-orientation" => orientation,
        "data-disabled" => ("" if option(:disabled))
      }.compact
    end
  end
end
