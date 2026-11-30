# frozen_string_literal: true

require_relative "../radio_choices"

module UI
  # A headless rating scale with whole or fractional scores.
  class RatingComponent < PrimitiveComponent
    include RadioChoices

    primitive :rating, as: :div
    form_value :default_value, control: :root

    part :item, as: :span, props: %i[index id]
    part :radio, as: :button, props: %i[value disabled]
    part :input, as: :input, props: %i[value disabled]

    def initialize(value_label: nil, star_html: {}, html: {}, **)
      @value_label = value_label
      @star_html = star_html
      html = html.merge("data-ui-rating-label" => value_label) if value_label
      super(html: html, **)
    end

    private

    def render_content
      @first_enabled = radio_values(1).first
      stars = (1..star_count).map do |index|
        values = radio_values(index)
        star = helpers.tag.span(content.presence || "★", **@star_html, "aria-hidden" => "true")
        radios = option(:read_only) ? [] : values.map { |score| render_part(:radio, value: score) }
        render_part(:item, safe_join([star, *radios]), index: index, id: "star-#{index}")
      end
      safe_join(stars + form_controls)
    end

    def form_controls
      if option(:read_only)
        return [] unless option(:name) && initial_value && !option(:disabled)

        return [helpers.tag.input(type: "hidden", name: option(:name), value: initial_value, form: option(:form))]
      end

      (1..star_count).flat_map { |index| radio_values(index) }.map { |score| render_part(:input, value: score) }
    end

    def star_count
      (option(:max) || 5).to_i
    end

    # Mirrors the finite score markup produced by core's ratingItemValues.
    def parts_per_star
      step = (option(:step) || 1).to_f
      step.positive? ? [(1 / step).round, 1].max : 1
    end

    def radio_values(index)
      (1..parts_per_star).map do |part|
        (index - 1 + (part.to_f / parts_per_star)).round(4).to_s.delete_suffix(".0")
      end
    end

    def rating_label(score)
      return @value_label if @value_label

      text = score.to_s.delete_suffix(".0")
      text == "1" ? "1 star" : "#{text} stars"
    end

    def initial_value
      super&.delete_suffix(".0")
    end

    def initial_attributes_for(slot, props)
      case slot.to_s
      when "root"
        if option(:read_only)
          { role: "img", "aria-label" => rating_label(initial_value || "0") }.merge(group_flags)
        else
          initial_group_attrs
        end
      when "item"
        fill = (initial_value.to_f - (props[:index] - 1)).round(4).clamp(0, 1)
        {
          style: "position:relative;--rating-fill:#{fill}",
          "data-filled" => ("" if fill == 1),
          "data-partial" => ("" if fill.positive? && fill < 1),
          inert: (true if option(:read_only))
        }.compact.merge(group_flags)
      when "input"
        radio_input_attrs(props)
      else
        initial_radio_attrs(props).merge(
          "aria-label" => rating_label(props[:value]),
          "aria-hidden" => ("true" if option(:read_only))
        ).compact
      end
    end
  end
end
