# frozen_string_literal: true

require "json"
require "pathname"
require_relative "../lib/ui-sdk-rails"
require_relative "../test/dummy/app/components/employee_picker_component"

def part_reference(part)
  { slot: part.slot&.to_s&.tr("_", "-"), tag: part.tag, props: part.props, inherit: part.inherit }
end

root = Pathname.new(File.expand_path("..", __dir__))
components = ARGV.to_h do |name|
  component = Object.const_get(name)
  file, = Object.const_source_location(name)
  primitive, root_part = component.primitive_definition if component.respond_to?(:primitive_definition)
  reference = {
    file: Pathname.new(file).relative_path_from(root).to_s,
    options: component.instance_method(:initialize).parameters.filter_map do |kind, option|
      option if %i[key keyreq].include?(kind)
    end
  }

  if primitive
    reference.merge!(
      primitive: primitive,
      root: part_reference(root_part),
      parts: component.part_definitions.transform_values { |part| part_reference(part) },
      form_option: component.form_definition&.option
    )
  end

  [name, reference]
end

puts JSON.generate(components)
