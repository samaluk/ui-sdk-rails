# Popups and focus

Place popup content, provide accessible names, and decide how a popup opens, closes, and returns focus.

## Choose the surface

Use a Dialog for a separate task, an Alert Dialog for a decision that requires attention, or a Popover for an action anchored to a control. Use Hover Card or Tooltip for supplementary information. Important content and actions should remain available to people using a keyboard or touch screen.

```erb
<%= render UI::PopoverComponent.new do |popover| %>
  <%= popover.render_part(:trigger, "Project details") %>
  <%= popover.render_part(:content, side: "bottom", align: "start", side_offset: 8,
        html: { aria: { label: "Project details" } }) do %>
    <p>This project is shared with your team.</p>
    <%= popover.render_part(:close, "Done") %>
  <% end %>
<% end %>
```

Set positioning on supporting `:content` parts. Let the core adjust for collisions. Use a `:title` part and `labelled_by_title: true` for a dialog so its name is available in the initial HTML.

## Manage focus and dismissal

Keep a recognizable close button. Modal dialogs contain keyboard focus. Preserve the normal Escape and outside-dismiss behavior where it makes sense. Use `dismissible: false` when an app must make a decision before an implicit dismissal, and use `dismissattempt` to handle it. For supported content parts, use `initial_focus:` and `final_focus:` to choose meaningful destinations.

## Mount a sheet or position a portal

Use `presentation: "sheet"` for supported components or `presentation: "auto"` to let core decide on each open. To coordinate a custom panel with that choice, read `matchesSheet()` from `@samaluk/ui-sdk-rails-stimulus/core` when opening it. The [mobile guide](../core/utilities/mobile.md#match-an-automatic-popup) explains how the report inspector follows its access popover.

If a popup renders into an authored `container:`, keep that container in the same DOM tree as its owner, including when using Shadow DOM. Use stable wrappers for Turbo targets. [Turbo lifecycle](turbo.md) · [Dialogs and popups](../primitives/popups.md)

For a confirmation opened by application code or a shared toast, mount a `UI::OverlayHostComponent` and use the matching service. [Toasts and page services](../primitives/platform.md)
