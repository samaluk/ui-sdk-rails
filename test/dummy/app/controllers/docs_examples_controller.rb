# frozen_string_literal: true

class DocsExamplesController < ApplicationController
  TITLES = {
    "tabs" => "Tabs",
    "switch" => "Switch",
    "accordion" => "Accordion",
    "dialog" => "Dialog",
    "combobox" => "Combobox",
    "slider" => "Slider"
  }.freeze

  layout "docs_example"

  def show
    example = params[:id]
    @page_title = TITLES[example]
    return head :not_found unless @page_title

    render example
  end
end
