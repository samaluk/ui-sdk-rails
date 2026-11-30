# typed: true
# frozen_string_literal: true

require_relative "choice_attributes"

module UI
  # Renders a group choice and its native radio input together.
  module RadioChoices
    extend T::Sig

    include ChoiceAttributes

    sig do
      params(
        value: T.untyped, disabled: T.nilable(T::Boolean), html: T::Hash[T.any(String, Symbol), T.untyped],
        label: T.untyped, label_html: T::Hash[T.any(String, Symbol), T.untyped],
        input_html: T::Hash[T.any(String, Symbol), T.untyped],
        indicator_html: T.nilable(T::Hash[T.any(String, Symbol), T.untyped]),
        indicator_props: T::Hash[T.any(String, Symbol), T.untyped], through: T::Boolean, block: T.untyped
      ).returns(ActiveSupport::SafeBuffer)
    end
    def choice(value:, disabled: false, html: {}, label: nil, label_html: {}, input_html: {}, indicator_html: nil,
               indicator_props: {}, through: false, &block)
      T.bind(self, T.all(PrimitiveComponent, RadioChoices))
      if through
        html = merge_attributes(html, data: { ui_for: id })
        input_html = merge_attributes(input_html, data: { ui_for: id })
      end
      if indicator_html
        indicator = render_part(:indicator, html: indicator_html, value: value, props: indicator_props)
        body = safe_join([indicator, (helpers.capture(&block) if block)])
        button = render_part(:item, body, value: value, disabled: disabled, html: html)
      else
        button = render_part(:item, value: value, disabled: disabled, html: html, &block)
      end
      button = helpers.tag.label(safe_join([button, label], " "), **label_html) if label
      safe_join([button, render_part(:input, value: value, disabled: disabled, html: input_html)])
    end

    private

    sig { returns(T.nilable(String)) }
    def initial_value
      T.bind(self, PrimitiveComponent)
      return option(:value)&.to_s if options.key?(:value)

      option(:default_value)&.to_s
    end

    sig { params(props: T::Hash[Symbol, T.untyped]).returns(T::Hash[T.any(Symbol, String), T.untyped]) }
    def initial_radio_attrs(props)
      T.bind(self, T.all(PrimitiveComponent, RadioChoices))
      value = props[:value]&.to_s
      disabled = props[:disabled] || option(:disabled)
      @first_enabled ||= value unless disabled

      {
        type: "button",
        role: "radio",
        "aria-checked" => (value == initial_value).to_s,
        "aria-disabled" => ("true" if disabled),
        "data-disabled" => ("" if disabled),
        "data-readonly" => ("" if option(:read_only)),
        "data-required" => ("" if option(:required)),
        tabindex: (disabled || value != (initial_value || @first_enabled) ? "-1" : "0"),
        disabled: (true if props[:disabled])
      }.compact.merge(checked_state_attributes(value == initial_value))
    end

    sig { returns(T::Hash[T.any(Symbol, String), String]) }
    def initial_group_attrs
      T.bind(self, T.all(PrimitiveComponent, RadioChoices))
      {
        role: "radiogroup",
        "aria-required" => ("true" if option(:required)),
        "aria-readonly" => ("true" if option(:read_only))
      }.compact.merge(group_flags)
    end

    sig { params(props: T::Hash[Symbol, T.untyped]).returns(T::Hash[T.any(Symbol, String), T.untyped]) }
    def radio_input_attrs(props)
      T.bind(self, T.all(PrimitiveComponent, RadioChoices))
      value = props[:value]&.to_s
      hidden_control_attributes(
        type: "radio",
        name: option(:name) || (id if option(:required)),
        value: value,
        checked: value == initial_value,
        disabled: props[:disabled] || option(:disabled)
      )
    end
  end
end
