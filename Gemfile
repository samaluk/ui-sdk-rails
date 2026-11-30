# frozen_string_literal: true

source "https://rubygems.org"

gemspec

gem "puma", "~> 7.0"
gem "rails", ENV.fetch("RAILS_VERSION", "~> 8.1.0")
gem "turbo-rails", "~> 2.0"

group :development, :test do
  gem "minitest", "~> 5.25"
  gem "rubocop", "~> 1.75", require: false
end
