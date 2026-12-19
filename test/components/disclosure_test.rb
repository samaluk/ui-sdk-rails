# frozen_string_literal: true

require "minitest/autorun"
require "nokogiri"
require_relative "../../lib/ui-sdk-rails"

class DisclosureTest < Minitest::Test
  def test_tabs_slots_select_the_first_enabled_and_link_the_panel_before_connection
    tabs = UI::TabsComponent.new(id: "settings")
    tabs.with_list(aria: { label: "Settings" })
    tabs.with_tab("Disabled", value: "disabled", disabled: true)
    tabs.with_tab("General", value: "general privacy")
    tabs.with_panel("General settings", value: "general privacy")
    tabs.with_panel("Disabled settings", value: "disabled")

    page = render(tabs)
    enabled_tab = page.at_css('[aria-selected="true"]')
    assert_equal "General", enabled_tab.text
    assert_equal "0", enabled_tab["tabindex"]
    shown = page.at_css('[role="tabpanel"]:not([hidden])')
    assert_equal "settings-tab-general%20privacy", enabled_tab["id"]
    assert_equal enabled_tab["id"], shown["aria-labelledby"]
    assert_equal shown["id"], enabled_tab["aria-controls"]
    assert page.at_css("#settings-panel-disabled").key?("hidden")
  end

  def test_accordion_uses_item_context_in_nested_parts
    page = render(UI::AccordionComponent.new(id: "faq", default_value: ["ship"])) do |accordion|
      accordion.render_part(:item, value: "ship", disabled: true) do
        accordion.safe_join([
                              accordion.render_part(:header) { accordion.render_part(:trigger, "Shipping") },
                              accordion.render_part(:panel, "Five days")
                            ])
      end
    end

    trigger = page.at_css("h3 > button")
    panel = page.at_css('[role="region"]')
    assert_equal "faq-trigger-ship", trigger["id"]
    assert_equal "true", trigger["aria-expanded"]
    assert_equal "true", trigger["aria-disabled"]
    assert_equal panel["id"], trigger["aria-controls"]
    refute panel.key?("hidden")
  end

  def test_stepper_renders_step_status_reachability_and_panel_before_connection
    steps = [{ value: "address" }, { value: "shipping", completed: true },
             { value: "payment" }, { value: "review" }]
    page = render(UI::StepperComponent.new(id: "checkout", steps: steps)) do |stepper|
      stepper.safe_join(steps.flat_map do |step|
        key = step.fetch(:value)
        [stepper.render_part(:item, **step) do
          stepper.safe_join([stepper.render_part(:trigger), stepper.render_part(:title, key)])
        end, stepper.render_part(:panel, "#{key} panel", value: key)]
      end)
    end

    current = page.at_css('[aria-current="step"]')
    assert_equal [current], page.css('button[tabindex="0"]').to_a
    assert_equal "checkout-title-address", current["aria-labelledby"]
    assert_equal "address panel", page.at_css('[data-slot="stepper-panel"]:not([hidden])').text
    assert page.at_css("#checkout-trigger-shipping").key?("data-complete")
    refute page.at_css("#checkout-trigger-payment").key?("aria-disabled")
    assert_equal "true", page.at_css("#checkout-trigger-review")["aria-disabled"]
  end

  def test_collapsible_emits_searchable_closed_markup
    component = UI::CollapsibleComponent.new
    component.with_trigger("Details")
    component.with_panel("Searchable content", hidden_until_found: true)

    page = render(component)
    assert_equal "false", page.at_css("button")["aria-expanded"]
    assert_equal "until-found", page.at_css('[data-slot="collapsible-panel"]')["hidden"]
  end

  def test_toolbar_and_menubar_have_roles_and_orientation
    toolbar = UI::ToolbarComponent.new(orientation: :vertical)
    toolbar.with_button("Edit")
    toolbar.with_separator
    page = render(toolbar)

    assert_equal "vertical", page.at_css('[role="toolbar"]')["aria-orientation"]
    assert_equal "horizontal", page.at_css('[role="separator"]')["aria-orientation"]
    assert_equal "button", page.at_css("button")["type"]
    assert_equal "menubar", render(UI::MenubarComponent.new).at_css('[data-controller="ui"]')["role"]
  end

  def test_navigation_menu_preserves_the_navigation_landmark_and_native_links
    page = render(UI::NavigationMenuComponent.new(id: "main", default_value: "products")) do |navigation|
      navigation.render_part(:list) do
        navigation.render_part(:item, value: "products") do
          navigation.safe_join([
                                 navigation.render_part(:trigger, "Products"),
                                 navigation.render_part(:content) do
                                   navigation.render_part(:link, "Catalog", href: "/catalog", current: true)
                                 end
                               ])
        end
      end
    end

    assert page.at_css("nav ul li")
    assert_equal "main-content-products", page.at_css("button")["aria-controls"]
    link = page.at_css("a")
    assert_equal "/catalog", link["href"]
    assert_equal "page", link["aria-current"]
    refute page.at_css("#main-content-products").key?("hidden")
  end

  class LinkedNavigationMenu < UI::NavigationMenuComponent
    primitive :navigation_menu
    part :badge, as: :span
  end

  def test_navigation_menu_subclasses_can_render_application_parts
    page = render(LinkedNavigationMenu.new) { |navigation| navigation.render_part(:badge, "New") }
    assert_equal "New", page.at_css("[data-ui-part=badge]").text
  end

  private

  def render(component, &)
    view = ActionView::Base.with_empty_template_cache.with_view_paths([])
    Nokogiri::HTML.fragment(component.render_in(view, &))
  end
end
