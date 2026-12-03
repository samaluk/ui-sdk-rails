# frozen_string_literal: true

require "minitest/autorun"
require "nokogiri"
require "active_model"
require_relative "../../lib/ui-sdk-rails"

class InputsTest < Minitest::Test
  class Verification
    include ActiveModel::Model

    attr_accessor :code
  end

  def test_text_fields_have_native_names_values_and_validation_attributes
    input = render(UI::InputComponent.new(name: "account[email]", default_value: "ada@example.com", required: true,
                                          html: { type: "email" })).at_css("input")
    assert_equal "email", input["type"]
    assert_equal "account[email]", input["name"]
    assert_equal "ada@example.com", input["value"]
    assert input.key?("required")
    assert input.key?("data-filled")

    textarea = render(UI::TextareaComponent.new(name: "account[bio]", default_value: "<hello>",
                                                read_only: true)).at_css("textarea")
    assert_equal "<hello>", textarea.text.delete_prefix("\n")
    assert_equal "account[bio]", textarea["name"]
    assert textarea.key?("readonly")
  end

  def test_password_control_keeps_a_native_input_and_names_its_toggle
    password = UI::PasswordInputComponent.new(id: "account-password", name: "account[password]", default_visible: true)
    password.with_control
    password.with_toggle("Show password")
    root = render(password)
    input = root.at_css("input")
    toggle = root.at_css("button")
    assert_equal "text", input["type"]
    assert_equal "account[password]", input["name"]
    assert_equal "current-password", input["autocomplete"]
    assert_equal "false", input["spellcheck"]
    assert_equal input["id"], toggle["aria-controls"]
    assert_equal "true", toggle["aria-pressed"]
    assert_equal "button", toggle["type"]
  end

  def test_an_explicit_name_supersedes_the_form_field_name
    html = view.form_with(url: "/accounts", scope: :account, builder: UI::FormBuilder) do |form|
      form.ui_component(UI::InputComponent, :email, name: "contact")
    end
    assert_equal "contact", Nokogiri::HTML.fragment(html).at_css("input[data-ui-part]")["name"]
  end

  def test_number_input_renders_whole_model_values_without_a_decimal_point
    html = view.form_with(model: Struct.new(:quantity).new(5), scope: :order, url: "/orders",
                          builder: UI::FormBuilder) do |form|
      form.ui_component(UI::NumberInputComponent, :quantity) { |number| number.render_part(:control) }
    end
    root = Nokogiri::HTML.fragment(html)
    assert_equal "5", root.at_css("input[type=text]")["value"]
    assert_equal "5", root.at_css("input[data-ui-part=hidden-input]")["value"]
  end

  def test_number_input_submits_the_raw_value_but_displays_formatted_text
    number = UI::NumberInputComponent.new(id: "amount", name: "invoice[amount]", default_value: 1200.5,
                                          display_value: "$1,200.50")
    number.with_control
    number.with_increment("Increase")
    root = render(number)
    assert_equal "$1,200.50", root.at_css("input[type=text]")["value"]
    assert_nil root.at_css("input[type=text]")["name"]
    assert_equal "invoice[amount]", root.at_css("input[type=hidden]")["name"]
    assert_equal "1200.5", root.at_css("input[type=hidden]")["value"]
    assert_equal "amount-control", root.at_css("button")["aria-controls"]
  end

  def test_otp_uses_one_named_input_and_hides_decorative_slots_from_assistive_technology
    otp = UI::OTPInputComponent.new(id: "code", name: "verification[code]", default_value: "12", max_length: 6,
                                    required: true)
    otp.with_control(aria: { label: "Verification code" })
    otp.with_slot("1", index: 0)
    otp.with_slot("2", index: 1)
    root = render(otp)
    assert_equal 1, root.css("input").size
    input = root.at_css("input")
    assert_equal "verification[code]", input["name"]
    assert_equal "one-time-code", input["autocomplete"]
    assert_equal "6", input["minlength"]
    assert_equal "numeric", input["inputmode"]
    assert_equal(%w[true true], root.css("[data-ui-part=slot]").map { |slot| slot["aria-hidden"] })
  end

  def test_otp_moves_only_field_attributes_to_the_native_control
    html = {
      class: "code", data: { tracking: "verify" }, autofocus: true, "aria-label" => "Verification code",
      aria: { labelledby: "title", describedby: %w[hint length], invalid: false, busy: true, required: true,
              errormessage: "error", details: "details", live: "polite" }
    }
    otp = UI::OTPInputComponent.new(id: "code", html: html)
    otp.with_control(aria_busy: false)
    root = render(otp).at_css("#code")
    input = root.at_css("input")

    expected = { label: "Verification code", labelledby: "title", describedby: "hint length", invalid: "false",
                 busy: "false", required: "true", errormessage: "error", details: "details" }
    expected.each do |key, value|
      assert_equal value, input["aria-#{key}"], key.to_s
      refute root.key?("aria-#{key}"), key.to_s
    end
    defaults = JSON.parse(root["data-ui-field-attributes"])
    assert_equal "true", defaults["aria-busy"]
    assert_equal "hint length", defaults["aria-describedby"]
    assert_equal "", defaults["autofocus"]
    refute defaults.key?("aria-live")
    assert input.key?("autofocus")
    refute root.key?("autofocus")
    refute input.key?("required")
    assert_equal "code", root["class"]
    assert_equal "verify", root["data-tracking"]
    assert_equal "polite", root["aria-live"]
    refute input.key?("aria-live")
  end

  def test_model_backed_otp_keeps_its_name_value_and_error_when_the_owner_supplies_references
    verification = Verification.new(code: "0123")
    verification.errors.add(:code, "has expired")
    field_html = { aria_invalid: false, aria_errormessage: "expired" }
    html = view.form_with(model: verification, scope: :verification, url: "/verify", builder: UI::FormBuilder) do |form|
      form.ui_component(UI::OTPInputComponent, :code, html: field_html) { |otp| otp.render_part(:control) }
    end
    input = Nokogiri::HTML.fragment(html).at_css("input[data-ui-part=control]")
    assert_equal "true", JSON.parse(input.parent["data-ui-field-attributes"])["aria-invalid"]
    assert_equal "verification_code-control", input["id"]
    assert_equal "verification[code]", input["name"]
    assert_equal "0123", input["value"]
    assert_equal "true", input["aria-invalid"]
    assert_equal "expired", input["aria-errormessage"]
  end

  def test_file_input_exposes_a_real_multipart_control
    files = UI::FileInputComponent.new(name: "message[attachments][]", multiple: true, accept: "image/*,.pdf",
                                       required: true)
    files.with_trigger("Choose files")
    root = render(files)
    input = root.at_css("input[type=file]")
    assert_equal "message[attachments][]", input["name"]
    assert_equal "image/*,.pdf", input["accept"]
    assert input.key?("multiple")
    assert input.key?("required")
    assert_equal "button", root.at_css("button")["type"]
  end

  def test_field_server_errors_and_native_label_associations
    field = UI::FieldComponent.new(id: "contact", name: "profile[email]", invalid: true)
    field.with_label("Email")
    field.with_control(type: "email")
    field.with_description("Work email")
    field.with_error("Choose a different email.")
    root = render(field)
    assert_equal root.at_css("input")["id"], root.at_css("label")["for"]
    assert_equal "true", root.at_css("input")["aria-invalid"]
    assert_equal "profile[email]", root.at_css("input")["name"]
    assert_equal "contact-description contact-error", root.at_css("input")["aria-describedby"]
    refute root.at_css("[data-ui-part=error]").key?("hidden")
  end

  private

  def view
    @view ||= ActionView::Base.with_empty_template_cache.with_view_paths([])
  end

  def render(component)
    Nokogiri::HTML.fragment(component.render_in(view))
  end
end
