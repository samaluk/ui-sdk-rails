# typed: true
# frozen_string_literal: true

require "sorbet-runtime"

module UI
  # Server-rendered attributes shared by progress bars and meters.
  module GaugePresentation
    extend T::Sig
    extend T::Helpers

    abstract!

    private

    sig { abstract.returns(String) }
    def gauge_role; end

    sig { abstract.returns(T.nilable(Numeric)) }
    def gauge_value; end

    sig do
      params(slot: T.any(String, Symbol), props: T::Hash[Symbol, T.untyped])
        .returns(T::Hash[T.any(String, Symbol), T.untyped])
    end
    def initial_attributes_for(slot, props)
      T.bind(self, T.all(PrimitiveComponent, GaugePresentation))
      attrs = super
      attributes = case slot
                   when :root
                     value = gauge_value
                     {
                       role: gauge_role,
                       aria: {
                         labelledby: ("#{id}-label" if @rendered_gauge_label),
                         valuemin: gauge_min,
                         valuemax: gauge_max,
                         valuenow: value&.clamp(gauge_min, gauge_max),
                         valuetext: ("#{gauge_percent(value).round}%" if value && option(:format).nil?)
                       }
                     }
                   when :label
                     @rendered_gauge_label = true
                     { id: "#{id}-label" }
                   when :value
                     { aria: { hidden: "true" } }
                   when :indicator
                     value = gauge_value
                     value ? { style: "inset-inline-start:0;width:#{gauge_percent(value)}%" } : {}
                   else
                     {}
                   end
      attrs.deep_merge(attributes).deep_merge(gauge_status_attributes)
    end

    sig { returns(T::Hash[Symbol, T::Hash[Symbol, String]]) }
    def gauge_status_attributes
      return {} unless gauge_role == "progressbar"

      value = gauge_value
      status = if value.nil?
                 :indeterminate
               elsif value >= gauge_max
                 :complete
               else
                 :progressing
               end
      { data: { status => "" } }
    end

    sig { returns(Numeric) }
    def gauge_min
      T.bind(self, PrimitiveComponent)
      option(:min) || 0
    end

    sig { returns(Numeric) }
    def gauge_max
      T.bind(self, T.all(PrimitiveComponent, GaugePresentation))
      T.must([gauge_min, option(:max) || 100].max)
    end

    sig { params(value: Numeric).returns(Numeric) }
    def gauge_percent(value)
      return 100 if gauge_max == gauge_min && value >= gauge_max
      return 0 if gauge_max == gauge_min

      (100.0 * (value.clamp(gauge_min, gauge_max) - gauge_min) / (gauge_max - gauge_min)).round(4)
    end
  end
end
