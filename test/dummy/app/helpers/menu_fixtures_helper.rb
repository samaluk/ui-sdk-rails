# frozen_string_literal: true

module MenuFixturesHelper
  def kitchen_sink_variants(kind)
    JSON.parse(Rails.root.join("tmp/kitchen-sink.json").read, symbolize_names: true).fetch(kind)
  end

  def kitchen_menu_items(items, scope = "root", group: nil)
    items.each_with_index.map do |item, index|
      id = "#{scope}-#{index}"
      item = { value: item, label: item } if item.is_a?(String)
      props = item.except(:type, :items, :defaultValue, :defaultChecked)
      props[:default_value] = item[:defaultValue] if item.key?(:defaultValue)
      props[:default_checked] = item[:defaultChecked] if item.key?(:defaultChecked)
      case item[:type]
      when "separator"
        props.merge(type: :separator)
      when "group"
        props.merge(type: :group, id:, items: kitchen_menu_items(item[:items], id))
      when "radio-group"
        name = item[:name] || id
        props.merge(type: :radio_group, id: name, items: kitchen_menu_items(item[:items], id, group: name))
      when "submenu"
        props.merge(type: :submenu, items: kitchen_menu_items(item[:items], id))
      when "checkbox"
        props.merge(type: :checkbox_item)
      else
        group ? props.merge(type: :radio_item, group:) : props
      end
    end
  end

  def kitchen_select_items(items)
    items.map do |item|
      if item.is_a?(String)
        { value: item, label: item }
      elsif item[:type] == "group"
        item.merge(type: :group, items: kitchen_select_items(item[:items]))
      elsif item[:type] == "separator"
        { type: :separator }
      else
        item
      end
    end
  end

  def kitchen_selected_labels(items, value)
    values = value.is_a?(Array) ? value : [value]
    items.flat_map { |item| item.fetch(:items, [item]) }.filter_map do |item|
      item[:label] if values.include?(item[:value])
    end
  end

  def kitchen_popup_class(variant, base)
    [base, ("sink-popup-#{variant[:animation]}" if variant[:animation])].compact.join(" ")
  end
end
