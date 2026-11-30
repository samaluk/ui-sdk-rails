# frozen_string_literal: true

require_relative "../gauge_presentation"

module UI
  # Determinate or indeterminate progress with a named value.
  class ProgressComponent < PrimitiveComponent
    include GaugePresentation

    primitive :progress, as: :div
    part :track, as: :div
    part :indicator, as: :div
    part :label, as: :span
    part :value, as: :span

    private

    def gauge_role
      "progressbar"
    end

    def gauge_value
      option(:value)
    end
  end
end
