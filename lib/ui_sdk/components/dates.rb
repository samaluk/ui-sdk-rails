# frozen_string_literal: true

require "date"
require "active_support/time"

module UI
  # Calendar and Date Picker use the same native table parts.
  module CalendarParts
    def self.included(component)
      component.part :heading, as: :h2
      component.part :previous, as: :button
      component.part :next, as: :button
      component.part :month_select, as: :select
      component.part :year_select, as: :select
      component.part :grid, as: :table, props: [:offset]
      component.part :weekdays, as: :tr
      component.part :weekday, as: :th, props: [:index]
      component.part :week, as: :tr
      component.part :day, as: :td, props: %i[value offset]
    end

    # Renders the native table structure used by the browser renderer. Dates
    # and labels are present before Stimulus connects.
    def render_calendar(selects: false)
      months = [option(:months).to_i, 1].max
      header = helpers.content_tag(:div, class: "calendar-header") do
        safe_join([
          render_part(:previous, "‹", html: { class: "calendar-step" }),
          render_part(:heading, month_label(first_month), html: {
                        class: "calendar-heading", data: { ui_calendar_text: true }
                      }),
          (render_part(:month_select, html: { data: { ui_calendar_select: true } }) if selects),
          (render_part(:year_select, html: { data: { ui_calendar_select: true } }) if selects),
          render_part(:next, "›", html: { class: "calendar-step" })
        ].compact)
      end
      grids = helpers.content_tag(:div, class: "calendar-months", data: { ui_calendar_months: "true" }) do
        safe_join(months.times.map { |offset| render_calendar_grid(offset) })
      end
      safe_join([header, grids])
    end

    private

    def render_calendar_grid(offset)
      month = first_month >> offset
      week_start = option(:week_starts_on) || 0
      first_day = month - ((month.wday - week_start) % 7)
      last_day = (month >> 1) - 1
      length = option(:fixed_weeks) ? 42 : ((last_day - first_day).to_i + 7) / 7 * 7
      label_length = { "narrow" => 1, "two-letter" => 2, "short" => 3 }.fetch(option(:weekday_format, :short).to_s, nil)

      render_part(:grid, props: { offset: offset, id: offset.to_s }, html: {
                    class: "calendar-grid",
                    data: { ui_calendar_grid: true }
                  }) do
        header = helpers.content_tag(:thead, role: "rowgroup") do
          render_part(:weekdays, props: { id: offset.to_s }) do
            safe_join(7.times.map do |index|
              name = Date::DAYNAMES[(week_start + index) % 7]
              name = name[0, label_length] if label_length
              render_part(:weekday, name, props: { index: index, id: "#{offset}-#{index}" })
            end)
          end
        end
        rows = helpers.content_tag(:tbody, role: "rowgroup") do
          safe_join((length / 7).times.map do |index|
            week = first_day + (7 * index)
            render_part(:week, props: { id: "#{offset}-#{week.iso8601}" },
                               html: { data: { ui_calendar_date: week.iso8601 } }) do
              safe_join(7.times.map { |index| render_calendar_cell(week + index, month, offset) })
            end
          end)
        end
        safe_join([header, rows])
      end
    end

    def render_calendar_cell(day, month, offset)
      outside = day.month != month.month
      value = day.iso8601
      interior_edge = (day < month && offset.positive?) || (day > month && offset < option(:months, 1).to_i - 1)
      if outside && (option(:show_outside_days) == false || interior_edge)
        return helpers.content_tag(:td, "", role: "gridcell", data: { ui_calendar_date: "hidden #{value}" })
      end

      render_part(:day, day.day.to_s, props: { value: value, offset: offset },
                                      html: { data: { ui_calendar_date: outside ? "outside #{value}" : value } })
    end

    def today
      (option(:today) || Date.current).to_s
    end

    def selected_date_values
      Array(option(:value, option(:default_value))).map(&:to_s)
    end

    def first_month
      @first_month ||= begin
        value = option(:month) || option(:default_month) || selected_date_values.first || today
        value = [value.to_s, option(:min)&.to_s].compact.max
        value = [value, option(:max)&.to_s].compact.min
        Date.iso8601("#{value.to_s[0, 7]}-01")
      rescue Date::Error
        Date.current.beginning_of_month
      end
    end

    def focus_date
      @focus_date ||= begin
        first = first_month.iso8601
        last = ((first_month >> [option(:months).to_i, 1].max) - 1).iso8601
        first = [first, option(:min)&.to_s].compact.max
        last = [last, option(:max)&.to_s].compact.min
        (selected_date_values + [today]).grep(first..last).first || first
      end
    end

    def month_label(date)
      date.strftime("%B %Y")
    end

    def calendar_attributes(slot, props)
      case slot
      when :heading
        { id: "#{id}-heading", aria: { live: "polite" } }
      when :previous, :next
        { type: "button", aria: { label: "#{slot.to_s.capitalize} month" } }
      when :month_select, :year_select
        { aria: { label: slot.to_s.split("_").first.capitalize } }
      when :grid
        { role: "grid", aria: {
          label: month_label(first_month >> props[:offset].to_i),
          multiselectable: (true if option(:mode) && option(:mode).to_s != "single"),
          readonly: (true if option(:read_only)),
          disabled: (true if option(:disabled))
        } }
      when :weekdays, :week
        { role: "row" }
      when :weekday
        { role: "columnheader", aria: { label: Date::DAYNAMES[((option(:week_starts_on) || 0) + props[:index].to_i) % 7] } }
      when :day
        value = props[:value]
        month = first_month >> props[:offset].to_i
        outside = !value.to_s.start_with?(month.strftime("%Y-%m"))
        selected = selected_date_values
        within_bounds = (!option(:min) || value.to_s >= option(:min).to_s) &&
                        (!option(:max) || value.to_s <= option(:max).to_s)
        focused = focus_date
        range = selected.first..selected.last if option(:mode).to_s == "range" && selected.size == 2
        chosen = range ? range.cover?(value) : selected.include?(value)
        role_state = {
          label: (Date.iso8601(value).strftime("%A, %B %-d, %Y") if value.present?),
          selected: (chosen unless outside),
          current: ("date" if value == today),
          disabled: (true if option(:disabled) || !within_bounds)
        }.compact
        { role: "gridcell", aria: role_state,
          tabindex: ((value == focused ? 0 : -1) if !outside && within_bounds && !option(:disabled)),
          data: { value: value, outside: ("" if outside), selected: ("" if chosen) } }
      else
        {}
      end
    end
  end

  # Renders a localized, keyboard-navigable calendar.
  class CalendarComponent < PrimitiveComponent
    primitive :calendar
    include CalendarParts

    def initialize(selects: false, **)
      @selects = selects
      super(**)
    end

    private

    def render_content
      return super if content? || ui_parts?

      render_calendar(selects: @selects)
    end

    def initial_attributes_for(slot, props)
      return { data: { mode: option(:mode) || "single" } } if slot == :root

      calendar_attributes(slot, props)
    end
  end

  # A segmented date field backed by an ISO value for Rails forms.
  class DateInputComponent < PrimitiveComponent
    primitive :date_input
    part :segment, as: :input, props: [:segment]
    part :hidden_input, as: :input
    form_value :default_value

    def initialize(**)
      super
      %i[value default_value].each do |key|
        value = option(key)
        options[key] = serialize_value(value) if value.respond_to?(:strftime)
      end
    end

    private

    def render_content
      return super if content? || ui_parts?

      literal_index = -1
      parts = starting_segments.map do |key, text|
        if key == :literal
          key = "literal-#{literal_index += 1}"
          render_part(:segment, text, as: :span, props: { segment: { key: key }, id: key },
                                      html: { data: { ui_date_segment: key } })
        else
          kind = key == :day_period ? "dayPeriod" : key.to_s
          render_part(:segment, props: { segment: { key: kind }, id: kind },
                                html: { data: { ui_date_segment: kind } })
        end
      end
      safe_join([render_part(:hidden_input), *parts])
    end

    def date_and_time?
      option(:granularity).to_s == "minute"
    end

    def serialize_value(value)
      value.strftime(date_and_time? ? "%Y-%m-%dT%H:%M" : "%Y-%m-%d")
    end

    def starting_segments
      date, time = initial_value.to_s.split("T")
      year, month, day = date.to_s.split("-")
      result = [[:month, month], [:literal, "/"], [:day, day], [:literal, "/"], [:year, year]]
      result.push([:literal, " "], *clock_segments(time)) if date_and_time?
      result
    end

    def clock_segments(time)
      hour, minute = time.to_s.split(":")
      return [[:hour, hour], [:literal, ":"], [:minute, minute]] if option(:hour_cycle) == 24

      if hour
        hour12 = (((hour.to_i - 1) % 12) + 1).to_s.rjust(2, "0")
        period = hour.to_i >= 12 ? "PM" : "AM"
      end
      [[:hour, hour12], [:literal, ":"], [:minute, minute], [:literal, " "], [:day_period, period]]
    end

    def initial_value
      option(:value, option(:default_value))
    end

    def segment_attributes(key)
      return { aria: { hidden: true }, data: { type: "literal" } } if key.to_s.start_with?("literal-")

      period = key == "dayPeriod"
      kind = period ? :day_period : key.to_s.to_sym
      value = starting_segments.to_h[kind]
      range = case kind
              when :month then 1..12
              when :day then 1..days_in_month
              when :year then 1..9999
              when :hour then option(:hour_cycle) == 24 ? 0..23 : 1..12
              when :day_period then 0..1
              else 0..59
              end
      numeric = if period
                  value == "PM" ? 1 : 0
                else
                  Integer(value.to_s, 10, exception: false)
                end
      {
        role: "spinbutton", type: "text", inputmode: (period ? "text" : "numeric"),
        autocomplete: "off", readonly: option(:read_only), disabled: option(:disabled),
        required: option(:required), value: value, placeholder: (kind == :year ? "––––" : "––"),
        size: (kind == :year ? 4 : 2), form: option(:form),
        aria: { label: (period ? "AM/PM" : key), valuenow: (numeric if value.present?),
                valuemin: range.begin, valuemax: range.end, valuetext: value.presence || "Empty" },
        data: { type: key }
      }
    end

    def days_in_month
      date = initial_value.to_s.split("T", 2).first
      return 31 unless date&.match?(/\A\d{4}-\d{2}-\d{2}\z/)

      year, month = date.split("-").map(&:to_i)
      Date.new(year, month, -1).day
    rescue Date::Error
      31
    end

    def initial_attributes_for(slot, props)
      case slot
      when :root
        { role: "group", aria: { disabled: (true if option(:disabled)) } }
      when :hidden_input
        { type: "hidden", name: option(:name), form: option(:form), value: initial_value.to_s,
          disabled: option(:disabled) }
      when :segment
        segment_attributes(props.dig(:segment, :key))
      else
        {}
      end
    end
  end

  # A segmented time field backed by a 24-hour ISO value.
  class TimeInputComponent < DateInputComponent
    primitive :time_input

    private

    def serialize_value(value)
      value.strftime("%H:%M")
    end

    def starting_segments
      clock_segments(initial_value)
    end
  end

  # A text field with a popup calendar and ISO form submission.
  class DatePickerComponent < PrimitiveComponent
    primitive :date_picker
    include CalendarParts

    part :input, as: :input, props: [:end]
    part :hidden_input, as: :input, props: [:end]
    part :trigger, as: :button
    part :hint, as: :span
    part :clear, as: :button
    part :content, as: :div, props: %i[
      side align side_offset align_offset collision_padding arrow_padding container anchor final_focus keep_mounted
    ]
    part :preset, as: :button, props: [:value]
    part :viewport, as: :div
    form_value :default_value, control: :input, coerce: lambda { |value|
      value.is_a?(Array) ? value.map(&:to_s) : value.to_s
    }

    # Supplies the text inputs and backing ISO-valued fields. Extra calendar
    # content (for example preset buttons) can be passed by the caller.
    def render_picker(input: {}, end_input: {}, hint: {}, content: {}, clear: nil, &block)
      visible = [render_part(:input, props: { id: "start" }, html: input)]
      hidden = [render_part(:hidden_input, props: { id: "start" })]
      if range?
        visible << render_part(:input, props: { id: "end", end: true }, html: end_input)
        hidden << render_part(:hidden_input, props: { id: "end", end: true })
      end
      safe_join([
        *visible, *hidden,
        render_part(:trigger, "▦"),
        (render_part(:clear, clear) if clear),
        render_part(:hint, "MM/DD/YYYY", html: merge_html(hint, data: { ui_date_picker_hint: true })),
        render_part(:content, html: content) do
          safe_join([render_calendar, (capture(&block) if block)].compact)
        end
      ].compact)
    end

    private

    def render_content
      return super if content? || ui_parts?

      render_picker
    end

    def range?
      option(:mode).to_s == "range"
    end

    def picker_value(props)
      value = selected_date_values[props[:end] ? 1 : 0]
      value.to_s
    end

    def initial_attributes_for(slot, props)
      open = option(:open).nil? ? option(:default_open) : option(:open)
      case slot
      when :root
        { data: { mode: option(:mode) || "single", disabled: ("" if option(:disabled)) } }
      when :input
        value = picker_value(props)
        text = begin
          Date.iso8601(value).strftime("%m/%d/%Y") unless value.empty?
        rescue Date::Error
          nil
        end
        input_id = props[:end] ? "#{id}-end" : (field&.id || "#{id}-start")
        { id: input_id, type: "text", name: "",
          autocomplete: "off", value: text, form: option(:form),
          disabled: option(:disabled), readonly: option(:read_only), required: option(:required),
          aria: { describedby: "#{id}-hint", label: (props[:end] ? "End date" : "Start date") } }
      when :hidden_input
        name = option(:name)
        name = option(props[:end] ? :end_name : :start_name, name) if range?
        { type: "hidden", name: name, form: option(:form), value: picker_value(props), disabled: option(:disabled) }
      when :trigger
        { type: "button", disabled: option(:disabled),
          aria: { label: "Choose date", haspopup: "dialog", expanded: !!open, controls: "#{id}-content" } }
      when :content
        { id: "#{id}-content", role: "dialog", hidden: !open, aria: { label: range? ? "Choose dates" : "Choose date" } }
      when :hint
        { id: "#{id}-hint" }
      when :clear, :preset
        { type: "button" }
      else
        calendar_attributes(slot, props)
      end
    end

    def merge_html(html, data:)
      html.merge(data: (html[:data] || {}).merge(data))
    end
  end
end
