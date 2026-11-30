# frozen_string_literal: true

module UI
  # A native image with interactive crop geometry and controls.
  class ImageCropperComponent < PrimitiveComponent
    primitive :image_cropper, as: :div
    part :viewport, as: :div
    part :image, as: :img
    part :selection, as: :div
    part :grid, as: :div
    part :handle, as: :span, props: [:position]
    part :zoom, as: :input
    part :rotate, as: :button
    part :flip, as: :button, props: [:axis]

    private

    def initial_attributes_for(slot, props)
      case slot
      when :root
        super.merge(role: "group", aria: { busy: option(:src).present? ? "true" : nil })
      when :image
        super.merge(src: option(:src), draggable: "false")
      when :selection, :handle
        super.merge(hidden: true)
      when :zoom
        super.merge(type: "range", disabled: true)
      else
        super
      end
    end
  end
end
