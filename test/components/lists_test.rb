# frozen_string_literal: true

require "minitest/autorun"
require "nokogiri"
require_relative "../../lib/ui-sdk-rails"

class ListsTest < Minitest::Test
  def test_combobox_initial_label_and_disabled_field_from_server_html
    component = UI::ComboboxComponent.new(id: "country", initial_label: "Chile", default_value: "cl", name: "country",
                                          disabled: true)
    component.with_label("Country")
    component.with_input
    component.with_content("Results")

    document = render(component)
    control = document.at_css("[role=combobox]")
    assert_equal "Chile", control["value"]
    assert_equal control["id"], document.at_css("label")["for"]
    assert_equal "false", control["aria-expanded"]
    assert document.at_css("[data-ui-part=content]").key?("hidden")
    assert_equal "cl", document.at_css("textarea").text
    assert document.at_css("textarea").key?("disabled")
  end

  def test_autocomplete_native_value_is_submittable_without_javascript
    component = UI::AutocompleteComponent.new(name: "fruit", default_value: "Lime", required: true)
    component.with_label("Fruit")
    component.with_input
    component.with_content("Suggestions")

    document = render(component)
    control = document.at_css("input")
    assert_equal "fruit", control["name"]
    assert_equal "Lime", control["value"]
    assert_equal control["id"], document.at_css("label")["for"]
    assert control.key?("required")
    assert_equal "false", control["aria-expanded"]
    assert document.at_css("[data-ui-part=content]").key?("hidden")
  end

  def test_model_bound_listbox_has_initial_selection_and_native_parameter_values
    model = Struct.new(:toppings).new(%w[onion pepper])
    builder = ActionView::Helpers::FormBuilder.new("order", model, view, {})
    field = UI::FormField.new(builder, :toppings, multiple: true)
    component = UI::ListboxComponent.new(field: field, multiple: true, required: true,
                                         html: { aria: { label: "Toppings" } })
    component.with_item("Onion", value: "onion")
    component.with_item("Pepper", value: "pepper")

    document = render(component)
    assert_equal 1, document.css("[role=option][tabindex='0']").length
    assert_equal(%w[true true], document.css("[role=option]").map { |el| el["aria-selected"] })
    assert document.at_css("textarea").key?("required")
    assert_equal(%w[onion pepper], document.css('input[type="hidden"]').map { |input| input["value"] })
    assert_equal ["order[toppings][]"], document.css('input[type="hidden"]').map { |input| input["name"] }.uniq
  end

  def test_command_scopes_list_aria_and_hides_inactive_page
    component = UI::CommandComponent.new(id: "commands", default_pages: ["theme"])
    component.with_input(aria: { label: "Search commands" })
    component.with_list
    component.with_page("Default page")
    component.with_page("Theme page", value: "theme")

    document = render(component)
    assert_equal document.at_css("[role=listbox]")["id"], document.at_css("[role=combobox]")["aria-controls"]
    first, second = document.css("[data-ui-part=page]")
    assert first.key?("hidden")
    refute second.key?("hidden")
  end

  def test_rich_listbox_values_share_selection_and_submission_keys
    component = UI::ListboxComponent.new(name: "plan", default_value: { id: "team", seats: 10 },
                                         html: { aria: { label: "Subscription plan" } })
    component.with_item("Starter", value: { id: "starter", seats: 1 })
    component.with_item("Team", value: { id: "team", seats: 10 })

    document = render(component)
    assert_equal "Team", document.at_css("[role=option][aria-selected=true]")&.text
    assert_equal "Team", document.at_css("[role=option][tabindex='0']")&.text
    assert_equal "team", document.at_css("textarea")&.text
  end

  private

  def render(component)
    Nokogiri::HTML5.fragment(component.render_in(view))
  end

  def view
    ActionView::Base.empty
  end
end
