# frozen_string_literal: true

module UI
  # The initial HSV display for hex colors. The browser owns CSS color parsing,
  # formatting, editing and every space other than the default HSV display.
  module ColorPickerPresentation
    private

    def initial_hsv
      return unless option(:space, "hsv").to_s == "hsv"

      color = initial_color.to_s.delete_prefix("#")
      return unless color.match?(/\A(?:[\da-fA-F]{3}|[\da-fA-F]{4}|[\da-fA-F]{6}|[\da-fA-F]{8})\z/)

      color = color.chars.map { |char| char * 2 }.join if color.length <= 4
      red, green, blue, alpha = color.scan(/../).map { |pair| pair.to_i(16) }
      maximum = [red, green, blue].max
      difference = maximum - [red, green, blue].min
      hue = if difference.zero?
              0
            elsif maximum == red
              60 * ((green - blue).fdiv(difference) % 6)
            elsif maximum == green
              60 * ((blue - red).fdiv(difference) + 2)
            else
              60 * ((red - green).fdiv(difference) + 4)
            end

      {
        "hue" => hue.round(4),
        "saturation" => maximum.zero? ? 0 : (100 * difference.fdiv(maximum)).round(4),
        "brightness" => (100 * maximum.fdiv(255)).round(4),
        "alpha" => (100 * (alpha || 255).fdiv(255)).round(4)
      }
    end

    def initial_area_style(props)
      style = "position:relative;touch-action:none"
      hue = initial_hsv&.fetch("hue")
      return style unless hue && props.fetch(:x, "saturation") == "saturation" &&
                          props.fetch(:y, "brightness") == "brightness"

      "#{style};--color-area-background:linear-gradient(to top,#000,transparent)," \
        "linear-gradient(to right,#fff,hsl(#{hue.round(2)} 100% 50%))"
    end

    def initial_color_slider(props)
      channel = props.fetch(:channel, "hue").to_s
      value = initial_hsv&.[](channel)
      {
        role: "slider",
        tabindex: option(:disabled) ? -1 : 0,
        aria: {
          label: channel.capitalize,
          valuenow: value,
          valuemin: 0,
          valuemax: channel == "hue" ? 360 : 100,
          orientation: props.fetch(:orientation, "horizontal"),
          disabled: ("true" if option(:disabled)),
          readonly: ("true" if option(:read_only))
        }
      }
    end
  end
end
