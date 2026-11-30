# frozen_string_literal: true

class PlaygroundController < ApplicationController
  STREAM_OPERATIONS = %w[append prepend replace update remove].freeze

  def lifecycle
    @page_title = "Turbo lifecycle"
    @revision = session[:morphed].present? ? "updated" : "original"
  end

  def elsewhere
    @page_title = "Second page"
  end

  def frame
    @version = params.fetch(:version)
    return head(:not_found) unless %w[one two].include?(@version)

    render :frame
  end

  def stream
    operation = params.fetch(:operation)
    return head(:not_found) unless STREAM_OPERATIONS.include?(operation)

    target = case operation
             when "append", "prepend", "update" then "stream-tabs"
             else "stream-replaceable"
             end
    content = if operation != "remove"
                render_to_string(partial: "stream_tab", formats: [:html], locals: { key: operation })
              end

    render turbo_stream: helpers.turbo_stream.action(operation, target, content)
  end

  def morph
    session[:morphed] = true
    render turbo_stream: helpers.turbo_stream.refresh(request_id: nil)
  end

  def part
    operations = case params[:operation]
                 when "add"
                   tab = helpers.tag.button(
                     "Advanced", id: "dynamic-tab", type: "button", data: { ui_part: "tab",
                                                                            ui_props: { value: "advanced" } }
                   )
                   # A stream target must stay in the DOM even when its panel is hidden.
                   panel = helpers.tag.div(
                     "Advanced settings", id: "dynamic-panel",
                                          data: { ui_part: "panel", ui_props: { value: "advanced", keepMounted: true } }
                   )
                   [helpers.turbo_stream.append("dynamic-tab-list", tab),
                    helpers.turbo_stream.append("dynamic-tabs", panel)]
                 when "remove"
                   [helpers.turbo_stream.remove("dynamic-tab"), helpers.turbo_stream.remove("dynamic-panel")]
                 else
                   return head(:not_found)
                 end

    render turbo_stream: helpers.safe_join(operations)
  end

  def form
    @settings = SettingsForm.initial
  end

  def submit_form
    attributes = params.require(:settings_form).permit(:name, :enabled, :locked, profile_attributes: [{ channels: [] }])
    @settings = SettingsForm.new(
      name: attributes[:name],
      enabled: attributes[:enabled] == "on",
      locked: true,
      profile_attributes: attributes.fetch(:profile_attributes, {})
    )
    if @settings.valid?
      session[:submission] = attributes.to_h
      redirect_to form_submission_path, status: :see_other
    else
      render :form, status: 422
    end
  end

  def submission
    @submitted = session[:submission]
  end
end
