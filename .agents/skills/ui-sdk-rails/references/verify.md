# Verify behavior in a Rails app

Render the affected HTML without JavaScript and check initial names, roles, selection and visibility. Exercise the component by role and name in a browser. Check the interaction named in the task, plus related keyboard behavior such as arrow navigation or Escape and focus restoration when relevant.

For a form, submit it and verify the actual Rails parameter names and values. Check disabled controls, reset, or invalid Turbo submissions when they are part of the interaction. For a lifecycle change, exercise a real Turbo visit, Frame, Stream or morph and verify the instance still behaves after replacement or restoration.

Inside the adapter repository, `bin/test-rails` runs component rendering and form-builder tests. `bin/test-e2e` runs Rails browser tests and `bin/test-upstream <primitive>` runs the pinned upstream assertions for the chosen primitive. The consuming app uses its own test commands and browser configuration.
