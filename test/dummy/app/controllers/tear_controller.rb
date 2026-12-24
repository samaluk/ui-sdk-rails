# frozen_string_literal: true

class TearController < ApplicationController
  FRAME_VERSIONS = %w[one two].freeze
  STREAM_OPERATIONS = %w[
    tab_add
    tab_remove
    combobox_item_add
    combobox_item_remove
    dialog_replace
    dialog_remove
    dialog_restore
    combobox_replace
    morph_a
    morph_b
  ].freeze

  def show
    @page_title = "Tear Turbo lifecycle"
    @revision = "a"
  end

  def elsewhere
    @page_title = "Second page"
  end

  def frame
    @version = params.fetch(:version)
    return head(:not_found) unless FRAME_VERSIONS.include?(@version)

    render :frame
  end

  def stream
    operation = params.fetch(:operation)
    return head(:not_found) unless STREAM_OPERATIONS.include?(operation)

    render html: helpers.safe_join(stream_operations_for(operation))
  end

  private

  def stream_operations_for(operation)
    case operation
    when "tab_add" then tab_add_stream
    when "tab_remove" then tab_remove_stream
    when "combobox_item_add" then combobox_item_add_stream
    when "combobox_item_remove" then combobox_item_remove_stream
    when "dialog_replace" then [replace_dialog_stream("replaced")]
    when "dialog_remove" then [helpers.turbo_stream.update("workspace-dialog-slot", "")]
    when "dialog_restore" then [replace_dialog_stream("restored")]
    when "combobox_replace" then [replace_combobox_stream("replaced", %w[sam])]
    when "morph_a" then [morph_workspace_stream("a")]
    when "morph_b" then [morph_workspace_stream("b")]
    end
  end

  def tab_add_stream
    tab = helpers.tag.button(
      "Advanced",
      id: "workspace-tab-advanced",
      type: "button",
      data: { ui_part: "tab", ui_props: { value: "advanced" } }
    )
    panel = helpers.tag.div(
      "Advanced workspace settings",
      id: "workspace-panel-advanced",
      data: { ui_part: "panel", ui_props: { value: "advanced", keepMounted: true } }
    )
    [
      helpers.turbo_stream.append("workspace-tabs-list", tab),
      helpers.turbo_stream.append("workspace-tabs", panel)
    ]
  end

  def tab_remove_stream
    [
      helpers.turbo_stream.remove("workspace-tab-advanced"),
      helpers.turbo_stream.remove("workspace-panel-advanced")
    ]
  end

  def combobox_item_add_stream
    item = helpers.tag.div(
      "Noah Kim",
      id: "workspace-combobox-item-noah",
      role: "option",
      class: "demo-combobox-item",
      data: { ui_part: "item", ui_props: { value: "noah", label: "Noah Kim" } }
    )
    [helpers.turbo_stream.append("workspace-combobox-list", item)]
  end

  def combobox_item_remove_stream
    [helpers.turbo_stream.remove("workspace-combobox-item-noah")]
  end

  def replace_dialog_stream(revision)
    html = render_to_string(partial: "tear/workspace_dialog", formats: [:html], locals: { revision: revision })
    helpers.turbo_stream.update("workspace-dialog-slot", html)
  end

  def replace_combobox_stream(revision, default_value)
    html = render_to_string(
      partial: "tear/workspace_combobox",
      formats: [:html],
      locals: { revision: revision, default_value: default_value }
    )
    helpers.turbo_stream.update("workspace-combobox-slot", html)
  end

  def morph_workspace_stream(revision)
    html = render_to_string(partial: "tear/morph_workspace", formats: [:html], locals: { revision: revision })
    helpers.turbo_stream.replace("morph-workspace", html, method: :morph)
  end
end
