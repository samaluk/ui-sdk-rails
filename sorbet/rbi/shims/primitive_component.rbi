# typed: true

class UI::PrimitiveComponent
  sig { params(value: [String, PartDefinition, String]).void }
  def self.primitive_definition=(value); end

  sig { returns(T.nilable([String, PartDefinition, String])) }
  def primitive_definition; end

  sig { returns(T.nilable(T::Hash[Symbol, PartDefinition])) }
  def self.part_definitions; end

  sig { params(value: T::Hash[Symbol, PartDefinition]).void }
  def self.part_definitions=(value); end

  sig { returns(T.nilable(T::Hash[Symbol, PartDefinition])) }
  def part_definitions; end

  sig { params(value: FormDefinition).void }
  def self.form_definition=(value); end

  sig { returns(T.nilable(FormDefinition)) }
  def form_definition; end

  sig { returns(T::Array[ViewComponent::Slot]) }
  def ui_parts; end

  sig do
    params(name: Symbol, body: T.untyped, arguments: T.untyped, block: T.untyped)
      .returns(ViewComponent::Slot)
  end
  def with_ui_part(name, body = nil, **arguments, &block); end
end
