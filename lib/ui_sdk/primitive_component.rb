# typed: true
# frozen_string_literal: true

require "securerandom"
require "active_support/core_ext/string/inflections"
require "sorbet-runtime"
require "view_component"

module UI
  # Renders a semantic owner element and its independently configurable parts.
  class PrimitiveComponent < ViewComponent::Base
    extend T::Sig

    Name = T.type_alias { T.any(String, Symbol) }
    Attributes = T.type_alias { T::Hash[Name, T.untyped] }
    Options = T.type_alias { T::Hash[Symbol, T.untyped] }
    ElementId = T.type_alias { T.any(String, Symbol, Integer) }
    VOID_ELEMENTS = %w[area base br col embed hr img input link meta param source track wbr].freeze
    PartDefinition = Struct.new(:slot, :tag, :props, :html, :inherit, keyword_init: true)
    FormDefinition = Struct.new(:option, :control, :coerce, keyword_init: true)
    Part = Struct.new(:definition, :tag, :props, :html, keyword_init: true)

    # Wraps a part's captured template so it participates in ViewComponent slots.
    class PartComponent < ViewComponent::Base
      extend T::Sig

      sig { params(owner: PrimitiveComponent, part: Part, body: T.untyped).void }
      def initialize(owner, part, body)
        super()
        @owner = owner
        @part = part
        @body = body
      end

      sig { returns(ActiveSupport::SafeBuffer) }
      def call
        @owner.render_configured_part(@part) { content || @body }
      end
    end

    class_attribute :primitive_definition, instance_writer: false
    class_attribute :part_definitions, default: {}, instance_writer: false
    class_attribute :form_definition, instance_writer: false

    renders_many :ui_parts, lambda { |name, body = nil, **arguments|
      T.bind(self, PrimitiveComponent)
      part = configure_part(name, **arguments)
      @configured_parts << part
      PartComponent.new(self, part, body)
    }

    # `slot: nil` renders a controller wrapper around separately marked parts.
    sig do
      params(name: Name, as: Name, slot: T.nilable(Name), props: T::Array[Name], html: Attributes, prefix: Name)
        .returns([String, PartDefinition, String]).checked(:never)
    end
    def self.primitive(name, as: :div, slot: :root, props: [], html: {}, prefix: name)
      self.primitive_definition = [
        name.to_s.dasherize,
        PartDefinition.new(slot: slot && part_key(slot), tag: as, props: props.map { |key| part_key(key) }, html: html),
        prefix.to_s.dasherize
      ]
    end

    sig do
      params(name: Name, as: Name, slot: Name, props: T::Array[Name], html: Attributes, inherit: Attributes)
        .returns(Symbol).checked(:never)
    end
    def self.part(name, as: :div, slot: name, props: [], html: {}, inherit: {})
      key = part_key(name)
      definition = PartDefinition.new(
        slot: part_key(slot),
        tag: as,
        props: props.map { |prop| part_key(prop) },
        html: html,
        inherit: inherit
      )
      self.part_definitions = T.must(part_definitions).merge(key => definition)
      # Sorbet associates a bare sig with the next def, so attach this one at runtime.
      send(:sig) do
        T.unsafe(self).params(
          body: T.untyped, as: T.nilable(Name), html: Attributes, props: Attributes,
          arguments: T.untyped, block: T.untyped
        ).returns(ViewComponent::Slot).checked(:never)
      end
      define_method("with_#{key}") do |body = nil, as: nil, html: {}, props: {}, **arguments, &block|
        T.bind(self, PrimitiveComponent)
        with_ui_part(key, body, as: as, html: html, props: props, **arguments, &block)
      end
    end

    # Bind a model value as an uncontrolled initial value by default. An
    # explicit option always supersedes a value derived from a model field.
    sig { params(option: Name, control: Name, coerce: T.untyped).returns(FormDefinition).checked(:never) }
    def self.form_value(option, control: :root, coerce: nil)
      self.form_definition = FormDefinition.new(option: part_key(option), control: part_key(control), coerce: coerce)
    end

    sig { params(name: T.untyped).returns(Symbol) }
    def self.part_key(name)
      name.to_s.underscore.to_sym
    end

    sig { returns(ElementId).checked(:never) }
    attr_reader :id

    sig { returns(Options) }
    attr_reader :options

    sig { returns(T.nilable(FormField)).checked(:never) }
    attr_reader :field

    sig do
      params(id: T.nilable(ElementId), as: T.nilable(Name), html: Attributes, props: Attributes, options: Attributes,
             field: T.nilable(FormField), primitive_options: T.untyped).void.checked(:never)
    end
    def initialize(id: nil, as: nil, html: {}, props: {}, options: {}, field: nil, **primitive_options)
      super()
      @name, @root, @prefix = primitive_definition || raise(ArgumentError, "declare a primitive on #{self.class}")
      @root_tag = as || @root.tag
      @root_html = html
      @root_props = normalize_keys(props)
      @field = field
      authored_id = @root.slot && (html[:id] || html["id"])
      @id = id || authored_id || field&.id || "ui-sdk-#{@name}-#{SecureRandom.hex(8)}"
      @options = normalize_keys(options).merge(normalize_keys(primitive_options))
      @configured_parts = T.let([], T::Array[Part])
      @part_stack = T.let([], T::Array[[Symbol, Options]])
      apply_form_options
    end

    sig { returns(ActiveSupport::SafeBuffer) }
    def call
      rendered = render_content unless VOID_ELEMENTS.include?(@root_tag.to_s)
      render_element(@root, @root_tag, @root_props, @root_html, rendered, owner: true)
    end

    sig { params(name: Name, fallback: T.untyped).returns(T.untyped).checked(:never) }
    def option(name, fallback = nil)
      options.fetch(self.class.part_key(name), fallback)
    end

    sig do
      params(name: Name, body: T.untyped, arguments: T.untyped, block: T.nilable(T.proc.params(part: T.untyped)
        .returns(T.untyped))).returns(ActiveSupport::SafeBuffer).checked(:never)
    end
    def render_part(name, body = nil, **arguments, &block)
      part = configure_part(name, **arguments)
      render_configured_part(part) { block ? helpers.capture(self, &block) : body }
    end

    # ViewComponent slots render in the order in which they were populated.
    # Inline parts can be placed inside any HTML layout in the render block.
    sig { returns(T.untyped) }
    def render_content
      safe_join([content, *ui_parts].compact)
    end

    sig { params(name: Name).returns(T::Array[Options]).checked(:never) }
    def configured_parts(name)
      definition = T.must(part_definitions).fetch(self.class.part_key(name))
      @configured_parts.filter_map { |part| part.props if part.definition == definition }
    end

    sig { params(slot: T.nilable(Name)).returns(T.nilable(Options)) }
    def parent_part_props(slot)
      key = self.class.part_key(slot)
      entry = @part_stack.reverse_each.find { |name, _| name == key }
      entry && entry[1]
    end

    sig { params(_slot: Symbol, _props: Options).returns(Attributes) }
    def initial_attributes_for(_slot, _props)
      {}
    end

    sig { params(_slot: Symbol, _props: Options).returns(T.untyped) }
    def initial_body_for(_slot, _props)
      nil
    end

    sig { params(part: Part, block: T.proc.returns(T.untyped)).returns(ActiveSupport::SafeBuffer) }
    def render_configured_part(part, &block)
      props = effective_props(part)
      @part_stack << [part.definition.slot, props]
      begin
        rendered = block.call
        rendered = initial_body_for(part.definition.slot, props) if rendered.nil?
      ensure
        @part_stack.pop
      end
      render_element(part.definition, part.tag, part.props, part.html, rendered, effective_props: props)
    end

    private

    sig { void }
    def apply_form_options
      native_field = field
      binding = form_definition
      return unless native_field && binding

      @options[:name] = native_field.name unless @options.key?(:name)
      key = binding.option
      return if @options.key?(key) || native_field.value.nil?

      coercion = binding.coerce
      @options[key] = coercion ? coercion.call(native_field.value) : native_field.value
    end

    sig do
      params(name: Name, as: T.nilable(Name), props: Attributes, html: Attributes, keywords: T.untyped)
        .returns(Part).checked(:never)
    end
    def configure_part(name, as: nil, props: {}, html: {}, **keywords)
      definition = T.must(part_definitions).fetch(self.class.part_key(name))
      prop_keywords, html_keywords = keywords.partition { |key, _| definition.props.include?(self.class.part_key(key)) }
      Part.new(
        definition: definition,
        tag: as || definition.tag,
        props: normalize_keys(prop_keywords.to_h).merge(normalize_keys(props)),
        html: merge_attributes(html_keywords.to_h, html)
      )
    end

    sig { params(part: Part).returns(Options) }
    def effective_props(part)
      part.definition.inherit.each_with_object(part.props.dup) do |(key, source), resolved|
        key = self.class.part_key(key)
        next if resolved.key?(key)

        parent_slot, prop_name = source.to_s.split(".", 2)
        parent = parent_part_props(parent_slot)
        parent_key = prop_name ? self.class.part_key(prop_name) : key
        resolved[key] = parent[parent_key] if parent&.key?(parent_key)
      end
    end

    sig do
      params(definition: PartDefinition, tag_name: Name, props: Options, html: Attributes, body: T.untyped,
             owner: T::Boolean, effective_props: Options).returns(ActiveSupport::SafeBuffer).checked(:never)
    end
    def render_element(definition, tag_name, props, html, body, owner: false, effective_props: props)
      slot_name = definition.slot.to_s.dasherize
      authored = merge_attributes(definition.html || {}, html)
      generated = definition.slot ? merge_attributes(initial_attributes_for(definition.slot, effective_props)) : {}
      if definition.slot
        data_slot = definition.slot == :root ? @prefix : "#{@prefix}-#{slot_name}"
        generated = merge_attributes({ data: { slot: data_slot } }, generated)
      end
      authored = merge_attributes(form_attributes(definition.slot, owner, generated), authored)
      generated[:aria]&.delete(:labelledby) if authored.dig(:aria, :label).to_s.strip.present?
      native = tag_name.to_s == "button" ? { "type" => "button" } : {}
      attributes = merge_attributes(native, generated, authored)
      data = (attributes[:data] ||= {})
      data[:ui_part] = slot_name
      data[:ui_props] = javascript_json(props) unless props.empty?
      computed = attribute_names(merge_attributes(generated)) - attribute_names(authored)
      data[:ui_ssr_attributes] = computed.join(" ") unless computed.empty?
      if owner
        attributes["id"] ||= owner_id
        data[:controller] = merge_tokens(data[:controller], "ui")
        data[:ui_primitive_value] = @name
        data[:ui_options_value] = javascript_json(options)
        data[:ui_instance_id] = id
      end
      render_html_tag(tag_name, body, attributes)
    end

    sig { returns(ElementId).checked(:never) }
    def owner_id
      binding = form_definition
      control_owns_id = field && binding && binding.control != @root.slot
      @root.slot && !control_owns_id ? id : "#{id}-owner"
    end

    sig { params(tag_name: Name, body: T.untyped, attributes: Attributes).returns(ActiveSupport::SafeBuffer) }
    def render_html_tag(tag_name, body, attributes)
      # The HTML hidden attribute also allows the enumerated "until-found"
      # value. Rails treats it as boolean, so preserve that value explicitly.
      hidden = attributes["hidden"]
      enumerated_hidden = ["", "until-found"].include?(hidden)
      attributes.delete("hidden") if enumerated_hidden
      markup = if VOID_ELEMENTS.include?(tag_name.to_s)
                 helpers.tag(tag_name, attributes, true)
               else
                 helpers.content_tag(tag_name, body, attributes)
               end
      return markup unless enumerated_hidden

      markup.sub(/\A<#{Regexp.escape(tag_name.to_s)}/) { |opening| %(#{opening} hidden="#{hidden}") }.html_safe
    end

    sig { params(slot: T.nilable(Symbol), owner: T::Boolean, generated: Attributes).returns(Attributes) }
    def form_attributes(slot, owner, generated)
      native_field = field
      return {} unless native_field && form_definition&.control == slot

      result = {}
      result[:id] = id unless owner || generated["id"]
      result[:aria] = { invalid: true } if native_field.invalid?
      result
    end

    # Mirrors upstream's idPart: percent-encode whitespace, BOM and "%" so a
    # value always yields one valid ID token that matches the core's IDs.
    sig { params(value: T.untyped).returns(String) }
    def id_part(value)
      value.to_s.gsub(/[\p{Space}\uFEFF%]/) do |character|
        character.bytes.map { |byte| format("%%%02X", byte) }.join
      end
    end

    sig { params(source: Attributes).returns(Options).checked(:never) }
    def normalize_keys(source)
      source.each_with_object({}) { |(key, value), target| target[self.class.part_key(key)] = value }
    end

    sig { params(source: Options).returns(String) }
    def javascript_json(source)
      source.transform_keys { |key| key.to_s.camelize(:lower) }.to_json
    end

    # Rails accepts nested and flat data/aria keys. Normalize the two spellings
    # together so explicit HTML attributes reliably override generated defaults.
    sig { params(sources: Attributes).returns(Attributes).checked(:never) }
    def merge_attributes(*sources)
      sources.each_with_object({}) do |source, target|
        source.each do |raw_key, value|
          key = raw_key.to_s
          case key
          when "data", "aria"
            (target[key.to_sym] ||= {}).merge!(normalize_keys(value || {}))
          when /\A(data|aria)[-_](.+)\z/
            namespace = T.must(Regexp.last_match(1))
            suffix = T.must(Regexp.last_match(2))
            (target[namespace.to_sym] ||= {})[self.class.part_key(suffix)] = value
          when "class"
            target[key] = merge_tokens(target[key], value)
          else
            target[key] = value
          end
        end
      end
    end

    sig { params(values: T.untyped).returns(String) }
    def merge_tokens(*values)
      ActionView::Helpers::TagHelper.build_tag_values(values).flat_map(&:split).uniq.join(" ")
    end

    sig { params(attributes: Attributes).returns(T::Array[Name]) }
    def attribute_names(attributes)
      attributes.flat_map do |key, value|
        if %i[data aria].include?(key)
          value.keys.map { |nested| "#{key}-#{nested.to_s.dasherize}" }
        else
          key
        end
      end
    end
  end
end
