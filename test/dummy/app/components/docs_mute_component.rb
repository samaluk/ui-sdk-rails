# frozen_string_literal: true

class DocsMuteComponent < UI::PrimitiveComponent
  primitive :mute_button, as: :button

  private

  def initial_attributes_for(_slot, _props)
    { type: "button", aria: { pressed: option(:default_muted, false) } }
  end
end
