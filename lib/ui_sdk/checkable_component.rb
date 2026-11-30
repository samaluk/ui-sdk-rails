# frozen_string_literal: true

require_relative "choice_attributes"

module UI
  # Pairs a switch or checkbox with the native input bound by UI SDK core.
  class CheckableComponent < PrimitiveComponent
    include ChoiceAttributes

    form_value :default_checked, control: :root
    part :control, slot: :root, as: :button
    part :input, as: :input

    def initialize(control_as: :button, control_html: {}, input_html: {}, initial_checked: nil, **)
      @control_as = control_as
      @control_html = control_html
      @input_html = input_html
      @initial_checked = initial_checked
      super(**)
    end

    private

    def checked?
      checked_state == true
    end

    def checked_state
      supplied = if @initial_checked.nil?
                   option(:checked).nil? ? option(:default_checked) : option(:checked)
                 else
                   @initial_checked
                 end
      supplied.to_s == "indeterminate" ? :mixed : supplied == true
    end

    def render_checkable(body)
      safe_join([
                  render_part(:control, body, as: @control_as, html: { id: id }.merge(@control_html)),
                  render_part(:input, html: @input_html)
                ])
    end

    def initial_attributes_for(slot, _props)
      case slot.to_s
      when "root", "control"
        {
          type: ("button" if @control_as.to_s == "button"),
          role: self.class <= SwitchComponent ? "switch" : "checkbox",
          "aria-checked" => checked_state.to_s,
          "aria-readonly" => ("true" if option(:read_only)),
          "aria-required" => ("true" if option(:required)),
          disabled: (true if option(:disabled) && @control_as.to_s == "button"),
          tabindex: ("0" unless option(:disabled))
        }.compact.merge(checked_state_attributes(checked_state), group_flags)
      when "input"
        hidden_control_attributes(type: "checkbox", checked: checked?, value: option(:value) || "on")
      else
        checked_state_attributes(checked_state).merge(group_flags)
      end
    end
  end
end
