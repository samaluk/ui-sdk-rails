# frozen_string_literal: true

class FixturesController < ApplicationController
  FIXTURE_KEY = /\A[a-z0-9]+(?:-[a-z0-9]+)*\z/

  helper_method :fixture_enabled?, :fixture_value

  def show
    @fixture = fixture_value(:fixture)
    return index if @fixture.nil?

    unless @fixture != "index" && FIXTURE_KEY.match?(@fixture) && lookup_context.exists?(@fixture, "fixtures")
      return render plain: "Fixture unavailable: #{@fixture}", status: :not_found
    end

    @page_title = @fixture.tr("-", " ").humanize
    render template: "fixtures/#{@fixture}"
  end

  private

  def index
    fixtures = Dir.glob(Rails.root.join("app/views/fixtures/[a-z]*.html.erb")).sort.map do |file|
      File.basename(file, ".html.erb")
    end
    @variants, @examples = (fixtures - %w[index elements employee-picker]).partition do |name|
      name.end_with?("-kitchen-sink", "-render", "-perf", "-virtual")
    end
    render :index
  end

  def fixture_enabled?(key)
    request.query_parameters.key?(key.to_s)
  end

  def fixture_value(key, default = nil)
    value = request.query_parameters[key.to_s]
    value.is_a?(String) ? value : default
  end
end
