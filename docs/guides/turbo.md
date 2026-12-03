# Turbo lifecycle

Keep browser-owned interactions and Rails-owned data predictable during Drive, Frame, and Stream updates.

## Replace a complete instance

A Drive visit or a Frame replacement starts new UI instances from the response. A Turbo Stream can replace or remove a single instance. Give the instance a stable wrapper so the stream can target it even when popup content is closed and detached.

```erb
<%= turbo_frame_tag dom_id(@project, :sharing) do %>
  <div id="<%= dom_id(@project, :sharing_settings) %>">
    <%= render "projects/sharing_settings", project: @project %>
  </div>
<% end %>
```

A Stream response can update the wrapper’s contents with `turbo_stream.update(dom_id(@project, :sharing_settings), partial: "projects/sharing_settings", locals: { project: @project })`. That preserves the wrapper and replaces the primitive inside it. Target the owner’s existing list element for adding or removing parts within the same instance. The adapter discovers those parts and keeps local state when the underlying behavior allows it.

## Keep identity through morphs

Render stable component and part IDs where Turbo needs to match nodes. If the owner and options are unchanged, a morph keeps the live instance. A new controlled value or a changed default in the response applies to the instance. Use application state to determine which value belongs in the response.

Transient state is cleared before Turbo caches the page. The cached HTML reconnects from its rendered state. Save values that should survive navigation to the server or another explicit store. Keep application-level listeners scoped to a Stimulus controller and release subscriptions and observers on disconnect.

## Exercise updates in the playground

Run `bin/playground` and visit the playground’s Turbo lifecycle page at `/lifecycle`. It demonstrates Drive, Frames, Streams, and morphing. Try keyboard selection, navigate away, and go back. Then add or remove a tab and confirm that the remaining tabs still take focus. Use `bin/test-e2e` to run the Rails lifecycle cases. [Development](../development.md)
