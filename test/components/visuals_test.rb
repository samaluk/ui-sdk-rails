# frozen_string_literal: true

require "minitest/autorun"
require "nokogiri"
require_relative "../../lib/ui-sdk-rails"

class VisualsTest < Minitest::Test
  def test_gauges_render_boundaries_and_accessible_labels
    progress = render(UI::ProgressComponent.new(id: "upload", value: 140)) do |component|
      component.with_label("Uploading")
      component.with_value
    end
    meter = render(UI::MeterComponent.new(id: "temperature", min: -5, max: 35, value: 15,
                                          html: { aria: { label: "Temperature" } }))

    assert_equal "progressbar", progress["role"]
    assert_equal "upload-label", progress["aria-labelledby"]
    assert_equal "Uploading", progress.at_css("#upload-label").text
    assert_equal "100", progress["aria-valuenow"]
    assert progress.key?("data-complete")
    assert_equal "true", progress.at_css('[data-ui-part="value"]')["aria-hidden"]
    assert_equal "meter", meter["role"]
    refute meter.key?("aria-labelledby")
    assert_equal "-5", meter["aria-valuemin"]
    assert_equal "50%", meter["aria-valuetext"]
  end

  def test_indeterminate_progress_starts_without_a_current_value
    root = render(UI::ProgressComponent.new(html: { aria: { label: "Loading" } }))

    assert root.key?("data-indeterminate")
    refute root.key?("aria-valuenow")
  end

  def test_range_renders_stable_native_thumbs_and_a_named_field
    model = Struct.new(:price).new("20/80")
    builder = ActionView::Helpers::FormBuilder.new("filters", model, view, {})
    field = UI::FormField.new(builder, :price)
    root = render(UI::SliderComponent.new(field: field)) do |component|
      component.with_thumb_input(index: 0, aria: { label: "Minimum" })
      component.with_thumb_input(index: 1, aria: { label: "Maximum" })
      component.with_input
    end
    lower, upper = root.css('input[type="range"]')

    assert_equal "filters_price", lower["id"]
    refute_equal lower["id"], upper["id"]
    assert_equal "80.0", lower["max"]
    assert_equal "20.0", upper["min"]
    assert_equal "filters[price]", root.at_css('input[type="hidden"]')["name"]
    assert_equal "20/80", root.at_css('input[type="hidden"]')["value"]
  end

  def test_color_picker_projects_a_hex_color_and_honors_field_names
    root = render(UI::ColorPickerComponent.new(default_value: "#ff8000", name: "theme[color]")) do |component|
      component.with_area
      component.with_slider_thumb(channel: "hue")
      component.with_hidden_input
    end

    hue = root.at_css('[data-ui-part="slider-thumb"]')
    assert_equal "slider", hue["role"]
    assert_in_delta 30.1176, Float(hue["aria-valuenow"]), 0.001
    assert_includes root.at_css('[data-ui-part="area"]')["style"], "linear-gradient"
    assert_equal "theme[color]", root.at_css('input[type="hidden"]')["name"]
    assert_equal "#ff8000", root.at_css('input[type="hidden"]')["value"]
  end

  def test_avatar_and_cropper_preserve_image_semantics_before_javascript
    avatar = render(UI::AvatarComponent.new) do |component|
      component.with_image(src: "/headshot.jpg", alt: "Ada", loading: "lazy")
      component.with_fallback("AL")
    end
    cropper = render(UI::ImageCropperComponent.new(src: "/headshot.jpg")) do |component|
      component.with_image(alt: "Source")
      component.with_selection
    end

    assert_equal "Ada", avatar.at_css("img")["alt"]
    assert_equal "lazy", avatar.at_css("img")["loading"]
    assert_equal "AL", avatar.at_css('[data-ui-part="fallback"]').text
    assert_equal "true", cropper["aria-busy"]
    assert_equal "/headshot.jpg", cropper.at_css("img")["src"]
    assert cropper.at_css('[data-ui-part="selection"]').key?("hidden")
  end

  private

  def render(component, &)
    Nokogiri::HTML.fragment(component.render_in(view, &)).child
  end

  def view
    @view ||= ActionView::Base.with_empty_template_cache.with_view_paths([])
  end
end
