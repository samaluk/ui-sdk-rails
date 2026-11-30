# frozen_string_literal: true

module UI
  # Projects the preferences registered under +name+ onto its scope.
  class PreferencesComponent < ViewComponent::Base
    def initialize(name:, as: :div, html: {})
      super()
      @name = name
      @tag = as
      @html = html.stringify_keys
    end

    def call
      attributes = @html.fetch("data", {}).symbolize_keys
      attributes[:controller] = helpers.token_list(@html["data-controller"], attributes[:controller], "ui-preferences")
      attributes[:ui_preferences_name_value] = @name
      helpers.content_tag(@tag, content, @html.except("data", "data-controller").merge(data: attributes))
    end
  end
end
