# frozen_string_literal: true

require "minitest/autorun"
require "nokogiri"
require_relative "../../lib/ui-sdk-rails"

class PlatformTest < Minitest::Test
  def test_toast_region_does_not_create_an_empty_accessibility_landmark
    component = UI::ToastRegionComponent.new(side: :top, align: :center, max_visible: 2)
    region = render(component) do |toast|
      %(<template>#{toast.render_part(:toast, toast.render_part(:title))}</template>).html_safe
    end.at_css("[data-ui-primitive-value=toast-region]")

    assert_equal "region", region["data-ui-part"]
    assert_equal "toast-region", region["data-slot"]
    assert_equal "top", region["data-side"]
    assert_equal "center", region["data-align"]
    assert_equal 2, JSON.parse(region["data-ui-options-value"]).fetch("maxVisible")
    assert_nil region["role"]
    assert_nil region["aria-live"]
    assert_equal "toast", region.at_css("template li")["data-slot"]
  end

  def test_overlay_host_keeps_consumer_attributes_and_serializes_its_options
    component = UI::OverlayHostComponent.new(
      toast_options: { max_visible: 2, shortcut: nil },
      html: { class: "overlay-mount", data: { controller: "telemetry" } }
    )
    host = render(component) { "Mount" }.at_css("div")

    assert_equal "overlay-mount", host["class"]
    assert_equal "telemetry ui-overlays", host["data-controller"]
    assert_equal({ "maxVisible" => 2, "shortcut" => nil }, JSON.parse(host["data-ui-overlays-toast-options-value"]))
    assert_equal "Mount", host.text
  end

  def test_preferences_allow_initial_server_attributes
    component = UI::PreferencesComponent.new(name: "appearance", as: :section,
                                             html: { data: { density: "comfortable" } })
    scope = render(component) { "Settings" }.at_css("section")

    assert_equal "ui-preferences", scope["data-controller"]
    assert_equal "appearance", scope["data-ui-preferences-name-value"]
    assert_equal "comfortable", scope["data-density"]
    assert_equal "Settings", scope.text
  end

  private

  def render(component, &)
    view = ActionView::Base.with_empty_template_cache.with_view_paths([])
    Nokogiri::HTML.fragment(component.render_in(view, &))
  end
end
