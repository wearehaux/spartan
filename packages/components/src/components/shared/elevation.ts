import { unsafeCSS } from 'lit';

/**
 * The `box-shadow` value for a component family that has the two-layer Elevation recipe: a contact
 * layer and a softer ambient layer. A family `x` consumes `--sp-x-shadow`, `--sp-x-shadow-offset-y` and
 * `--sp-x-shadow-blur` (contact) plus the same three with `-ambient` (ambient). Both layers resolve to
 * zero size and a transparent color when the Style has no elevation, so the value is always valid.
 * The component tokens alias Style, which selects a role from the Elevation scale in Semantic Foundation.
 */
export const elevationShadow = (family: 'field' | 'surface' | 'popover' | 'dropdown-menu' | 'raised') =>
  unsafeCSS(
    `0 var(--sp-${family}-shadow-offset-y) var(--sp-${family}-shadow-blur) var(--sp-${family}-shadow), ` +
      `0 var(--sp-${family}-shadow-ambient-offset-y) var(--sp-${family}-shadow-ambient-blur) var(--sp-${family}-shadow-ambient)`,
  );
