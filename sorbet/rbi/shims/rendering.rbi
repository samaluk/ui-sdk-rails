# typed: true

class String
  sig { returns(String) }
  def dasherize; end

  sig { returns(String) }
  def underscore; end

  sig { params(first_letter: Symbol).returns(String) }
  def camelize(first_letter = :upper); end

  sig { returns(ActiveSupport::SafeBuffer) }
  def html_safe; end
end

module ActiveSupport
  class SafeBuffer < String; end
end

module ActionView
  class Base
    sig { params(object: T.untyped, block: T.untyped).returns(ActiveSupport::SafeBuffer) }
    def render(object, &block); end

    sig { params(args: T.untyped, block: T.untyped).returns(T.nilable(ActiveSupport::SafeBuffer)) }
    def capture(*args, &block); end

    sig { params(name: T.untyped, attributes: T.untyped, open: T::Boolean).returns(T.untyped) }
    def tag(name = nil, attributes = nil, open = false); end

    sig { params(name: T.untyped, content: T.untyped, attributes: T.untyped).returns(ActiveSupport::SafeBuffer) }
    def content_tag(name, content, attributes); end
  end

  module Helpers
    class FormBuilder
      @template = T.let(T.unsafe(nil), ActionView::Base)

      sig { returns(T.untyped) }
      def object; end

      sig { params(method: T.any(String, Symbol), multiple: T::Boolean).returns(String) }
      def field_name(method, multiple: false); end

      sig { params(method: T.any(String, Symbol)).returns(String) }
      def field_id(method); end
    end

    module TagHelper
      sig { params(values: T::Array[T.untyped]).returns(T::Array[String]) }
      def self.build_tag_values(values); end
    end
  end
end

module ViewComponent
  class Slot
    sig { returns(String) }
    def to_s; end
  end

  class Base
    def self.class_attribute(*names, **options); end
    def self.renders_many(name, component); end

    sig { returns(ActionView::Base) }
    def helpers; end

    sig { returns(T.nilable(ActiveSupport::SafeBuffer)) }
    def content; end

    sig { params(array: T::Array[T.untyped], separator: String).returns(ActiveSupport::SafeBuffer) }
    def safe_join(array, separator = ""); end
  end
end
