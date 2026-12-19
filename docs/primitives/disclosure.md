# Disclosure and navigation primitives

Use the ViewComponent classes below to render the initial HTML. Each part accepts `html:` or ordinary HTML keyword attributes and an optional `as:` tag override. Use `options:` or Ruby keywords for root options. Keys such as `default_value` become the upstream camelCase names. The adapter attaches keyboard, pointer, focus, positioning and animation behavior when Stimulus connects.

| Component                     | Rails parts                                                                        | Common options                                                                                        |
| ----------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `UI::TabsComponent`           | `list`, `tab`, `tab_icon`, `indicator`, `panel`                                    | `default_value`, `value`, `activation`, `orientation`, `loop`, `hidden_until_found`                   |
| `UI::StepperComponent`        | `list`, `item`, `trigger`, `indicator`, `title`, `description`, `separator`, `panel`, `previous`, `next` | `steps`, `default_value`, `value`, `linear`, `orientation`, `loop` |
| `UI::AccordionComponent`      | `item`, `header`, `trigger`, `panel`                                               | `default_value`, `value`, `multiple`, `collapsible`, `disabled`, `keep_mounted`, `hidden_until_found` |
| `UI::CollapsibleComponent`    | `trigger`, `panel`                                                                 | `default_open`, `open`, `disabled`                                                                    |
| `UI::ToolbarComponent`        | `button`, `input`, `link`, `group`, `separator`                                    | `orientation`, `loop`, `disabled`                                                                     |
| `UI::MenubarComponent`        | nested `UI::MenuComponent` instances, each with `trigger` and `content`            | `orientation`, `loop`, `disabled`, `modal`                                                            |
| `UI::NavigationMenuComponent` | `list`, `item`, `trigger`, `content`, `link`, `link_icon`, `viewport`, `indicator` | `default_value`, `value`, `delay`, `close_delay`, `orientation`, `open_on_hover`, `close_on_select`   |

## Tabs

Give the list an accessible name and use matching values for a tab and its panel. A default initializes local state, while a controlled `value` gives state ownership to the caller. If you use `with_tab` slots without a default, the first enabled slot drives the server's initial selection. When the tabs are rendered inline with `render_part`, pass `first_enabled_value:` to `UI::TabsComponent.new` as a server rendering hint if no default is provided.

```erb
<%= render UI::TabsComponent.new(default_value: :general) do |tabs| %>
  <%= tabs.render_part(:list, aria: { label: "Settings" }) do %>
    <%= tabs.render_part(:tab, "General", value: :general) %>
    <%= tabs.render_part(:tab, "Security", value: :security) %>
    <%= tabs.render_part(:indicator) %>
  <% end %>
  <%= tabs.render_part(:panel, "General settings", value: :general) %>
  <%= tabs.render_part(:panel, "Security settings", value: :security) %>
<% end %>
```

The default horizontal layout supports left and right arrows, Home and End, with vertical layouts using up and down. Set `activation: :manual` to select a focused tab with Enter or Space. Set `keep_mounted: true` on a panel to preserve its DOM while hidden. The list, tabs, and panels get their initial ARIA relationships from the server. The indicator gets measured on connect.

## Stepper

Use a Stepper for a task divided into ordered stages. Pass `steps:` in display order. Each entry needs a stable `value:` and can include `completed:` or `disabled:`. Pass the same keys to the corresponding item and reuse its value on the panel. Render a `title` for every trigger and give the root an accessible name. Rails starts on `value:`, `default_value:`, or the first step. It renders one trigger tab stop and hides inactive panels.

The arrow keys move focus among steps. Enter, Space, Next, and Back make a reachable step current. The linear default allows earlier steps, the next available step, and jumps past completed or disabled steps. Use `linear: false` for free navigation among enabled steps, `orientation: :vertical` for up and down keys, and `loop: false` to stop arrow focus at the ends.

Listen for cancelable `valuechange` to decide whether the step may change. Use a controlled `value:` and `updateOptions(element, { value })` when the application owns progress. For a browser action that observes reachability, call `getPrimitive(element).api.setValue(value)` or attach a `createStepperController()` from the adapter’s `/core` entry point. Put `keep_mounted: true` on a panel that must stay addressable by Turbo even while hidden. Validate completed work on the server before treating a workflow as finished.

## Accordion and Collapsible

```erb
<%= render UI::AccordionComponent.new(default_value: ["shipping"], multiple: true) do |accordion| %>
  <%= accordion.render_part(:item, value: "shipping") do %>
    <%= accordion.render_part(:header) do %>
      <%= accordion.render_part(:trigger, "Shipping") %>
    <% end %>
    <%= accordion.render_part(:panel, "Delivery within five days.") %>
  <% end %>
<% end %>

<%= render UI::CollapsibleComponent.new do |disclosure| %>
  <%= disclosure.render_part(:trigger, "Order details") %>
  <%= disclosure.render_part(:panel, "Shipped yesterday.", hidden_until_found: true) %>
<% end %>
```

The header defaults to an `h3`. Choose a heading level with `as:` to match your page structure. Nested accordion parts inherit their item's value. A closed panel uses `hidden` unless configured as findable with `hidden_until_found`. The server renders expanded states, labels and visibility and JavaScript binds activation, dismissal and animation. In browsers with findable-content support, finding text can open the panel.

## Toolbars and menubars

Use a Toolbar for a labelled group of buttons, links or text inputs. Stimulus and core give it one tab stop and arrow navigation. Group controls with `toolbar.render_part(:group)`, and use the separator part between groups. A toggle or toggle group inside a toolbar joins its focus scope. For a toolbar button wrapping another control, `data: { ui_bind: "button[data-slot='menu-trigger']" }` binds both parts to the native button.

Use Menubar for application commands. Place named Menu triggers and their menu panels inside it. The managed arrow keys, submenu behavior and focus restoration come from core and respect the configured orientation. Set each menu's `initial_trigger_attributes:` to pre-render a menuitem role and assign the first enabled trigger the roving tab stop. A disabled menubar item stays reachable with arrow keys. Set `disabled: nil, aria: { disabled: true }` in its initial trigger attributes and pass `disabled: true` as a trigger part option.

## Navigation menu

Use Navigation Menu for site links. It renders a navigation landmark with a list and conventional links. Each expandable item contains a trigger and its links in the content part. Supply a stable name for the navigation landmark, `current: true` on the current page link, and an optional shared `viewport`. A nested navigation menu can set `as: :div` to keep the enclosing landmark hierarchy. Use a fixed `id:` for references to the menu from application JavaScript.

## Events

Listen for bubbling `valuechange` on Tabs, Accordion and NavigationMenu and `openchange` on Collapsible. Each event exposes the requested value in `event.detail.value` along with the upstream reason and source when provided. Use `event.preventDefault()` on a cancelable change event to decline the request. Disclosure completion events fire when the panel settles. To control a component, call `updateOptions(element, { value: next })` or `updateOptions(element, { open: next })` with the application's authoritative value.

Open `/?fixture=tabs` in the playground. The same query parameter accepts `accordion`, `collapsible`, `toolbar`, `menubar`, and `navigation-menu`. The kitchen-sink fixtures use variant data from the pinned Apache-2.0 upstream checkout in `vendor/ui/apps/playground/src/fixtures/`.
