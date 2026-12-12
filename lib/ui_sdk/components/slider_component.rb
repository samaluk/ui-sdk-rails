# frozen_string_literal: true

module UI
  # Single or multiple native range thumbs sharing one form value.
  class SliderComponent < PrimitiveComponent
    primitive :slider, as: :div
    part :control, as: :div
    part :track, as: :div
    part :indicator, as: :div
    part :thumb, as: :div, props: [:index]
    part :thumb_input, as: :input, props: [:index], inherit: { index: :thumb }
    part :value, as: :output
    part :input, as: :input

    form_value :default_value, coerce: lambda { |value|
      next value unless value.is_a?(String)

      items = value.split("/").filter_map { |item| Float(item, exception: false) }
      items.one? ? items.first : items.presence
    }

    def initialize(id: nil, field: nil, **)
      super(id: id || ("#{field.id}-slider" if field), field: field, **)
      @options[:thumb_input_id] ||= field.id if field
    end

    private

    def initial_attributes_for(slot, props)
      index = props[:index] || 0
      orientation = option(:orientation).to_s == "vertical" ? "vertical" : "horizontal"
      attributes = case slot
                   when :root
                     { role: "group" }
                   when :track
                     { style: "position:relative" }
                   when :indicator
                     { style: initial_indicator_style(orientation) }
                   when :thumb
                     { style: initial_thumb_style(orientation, index) }
                   when :thumb_input
                     {
                       type: "range",
                       id: thumb_id(index),
                       min: index.zero? ? minimum : values[index - 1],
                       max: values[index + 1] || maximum,
                       step: option(:step) || 1,
                       value: values[index] || minimum,
                       disabled: option(:disabled),
                       aria: {
                         orientation: orientation,
                         readonly: ("true" if option(:read_only)),
                         invalid: ("true" if index.zero? && field&.invalid?)
                       },
                       style: "position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0"
                     }
                   when :value
                     { for: values.each_index.map { |at| thumb_id(at) }.join(" "), aria: { live: "off" } }
                   when :input
                     { type: "hidden", name: option(:name), value: submitted_value, form: option(:form),
                       disabled: option(:disabled) }
                   else
                     {}
                   end
      attributes[:data] = { orientation: orientation } unless slot == :input
      super.deep_merge(attributes)
    end

    def thumb_id(index)
      return option(:thumb_input_id, field&.id) if index.zero? && option(:thumb_input_id, field&.id)

      "#{id}-thumb-#{index}"
    end

    def initial_thumb_style(orientation, index)
      percent = percentage(values.fetch(index, minimum))
      edge = option(:thumb_alignment).to_s == "edge"
      if orientation.to_s == "vertical"
        "position:absolute;bottom:#{percent}%;left:50%;translate:-50% #{edge ? percent : 50}%"
      elsif edge
        "position:absolute;inset-inline-start:#{percent}%;top:50%;" \
          "translate:calc(#{percent}% * var(--slider-thumb-sign, -1)) -50%"
      else
        "position:absolute;inset-inline:calc(#{percent}% - 50%) calc(50% - #{percent}%);" \
          "margin-inline:auto;justify-self:center;top:50%;translate:0 -50%"
      end
    end

    def initial_indicator_style(orientation)
      start = values.length > 1 ? percentage(values.first) : 0
      size = percentage(values.last) - start
      if orientation == "vertical"
        "position:absolute;bottom:#{start}%;height:#{size}%;left:0;right:0"
      else
        "position:absolute;inset-inline-start:#{start}%;width:#{size}%;top:0;bottom:0"
      end
    end

    def percentage(value)
      return 0 if maximum <= minimum

      ((value - minimum) * 100.0 / (maximum - minimum)).clamp(0, 100)
    end

    def minimum
      option(:min) || 0
    end

    def maximum
      option(:max) || 100
    end

    def submitted_value
      values.map { |value| (value % 1).zero? ? value.to_i : value }.join("/")
    end

    def values
      @values ||= begin
        initial = Array(option(:value) || option(:default_value)).presence || [minimum]
        initial.map { |value| value.clamp(minimum, [maximum, minimum].max) }.sort
      end
    end
  end
end
