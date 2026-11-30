# typed: true
# frozen_string_literal: true

require "sorbet-runtime"

module UI
  # Shared server-rendered attributes for the disclosure patterns.
  module DisclosureAttributes
    extend T::Sig

    private

    sig { params(slot: T.any(String, Symbol), value: T.untyped).returns(String) }
    def part_id(slot, value = nil)
      T.bind(self, PrimitiveComponent)
      return "#{id}-#{slot}" if value.nil?

      "#{id}-#{slot}-#{id_part(value)}"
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
