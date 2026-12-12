# frozen_string_literal: true

module UI
  # Renders suggestions triggered by text near an editor's caret.
  class TriggerMenuComponent < PrimitiveComponent
    primitive :trigger_menu, as: :div, slot: nil

    part :input, as: :textarea
    part :content, as: :div,
                   props: %i[
                     side align side_offset align_offset collision_padding arrow_padding
                     container anchor keep_mounted
                   ]
    part :list, as: :div
    part :item, as: :div, props: %i[value label keywords disabled group index]
    part :item_icon, as: :span
    part :group, as: :div, props: %i[id]
    part :group_label, as: :div, props: %i[group]
    part :separator, as: :div
    part :empty, as: :div, props: %i[stash]
    part :status, as: :div, props: %i[text]
    part :hint, as: :span, props: %i[text]

    private

    def initial_attributes_for(slot, _props)
      case slot
      when :input
        { aria: { autocomplete: "list", haspopup: "listbox" } }
      when :content
        { hidden: !option(:open) }
      when :list
        { role: "listbox" }
      when :item
        { role: "option" }
      when :group
        { role: "group" }
      when :separator, :hint
        { aria: { hidden: true } }
      when :status, :empty
        { role: "status", aria: { live: "polite", atomic: true } }
      else
        super
      end
    end
  end
end
