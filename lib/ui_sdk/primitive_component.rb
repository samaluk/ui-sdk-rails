# frozen_string_literal: true

require "securerandom"
require "active_support/core_ext/string/inflections"
require "view_component"

module UI
  # Renders a semantic owner element and its independently configurable parts.
  class PrimitiveComponent < ViewComponent::Base
    VOID_ELEMENTS = %w[area base br col embed hr img input link meta param source track wbr].freeze
    PartDefinition = Struct.new(:slot, :tag, :props, :html, :inherit, keyword_init: true)
    FormDefinition = Struct.new(:option, :control, :coerce, keyword_init: true)
    Part = Struct.new(:definition, :tag, :props, :html, keyword_init: true)

    # Wraps a part's captured template so it participates in ViewComponent slots.
    class PartComponent < ViewComponent::Base
      def initialize(owner, part, body)
        super()
        @owner = owner
        @part = part
        @body = body
      end

      def call
        @owner.render_configured_part(@part) { content || @body }
      end
    end

    class_attribute :primitive_definition, instance_writer: false
    class_attribute :part_definitions, default: {}, instance_writer: false
    class_attribute :form_definition, instance_writer: false

    renders_many :ui_parts, lambda { |name, body = nil, **arguments|
      part = configure_part(name, **arguments)
      @configured_parts << part
      PartComponent.new(self, part, body)
    }

    # `slot: nil` renders a controller wrapper around separately marked parts.
    def self.primitive(name, as: :div, slot: :root, props: [], html: {}, prefix: name)
      self.primitive_definition = [
        name.to_s.dasherize,
        PartDefinition.new(slot: slot && part_key(slot), tag: as, props: props.map { |key| part_key(key) }, html: html),
        prefix.to_s.dasherize
      ]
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
      self.part_definitions = part_definitions.merge(key => definition)
      define_method("with_#{key}") do |body = nil, **arguments, &block|
        with_ui_part(key, body, **arguments, &block)
      end
    end

    # Bind a model value as an uncontrolled initial value by default. An
    # explicit option always supersedes a value derived from a model field.
    def self.form_value(option, control: :root, coerce: nil)
      self.form_definition = FormDefinition.new(option: part_key(option), control: part_key(control), coerce: coerce)
    end

    def self.part_key(name)
      name.to_s.underscore.to_sym
    end

    attr_reader :id, :options, :field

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
      @configured_parts = []
      @part_stack = []
      apply_form_options
    end

    def call
      rendered = render_content unless VOID_ELEMENTS.include?(@root_tag.to_s)
      render_element(@root, @root_tag, @root_props, @root_html, rendered, owner: true)
    end

    def option(name, fallback = nil)
      options.fetch(self.class.part_key(name), fallback)
    end

    def render_part(name, body = nil, **arguments, &block)
      part = configure_part(name, **arguments)
      render_configured_part(part) { block ? helpers.capture(self, &block) : body }
    end

    # ViewComponent slots render in the order in which they were populated.
    # Inline parts can be placed inside any HTML layout in the render block.
    def render_content
      safe_join([content, *ui_parts].compact)
    end

    def configured_parts(name)
      definition = part_definitions.fetch(self.class.part_key(name))
      @configured_parts.filter_map { |part| part.props if part.definition == definition }
    end

    def parent_part_props(slot)
      key = self.class.part_key(slot)
      _, props = @part_stack.reverse_each.find { |name, _| name == key }
      props
    end

    def initial_attributes_for(_slot, _props)
      {}
    end

    def initial_body_for(_slot, _props)
      nil
    end

    def render_configured_part(part)
      props = effective_props(part)
      @part_stack << [part.definition.slot, props]
      begin
        rendered = yield
        rendered = initial_body_for(part.definition.slot, props) if rendered.nil?
      ensure
        @part_stack.pop
      end
      render_element(part.definition, part.tag, part.props, part.html, rendered, effective_props: props)
    end

    private

    def apply_form_options
      return unless field && form_definition

      @options[:name] = field.name unless @options.key?(:name)
      key = form_definition.option
      return if @options.key?(key) || field.value.nil?

      coercion = form_definition.coerce
      @options[key] = coercion ? coercion.call(field.value) : field.value
    end

    def configure_part(name, as: nil, props: {}, html: {}, **keywords)
      definition = part_definitions.fetch(self.class.part_key(name))
      prop_keywords, html_keywords = keywords.partition { |key, _| definition.props.include?(self.class.part_key(key)) }
      Part.new(
        definition: definition,
        tag: as || definition.tag,
        props: normalize_keys(prop_keywords.to_h).merge(normalize_keys(props)),
        html: merge_attributes(html_keywords.to_h, html)
      )
    end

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

    def render_element(definition, tag_name, props, html, body, owner: false, effective_props: props)
      slot_name = definition.slot.to_s.dasherize
      authored = merge_attributes(definition.html || {}, html)
      generated = definition.slot ? initial_attributes_for(definition.slot, effective_props) : {}
      if definition.slot
        data_slot = definition.slot == :root ? @prefix : "#{@prefix}-#{slot_name}"
        generated = merge_attributes({ data: { slot: data_slot } }, generated)
      end
      authored = merge_attributes(form_attributes(definition.slot, owner, generated), authored)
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

    def owner_id
      control_owns_id = field && form_definition && form_definition.control != @root.slot
      @root.slot && !control_owns_id ? id : "#{id}-owner"
    end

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

    def form_attributes(slot, owner, generated)
      return {} unless field && form_definition&.control == slot

      result = {}
      result[:id] = id unless owner || generated["id"]
      result[:aria] = { invalid: true } if field.invalid?
      result
    end

    def normalize_keys(source)
      source.each_with_object({}) { |(key, value), target| target[self.class.part_key(key)] = value }
    end

    def javascript_json(source)
      source.transform_keys { |key| key.to_s.camelize(:lower) }.to_json
    end

    # Rails accepts nested and flat data/aria keys. Normalize the two spellings
    # together so explicit HTML attributes reliably override generated defaults.
    def merge_attributes(*sources)
      sources.each_with_object({}) do |source, target|
        source.each do |raw_key, value|
          key = raw_key.to_s
          case key
          when "data", "aria"
            (target[key.to_sym] ||= {}).merge!(normalize_keys(value || {}))
          when /\A(data|aria)[-_](.+)\z/
            namespace, suffix = Regexp.last_match.captures
            (target[namespace.to_sym] ||= {})[self.class.part_key(suffix)] = value
          when "class"
            target[key] = merge_tokens(target[key], value)
          else
            target[key] = value
          end
        end
      end
    end

    def merge_tokens(*values)
      ActionView::Helpers::TagHelper.build_tag_values(values).flat_map(&:split).uniq.join(" ")
    end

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
