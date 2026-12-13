# frozen_string_literal: true

require "base64"
require "digest"
require "json"
require "net/http"
require "pathname"
require_relative "release_version"

def load_registry(url)
  uri = URI(url)
  response = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 15, read_timeout: 30) do |http|
    http.get(uri.request_uri, "Cache-Control" => "no-cache")
  end
  return if response.is_a?(Net::HTTPNotFound)

  response.value
  response.body
end

def package_published?(package, verify)
  name, version, expected = package.values_at(:name, :version, :digest)
  attempts = verify ? 6 : 1
  attempts.times do |index|
    body = load_registry(package.fetch(:metadata))
    if body
      metadata = JSON.parse(body)
      abort "Unexpected registry identity for #{name}" unless metadata.values_at("name", "version") == [name, version]
      abort "Published #{name} #{version} differs from this commit's archive" unless yield(metadata) == expected

      archive = load_registry(package.fetch(:archive))
      abort "Published #{name} #{version} archive differs from local bytes" unless archive&.b == package.fetch(:bytes)

      puts "Verified public #{name} #{version}"
      return true
    end

    sleep 10 if index + 1 < attempts
  end

  abort "Missing public #{name} #{version}" if verify

  false
end

mode, path = ARGV
unless %w[probe resume verify].include?(mode) && path
  abort "Usage: ruby scripts/check_release_registries.rb <probe|resume|verify> <directory>"
end
root = Pathname(path)
version = root.join("version").read.strip
gem_version = root.join("gem-version").read.strip
core_version = root.join("core-version").read.strip
ReleaseVersion.validate(core_version, version, gem_version)

ruby_registry = "https://rubygems.org"
npm_registry = "https://registry.npmjs.org"
npm_package_url = "#{npm_registry}/@samaluk%2Fui-sdk-rails-stimulus"
gem_bytes = root.join("ui-sdk-rails-#{gem_version}.gem").binread
npm_bytes = root.join("samaluk-ui-sdk-rails-stimulus-#{version}.tgz").binread

gem_package = {
  name: "ui-sdk-rails",
  version: gem_version,
  metadata: "#{ruby_registry}/api/v2/rubygems/ui-sdk-rails/versions/#{gem_version}.json",
  archive: "#{ruby_registry}/gems/ui-sdk-rails-#{gem_version}.gem",
  bytes: gem_bytes,
  digest: Digest::SHA256.hexdigest(gem_bytes)
}
npm_package = {
  name: "@samaluk/ui-sdk-rails-stimulus",
  version: version,
  metadata: "#{npm_package_url}/#{version}",
  archive: "#{npm_registry}/@samaluk/ui-sdk-rails-stimulus/-/ui-sdk-rails-stimulus-#{version}.tgz",
  bytes: npm_bytes,
  digest: "sha512-#{Base64.strict_encode64(Digest::SHA512.digest(npm_bytes))}"
}

gem_published = package_published?(gem_package, mode == "verify") { |metadata| metadata.fetch("sha") }
npm_published = package_published?(npm_package, mode == "verify") { |metadata| metadata.dig("dist", "integrity") }
abort "No public release artifact matches the archived source" if mode == "resume" && !gem_published && !npm_published

npm_index = JSON.parse(load_registry(npm_package_url) || "{}")
if mode == "verify"
  dist_tag = ReleaseVersion.dist_tag(version)
  tagged = npm_index.dig("dist-tags", dist_tag)
  abort "npm dist-tag #{dist_tag} does not include #{version}" unless
    tagged && (tagged == version || ReleaseVersion.newer?(tagged, version))
else
  unless gem_published && npm_published
    gem_index = JSON.parse(load_registry("#{ruby_registry}/api/v1/versions/ui-sdk-rails.json") || "[]")
    gem_versions = gem_index.map { |entry| ReleaseVersion.npm_version(entry.fetch("number")) }.uniq
    npm_versions = npm_index.fetch("versions", {}).keys
    ReleaseVersion.validate_publish(core_version, version, gem_versions, npm_versions)
  end
  File.open(ENV.fetch("GITHUB_OUTPUT", File::NULL), "a") do |output|
    output.puts "gem_missing=#{!gem_published}", "npm_missing=#{!npm_published}"
  end
  puts "RubyGems missing: #{!gem_published}. npm missing: #{!npm_published}."
end
