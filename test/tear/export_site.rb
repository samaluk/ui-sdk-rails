# frozen_string_literal: true

ENV["RAILS_ENV"] = "test"
require "json"
require_relative "../dummy/config/environment"

session = ActionDispatch::Integration::Session.new(Rails.application)

fetch = lambda do |path|
  session.get(path)
  raise "Route #{path} returned #{session.response.status}" unless session.response.ok?

  session.response.body
end

routes = {
  "tear/index.html" => fetch.call("/tear"),
  "tear/elsewhere/index.html" => fetch.call("/tear/elsewhere"),
  "tear/frame/one/index.html" => fetch.call("/tear/frame/one"),
  "tear/frame/two/index.html" => fetch.call("/tear/frame/two")
}

TearController::STREAM_OPERATIONS.each do |operation|
  routes["tear/stream/#{operation}.html"] = fetch.call("/tear/stream/#{operation}")
end

puts JSON.generate(routes)
