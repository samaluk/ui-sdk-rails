# frozen_string_literal: true

module UI
  # Renders a searchable list of actions and nested command pages.
  class CommandComponent < PrimitiveComponent
    primitive :command, as: :div
    part :input, as: :input
    part :list, as: :div
    part :item, as: :div, props: %i[value label keywords disabled shortcut page index in_page data]
    part :item_text, as: :span
    part :item_icon, as: :span
    part :group, as: :div, props: %i[id]
    part :group_label, as: :div, props: %i[id group]
    part :separator, as: :div
    part :empty, as: :div, props: %i[keep_mounted]
    part :status, as: :div
    part :page, as: :div, props: %i[value]
    part :shortcut, as: :span, props: %i[shortcut]

    private

    def initial_attributes_for(slot, props)
      case slot
      when :input
        { id: "#{id}-input", role: "combobox", type: "text", value: option(:query) || option(:default_query),
          aria: { controls: "#{id}-list", autocomplete: "list", expanded: "true" },
          autocomplete: "off", spellcheck: "false", autocapitalize: "none" }
      when :list
        { id: "#{id}-list", role: "listbox", aria: { busy: option(:status) == "loading" ? "true" : nil } }
      when :item
        { role: "option", aria: { selected: "false", disabled: props[:disabled] ? "true" : nil } }
      when :page
        { role: "none", hidden: props[:value] != Array(option(:pages) || option(:default_pages)).last }
      when :empty
        { hidden: true }
      when :status
        { hidden: option(:status) != "loading" }
      else
        super
      end
    end
  end
end
