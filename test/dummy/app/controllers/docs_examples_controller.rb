# frozen_string_literal: true

class DocsExamplesController < ApplicationController
  layout "docs_example"

  def show
    example = params[:id].to_s
    return head :not_found unless /\A[a-z0-9]+(?:-[a-z0-9]+)*\z/.match?(example)
    return head :not_found unless Rails.root.join("app/views/docs_examples/#{example}.html.erb").file?

    @page_title = example.titleize
    render example
  end
end
