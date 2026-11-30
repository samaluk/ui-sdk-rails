# frozen_string_literal: true

require "minitest/autorun"
require "nokogiri"
require_relative "../../lib/ui-sdk-rails"

class CollectionsTest < Minitest::Test
  def test_resizable_reads_saved_sizes_for_the_same_panels
    cookies = { "ui-sdk-resizable%3Aworkspace" => '{"left,right":[35,65],"only":[100]}' }
    component = UI::ResizableComponent

    assert_equal [35, 65], component.saved_layout(cookies, auto_save_id: "workspace", panel_ids: %w[left right])
    assert_nil component.saved_layout(cookies, auto_save_id: "workspace", panel_ids: %w[right left])
    assert_nil component.saved_layout({ "ui-sdk-resizable%3Aworkspace" => "invalid" },
                                      auto_save_id: "workspace", panel_ids: %w[left right])
  end

  def test_tree_preserves_branch_structure_and_names_before_connect
    tree = UI::TreeComponent.new(id: "files", mode: :multiple, default_expanded: ["src% tree"])
    fragment = render(tree) do |view|
      view.render_part(:item, value: "src% tree", branch: true) do
        view.safe_join([
                         view.render_part(:label, "src"),
                         view.render_part(:group, "Source files")
                       ])
      end
    end

    root = fragment.at_css("[role=tree]")
    item = root.at_css("[role=treeitem]")
    label = item.at_css("[data-ui-part=label]")
    assert_equal "true", root["aria-multiselectable"]
    assert_equal "true", item["aria-expanded"]
    assert_equal "files-label-src%25%20tree", item["aria-labelledby"]
    assert_equal label["id"], item["aria-labelledby"]
    assert_nil item.at_css("[role=group]")["hidden"]
  end

  def test_collapsed_tree_branch_has_hidden_group_and_disabled_item
    tree = UI::TreeComponent.new(id: "files")
    tree.with_item(value: "parent", branch: true, disabled: true)
    tree.with_group("Children", value: "parent")

    root = render(tree)
    assert_equal "false", root.at_css("[role=treeitem]")["aria-expanded"]
    assert_equal "true", root.at_css("[role=treeitem]")["aria-disabled"]
    assert root.at_css("[role=group]").key?("hidden")
  end

  def test_carousel_has_native_controls_and_initial_selection
    carousel = UI::CarouselComponent.new(id: "photos", default_page: 2, default_playing: true)
    carousel.with_content("Slides")
    carousel.with_indicator("Photo one", page: 1)
    carousel.with_indicator("Photo two", page: 2)
    carousel.with_next("Next photo")
    carousel.with_play_toggle("Pause")

    root = render(carousel)
    assert_equal "carousel", root.at_css("[role=region]")["aria-roledescription"]
    assert_equal "off", root.at_css("#photos-content")["aria-live"]
    assert_equal ["Photo two"], root.css("[role=tab][aria-selected=true]").map(&:text)
    assert_equal "button", root.at_css("[data-ui-part=next]")["type"]
    assert root.at_css("[data-ui-part=play-toggle]").key?("data-playing")
  end

  def test_disabled_carousel_leaves_content_without_a_carousel_landmark
    carousel = UI::CarouselComponent.new(disabled: true, html: { "aria-label": "Photos" })
    carousel.with_item("Photo one")
    carousel.with_next("Next photo")

    root = render(carousel).at_css("[data-ui-primitive-value=carousel]")
    assert_equal "div", root.name
    refute root.key?("role")
    assert_equal "Photo one", root.at_css("[data-ui-part=item]").text
    assert root.at_css("[data-ui-part=next]").key?("hidden")
  end

  def test_pagination_can_render_native_navigation_links
    pagination = UI::PaginationComponent.new(default_page: 2, html: { "aria-label": "Pages" })
    pagination.with_link("2", page: 2, as: :a, href: "/results?page=2")

    root = render(pagination)
    current = root.at_css("nav a[aria-current=page]")
    assert_equal "/results?page=2", current["href"]
    assert_equal "2", current.text
    assert_nil current["type"]
  end

  def test_pagination_matches_a_current_page_read_from_params
    pagination = UI::PaginationComponent.new(page: "3")
    pagination.with_link("3", page: 3)

    assert_equal "page", render(pagination).at_css("[data-ui-part=link]")["aria-current"]
  end

  def test_scroll_area_uses_a_native_scrollable_viewport
    area = UI::ScrollAreaComponent.new
    area.with_viewport("Content", as: :article, html: { role: "region", "aria-label": "Summary" })
    area.with_scrollbar(orientation: :horizontal)

    root = render(area)
    assert_equal "overflow:auto", root.at_css("article")["style"]
    assert_equal "Summary", root.at_css("article")["aria-label"]
    assert_equal "true", root.at_css("[data-ui-part=scrollbar]")["aria-hidden"]
    assert_equal "horizontal", root.at_css("[data-ui-part=scrollbar]")["data-orientation"]
  end

  def test_resizable_server_layout_keeps_handles_out_of_tab_order
    resize = UI::ResizableComponent.new(orientation: :vertical)
    resize.with_panel("Navigation", default_size: 30)
    resize.with_handle(html: { "aria-label": "Resize navigation" })

    root = render(resize)
    handle = root.at_css("[role=separator]")
    assert_equal "horizontal", handle["aria-orientation"]
    assert_nil handle["tabindex"]
    assert_includes root.at_css("[data-ui-part=panel]")["style"], "30%"
  end

  def test_timeline_uses_native_time_and_current_step
    timeline = UI::TimelineComponent.new(id: "order", feed: true, busy: true, as: :div)
    root = render(timeline) do |view|
      view.render_part(:item, as: :article, value: "ordered", status: :current) do
        view.safe_join([
                         view.render_part(:title, "Placed"),
                         view.render_part(:time, "Nov 1", datetime: "2026-11-01")
                       ])
      end
    end

    item = root.at_css("[role=feed] article")
    assert_equal "step", item["aria-current"]
    assert_equal item.at_css("[data-ui-part=title]")["id"], item["aria-labelledby"]
    assert_equal "2026-11-01", item.at_css("time")["datetime"]
  end

  def test_waterfall_renders_a_treegrid_with_named_columns
    waterfall = UI::WaterfallComponent.new(items: [{ value: "req", label: "GET /", start: 0, duration: 10 }])
    root = render(waterfall) do |view|
      view.safe_join([
                       view.render_part(:header_row) { view.render_part(:column_header, "Name") },
                       view.render_part(:row, value: "req") { view.render_part(:row_header, "GET /") }
                     ])
    end

    table = root.at_css("[role=treegrid]")
    assert_equal "Name", table.at_css("[role=columnheader]").text
    assert_equal "GET /", table.at_css("[role=rowheader]").text
    assert_equal "GET /", JSON.parse(table["data-ui-options-value"]).fetch("items").first.fetch("label")
  end

  private

  def render(component, &)
    view = ActionView::Base.with_empty_template_cache.with_view_paths([])
    Nokogiri::HTML.fragment(component.render_in(view, &))
  end
end
