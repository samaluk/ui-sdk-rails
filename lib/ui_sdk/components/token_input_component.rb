# frozen_string_literal: true

module UI
  # Renders an editor for text mixed with indivisible tokens.
  class TokenInputComponent < PrimitiveComponent
    primitive :token_input, as: :div

    part :editor, as: :div, props: %i[placeholder]
    part :token, as: :span, props: %i[token]
    part :token_remove, as: :span, props: %i[token]
    part :form_input, as: :textarea

    form_value :default_value, control: :editor

    def initialize(initial_segments: nil, form_text: nil, **)
      @initial_segments = initial_segments
      @form_text = form_text
      super(**)
    end

    private

    def initial_body_for(slot, props)
      return super unless slot == :editor

      value = option(:value) || option(:default_value)
      segments = @initial_segments || (value if value.is_a?(Array))
      return render_server_editor(segments) if segments
      return value if value.is_a?(String) && !value.include?("[@")

      super
    end

    def render_server_editor(segments)
      anchor = "\u200b"
      label_style = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;" \
                    "overflow:hidden;clip-path:inset(50%);white-space:nowrap"
      token_index = 0
      parts = segments.flat_map do |segment|
        if segment.is_a?(String)
          segment
        else
          token = segment.with_indifferent_access
          description = token[:type].to_s
          if %w[pending unresolved].include?(token[:status])
            description += token[:status] == "pending" ? ", loading" : ", unresolved"
          end
          host = helpers.tag.span(contenteditable: "false", spellcheck: "false",
                                  data: { slot: "token-input-host", token_index:, token_type: token[:type] }) do
            helpers.safe_join([
                                helpers.tag.span(token[:label]),
                                helpers.tag.span(" #{description}", data: { slot: "token-input-token-label" },
                                                                    style: label_style)
                              ])
          end
          token_index += 1
          [anchor, host, anchor]
        end
      end
      last = segments.last
      if last.is_a?(Hash) || (last.is_a?(String) && last.end_with?("\n"))
        parts << helpers.tag.br(data: { ui_sentinel: "" })
      end
      helpers.safe_join(parts)
    end

    def render_content
      body = super
      return body unless option(:name) || option(:required)

      value = option(:value) || option(:default_value)
      form_value = @form_text || (value if value.is_a?(String))
      helpers.safe_join([body, render_part(:form_input, form_value)])
    end

    def initial_attributes_for(slot, props)
      case slot
      when :editor
        { id: "#{id}-editor", role: "textbox", contenteditable: option(:disabled) ? "false" : "true",
          aria: { multiline: true, placeholder: props[:placeholder], disabled: option(:disabled) ? true : nil,
                  readonly: option(:read_only) ? true : nil, required: option(:required) ? true : nil } }
      when :token_remove
        { aria: { hidden: true } }
      when :form_input
        { id: "#{id}-form-input", name: option(:name), form: option(:form), aria: { hidden: true },
          required: option(:required), disabled: option(:disabled), tabindex: -1,
          style: "position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden" }
      else
        super
      end
    end
  end
end
