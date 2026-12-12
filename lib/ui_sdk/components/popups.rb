# frozen_string_literal: true

module UI
  # Shared server-rendered semantics for the overlay parts.
  module PopupMarkup
    TRIGGER_PROPS = %i[id disabled focusable_when_disabled payload shortcut].freeze
    POSITION_PROPS = %i[side align side_offset align_offset collision_padding container arrow_padding anchor].freeze
    CONTENT_PROPS = %i[container initial_focus final_focus keep_mounted inline].freeze
    CLOSE_PROPS = %i[id value action].freeze

    def initialize(labelled_by_title: false, described_by_description: false, **)
      @labelled_by_title = labelled_by_title
      @described_by_description = described_by_description
      super(**)
    end

    private

    def initially_open?
      (option(:open).nil? ? option(:default_open) : option(:open)) == true
    end

    def open_attributes
      initially_open? ? { "data-open" => "" } : { "data-closed" => "" }
    end

    def initial_attributes_for(slot, props)
      case slot.to_sym
      when :trigger then trigger_attributes(props)
      when :content then popup_content_attributes
      when :title then { id: "#{id}-title" }
      when :description then { id: "#{id}-description" }
      when :backdrop then open_attributes.merge(role: "presentation", hidden: !initially_open?)
      when :viewport then viewport_attributes
      when :arrow then open_attributes.merge("aria-hidden" => "true")
      when :shortcut then { "aria-hidden" => "true" }
      else {}
      end
    end

    def trigger_attributes(props)
      focusable = props[:disabled] && props[:focusable_when_disabled]
      open_attributes.merge(
        "aria-haspopup" => "dialog",
        "aria-controls" => initially_open? ? "#{id}-content" : nil,
        "aria-expanded" => trigger_expanded,
        "aria-disabled" => focusable ? "true" : nil,
        "data-disabled" => props[:disabled] ? "" : nil,
        disabled: props[:disabled] && !focusable
      )
    end

    def trigger_expanded
      initially_open?.to_s unless modal?
    end

    def popup_content_attributes
      open_attributes.merge(
        id: "#{id}-content",
        role: popup_role,
        tabindex: %w[dialog alertdialog].include?(popup_role) ? "-1" : nil,
        hidden: !initially_open?,
        "aria-labelledby" => @labelled_by_title ? "#{id}-title" : nil,
        "aria-describedby" => @described_by_description ? "#{id}-description" : nil,
        "aria-modal" => initially_open? && modal? ? "true" : nil,
        "data-presentation" => presentation
      )
    end

    def viewport_attributes
      { hidden: presentation != "sheet" }
    end

    def popup_role
      "dialog"
    end

    def presentation
      nil
    end

    def modal?
      [true, :modal].include?(modal_setting)
    end

    def modal_setting
      option(:modal)
    end
  end

  # A titled modal or non-modal window.
  class DialogComponent < PrimitiveComponent
    include PopupMarkup

    primitive :dialog, as: :div, slot: nil
    part :trigger, as: :button, props: PopupMarkup::TRIGGER_PROPS
    part :backdrop, as: :div
    part :viewport, as: :div, props: %i[container keep_mounted inline]
    part :content, as: :div, props: PopupMarkup::CONTENT_PROPS
    part :title, as: :h2
    part :description, as: :p
    part :close, as: :button, props: PopupMarkup::CLOSE_PROPS
    part :shortcut, as: :span, props: [:shortcut]

    private

    def modal_setting
      option(:modal, true)
    end

    def presentation
      option(:presentation).to_s == "sheet" ? "sheet" : "dialog"
    end

    def viewport_attributes
      open_attributes.merge(hidden: !initially_open?, "data-presentation" => presentation)
    end
  end

  # A modal decision that initially focuses the safer action.
  class AlertDialogComponent < PrimitiveComponent
    include PopupMarkup

    primitive :alert_dialog, as: :div, slot: nil
    part :trigger, as: :button, props: PopupMarkup::TRIGGER_PROPS
    part :backdrop, as: :div
    part :content, as: :div, props: PopupMarkup::CONTENT_PROPS - [:inline]
    part :title, as: :h2
    part :description, as: :p
    part :close, as: :button, props: PopupMarkup::CLOSE_PROPS
    part :shortcut, as: :span, props: [:shortcut]

    private

    def popup_role
      "alertdialog"
    end

    def modal?
      true
    end
  end

  # A viewport-edge overlay with an optional handle and snap points.
  class DrawerComponent < PrimitiveComponent
    include PopupMarkup

    primitive :drawer, as: :div, slot: nil
    part :trigger, as: :button, props: PopupMarkup::TRIGGER_PROPS
    part :backdrop, as: :div
    part :viewport, as: :div
    part :content, as: :div, props: PopupMarkup::CONTENT_PROPS - [:inline]
    part :title, as: :h2
    part :description, as: :p
    part :close, as: :button, props: PopupMarkup::CLOSE_PROPS
    part :shortcut, as: :span, props: [:shortcut]
    part :handle, as: :button
    part :outlet, as: :div, props: %i[id keyframes]

    private

    def modal_setting
      option(:modal, true)
    end

    def viewport_attributes
      open_attributes.merge(hidden: !initially_open?, "data-side" => option(:side) || "bottom")
    end
  end

  # An anchored interactive overlay, optionally presented as a sheet.
  class PopoverComponent < PrimitiveComponent
    include PopupMarkup

    primitive :popover, as: :div, slot: nil
    part :trigger, as: :button, props: PopupMarkup::TRIGGER_PROPS
    part :viewport, as: :div
    part :content, as: :div, props: PopupMarkup::POSITION_PROPS + PopupMarkup::CONTENT_PROPS
    part :title, as: :h2
    part :description, as: :p
    part :close, as: :button
    part :arrow, as: :span
    part :shortcut, as: :span, props: [:shortcut]

    private

    def trigger_expanded
      initially_open?.to_s
    end

    def presentation
      option(:presentation).to_s == "sheet" ? "sheet" : "popover"
    end
  end

  # An anchored preview shown when a native link is hovered or focused.
  class HoverCardComponent < PrimitiveComponent
    include PopupMarkup

    primitive :hover_card, as: :div, slot: nil
    part :trigger, as: :a, props: %i[id payload]
    part :content, as: :div, props: PopupMarkup::POSITION_PROPS + [:keep_mounted]
    part :arrow, as: :span

    private

    def trigger_attributes(_props)
      open_attributes
    end

    def popup_role
      nil
    end
  end

  # An accessible description or label for a native control.
  class TooltipComponent < PrimitiveComponent
    include PopupMarkup

    primitive :tooltip, as: :span, slot: nil
    part :trigger, as: :button, props: %i[id payload]
    part :content, as: :span, props: PopupMarkup::POSITION_PROPS
    part :arrow, as: :span
    part :shortcut, as: :span, props: [:shortcut]

    def initialize(label_trigger: false, **)
      @label_trigger = label_trigger
      super(**)
    end

    private

    def trigger_attributes(_props)
      label = option(:type).nil? ? @label_trigger : option(:type).to_s == "label"
      attribute = label ? "aria-labelledby" : "aria-describedby"
      { attribute => "#{id}-content" }
    end

    def popup_role
      "tooltip"
    end
  end
end
