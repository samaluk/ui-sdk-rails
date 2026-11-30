# frozen_string_literal: true

require "action_view"

module UI
  # Uses the same naming and indexing Rails uses for its native form controls.
  class FormField
    attr_reader :builder, :attribute

    def initialize(builder, attribute, multiple: false)
      @builder = builder
      @attribute = attribute
      @multiple = multiple
    end

    def name
      builder.field_name(attribute, multiple: @multiple)
    end

    def id
      builder.field_id(attribute)
    end

    def value
      object = builder.object
      object.public_send(attribute) if object.respond_to?(attribute)
    end

    def error_messages
      object = builder.object
      object.errors.full_messages_for(attribute) if object.respond_to?(:errors)
    end

    def invalid?
      Array(error_messages).any?
    end
  end

  # Optional builder for use via form_with(..., builder: UI::FormBuilder).
  class FormBuilder < ActionView::Helpers::FormBuilder
    def ui_component(component, attribute, multiple: false, **, &)
      field = FormField.new(self, attribute, multiple: multiple)
      @template.render(component.new(field: field, **), &)
    end
  end
end
