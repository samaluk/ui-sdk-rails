# frozen_string_literal: true

module UI
  # Shares initial popup semantics across server-rendered editable list controls.
  module PopupListMarkup
    private

    def initial_attributes_for(slot, props)
      open = option(:open).nil? ? option(:default_open).present? : option(:open)
      expanded = open.to_s
      case slot
      when :label
        { id: "#{id}-label", for: "#{id}-input" }
      when :input
        {
          id: "#{id}-input", role: "combobox", type: "text", autocomplete: "off",
          spellcheck: "false", autocapitalize: "none",
          aria: { autocomplete: option(:inline_complete) ? "both" : "list",
                  expanded: expanded, controls: open ? "#{id}-list" : nil, required: option(:required) ? "true" : nil },
          disabled: option(:disabled), readonly: option(:read_only), value: initial_input_value
        }
      when :trigger
        { type: "button", tabindex: "-1", aria: { haspopup: "listbox", expanded: expanded,
                                                  controls: open ? "#{id}-list" : nil }, disabled: option(:disabled) }
      when :content
        { hidden: !open }
      when :list
        { id: "#{id}-list", role: "listbox", aria: { multiselectable: option(:multiple) ? "true" : nil } }
      when :item
        { role: "option", aria: { selected: initial_selection?(props[:value]).to_s,
                                  disabled: props[:disabled] ? "true" : nil } }
      when :clear
        { type: "button", hidden: initial_input_value.to_s.empty?, disabled: option(:disabled) }
      when :empty, :header, :viewport, :chips_overflow, :create
        { hidden: true }
      else
        super
      end
    end

    def initial_selection?(_value)
      false
    end
  end
end
