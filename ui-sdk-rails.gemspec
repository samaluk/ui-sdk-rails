# frozen_string_literal: true

require_relative "lib/ui_sdk/version"

Gem::Specification.new do |spec|
  spec.name = "ui-sdk-rails"
  spec.version = UI::VERSION
  spec.authors = ["UI SDK Rails contributors"]
  spec.summary = "Headless ViewComponents powered by Vercel UI SDK and Stimulus"
  spec.homepage = "https://github.com/samaluk/ui-sdk-rails"
  spec.license = "Apache-2.0"
  spec.required_ruby_version = ">= 3.3"
  spec.files = Dir[
    "lib/**/*.rb", "docs/**/*.md", "docs/llms.txt", ".agents/skills/ui-sdk-rails/**/*.md",
    "README.md", "LICENSE", "NOTICE"
  ]
  spec.require_paths = ["lib"]

  spec.add_dependency "actionview", ">= 7.1", "< 9"
  spec.add_dependency "sorbet-runtime", "~> 0.6"
  spec.add_dependency "view_component", ">= 4.0", "< 5"
  spec.metadata["rubygems_mfa_required"] = "true"
  spec.metadata["source_code_uri"] = ENV.fetch("UI_SDK_RELEASE_SOURCE", spec.homepage)
end
