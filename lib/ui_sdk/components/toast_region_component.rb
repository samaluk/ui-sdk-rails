# frozen_string_literal: true

module UI
  # Renders the placement and optional server-authored template for a toaster.
  class ToastRegionComponent < PrimitiveComponent
    primitive :toast_region, slot: :region, prefix: :toast
    part :toast, as: :li, slot: :root, props: [:id]
    part :title
    part :description
    part :action, as: :button, props: [:dismiss]
    part :close, as: :button
    part :progress

    private

    def initial_attributes_for(slot, _props)
      return { "aria-hidden" => "true", hidden: true } if slot == :progress

      return {} unless slot == :region

      {
        "data-side" => option(:side, "bottom"),
        "data-align" => option(:align, "end"),
        "data-expanded" => ("" if option(:expanded))
      }
    end
  end
end
