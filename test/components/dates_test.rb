# frozen_string_literal: true

require "minitest/autorun"
require "bigdecimal"
require "nokogiri"
require_relative "../../lib/ui-sdk-rails"

class DatesTest < Minitest::Test
  def test_calendar_has_a_named_native_grid_and_selected_tab_stop_before_stimulus
    root = render(UI::CalendarComponent.new(
                    id: "calendar", today: "2026-10-16", default_value: "2026-10-20", months: 2
                  ))

    assert_equal "October 2026", root.at_css("h2").text
    assert_equal(%w[October November], root.css("table[role=grid]").map { |grid| grid["aria-label"].split.first })
    assert_equal "Tuesday, October 20, 2026", root.at_css("td[tabindex='0']")["aria-label"]
    assert_equal 1, root.css("td[tabindex='0']").length
    assert_equal "true", root.at_css("td[tabindex='0']")["aria-selected"]
    assert_equal "2026-10-16", root.at_css("td[aria-current=date]")["data-value"]
  end

  def test_date_input_renders_prepopulated_segments_and_a_named_iso_input
    model = Struct.new(:start_on).new(Date.iso8601("2026-11-02"))
    builder = ActionView::Helpers::FormBuilder.new("schedule", model, view, {})
    field = UI::FormField.new(builder, :start_on)

    root = render(UI::DateInputComponent.new(field: field, html: { aria: { label: "Start date" } }))

    assert_equal "group", root["role"]
    assert_equal "Start date", root["aria-label"]
    assert_equal(%w[11 02 2026], root.css("input[role=spinbutton]").map { |input| input["value"] })
    input = root.at_css("input[type=hidden]")
    assert_equal "2026-11-02", input["value"]
    assert_equal "schedule[start_on]", input["name"]
  end

  def test_time_input_renders_native_segments_in_a_twenty_four_hour_clock
    time = Time.new(2026, 11, 2, 14, 30, 0, "+00:00")
    root = render(UI::TimeInputComponent.new(default_value: time, hour_cycle: 24))

    assert_equal(%w[14 30], root.css("input[role=spinbutton]").map { |input| input["value"] })
  end

  def test_date_picker_pairs_range_fields_with_iso_values_and_hides_the_dialog
    root = render(UI::DatePickerComponent.new(
                    id: "stay", mode: "range", start_name: "stay[start]", end_name: "stay[end]",
                    today: "2026-10-16", default_value: %w[2026-10-20 2026-10-23]
                  ))

    assert_equal(%w[10/20/2026 10/23/2026], root.css("input[type=text]").map { |input| input["value"] })
    assert_equal([["stay[start]", "2026-10-20"], ["stay[end]", "2026-10-23"]],
                 root.css("input[type=hidden]").map { |input| [input["name"], input["value"]] })
    assert_equal "false", root.at_css("button[aria-expanded]")["aria-expanded"]
    assert root.at_css("#stay-content[role=dialog]").key?("hidden")
    assert_equal "MM/DD/YYYY", root.at_css("#stay-hint").text
  end

  def test_date_picker_uses_a_models_iso_value_and_the_form_helpers_control_id
    model = Struct.new(:due_on).new(Date.iso8601("2026-11-02"))
    builder = ActionView::Helpers::FormBuilder.new("invoice", model, view, {})
    field = UI::FormField.new(builder, :due_on)
    root = render(UI::DatePickerComponent.new(field: field))

    assert_equal "invoice_due_on-owner", root["id"]
    assert_equal "invoice_due_on", root.at_css("input[type=text]")["id"]
    assert_equal "", root.at_css("input[type=text]")["name"]
    assert_equal "invoice[due_on]", root.at_css("input[type=hidden]")["name"]
    assert_equal "2026-11-02", root.at_css("input[type=hidden]")["value"]
  end

  private

  def render(component)
    Nokogiri::HTML.fragment(component.render_in(view)).child
  end

  def view
    @view ||= ActionView::Base.with_empty_template_cache.with_view_paths([])
  end
end
