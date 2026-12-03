# Styling and animation

Style primitive parts with your own CSS and use the UI SDK’s state and motion attributes.

## Style public parts and states

Add classes with `html: { class: ... }` to scope a design, then target named parts using their `data-slot` attributes. Use component-specific state attributes as documented in its reference. For example, a Tabs list can style its selected tab using the same `aria-selected` state that identifies it to assistive technology.

```css
.account-tabs [data-slot="tabs-tab"][aria-selected="true"] {
  border-block-end: 2px solid currentColor;
}

.account-tabs [data-slot="tabs-tab"]:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}
```

Use a class like `account-tabs` on the primitive’s owner. Use the adapter stylesheet so CSS utility classes that set display preserve the behavior of `hidden`. The optional upstream Web examples stylesheet is separate. [Installation](../installation.md#jsbundling-rails)

## Animate popup entry and exit

Place a class on popup content, such as `sharing-dialog`. The core exposes motion attributes that let the adapter keep the popup mounted while the exit finishes. Scope the transition to the content so layout changes elsewhere do not extend its closing sequence.

```css
@media (prefers-reduced-motion: no-preference) {
  .sharing-dialog {
    transition: opacity 180ms ease, translate 180ms ease;
  }

  .sharing-dialog:is([data-starting-style], [data-ending-style]) {
    opacity: 0;
    translate: 0 0.4rem;
  }
}
```

Leave `hidden` and focus behavior with the primitive. Test entry, dismissal, and keyboard focus with reduced motion enabled and disabled. [Dialog, alert dialog, drawer, popover, hover card and tooltip](../primitives/popups.md)

## Configure style delivery

Load Rails styles through your CSS pipeline. The core uses constructed stylesheets or a nonce-bearing style element, depending on what the page provides. Set the CSP nonce meta element when your policy uses it. Review the separate policy for style attributes if your app renders positioning or hidden form controls that use them. [Installation](../installation.md#jsbundling-rails)
