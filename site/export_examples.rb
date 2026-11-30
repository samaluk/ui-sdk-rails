# frozen_string_literal: true

ENV["RAILS_ENV"] = "test"
require_relative "../test/dummy/config/environment"

session = ActionDispatch::Integration::Session.new(Rails.application)
examples = ARGV.to_h do |key|
  session.get("/docs-examples/#{key}")
  raise "Example #{key} returned #{session.response.status}" unless session.response.ok?

  [key, session.response.body]
end

puts JSON.generate(examples)
