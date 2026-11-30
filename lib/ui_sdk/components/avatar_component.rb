# frozen_string_literal: true

module UI
  # An image with a separately authored fallback.
  class AvatarComponent < PrimitiveComponent
    primitive :avatar, as: :span
    part :image, as: :img
    part :fallback, as: :span, props: [:delay]

    private

    def initial_attributes_for(slot, props)
      case slot
      when :root, :fallback
        super.merge(data: { loading_status: "idle" })
      when :image
        super.merge(
          data: { loading_status: "idle" },
          aria: { hidden: "true" },
          style: "position:absolute;width:1px;height:1px;opacity:0;pointer-events:none"
        )
      else
        super
      end
    end
  end
end
