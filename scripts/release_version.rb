# frozen_string_literal: true

require "rubygems/version"

# Maps the two package versions and advances them from public release history.
module ReleaseVersion
  NUMBER = /(?:0|[1-9]\d*)/
  POSITIVE = /[1-9]\d*/
  STABLE = /\A(#{NUMBER})\.(#{NUMBER})\.(#{NUMBER})\z/
  BETA = /\A(#{NUMBER}\.#{NUMBER}\.#{NUMBER}-beta\.#{NUMBER})(?:\.(#{POSITIVE}))?\z/

  def self.gem_version(npm)
    raise ArgumentError, "Invalid Rails release version #{npm}" unless STABLE.match?(npm) || BETA.match?(npm)

    npm.sub("-beta.", ".beta.")
  end

  def self.npm_version(gem)
    version = gem.sub(".beta.", "-beta.")
    raise ArgumentError, "Invalid gem release version #{gem}" unless gem_version(version) == gem

    version
  end

  def self.dist_tag(npm)
    gem_version(npm)
    BETA.match?(npm) ? "beta" : "latest"
  end

  def self.validate(upstream, npm, gem)
    raise ArgumentError, "Expected gem #{gem_version(npm)} for npm #{npm}" unless gem == gem_version(npm)

    beta = upstream_beta(upstream)
    same_line = if beta
                  BETA.match(npm)&.[](1) == beta[1]
                else
                  core = stable(upstream)
                  match = STABLE.match(npm)
                  match && match.captures.first(2) == core.captures.first(2) && match[3].to_i >= core[3].to_i
                end
    raise ArgumentError, "#{npm} does not match upstream #{upstream}" unless same_line
  end

  def self.next_version(upstream, released)
    beta = upstream_beta(upstream)
    if beta
      sequence = released.filter_map do |version|
        match = BETA.match(version)
        match[2].to_i if match && match[1] == beta[1]
      end
      return sequence.empty? ? upstream : "#{upstream}.#{sequence.max + 1}"
    end

    major, minor, patch = stable(upstream).captures
    last_patch = released.filter_map do |version|
      match = STABLE.match(version)
      match[3].to_i if match && match.captures.first(2) == [major, minor]
    end.max
    [major, minor, [patch.to_i, last_patch ? last_patch + 1 : 0].max].join(".")
  end

  def self.newer?(version, other)
    Gem::Version.new(gem_version(version)) > Gem::Version.new(gem_version(other))
  end

  def self.validate_publish(upstream, version, gem_versions, npm_versions)
    npm_versions -= ["0.0.0-stage"]
    partial = (gem_versions - npm_versions) | (npm_versions - gem_versions)
    raise ArgumentError, "Finish the partial release of #{(partial - [version]).join(', ')} first" unless
      (partial - [version]).empty?

    previous = (gem_versions | npm_versions) - [version]
    raise ArgumentError, "Refusing to publish #{version} behind an existing release" if
      previous.any? { |released| newer?(released, version) }

    expected = next_version(upstream, previous)
    raise ArgumentError, "Expected version #{expected} for upstream #{upstream}, got #{version}" unless
      expected == version
  end

  def self.upstream_beta(version)
    match = BETA.match(version)
    raise ArgumentError, "Invalid upstream beta version #{version}" if match && match[2]

    match
  end
  private_class_method :upstream_beta

  def self.stable(version)
    STABLE.match(version) || raise(ArgumentError, "Invalid upstream stable version #{version}")
  end
  private_class_method :stable
end
