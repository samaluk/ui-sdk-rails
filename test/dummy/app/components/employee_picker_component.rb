# frozen_string_literal: true

class EmployeePickerComponent < UI::ComboboxComponent
  primitive :employee_picker, as: :div, prefix: :combobox
  part :selection_summary, as: :output, props: %i[singular plural]

  def initialize(**)
    super(**, multiple: true)
  end

  private

  def initial_attributes_for(slot, props)
    return super unless slot == :selection_summary

    { aria: { live: "polite", atomic: "true" } }
  end
end
