# typed: true
# frozen_string_literal: true

require "action_view"
require "sorbet-runtime"

module UI
  # Uses the same naming and indexing Rails uses for its native form controls.
  class FormField
    extend T::Sig

    Attribute = T.type_alias { T.any(String, Symbol) }

    sig { returns(ActionView::Helpers::FormBuilder).checked(:never) }
    attr_reader :builder

    sig { returns(Attribute) }
    attr_reader :attribute

    sig do
      params(builder: ActionView::Helpers::FormBuilder, attribute: Attribute, multiple: T::Boolean).void.checked(:never)
    end
    def initialize(builder, attribute, multiple: false)
      @builder = builder
      @attribute = attribute
      @multiple = multiple
    end

    sig { returns(String) }
    def name
      builder.field_name(attribute, multiple: @multiple)
    end

    sig { returns(String) }
    def id
      builder.field_id(attribute)
    end

    sig { returns(T.untyped) }
    def value
      object = builder.object
      object.public_send(attribute) if object.respond_to?(attribute)
    end

    sig { returns(T.nilable(T::Array[String])).checked(:never) }
    def error_messages
      object = builder.object
      object.errors.full_messages_for(attribute) if object.respond_to?(:errors)
    end

    sig { returns(T::Boolean) }
    def invalid?
      Array(error_messages).any?
    end
  end

  # Optional builder for use via form_with(..., builder: UI::FormBuilder).
  class FormBuilder < ActionView::Helpers::FormBuilder
    extend T::Sig

    sig do
      type_parameters(:Component).params(
        component: T::Class[T.type_parameter(:Component)],
        attribute: FormField::Attribute,
        multiple: T::Boolean,
        options: T.untyped,
        block: T.nilable(T.proc.params(component: T.type_parameter(:Component)).returns(T.untyped))
      ).returns(ActiveSupport::SafeBuffer).checked(:never)
    end
    # rubocop:disable-next Style/ArgumentsForwarding -- Sorbet signatures name the keyword and block parameters.
    def ui_component(component, attribute, multiple: false, **options, &block)
      field = FormField.new(self, attribute, multiple: multiple)
      @template.render(T.unsafe(component).new(field: field, **options), &block)
    end
  end
end
