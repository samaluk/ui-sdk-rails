# frozen_string_literal: true

return unless defined?(UI::PrimitiveComponent)

module Tapioca
  module Dsl
    module Compilers
      # Exposes the named parts declared by an application's ViewComponents.
      class UiSdkRails < Compiler
        extend T::Generic

        ConstantType = type_member { { fixed: T.class_of(::UI::PrimitiveComponent) } }

        ATTRIBUTE_HASH = "T::Hash[T.any(::String, ::Symbol), T.untyped]"
        LIBRARY_PATH = (File.expand_path("../../..", __dir__) + File::SEPARATOR).freeze
        RESERVED_PARAMETERS = %i[body as html props arguments block].freeze

        def self.gather_constants
          descendants_of(::UI::PrimitiveComponent).select do |component|
            name = component.name
            path = name && Object.const_source_location(name)&.first
            # The gem compiler already sees signatures for library-defined setters.
            path && !File.expand_path(path).start_with?(LIBRARY_PATH) && !generated_parts(component).empty?
          end
        end

        def self.generated_parts(component)
          source = source_file(::UI::PrimitiveComponent.method(:part))
          return {} unless source

          component.part_definitions.select do |name, _|
            setter = :"with_#{name}"
            next false unless component.public_method_defined?(setter, false)

            source_file(component.instance_method(setter)) == source
          end
        end

        def self.source_file(method)
          (signature_of(method)&.method || method).source_location&.first
        end
        private_class_method :source_file

        def decorate
          root.create_path(constant) do |scope|
            self.class.generated_parts(constant).each do |name, definition|
              scope.create_method(
                "with_#{name}", parameters: parameters_for(definition), return_type: "::ViewComponent::Slot"
              )
            end
          end
        end

        private

        def parameters_for(definition)
          known_props = (definition.props.uniq - RESERVED_PARAMETERS).grep(/\A[a-z_][a-zA-Z0-9_]*\z/)
          [
            create_opt_param("body", type: "T.untyped", default: "nil"),
            create_kw_opt_param("as", type: "T.nilable(T.any(::String, ::Symbol))", default: "nil"),
            create_kw_opt_param("html", type: ATTRIBUTE_HASH, default: "{}"),
            create_kw_opt_param("props", type: ATTRIBUTE_HASH, default: "{}"),
            *known_props.map { |name| create_kw_opt_param(name.to_s, type: "T.untyped", default: "nil") },
            create_kw_rest_param("arguments", type: "T.untyped"),
            create_block_param("block", type: "T.untyped")
          ]
        end
      end
    end
  end
end
