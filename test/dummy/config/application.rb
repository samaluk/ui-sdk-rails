# frozen_string_literal: true

require_relative "boot"
require "rails"
require "action_controller/railtie"
require "action_view/railtie"
require "active_model"
require "view_component"
require "turbo-rails"
require "ui-sdk-rails"

module Dummy
  class Application < Rails::Application
    config.root = File.expand_path("..", __dir__)
    config.load_defaults 7.2
    config.eager_load = false
    config.secret_key_base = ENV.fetch("SECRET_KEY_BASE", "dummy-app-for-local-development-and-browser-tests-only")
    config.public_file_server.enabled = true
  end
end
