# frozen_string_literal: true

module UI
  # Native controls for list primitives whose visible elements do not submit.
  module ListFormFields
    HIDDEN_CONTROL_STYLE = "position:absolute;width:1px;height:1px;padding:0;overflow:hidden;" \
                           "clip-path:inset(50%);white-space:nowrap;opacity:0"

    private

    def list_value_keys
      selected = option(:value, option(:default_value))
      entries = selected.is_a?(Array) ? selected : [selected]
      entries.compact.map { |entry| list_value_key(entry) }
    end

    def list_value_key(value)
      return value.to_s unless value.is_a?(Hash)

      key = [:value, "value", :id, "id"].find { |name| !value[name].nil? }
      key ? value[key].to_s : value.to_s
    end

    def render_content
      body = super
      return body unless option(:name) || option(:required)

      keys = list_value_keys
      control = render_part(:form_input, keys.join(","))
      values = (keys.map { |key| render_part(:value_input, value: key) } if option(:multiple))
      helpers.safe_join([body, control, *values])
    end

    def initial_attributes_for(slot, props)
      common = { form: option(:form), disabled: option(:disabled) }
      case slot
      when :form_input
        common.merge(
          id: "#{id}-form-input", name: option(:multiple) ? nil : option(:name),
          autocomplete: option(:auto_complete), required: option(:required),
          tabindex: "-1", aria: { hidden: "true" }, style: HIDDEN_CONTROL_STYLE
        )
      when :value_input
        common.merge(type: "hidden", name: option(:name), value: props[:value])
      else
        super
      end
    end
  end
end
