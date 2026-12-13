# frozen_string_literal: true

require "minitest/autorun"
require_relative "../scripts/release_version"

class ReleaseVersionTest < Minitest::Test
  def test_beta_mapping_and_dist_tag
    assert_equal "0.1.0.beta.25", ReleaseVersion.gem_version("0.1.0-beta.25")
    assert_equal "0.1.0-beta.25.2", ReleaseVersion.npm_version("0.1.0.beta.25.2")
    assert_equal "beta", ReleaseVersion.dist_tag("0.1.0-beta.25.2")
    assert_equal "latest", ReleaseVersion.dist_tag("0.1.0")
    assert_raises(ArgumentError) { ReleaseVersion.validate("0.1.0-beta.25", "0.1.0-beta.25", "0.1.0") }
    assert_raises(ArgumentError) { ReleaseVersion.validate("0.1.0-beta.25", "0.1.0-beta.26", "0.1.0.beta.26") }
    assert_raises(ArgumentError) { ReleaseVersion.gem_version("0.1.0-beta.25.0") }
  end

  def test_new_beta_and_adapter_fixes
    assert_equal "0.1.0-beta.25", ReleaseVersion.next_version("0.1.0-beta.25", %w[0.1.0-beta.24.4])
    assert_equal "0.1.0-beta.25.1", ReleaseVersion.next_version("0.1.0-beta.25", %w[0.1.0-beta.25])
    assert_equal "0.1.0-beta.25.3", ReleaseVersion.next_version("0.1.0-beta.25", %w[0.1.0-beta.25 0.1.0-beta.25.2])
    assert ReleaseVersion.newer?("0.1.0-beta.26", "0.1.0-beta.25.3")
    assert ReleaseVersion.newer?("0.1.0", "0.1.0-beta.26")
  end

  def test_stable_patch_progression
    assert_equal "0.1.0", ReleaseVersion.next_version("0.1.0", %w[0.1.0-beta.25.2])
    assert_equal "0.1.3", ReleaseVersion.next_version("0.1.1", %w[0.1.0 0.1.2])
    assert_equal "0.1.8", ReleaseVersion.next_version("0.1.8", %w[0.1.2])
    assert_equal "0.2.1", ReleaseVersion.next_version("0.2.1", %w[0.1.8])
    assert_raises(ArgumentError) { ReleaseVersion.validate("0.1.2", "0.1.1", "0.1.1") }
    assert_raises(ArgumentError) { ReleaseVersion.validate("0.1.2", "0.2.2", "0.2.2") }
  end

  def test_retry_keeps_the_partial_release_version
    ReleaseVersion.validate_publish("0.1.0-beta.25", "0.1.0-beta.25", %w[0.1.0-beta.25], [])
    ReleaseVersion.validate_publish("0.1.0", "0.1.1", %w[0.1.0], %w[0.1.0 0.1.1])

    assert_raises(ArgumentError) do
      ReleaseVersion.validate_publish("0.1.0-beta.25", "0.1.0-beta.25.1", %w[0.1.0-beta.25], [])
    end
    assert_raises(ArgumentError) do
      ReleaseVersion.validate_publish("0.1.0", "0.1.2", %w[0.1.0], %w[0.1.0])
    end
    assert_raises(ArgumentError) do
      ReleaseVersion.validate_publish("0.1.0-beta.25", "0.1.0-beta.25", %w[0.1.0-beta.26], %w[0.1.0-beta.26])
    end
  end

  def test_npm_staging_placeholder_is_not_a_release
    ReleaseVersion.validate_publish("0.1.0-beta.25", "0.1.0-beta.25", [], %w[0.0.0-stage])
    ReleaseVersion.validate_publish("0.1.0-beta.25", "0.1.0-beta.25", [], %w[0.0.0-stage 0.1.0-beta.25])

    assert_raises(ArgumentError) do
      ReleaseVersion.validate_publish("0.1.0-beta.25", "0.1.0-beta.25", [], %w[0.0.0-stage 0.1.0-beta.24])
    end
  end
end
