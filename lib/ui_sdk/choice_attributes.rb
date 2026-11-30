# frozen_string_literal: true

module UI
  # Shared initial HTML for choice controls and their associated form inputs.
  module ChoiceAttributes
    HIDDEN_CONTROL_STYLE = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;" \
                           "overflow:hidden;clip-path:inset(50%);white-space:nowrap;opacity:0;pointer-events:none"

    private

    def checked_state_attributes(checked)
      case checked
      when true then { "data-checked" => "" }
      when false then { "data-unchecked" => "" }
      else { "data-indeterminate" => "" }
      end
    end

    def group_flags
      {
        "aria-disabled" => ("true" if option(:disabled)),
        "data-disabled" => ("" if option(:disabled)),
        "data-readonly" => ("" if option(:read_only)),
        "data-required" => ("" if option(:required))
      }.compact
    end

    def hidden_control_attributes(type:, checked: false, name: option(:name), value: nil, disabled: option(:disabled),
                                  required: option(:required))
      {
        type: type,
        name: name,
        value: value,
        form: option(:form),
        checked: checked || nil,
        disabled: disabled || nil,
        required: required || nil,
        "aria-hidden" => "true",
        tabindex: "-1",
        style: HIDDEN_CONTROL_STYLE
      }.compact
    end
  end
end
