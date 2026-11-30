# frozen_string_literal: true

module UI
  # Server-rendered attributes shared by progress bars and meters.
  module GaugePresentation
    private

    def initial_attributes_for(slot, props)
      attrs = super
      attributes = case slot
                   when :root
                     {
                       role: gauge_role,
                       aria: {
                         labelledby: ("#{id}-label" if @rendered_gauge_label),
                         valuemin: gauge_min,
                         valuemax: gauge_max,
                         valuenow: gauge_value&.clamp(gauge_min, gauge_max),
                         valuetext: ("#{gauge_percent.round}%" if gauge_value && option(:format).nil?)
                       }
                     }
                   when :label
                     @rendered_gauge_label = true
                     { id: "#{id}-label" }
                   when :value
                     { aria: { hidden: "true" } }
                   when :indicator
                     gauge_value ? { style: "inset-inline-start:0;width:#{gauge_percent}%" } : {}
                   else
                     {}
                   end
      attrs.deep_merge(attributes).deep_merge(gauge_status_attributes)
    end

    def gauge_status_attributes
      return {} unless gauge_role == "progressbar"

      status = if gauge_value.nil?
                 :indeterminate
               elsif gauge_value >= gauge_max
                 :complete
               else
                 :progressing
               end
      { data: { status => "" } }
    end

    def gauge_min
      option(:min) || 0
    end

    def gauge_max
      [gauge_min, option(:max) || 100].max
    end

    def gauge_percent
      return 100 if gauge_max == gauge_min && gauge_value >= gauge_max
      return 0 if gauge_max == gauge_min

      (100.0 * (gauge_value.clamp(gauge_min, gauge_max) - gauge_min) / (gauge_max - gauge_min)).round(4)
    end
  end
end
