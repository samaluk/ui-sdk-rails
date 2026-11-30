# frozen_string_literal: true

require "minitest/autorun"
require "nokogiri"
require_relative "../../lib/ui-sdk-rails"

class PrimitiveComponentTest < Minitest::Test
  class Disclosure < UI::PrimitiveComponent
    primitive :test_disclosure, as: :section
    part :item, props: [:value]
    part :trigger, as: :button, html: { class: "trigger" }, inherit: { value: :item }
    part :content, as: :div

    def initial_attributes_for(slot, props)
      case slot
      when :root then { aria: { label: "Disclosure" }, "aria-expanded" => false }
      when :trigger then { aria: { controls: "#{id}-#{props[:value]}" } }
      when :content then { hidden: !option(:default_open) }
      else {}
      end
    end
  end

  class WrappedField < UI::PrimitiveComponent
    primitive :test_field, slot: nil
    form_value :default_value, control: :control
    part :control, as: :input

    def render_content
      render_part(:control, name: option(:name), value: option(:default_value))
    end
  end

  class Input < UI::PrimitiveComponent
    primitive :test_input, as: :input, slot: :control, prefix: :input
  end

  class LinkedField < WrappedField
    primitive :test_field

    def initial_attributes_for(slot, _props)
      slot == :control ? { id: "#{id}-control" } : {}
    end
  end

  def test_renders_a_primitive_and_escapes_content_and_attributes
    component = Disclosure.new(
      id: "first", default_open: false, options: { metadata: { "application_key" => "5" } },
      html: { data: { controller: "analytics ui" }, "aria-label" => %("Settings" <tag>) }
    )
    document = render(component) do |disclosure|
      disclosure.render_part(:item, value: "<second>") do |owner|
        owner.render_part(:trigger, "<button>", class: { emphasized: true })
      end
    end

    root = document.at_css("section")
    assert_equal "first", root["id"]
    assert_equal "first", root["data-ui-instance-id"]
    assert_equal "test-disclosure", root["data-ui-primitive-value"]
    assert_equal "analytics ui", root["data-controller"]
    assert_equal({ "defaultOpen" => false, "metadata" => { "application_key" => "5" } },
                 JSON.parse(root["data-ui-options-value"]))
    assert_equal %("Settings" <tag>), root["aria-label"]
    assert_equal "false", root["aria-expanded"]
    refute_includes root["data-ui-ssr-attributes"].split, "aria-label"

    item = root.at_css("[data-ui-part=item]")
    assert_equal({ "value" => "<second>" }, JSON.parse(item["data-ui-props"]))
    trigger = item.at_css("button")
    assert_equal "trigger emphasized", trigger["class"]
    assert_equal "button", trigger["type"]
    assert_equal "<button>", trigger.text
    assert_equal "first-<second>", trigger["aria-controls"]
    assert_equal "test-disclosure-trigger", trigger["data-slot"]
    assert_nil trigger["data-ui-props"]
    assert_includes trigger["data-ui-ssr-attributes"].split, "aria-controls"
  end

  def test_named_slots_keep_registration_order_and_support_native_tag_overrides
    component = Disclosure.new
    component.with_content("first")
    component.with_trigger("second", as: :a, href: "/elsewhere")
    component.with_content("third")
    root = render(component).at_css("section")

    assert_equal %w[first second third], root.element_children.map(&:text)
    assert root.element_children[0].key?("hidden")
    assert_equal "/elsewhere", root.at_css("a")["href"]
    assert_nil root.at_css("a")["type"]
  end

  def test_retains_the_html_until_found_state
    component = Disclosure.new
    component.with_content("Searchable content", hidden: "until-found")

    content = render(component).at_css("[data-ui-part=content]")
    assert_equal "until-found", content["hidden"]
  end

  def test_instance_ids_are_unique_and_support_root_slot_prefix_and_void_elements
    first = Input.new
    second = Input.new(html: { id: "authored" })
    refute_equal first.id, second.id
    assert_equal "authored", second.id

    input = render(second).at_css("input")
    assert_equal "input-control", input["data-slot"]
    assert_equal "control", input["data-ui-part"]
    assert_equal "authored", input["data-ui-instance-id"]
  end

  def test_model_field_uses_rails_nested_names_and_keeps_the_validation_state
    errors = Object.new
    errors.define_singleton_method(:full_messages_for) { |_| ["Selection is invalid"] }
    account = Struct.new(:employees, :errors).new(%w[42 91], errors)
    builder = ActionView::Helpers::FormBuilder.new("team[members_attributes][107]", account, view, {})
    field = UI::FormField.new(builder, :employees, multiple: true)

    component = WrappedField.new(field: field)
    root = render(component).at_css("[data-controller=ui]")
    options = JSON.parse(root["data-ui-options-value"])
    input = root.at_css("input")

    assert_equal "team[members_attributes][107][employees][]", options["name"]
    assert_equal %w[42 91], options["defaultValue"]
    assert_equal "team_members_attributes_107_employees", input["id"]
    assert_equal "true", input["aria-invalid"]
    refute_equal input["id"], root["id"]
    assert_equal "", root["data-ui-part"]
    assert_equal ["Selection is invalid"], field.error_messages
  end

  def test_optional_builder_renders_a_switch_for_a_rails_form
    html = view.form_with(url: "/settings", scope: :profile, builder: UI::FormBuilder) do |form|
      form.ui_component(UI::SwitchComponent, :notifications, default_checked: true,
                                                             control_html: { aria: { label: "Notifications" } })
    end
    form = Nokogiri::HTML.fragment(html).at_css("form")
    switch = form.at_css("button[role=switch]")
    input = form.at_css("input[type=checkbox]")

    assert_equal "/settings", form["action"]
    assert_equal "profile_notifications", switch["id"]
    assert_equal "Notifications", switch["aria-label"]
    assert_equal "true", switch["aria-checked"]
    assert_equal "profile[notifications]", input["name"]
    assert_equal "on", input["value"]
    assert input.key?("checked")
  end

  def test_a_composite_form_control_preserves_its_generated_id
    builder = ActionView::Helpers::FormBuilder.new("team", nil, view, {})
    field = UI::FormField.new(builder, :name)
    root = render(LinkedField.new(field: field)).at_css("[data-controller=ui]")

    assert_equal "team_name", root["data-ui-instance-id"]
    assert_equal "team_name-owner", root["id"]
    assert_equal "team_name-control", root.at_css("input")["id"]
  end

  private

  def view
    ActionView::Base.with_empty_template_cache.with_view_paths([])
  end

  def render(component, &)
    Nokogiri::HTML.fragment(component.render_in(view, &))
  end
end
