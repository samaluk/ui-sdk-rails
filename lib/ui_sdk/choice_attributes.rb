# typed: true
# frozen_string_literal: true

require "sorbet-runtime"

module UI
  # Shared initial HTML for choice controls and their associated form inputs.
  module ChoiceAttributes
    extend T::Sig

    HIDDEN_CONTROL_STYLE = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;" \
                           "overflow:hidden;clip-path:inset(50%);white-space:nowrap;opacity:0;pointer-events:none"

    private

    sig { params(checked: T.any(T::Boolean, Symbol)).returns(T::Hash[String, String]) }
    def checked_state_attributes(checked)
      case checked
      when true then { "data-checked" => "" }
      when false then { "data-unchecked" => "" }
      else { "data-indeterminate" => "" }
      end
    end

    sig { returns(T::Hash[String, String]) }
    def group_flags
      {
        "aria-disabled" => ("true" if choice_option(:disabled)),
        "data-disabled" => ("" if choice_option(:disabled)),
        "data-readonly" => ("" if choice_option(:read_only)),
        "data-required" => ("" if choice_option(:required))
      }.compact
    end

    sig do
      params(type: String, checked: T::Boolean, name: T.untyped, value: T.untyped, disabled: T.untyped,
             required: T.untyped).returns(T::Hash[T.any(Symbol, String), T.untyped])
    end
    def hidden_control_attributes(type:, checked: false, name: choice_option(:name), value: nil,
                                  disabled: choice_option(:disabled), required: choice_option(:required))
      {
        type: type,
        name: name,
        value: value,
        form: choice_option(:form),
        checked: checked || nil,
        disabled: disabled || nil,
        required: required || nil,
        "aria-hidden" => "true",
        tabindex: "-1",
        style: HIDDEN_CONTROL_STYLE
      }.compact
    end

    sig { params(name: Symbol).returns(T.untyped) }
    def choice_option(name)
      T.bind(self, PrimitiveComponent)
      option(name)
    end
  end
end
