# frozen_string_literal: true

require "uri"

module UI
  # Shared server-rendered attributes for the disclosure patterns.
  module DisclosureAttributes
    private

    def part_id(slot, value = nil)
      return "#{id}-#{slot}" if value.nil?

      encoded_value = value.to_s.gsub(/[\p{Space}\uFEFF%]/) do |character|
        URI.encode_www_form_component(character).sub(/\A\+\z/, "%20")
      end
      "#{id}-#{slot}-#{encoded_value}"
    end

    def open_attributes(open)
      { (open ? "data-open" : "data-closed") => "" }
    end

    def panel_visibility(shown, findable)
      return nil if shown

      findable ? "until-found" : ""
    end
  end
end
