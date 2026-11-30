# frozen_string_literal: true

module UI
  # Renders the region where core's shared toaster and confirm queue appear.
  class OverlayHostComponent < ViewComponent::Base
    def initialize(toast_options: {}, html: {})
      super()
      @toast_options = toast_options.transform_keys { |key| key.to_s.camelize(:lower) }
      @html = html.stringify_keys
    end

    def call
      helpers.content_tag(:div, content, @html.except("data", "data-controller").merge(data: data_attributes))
    end

    private

    def data_attributes
      attributes = @html.fetch("data", {}).symbolize_keys
      attributes[:controller] = helpers.token_list(@html["data-controller"], attributes[:controller], "ui-overlays")
      attributes[:ui_overlays_toast_options_value] = @toast_options.to_json
      attributes
    end
  end
end
