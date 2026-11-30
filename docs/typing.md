# Sorbet and Tapioca

In a checkout or release with Ruby typing support, Sorbet signatures describe
the shared renderer, form builder, and component slot writers. Tapioca brings
those signatures into your Rails app and generates slot types for your own
components.

The compiler reads UI SDK Rails `part` declarations. General ViewComponent
slot and template typing is a separate project.

## Set up a Rails app

Keep Sorbet and Tapioca in the application's development dependencies. The
UI SDK Rails gem includes `sorbet-runtime`, which implements its Ruby
signatures. Rendering a component does not load the Tapioca compiler.

```ruby
group :development do
  gem "sorbet", require: false
  gem "tapioca", "~> 0.20.0", require: false
end
```

If your app is new to Sorbet, run `bundle exec tapioca init` once. Then
generate the library RBI, refresh the application DSL RBIs, and type-check.
Use your existing Tapioca binstub if the application has one.

```sh
bundle exec tapioca gem ui-sdk-rails
bundle exec tapioca dsl
bundle exec srb tc
```

Tapioca discovers the UI SDK Rails compiler from the gem when it boots the
application. Make sure the application's boot process requires `ui-sdk-rails`.
Commit the generated RBIs to your app and regenerate after an upgrade or a
change to a `part` declaration.

## Type-check custom parts

Declare parts the same way as any UI SDK Rails component. Tapioca reads those
declarations and emits the corresponding slot writers for typed Ruby callers.
Inherited parts retain the methods and types of their parent component.

```ruby
# typed: true

class SettingsTabsComponent < UI::TabsComponent
  extend T::Sig

  primitive :settings_tabs
  part :badge, as: :span, props: %i[value]

  sig { void }
  def populate
    with_tab("General", value: :general)
    with_badge("New", value: :new, html: { class: "badge" })
  end
end
```

The new part needs a matching slot in the browser. Register `settings-tabs`
with `registerPrimitive` and a definition that includes the inherited tab
slots and `badge`. See the [custom primitive example](primitives/lists.md#employee-picker).

Sorbet can resolve `with_tab` and `with_badge` as ViewComponent slot writers
and check common keywords such as `as:`, `html:`, and `props:`. In typed Ruby,
`UI::FormBuilder#ui_component` also preserves the component class in the
block parameter. Part-specific values and arbitrary HTML keywords remain
open because Ruby component declarations provide their names and Rails
accepts a range of values. Sorbet checks Ruby source. ERB templates and the
runtime behavior of a component are covered by rendering and browser tests.
