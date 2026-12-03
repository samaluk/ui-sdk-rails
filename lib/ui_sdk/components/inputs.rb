# frozen_string_literal: true

module UI
  # Text inputs keep the browser's own value, validation, and submission semantics.
  class TextControlComponent < PrimitiveComponent
    def initialize(name: nil, value: nil, default_value: nil, required: nil, disabled: nil, read_only: nil, html: {},
                   **attributes)
      @native_attributes = { name: name, required: required, disabled: disabled, readonly: read_only }.compact
      super(html: html, **attributes, **{ value: value, default_value: default_value }.compact)
    end

    private

    def default_text
      option(:value, option(:default_value))
    end

    def text_attributes
      @native_attributes.merge(
        # An explicit name supersedes the one derived from a form field.
        name: @native_attributes.fetch(:name) { option(:name) },
        "data-filled": default_text.to_s.empty? ? nil : "",
        "data-required": @native_attributes[:required] ? "" : nil,
        "data-disabled": @native_attributes[:disabled] ? "" : nil,
        "data-readonly": @native_attributes[:readonly] ? "" : nil
      )
    end
  end

  # Native input with upstream text-change reasons.
  class InputComponent < TextControlComponent
    primitive :input, as: :input, props: %i[disabled read_only required]
    form_value :default_value, coerce: lambda(&:to_s)

    private

    def initial_attributes_for(_slot, _props)
      text_attributes.merge(value: default_text)
    end
  end

  # Native textarea with optional sizing and submit shortcuts.
  class TextareaComponent < TextControlComponent
    primitive :textarea, as: :textarea, props: %i[disabled read_only required]
    form_value :default_value, coerce: lambda(&:to_s)

    private

    def initial_attributes_for(_slot, _props)
      text_attributes
    end

    def render_content
      content || default_text.to_s
    end
  end

  # Text control addons with a conditional clear action.
  class InputGroupComponent < PrimitiveComponent
    primitive :input_group, as: :div, slot: :group, prefix: :input
    part :clear, as: :button

    private

    def initial_attributes_for(slot, _props)
      slot == :clear ? { hidden: true } : {}
    end
  end

  # Paired native password control and visibility toggle.
  class PasswordInputComponent < PrimitiveComponent
    primitive :password_input, as: :div
    form_value :default_value, control: :control, coerce: ->(_value) {}
    part :control, as: :input, props: [:id]
    part :toggle, as: :button

    private

    def initial_attributes_for(slot, props)
      visible = option(:visible).nil? ? option(:default_visible) : option(:visible)
      control_id = option(:control_id) || field&.id || "#{id}-control"
      case slot
      when :control
        {
          id: props[:id] || control_id, type: visible ? "text" : "password",
          name: option(:name), form: option(:form), autocomplete: option(:auto_complete) || "current-password",
          value: option(:value) || option(:default_value), disabled: option(:disabled), readonly: option(:read_only),
          required: option(:required), spellcheck: "false", autocorrect: "off", autocapitalize: "off"
        }
      when :toggle
        { disabled: option(:disabled), "aria-controls": control_id, "aria-pressed": !!visible }
      else
        { "data-visible": visible ? "" : nil }
      end
    end
  end

  # Formatted number control and separate raw form value.
  class NumberInputComponent < PrimitiveComponent
    primitive :number_input, as: :div
    form_value :default_value, control: :control, coerce: ->(value) { Float(value, exception: false) }
    part :group, as: :div
    part :control, as: :input
    part :increment, as: :button, props: [:disabled]
    part :decrement, as: :button, props: [:disabled]
    part :scrub_area, as: :span, props: %i[orientation pixels_per_step]
    part :scrub_area_cursor, as: :span
    part :hidden_input, as: :input

    def initialize(display_value: nil, **)
      @display_value = display_value
      super(**)
    end

    private

    def render_content
      safe_join([super, render_part(:hidden_input)])
    end

    def initial_attributes_for(slot, props)
      value = option(:value, option(:default_value))
      # Model coercion yields floats, so render 5.0 as 5 in both controls.
      value = value.to_i if value.is_a?(Float) && value.finite? && value == value.to_i
      control_id = option(:control_id) || field&.id || "#{id}-control"
      case slot
      when :control
        {
          id: control_id, type: "text",
          value: @display_value || value, form: option(:form), required: option(:required),
          disabled: option(:disabled), readonly: option(:read_only), inputmode: "decimal",
          autocomplete: "off", spellcheck: "false"
        }
      when :hidden_input
        {
          type: "hidden", name: option(:name), form: option(:form),
          value: value.to_s, disabled: option(:disabled)
        }
      when :group
        { role: "group" }
      when :increment, :decrement
        { tabindex: -1, disabled: option(:disabled) || props[:disabled], "aria-controls": control_id }
      when :scrub_area_cursor
        { hidden: true, "aria-hidden": true }
      else
        {}
      end
    end
  end

  # One native code input with presentational character slots.
  class OTPInputComponent < PrimitiveComponent
    FIELD_ARIA = %i[label labelledby describedby invalid busy required errormessage details].freeze

    primitive :otp_input, as: :div
    form_value :default_value, control: :control, coerce: lambda(&:to_s)
    part :control, as: :input
    part :group, as: :div
    part :slot, as: :span, props: [:index]
    part :separator, as: :span

    def initialize(html: {}, **)
      owner_html = merge_attributes(html)
      @control_html = owner_html.extract!("autofocus")
      @control_html[:aria] = owner_html[:aria].extract!(*FIELD_ARIA) if owner_html[:aria]
      super(html: owner_html, **)
    end

    private

    def form_attributes(slot, owner, generated)
      attributes = super
      return merge_attributes(@control_html, attributes) if slot == :control
      return attributes unless owner

      # Keep the field defaults when a Turbo Stream replaces just the control.
      defaults = (@control_html[:aria] || {}).each_with_object({}) do |(key, value), fields|
        next if value.nil?

        if value.is_a?(Array) || value.is_a?(Hash)
          tokens = ActionView::Helpers::TagHelper.build_tag_values(value)
          next if tokens.empty?

          value = tokens.join(" ")
        end
        fields["aria-#{key}"] = value.to_s
      end
      defaults["aria-invalid"] = "true" if field&.invalid?
      defaults["autofocus"] = "" if @control_html["autofocus"]
      defaults.empty? ? attributes : merge_attributes(attributes, data: { ui_field_attributes: defaults })
    end

    def initial_attributes_for(slot, props)
      code = (option(:value) || option(:default_value)).to_s
      length = option(:max_length) || 6
      case slot
      when :control
        digits = option(:pattern).nil? || option(:pattern) == "digits"
        {
          type: "text", id: "#{id}-control", value: code, name: option(:name), form: option(:form),
          minlength: length, maxlength: length, inputmode: option(:input_mode) || (digits ? "numeric" : "text"),
          pattern: ("[0-9]{#{length}}" if digits), autocomplete: option(:auto_complete) || "one-time-code",
          required: option(:required), disabled: option(:disabled), readonly: option(:read_only)
        }
      when :slot
        { "aria-hidden": true, "data-filled": code[props[:index].to_i] ? "" : nil }
      when :separator, :group
        { "aria-hidden": true }
      else
        {}
      end
    end
  end

  # Native file selection with optional drop zones and a file list.
  class FileInputComponent < PrimitiveComponent
    primitive :file_input, as: :div
    form_value :default_value, control: :input, coerce: ->(_value) {}
    part :input, as: :input
    part :trigger, as: :button
    part :dropzone, as: :div, props: %i[target paste_target]
    part :list, as: :ul
    part :item, as: :li, props: [:value]
    part :item_remove, as: :button, props: [:value]

    private

    def render_content
      safe_join([super, render_part(:input)])
    end

    def initial_attributes_for(slot, _props)
      case slot
      when :input
        {
          type: "file", name: option(:name), form: option(:form), accept: option(:accept), multiple: option(:multiple),
          required: option(:required), disabled: option(:disabled), webkitdirectory: option(:directory) ? "" : nil,
          capture: option(:capture) == true ? "" : option(:capture), "aria-hidden": true, tabindex: -1,
          style: "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap"
        }
      when :trigger, :item_remove
        { disabled: option(:disabled) }
      when :list
        { role: "list" }
      else
        { "data-disabled": option(:disabled) ? "" : nil, "data-required": option(:required) ? "" : nil }
      end
    end
  end

  # Native label that can also name and activate composite controls.
  class LabelComponent < PrimitiveComponent
    primitive :label, as: :label
  end

  # A native label that can wrap an entire Field and its composite control.
  class FieldLabelComponent < PrimitiveComponent
    primitive :field_label, as: :label
  end

  # Group that links a control with its label, descriptions, and validation errors.
  class FieldComponent < PrimitiveComponent
    primitive :field, as: :div
    part :label, as: :label, props: [:id]
    part :description, as: :p, props: %i[id value]
    part :error, as: :p, props: %i[id value match]
    part :control, as: :input, props: %i[id described_by]

    private

    def initial_attributes_for(slot, props)
      invalid = option(:invalid) == true
      case slot
      when :label
        control_id = option(:control_id) || configured_parts(:control).first&.dig(:id) || "#{id}-control"
        { id: props[:id] || "#{id}-label", for: control_id }
      when :description
        { id: props[:id] || "#{id}-description" }
      when :error
        shown = props[:match] == true || (props[:match].nil? && invalid)
        { id: props[:id] || "#{id}-error", hidden: !shown }
      when :control
        {
          id: props[:id] || "#{id}-control", name: option(:name), disabled: option(:disabled),
          "aria-describedby": initial_description_ids(props, invalid), "aria-invalid": invalid ? "true" : nil
        }
      else
        { "data-invalid": invalid ? "" : nil }
      end
    end

    def initial_description_ids(props, invalid)
      descriptions = configured_parts(:description).filter_map { |description| description[:id] }
      errors = configured_parts(:error).filter_map do |error|
        error[:id] if error[:match] == true || (error[:match].nil? && invalid)
      end
      [props[:described_by], *descriptions, *errors].compact.join(" ").presence
    end

    def configure_part(name, **arguments)
      part = super
      slot = part.definition.slot
      return part if !%i[label description error].include?(slot) || part.props.key?(:id) || part.html.key?("id")

      @part_counts ||= Hash.new(0)
      @part_counts[slot] += 1
      suffix = "-#{@part_counts[slot]}" if @part_counts[slot] > 1
      part.props[:id] = "#{id}-#{slot}#{suffix}"
      part
    end
  end

  # Native fieldset whose legend and descriptions follow the group.
  class FieldSetComponent < PrimitiveComponent
    primitive :field_set, as: :fieldset, slot: :set, prefix: :field
    part :legend, as: :legend, props: [:id]
    part :description, as: :p, props: %i[id value]

    private

    def initial_attributes_for(slot, props)
      case slot
      when :set then { disabled: option(:disabled) }
      when :legend then { id: props[:id] || "#{id}-legend" }
      when :description then { id: props[:id] || "#{id}-description" }
      else {}
      end
    end
  end

  # Layout part for a collection of related fields.
  class FieldGroupComponent < PrimitiveComponent
    primitive :field_group, as: :div, slot: :group, prefix: :field
  end
end
