# frozen_string_literal: true

require "minitest/autorun"
require "tapioca/internal"
require "ui-sdk-rails"
require "tapioca/dsl/compilers/ui_sdk_rails"

class TapiocaCompilerTest < Minitest::Test
  class ProjectTabs < UI::TabsComponent
    part :status_badge, as: :span, props: [:tone]
  end

  class InheritedTabs < ProjectTabs
  end

  class ManualTabs < ProjectTabs
    part :label

    def with_label(text)
      text.to_s
    end
  end

  def test_runtime_reflection_exposes_library_parts_to_the_gem_compiler
    method = UI::TabsComponent.instance_method(:with_tab)
    signature = T::Utils.signature_for_method(method)

    assert_equal [%i[opt body], %i[key as], %i[key html], %i[key props], %i[keyrest arguments], %i[block block]],
                 signature.method.parameters
    assert_equal ViewComponent::Slot, signature.return_type.raw_type
    assert_equal UI::PrimitiveComponent::Attributes.to_s, signature.kwarg_types.fetch(:html).to_s
  end

  def test_generates_keyword_and_return_types_for_application_parts
    compiled = compile
    refute compiled.key?(UI::TabsComponent)

    project = compiled.fetch(ProjectTabs)
    assert_match(/def with_status_badge\(body = nil, as: nil, html: \{\}, props: \{\}, tone: nil,/, project)
    assert_includes project, "returns(::ViewComponent::Slot)"
    assert_includes project, "html: T::Hash[T.any(::String, ::Symbol), T.untyped]"
    assert_includes project, "**arguments, &block"
    refute_match(/def with_tab\(/, project)
  end

  def test_leaves_inherited_and_handwritten_setters_to_their_owners
    compiled = compile
    refute compiled.key?(InheritedTabs)
    refute compiled.key?(ManualTabs)
    assert_equal ProjectTabs, InheritedTabs.instance_method(:with_status_badge).owner
    assert_equal ManualTabs, ManualTabs.instance_method(:with_label).owner
  end

  private

  def compile
    compiler = Tapioca::Dsl::Compilers::UiSdkRails
    pipeline = Tapioca::Dsl::Pipeline.new(
      requested_constants: [UI::TabsComponent, ProjectTabs, InheritedTabs, ManualTabs],
      requested_compilers: [compiler],
      number_of_workers: 1
    )
    pipeline.run { |component, file| [component, file.string] }.to_h
  ensure
    Tapioca::Dsl::Compiler.requested_constants = []
    compiler.reset_state
  end
end
