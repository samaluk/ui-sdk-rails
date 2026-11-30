# frozen_string_literal: true

require_relative "ui_sdk/version"
require_relative "ui_sdk/form_field"
require_relative "ui_sdk/primitive_component"

Dir.glob("ui_sdk/components/*.rb", base: __dir__).sort.each do |file|
  require_relative file
end
