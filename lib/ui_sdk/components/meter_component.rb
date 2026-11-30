# frozen_string_literal: true

require_relative "../gauge_presentation"

module UI
  # A bounded measurement with a named value.
  class MeterComponent < PrimitiveComponent
    include GaugePresentation

    primitive :meter, as: :div
    part :track, as: :div
    part :indicator, as: :div
    part :label, as: :span
    part :value, as: :span

    private

    def gauge_role
      "meter"
    end

    def gauge_value
      option(:value) || gauge_min
    end
  end
end
