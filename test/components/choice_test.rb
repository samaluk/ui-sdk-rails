# frozen_string_literal: true

require "minitest/autorun"
require "nokogiri"
require "active_model"
require_relative "../../lib/ui-sdk-rails"

class ChoiceTest < Minitest::Test
  class Meal
    include ActiveModel::Model

    attr_accessor :toppings
  end

  def test_switch_pairs_visible_control_with_native_input
    document = render(UI::SwitchComponent.new(id: "wifi", name: "network[wifi]", default_checked: true)) do |switch|
      switch.with_thumb
      "Wi-Fi"
    end
    switch = document.at_css("#wifi")
    input = document.at_css("input[type=checkbox]")
    assert_equal "switch", switch["role"]
    assert_equal "true", switch["aria-checked"]
    assert switch.at_css("[data-slot='switch-thumb']").key?("data-checked")
    assert_equal "network[wifi]", input["name"]
    assert input.key?("checked")
    assert_equal switch.parent, input.parent
  end

  def test_checkbox_group_renders_selected_values_and_a_mixed_parent
    component = UI::CheckboxGroupComponent.new(name: "meal[toppings][]", default_value: ["cheese"],
                                               all_values: %w[cheese olives])
    document = render(component) do |group|
      view.safe_join([group.check(parent: true) { "All" }, group.check(value: "cheese") { "Cheese" }])
    end
    assert_equal(%w[mixed true], document.css("[role=checkbox]").map { |box| box["aria-checked"] })
    assert_equal(["cheese"], document.css("input[name='meal[toppings][]'][checked]").map { |input| input["value"] })
  end

  def test_checkbox_group_renders_its_hidden_validation_input_and_upstream_slot_names
    component = UI::CheckboxGroupComponent.new(name: "meal[toppings][]", default_value: ["cheese"], required: true)
    document = render(component) { |group| group.check(value: "cheese") { "Cheese" } }
    group = document.at_css('[data-slot="checkbox-group"]')
    input = document.at_css('[data-slot="checkbox-group-input"]')

    assert_equal "group", group["role"]
    assert_equal "checkbox", input["type"]
    assert_equal "true", input["aria-hidden"]
    assert input.key?("checked")
    assert input.key?("required")
    assert_nil input["role"]
  end

  def test_checkbox_group_disabled_state_cannot_be_overridden_by_a_child
    component = UI::CheckboxGroupComponent.new(name: "meal[toppings][]", disabled: true, read_only: true)
    document = render(component) do |group|
      group.check(value: "cheese", disabled: false, read_only: false) do
        "Cheese"
      end
    end
    checkbox = document.at_css("[role=checkbox]")

    assert checkbox.key?("disabled")
    assert_equal "true", checkbox["aria-readonly"]
  end

  def test_radio_choices_render_one_initial_tab_stop_and_native_required_inputs
    document = render(UI::RadioGroupComponent.new(id: "plan", name: "plan", required: true)) do |group|
      view.safe_join([group.choice(value: "free") { "Free" }, group.choice(value: "pro") { "Pro" }])
    end
    assert_equal "true", document.at_css("[role=radiogroup]")["aria-required"]
    assert_equal ["Free"], document.css("[role=radio][tabindex='0']").map(&:text)
    assert_equal(%w[free pro], document.css("input[required][name=plan]").map { |input| input["value"] })
  end

  def test_group_renders_radio_parts_across_nested_controllers
    document = render(UI::RadioGroupComponent.new(id: "plan", default_value: "pro")) do |group|
      group.choice(value: "pro", through: true) { "Pro" }
    end
    assert_equal "true", document.at_css("[role=radio]")["aria-checked"]
    assert_equal(%w[plan plan], document.css("[data-ui-for]").map { |part| part["data-ui-for"] })
  end

  def test_toggle_can_render_an_initial_mixed_value
    toggle = render(UI::ToggleComponent.new(default_pressed: "mixed")) { "Bold" }.at_css("button")

    assert_equal "mixed", toggle["aria-pressed"]
    assert toggle.key?("data-mixed")
    refute toggle.key?("data-pressed")
  end

  def test_toggle_group_can_defer_its_tab_stop_to_an_enclosing_toolbar
    group = UI::ToggleGroupComponent.new(default_value: ["left"], initial_tab_stop: false)
    document = render(group) { |control| control.choice(value: "left") { "Left" } }
    button = document.at_css("button")

    assert_equal "-1", button["tabindex"]
    assert_equal "true", button["aria-pressed"]
  end

  def test_rating_renders_fractional_choices_and_the_initial_fill
    document = render(UI::RatingComponent.new(max: 3, step: 0.5, default_value: 2.5))
    assert_equal "2.5 stars", document.at_css("[role=radio][aria-checked=true]")["aria-label"]
    assert_equal 6, document.css("[role=radio]").length
    assert document.css("[data-slot='rating-item']").last.key?("data-partial")
  end

  def test_headless_button_preserves_native_link_attributes
    document = render(UI::ButtonComponent.new(as: :a, disabled: true, html: { href: "/history" })) { "History" }
    link = document.at_css("a")
    assert_equal "/history", link["href"]
    assert_equal "true", link["aria-disabled"]
    assert_equal "-1", link["tabindex"]
    refute link.key?("type")
  end

  def test_form_builder_uses_the_model_value_and_rails_multiple_field_name
    meal = Meal.new(toppings: ["olives"])
    form = view.form_with(model: meal, url: "/meals", builder: UI::FormBuilder, scope: :meal) do |builder|
      builder.ui_component(UI::CheckboxGroupComponent, :toppings, multiple: true) do |group|
        view.safe_join([group.check(value: "cheese") { "Cheese" }, group.check(value: "olives") { "Olives" }])
      end
    end
    document = Nokogiri::HTML.fragment(form)
    fields = document.css('input[name="meal[toppings][]"]')
    assert_equal(%w[cheese olives], fields.map { |input| input["value"] })
    assert_equal(["olives"], fields.select { |input| input.key?("checked") }.map { |input| input["value"] })
  end

  def test_read_only_rating_renders_an_image_and_a_native_value_without_radios
    document = render(UI::RatingComponent.new(value: 4.2, read_only: true, name: "average"))
    rating = document.at_css('[data-slot="rating"]')
    assert_equal "img", rating["role"]
    assert_equal "4.2 stars", rating["aria-label"]
    assert_empty rating.css('[role="radio"], input[type="radio"]')
    assert_equal "4.2", rating.at_css('input[type="hidden"][name="average"]')["value"]
  end

  private

  def view
    @view ||= ActionView::Base.with_empty_template_cache.with_view_paths([])
  end

  def render(component, &)
    Nokogiri::HTML.fragment(component.render_in(view, &))
  end
end
