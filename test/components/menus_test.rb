# frozen_string_literal: true

require "minitest/autorun"
require "nokogiri"
require_relative "../../lib/ui-sdk-rails"

class MenusTest < Minitest::Test
  def test_open_menu_names_its_popup_from_the_trigger_in_server_markup
    menu = UI::MenuComponent.new(id: "actions", default_open: true)
    menu.with_trigger("Actions")
    menu.with_content("Archive")

    document = render(menu)
    trigger = document.at_css("button")
    popup = document.at_css("[role=menu]")
    assert_equal "true", trigger["aria-expanded"]
    assert_equal popup["id"], trigger["aria-controls"]
    assert_equal trigger["id"], popup["aria-labelledby"]
    refute popup.key?("hidden")
  end

  def test_select_uses_model_values_and_plain_form_fields_before_connect
    model = Struct.new(:fruit).new(%w[apple banana])
    builder = ActionView::Helpers::FormBuilder.new("order", model, view, {})
    field = UI::FormField.new(builder, :fruit, multiple: true)
    select = UI::SelectComponent.new(field:, multiple: true, required: true)
    select.with_label("Fruit")
    select.with_trigger("Apple, Banana")
    select.with_content("Options")

    document = render(select)
    trigger = document.at_css("[role=combobox]")
    assert_equal trigger["id"], document.at_css("label")["for"]
    assert document.at_css("textarea").key?("required")
    assert document.at_css("[data-ui-part=content]").key?("hidden")
    assert_equal(%w[apple banana], document.css('input[type="hidden"]').map { |input| input["value"] })
    assert_equal ["order[fruit][]"], document.css('input[type="hidden"]').map { |input| input["name"] }.uniq
  end

  def test_inline_select_list_can_receive_focus_without_becoming_a_tab_stop
    select = UI::SelectComponent.new(initial_list: true)
    select.with_list("Options")

    list = render(select).at_css("[role=listbox]")
    assert_equal "-1", list["tabindex"]
  end

  def test_trigger_menu_renders_a_native_textarea
    menu = UI::TriggerMenuComponent.new
    menu.with_input("Initial message", id: "message", name: "message")
    menu.with_content("Suggestions")
    document = render(menu)

    assert_equal "list", document.at_css("textarea")["aria-autocomplete"]
    assert_equal "Initial message", document.at_css("textarea").text
    assert document.at_css("[data-ui-part=content]").key?("hidden")
  end

  def test_token_input_renders_codec_text_into_native_form_mirror
    input = UI::TokenInputComponent.new(name: "prompt", default_value: "A & <B>", disabled: true)
    input.with_editor(placeholder: "Prompt")
    document = render(input)

    assert_equal "false", document.at_css("[role=textbox]")["contenteditable"]
    assert_equal "Prompt", document.at_css("[role=textbox]")["aria-placeholder"]
    assert_equal "prompt", document.at_css("textarea")["name"]
    assert_equal "A & <B>", document.at_css("textarea").text
    assert document.at_css("textarea").key?("disabled")
  end

  private

  def render(component)
    Nokogiri::HTML5.fragment(component.render_in(view))
  end

  def view
    ActionView::Base.empty
  end
end
