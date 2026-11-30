# typed: true
# frozen_string_literal: true

require "sorbet-runtime"
require "uri"

module UI
  # Shared server-rendered attributes for the disclosure patterns.
  module DisclosureAttributes
    extend T::Sig

    private

    sig { params(slot: T.any(String, Symbol), value: T.untyped).returns(String) }
    def part_id(slot, value = nil)
      T.bind(self, PrimitiveComponent)
      return "#{id}-#{slot}" if value.nil?

      encoded_value = value.to_s.gsub(/[\p{Space}\uFEFF%]/) do |character|
        URI.encode_www_form_component(character).sub(/\A\+\z/, "%20")
      end
      "#{id}-#{slot}-#{encoded_value}"
    end

    sig { params(open: T::Boolean).returns(T::Hash[String, String]) }
    def open_attributes(open)
      { (open ? "data-open" : "data-closed") => "" }
    end

    sig { params(shown: T::Boolean, findable: T.nilable(T::Boolean)).returns(T.nilable(String)) }
    def panel_visibility(shown, findable)
      return nil if shown

      findable ? "until-found" : ""
    end
  end
end
