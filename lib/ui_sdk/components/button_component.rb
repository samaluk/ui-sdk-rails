# frozen_string_literal: true

module UI
  # The UI SDK action behavior on a native button, link, or custom element.
  class ButtonComponent < PrimitiveComponent
    primitive :button, as: :button

    private

    def initial_attributes_for(_slot, _props)
      disabled = option(:disabled)
      focusable = option(:focusable_when_disabled)
      custom_button = !%w[button a].include?(@root_tag.to_s)
      tabindex = if disabled && !focusable && @root_tag.to_s != "button"
                   "-1"
                 elsif custom_button
                   "0"
                 end
      {
        type: (option(:type) || "button" if @root_tag.to_s == "button"),
        role: ("button" if custom_button),
        "aria-disabled" => ("true" if disabled),
        "data-disabled" => ("" if disabled),
        disabled: (true if disabled && !focusable && @root_tag.to_s == "button"),
        tabindex: tabindex
      }.compact
    end
  end
end
