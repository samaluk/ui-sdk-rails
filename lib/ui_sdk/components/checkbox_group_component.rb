# frozen_string_literal: true

require_relative "../choice_attributes"

module UI
  # A form group that submits each selected checkbox value.
  class CheckboxGroupComponent < PrimitiveComponent
    include ChoiceAttributes

    primitive :checkbox_group, slot: :group, as: :div, prefix: :checkbox
    form_value :default_value, control: :group

    part :group_input, as: :input

    # Rails renders each checkbox's initial group-derived state. Upstream owns
    # the browser relationship, including indeterminate and cancellable changes.
    def check(value: nil, parent: false, disabled: false, read_only: false, **, &)
      selected = Array(option(:value) || option(:default_value)).map(&:to_s)
      checked = if parent
                  all = Array(option(:all_values)).map(&:to_s)
                  if selected.empty?
                    false
                  elsif all.any? && (all - selected).empty?
                    true
                  else
                    :indeterminate
                  end
                else
                  selected.include?(value.to_s)
                end
      name = parent ? nil : option(:name)
      render(
        CheckboxComponent.new(
          value: value, name: name, form: option(:form),
          # A checkbox cannot re-enable itself inside a disabled or read-only group.
          disabled: option(:disabled) || disabled, read_only: option(:read_only) || read_only, **,
          parent: parent,
          initial_checked: checked
        ),
        &
      )
    end

    private

    def render_content
      safe_join([content, render_part(:group_input)])
    end

    def initial_attributes_for(slot, _props)
      if slot == :group_input
        hidden_control_attributes(type: "checkbox", name: nil,
                                  checked: Array(option(:value) || option(:default_value)).any?)
      else
        { role: "group" }.merge(group_flags)
      end
    end
  end
end
