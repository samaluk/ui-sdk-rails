# frozen_string_literal: true

require "uri"

module UI
  # Match the IDs used to connect core collection labels to their items.
  module CollectionIds
    private

    def collection_id(part, value)
      "#{id}-#{part}-#{id_part(value)}"
    end
  end

  # Hierarchical navigation with named items and optional selection.
  class TreeComponent < PrimitiveComponent
    include CollectionIds

    primitive :tree, as: :div

    part :item, as: :div, props: %i[value parent branch disabled label]
    part :group, as: :div, props: %i[value keep_mounted hidden_until_found], inherit: { value: :item }
    part :label, as: :span, props: %i[value], inherit: { value: :item }
    part :indicator, as: :span, props: %i[value], inherit: { value: :item }
    part :checkbox, as: :span, props: %i[value], inherit: { value: :item }

    def initial_attributes_for(slot, props)
      value = props[:value].to_s
      expanded = Array(option(:expanded, option(:default_expanded))).map(&:to_s).include?(value)
      selected = Array(option(:value, option(:default_value))).map(&:to_s).include?(value)
      case slot
      when :root
        { role: "tree", "aria-multiselectable": true_if(option(:mode).to_s == "multiple"),
          "aria-disabled": true_if(option(:disabled)) }
      when :item
        { role: "treeitem", id: collection_id("item", value),
          "aria-labelledby": collection_id("label", value),
          "aria-expanded": props[:branch] ? expanded.to_s : nil,
          "aria-selected": option(:mode).to_s == "none" ? nil : selected.to_s,
          "aria-disabled": true_if(option(:disabled) || props[:disabled]),
          "aria-current": value == option(:current)&.to_s ? "page" : nil,
          tabindex: selected ? 0 : -1 }
      when :group
        hidden = props.fetch(:hidden_until_found, option(:hidden_until_found)) ? "until-found" : true
        { role: "group", id: collection_id("group", value), hidden: expanded ? nil : hidden }
      when :label
        { id: collection_id("label", value) }
      when :indicator, :checkbox
        { "aria-hidden": "true" }
      else
        {}
      end
    end

    private

    def true_if(value)
      "true" if value
    end
  end

  # A scrollable collection of slides with paging and rotation controls.
  class CarouselComponent < PrimitiveComponent
    primitive :carousel, as: :div

    part :viewport, as: :div
    part :content, as: :div
    part :item, as: :div
    part :previous, as: :button, props: %i[id]
    part :next, as: :button, props: %i[id]
    part :play_toggle, as: :button
    part :indicator_group, as: :div
    part :indicator, as: :button, props: %i[page]

    def initial_attributes_for(slot, props)
      playing = option(:playing, option(:default_playing))
      disabled = option(:disabled)
      case slot
      when :root
        { role: (disabled ? nil : "region"), "aria-roledescription": (disabled ? nil : "carousel") }
      when :content
        layout = "display:var(--carousel-display,flex)"
        layout += ";flex-direction:column" if option(:orientation).to_s == "vertical"
        { id: "#{id}-content", "aria-live": playing ? "off" : "polite", "aria-atomic": "false",
          style: layout }
      when :item
        { role: (disabled ? nil : "group"), "aria-roledescription": (disabled ? nil : "slide") }
      when :indicator_group
        { role: "tablist", hidden: disabled }
      when :indicator
        selected = props[:page].to_i == option(:page, option(:default_page, 1)).to_i
        { role: "tab", "aria-selected": selected.to_s, tabindex: selected ? 0 : -1, hidden: disabled }
      when :previous, :next
        { hidden: disabled }
      when :play_toggle
        { "aria-controls": "#{id}-content", "data-playing": playing ? "" : nil, hidden: disabled }
      else
        {}
      end
    end
  end

  # Named navigation for numbered pages and next/previous controls.
  class PaginationComponent < PrimitiveComponent
    primitive :pagination, as: :nav

    part :list, as: :ul
    part :item, as: :li
    part :link, as: :button, props: %i[page]
    part :previous, as: :button
    part :next, as: :button
    part :first, as: :button
    part :last, as: :button
    part :ellipsis, as: :span

    def initial_attributes_for(slot, props)
      case slot
      when :root then { role: "navigation" }
      when :list then { role: "list" }
      when :item then { role: "listitem" }
      when :ellipsis then { "aria-hidden": "true" }
      when :link then { "aria-current": current_page?(props[:page]) ? "page" : nil }
      else {}
      end
    end

    private

    # Upstream declares page as a number. Pages read from params are strings.
    def current_page?(page)
      !page.nil? && page.to_i == option(:page, option(:default_page, 1)).to_i
    end
  end

  # Native scrollport with optional custom scrollbar tracks and thumbs.
  class ScrollAreaComponent < PrimitiveComponent
    primitive :scroll_area, as: :div

    part :viewport, as: :div
    part :content, as: :div
    part :scrollbar, as: :div, props: %i[orientation]
    part :thumb, as: :div, props: %i[orientation], inherit: { orientation: :scrollbar }
    part :corner, as: :div
    part :scroll_to_end, as: :button

    def initial_attributes_for(slot, props)
      case slot
      when :root then { style: "position:relative" }
      when :viewport then { style: "overflow:auto" }
      when :scrollbar then { "aria-hidden": "true", "data-orientation": props.fetch(:orientation, "vertical"),
                             style: "display:none" }
      when :corner then { "aria-hidden": "true", style: "display:none" }
      when :scroll_to_end then { inert: true }
      else {}
      end
    end
  end

  # Panels laid out around keyboard and pointer-operated separators.
  class ResizableComponent < PrimitiveComponent
    primitive :resizable, as: :div

    part :panel, as: :div, props: %i[default_size min_size max_size collapsible collapsed_size]
    part :handle, as: :div, props: %i[disabled]

    def self.saved_layout(cookies, auto_save_id:, panel_ids:)
      key = "ui-sdk-resizable:#{auto_save_id}"
      saved = JSON.parse((cookies[URI.encode_www_form_component(key)] || cookies[key]).to_s)
      return unless saved.is_a?(Hash)

      sizes = saved[panel_ids.join(",")]
      return unless sizes.is_a?(Array) && sizes.length == panel_ids.length
      return unless sizes.all? { |size| size.is_a?(Numeric) && size.finite? && size.between?(0, 100) }

      sizes
    rescue JSON::ParserError
      nil
    end

    def initial_attributes_for(slot, props)
      orientation = option(:orientation).to_s == "vertical" ? "vertical" : "horizontal"
      case slot
      when :root
        { style: "display:flex;flex-direction:#{orientation == 'vertical' ? 'column' : 'row'}",
          "data-orientation": orientation }
      when :panel
        size = props[:default_size]
        basis = case size
                when Numeric then "#{size}%"
                when /\A\d+(?:\.\d+)?(?:px|%)\z/ then size
                else "0px"
                end
        { style: "flex:#{size ? 0 : 1} 1 var(--resizable-panel-size, #{basis});min-width:0;min-height:0",
          "data-orientation": orientation }
      when :handle
        { role: "separator", "aria-orientation": orientation == "vertical" ? "horizontal" : "vertical",
          "data-orientation": orientation, style: "flex:none;touch-action:none;user-select:none" }
      else
        {}
      end
    end
  end

  # A dated list or feed with an optional current step.
  class TimelineComponent < PrimitiveComponent
    include CollectionIds

    primitive :timeline, as: :ol

    part :item, as: :li, props: %i[value status]
    part :marker, as: :span, props: %i[value status], inherit: { value: :item, status: :item }
    part :connector, as: :span, props: %i[value status], inherit: { value: :item, status: :item }
    part :time, as: :time, props: %i[value status], inherit: { value: :item, status: :item }
    part :title, as: :span, props: %i[value status], inherit: { value: :item, status: :item }
    part :description, as: :span, props: %i[value status], inherit: { value: :item, status: :item }

    def initial_attributes_for(slot, props)
      orientation = option(:orientation, "vertical")
      attributes = { "data-orientation": orientation, "data-status": props[:status] }
      value = props[:value]
      case slot
      when :root
        attributes.merge(role: option(:feed) ? "feed" : "list",
                         "aria-busy": option(:feed) && option(:busy) ? "true" : nil)
      when :item
        attributes.merge(role: option(:feed) ? "article" : "listitem",
                         "aria-current": props[:status].to_s == "current" ? "step" : nil,
                         "aria-labelledby": collection_id("title", value))
      when :marker, :connector
        attributes.merge("aria-hidden": "true")
      when :time, :title, :description
        attributes.merge(id: collection_id(slot, value))
      else
        attributes
      end
    end
  end

  # A treegrid of timed spans and their child spans.
  class WaterfallComponent < PrimitiveComponent
    primitive :waterfall, as: :div

    part :header_row, as: :div
    part :column_header, as: :div
    part :axis, as: :div, props: %i[max_ticks]
    part :tick, as: :span, props: %i[time]
    part :mark, as: :span, props: %i[time]
    part :row, as: :div, props: %i[value]
    part :row_header, as: :div, props: %i[value], inherit: { value: :row }
    part :indicator, as: :span, props: %i[value], inherit: { value: :row }
    part :cell, as: :div, props: %i[value], inherit: { value: :row }
    part :bar, as: :div, props: %i[value], inherit: { value: :row }

    def initial_attributes_for(slot, _props)
      case slot
      when :root then { role: "treegrid" }
      when :row, :header_row then { role: "row" }
      when :column_header then { role: "columnheader" }
      when :row_header then { role: "rowheader" }
      when :cell, :bar then { role: "gridcell" }
      when :indicator, :axis then { "aria-hidden": "true" }
      else {}
      end
    end
  end
end
