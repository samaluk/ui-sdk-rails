# frozen_string_literal: true

require "minitest/autorun"
require "bigdecimal"
require "nokogiri"
require_relative "../../lib/ui-sdk-rails"

class PopupsTest < Minitest::Test
  def test_open_dialog_has_server_rendered_name_description_and_focus_target
    dialog = UI::DialogComponent.new(
      id: "settings", default_open: true, labelled_by_title: true, described_by_description: true
    )
    markup = render(dialog) do |popup|
      popup.render_part(:content) do
        popup.render_part(:title, "Settings", as: :h3) +
          popup.render_part(:description, "Change how notifications arrive.")
      end
    end

    content = markup.at_css("[role=dialog]")
    assert_equal "settings-content", content["id"]
    assert_equal "settings-title", content["aria-labelledby"]
    assert_equal "settings-description", content["aria-describedby"]
    assert_equal "true", content["aria-modal"]
    assert_equal "-1", content["tabindex"]
    refute content.key?("hidden")
    assert_equal "Settings", markup.at_css("h3#settings-title").text
    assert_equal "Change how notifications arrive.", markup.at_css("p#settings-description").text
  end

  def test_open_dialog_viewport_retains_authored_label_and_portal_props
    dialog = UI::DialogComponent.new(id: "terms", default_open: true, labelled_by_title: true)
    markup = render(dialog) do |popup|
      popup.render_part(:viewport, container: "#overlays") do
        popup.render_part(:content, aria: { label: "Terms of service" }) do
          popup.render_part(:title, "Terms")
        end
      end
    end

    viewport = markup.at_css('[data-slot="dialog-viewport"]')
    assert_equal "dialog", viewport["data-presentation"]
    assert_equal({ "container" => "#overlays" }, JSON.parse(viewport["data-ui-props"]))
    refute viewport.key?("hidden")
    content = viewport.at_css('[role="dialog"]')
    assert_equal "Terms of service", content["aria-label"]
    refute content.key?("aria-labelledby")
  end

  def test_controlled_closed_overrides_default_open
    drawer = UI::DrawerComponent.new(open: false, default_open: true)
    markup = render(drawer) do |popup|
      popup.render_part(:trigger, "Show drawer") +
        popup.render_part(:viewport) { popup.render_part(:content, "Drawer") }
    end

    assert markup.at_css("[data-slot=drawer-viewport]").key?("hidden")
    assert markup.at_css("[role=dialog]").key?("hidden")
    assert_equal "dialog", markup.at_css("button")["aria-haspopup"]
    assert_nil markup.at_css("button")["aria-expanded"]
  end

  def test_hidden_tooltip_still_gives_a_trigger_its_accessible_label
    tooltip = UI::TooltipComponent.new(id: "notifications", label_trigger: true)
    tooltip.with_trigger("Icon")
    tooltip.with_content("Notifications")
    markup = render(tooltip)

    label_id = markup.at_css("button")["aria-labelledby"]
    assert_equal "notifications-content", label_id
    label = markup.at_css("##{label_id}")
    assert_equal "Notifications", label.text
    assert_equal "tooltip", label["role"]
    assert label.key?("hidden")
  end

  def test_an_alert_action_part_has_native_button_semantics
    dialog = UI::AlertDialogComponent.new
    dialog.with_close("Delete", value: "confirm", data: { ui_action: true })
    button = render(dialog).at_css("button")

    assert_equal "button", button["type"]
    assert_equal({ "value" => "confirm" }, JSON.parse(button["data-ui-props"]))
    assert_equal "true", button["data-ui-action"]
  end

  def test_hover_card_uses_a_native_link_and_author_controls_its_role
    card = UI::HoverCardComponent.new
    card.with_trigger("Source", href: "/source")
    card.with_content("Summary", as: :section, aria: { label: "Details" })
    markup = render(card)

    assert_equal "/source", markup.at_css("a")["href"]
    assert_nil markup.at_css("a")["aria-haspopup"]
    assert_equal "Details", markup.at_css("section")["aria-label"]
  end

  private

  def render(component, &)
    view = ActionView::Base.with_empty_template_cache.with_view_paths([])
    Nokogiri::HTML.fragment(component.render_in(view, &))
  end
end
