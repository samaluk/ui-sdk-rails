# frozen_string_literal: true

require_relative "../disclosure_attributes"

module UI
  # Renders the initial steps and panels for a named, ordered task.
  class StepperComponent < PrimitiveComponent
    include DisclosureAttributes

    primitive :stepper
    part :list, as: :ol
    part :item, as: :li, props: %i[value disabled completed]
    part :trigger, as: :button, inherit: { value: :item }
    part :indicator, as: :span, inherit: { value: :item }
    part :separator, as: :span, inherit: { value: :item }
    part :title, inherit: { value: :item }
    part :description, inherit: { value: :item }
    part :panel, props: %i[value keep_mounted]
    part :previous, as: :button
    part :next, as: :button

    def initialize(steps:, **arguments)
      @steps = steps
      @indices = steps.each_with_index.to_h { |step, index| [step.fetch(:value).to_s, index] }
      super(**arguments)
      selected = option(:value) || option(:default_value)
      @current = @indices.fetch(selected.to_s, 0)
    end

    private

    def initial_attributes_for(slot, props)
      key = props[:value]
      index = @indices[key.to_s]
      orientation = { "data-orientation" => option(:orientation, :horizontal) }
      case slot
      when :root then orientation.merge(role: "group")
      when :list then orientation.merge(role: "list")
      when :panel then orientation.merge(panel_attributes(key, index))
      when :previous then disabled_attributes(@steps.take(@current).all? { |step| step[:disabled] })
      when :next then disabled_attributes(@steps.drop(@current + 1).all? { |step| step[:disabled] })
      else orientation.merge(step_attributes(slot, key, index))
      end
    end

    def panel_attributes(key, index)
      { role: "group", id: part_id(:panel, key), "aria-labelledby" => part_id(:title, key),
        hidden: index != @current }
    end

    def step_attributes(slot, key, index)
      return {} if index.nil?

      current = index == @current
      step = @steps.fetch(index)
      status = if current
                 :current
               elsif step[:completed] || index < @current
                 :complete
               else
                 :upcoming
               end
      disabled = step[:disabled] ||
                 (option(:linear, true) && index > @current + 1 &&
                   @steps[(@current + 1)...index].any? { |previous| !previous[:completed] && !previous[:disabled] })
      attributes = { "data-#{status}" => "", "data-disabled" => ("" if disabled) }
      attributes.merge(step_relationships(slot, key, current, disabled))
    end

    def step_relationships(slot, key, current, disabled)
      case slot
      when :item then { role: "listitem" }
      when :title, :description then { id: part_id(slot, key) }
      when :separator then { "aria-hidden" => "true" }
      when :trigger
        { id: part_id(:trigger, key), "aria-labelledby" => part_id(:title, key),
          "aria-current" => ("step" if current), "aria-disabled" => ("true" if disabled),
          tabindex: current ? "0" : "-1" }
      else {}
      end
    end

    def disabled_attributes(disabled)
      { "aria-disabled" => ("true" if disabled), "data-disabled" => ("" if disabled) }
    end
  end
end
