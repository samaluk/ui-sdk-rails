# frozen_string_literal: true

module UI
  # An independent toggle or an item in a toggle group.
  class ToggleComponent < PrimitiveComponent
    primitive :toggle, as: :button

    part :icon, as: :span

    def initialize(initial_pressed: nil, initial_tabindex: nil, **)
      @initial_pressed = initial_pressed
      @initial_tabindex = initial_tabindex
      super(**)
    end

    private

    def initial_attributes_for(slot, _props)
      return {} unless slot.to_s == "root"

      pressed = if @initial_pressed.nil?
                  option(:pressed).nil? ? option(:default_pressed) : option(:pressed)
                else
                  @initial_pressed
                end
      mixed = pressed.to_s == "mixed"
      custom_button = !%w[button a].include?(@root_tag.to_s)
      {
        role: ("button" if custom_button),
        type: (@root_tag.to_s == "button" ? "button" : nil),
        "aria-pressed" => (mixed ? "mixed" : (!!pressed).to_s),
        "data-pressed" => ("" if pressed && !mixed),
        "data-mixed" => ("" if mixed),
        "aria-disabled" => ("true" if option(:disabled)),
        "data-disabled" => ("" if option(:disabled)),
        disabled: (true if option(:disabled) && !option(:focusable_when_disabled) && @root_tag.to_s == "button"),
        tabindex: @initial_tabindex || ("0" if custom_button)
      }.compact
    end
  end
end
