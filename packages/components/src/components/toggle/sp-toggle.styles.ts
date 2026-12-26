import { css } from 'lit';
import { actionStyles } from '../shared/action.styles.js';

// A pressed toggle is a button with a persistent state, so it reuses the shared action recipe for
// shape, focus, hover, active and disabled, and adds the pressed surface. Heights, paddings, type, icon
// sizes, pressed colors and focus are Toggle Component tokens over Button and Density variables, so
// Relaxed and Compact density change them. Sm and Md follow the Button Small and Base tiers. Lg adds one
// spacing step on Md until a Toggle Density role exists. The Style collection owns the radius.
export const toggleStyles = [
  actionStyles,
  css`
    ui-toggle {
      display: contents;
    }

    button {
      --_height: var(--sp-toggle-height-md);
      --_pad: var(--sp-toggle-padding-x-md);
      --_gap: var(--sp-density-control-gap);
      --_icon: var(--sp-toggle-icon-size-md);
      --_font: var(--sp-toggle-font-size-md);
      --_line: var(--sp-toggle-line-height-md);
      --_focus-color: var(--sp-toggle-focus-color);
      --_focus-radius: var(--sp-toggle-focus-radius);
      --_focus-width: var(--sp-toggle-focus-width);
      --_focus-offset: var(--sp-toggle-focus-offset);
      --_hit: calc((var(--_height) - var(--sp-size-min-target)) / 2);

      height: var(--_height);
      padding-block: 0;
      padding-inline: var(--_pad);
      gap: var(--_gap);
      font-size: var(--_font);
      line-height: var(--_line);
    }

    :host([size='sm']) button {
      --_height: var(--sp-toggle-height-sm);
      --_pad: var(--sp-toggle-padding-x-sm);
      --_icon: var(--sp-toggle-icon-size-sm);
      --_font: var(--sp-toggle-font-size-sm);
      --_line: var(--sp-toggle-line-height-sm);
    }

    :host([size='lg']) button {
      --_height: calc(var(--sp-toggle-height-md) + var(--sp-density-space-2));
      --_pad: var(--sp-toggle-padding-x-lg);
      --_icon: var(--sp-toggle-icon-size-lg);
      --_font: var(--sp-toggle-font-size-lg);
      --_line: var(--sp-toggle-line-height-lg);
    }

    /* The painted control can be smaller than the 44 px minimum target; an invisible layer grows the
       hit area to that minimum without changing the layout. It is positioned from the padding box, so it
       also spans the border. */
    button::before {
      content: '';
      position: absolute;
      inset-block: calc(min(0px, var(--_hit)) - var(--sp-style-button-border-width));
      inset-inline: calc(-1 * var(--sp-style-button-border-width));
    }

    :host([icon-only]) button {
      width: var(--_height);
      padding-inline: 0;
    }

    :host([icon-only]) button::before {
      inset-inline: calc(min(0px, var(--_hit)) - var(--sp-style-button-border-width));
    }

    .icon {
      display: none;
      flex: none;
      width: var(--_icon);
      height: var(--_icon);
    }

    .icon.has-content {
      display: block;
    }

    .label {
      display: none;
      min-inline-size: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .label.has-content {
      display: block;
    }

    /* An icon-only toggle names itself with the label property, so the default slot stays hidden. */
    :host([icon-only]) .label.has-content {
      display: none;
    }

    /* Outline keeps a visible Style-owned boundary in every state. */
    :host([variant='outline']) button {
      --_fill: var(--sp-style-button-ghost-background-default);
      --_fill-hover: var(--sp-style-button-secondary-background-hover);
      --_fill-active: var(--sp-style-button-secondary-background-pressed);
      --_color: var(--sp-style-button-secondary-foreground-default);
      --_color-hover: var(--sp-style-button-secondary-foreground-hover);
      --_color-active: var(--sp-style-button-secondary-foreground-pressed);
      --_border: var(--sp-toggle-outline-border-default);
      --_border-hover: var(--sp-toggle-outline-border-hover);
      --_border-active: var(--sp-toggle-outline-border-hover);
    }

    /* Pressed: the secondary active surface stays under hover and press, so the state never flickers
       back to the resting look. A neutral border keeps the state visible in high contrast. */
    :host([variant]) button[aria-pressed='true'] {
      --_fill: var(--sp-toggle-pressed-background);
      --_fill-hover: var(--sp-toggle-pressed-background);
      --_fill-active: var(--sp-toggle-pressed-background);
      --_color: var(--sp-toggle-pressed-foreground);
      --_color-hover: var(--sp-toggle-pressed-foreground);
      --_color-active: var(--sp-toggle-pressed-foreground);
    }

    :host([variant='ghost']) button[aria-pressed='true'] {
      --_border: var(--sp-toggle-pressed-border);
      --_border-hover: var(--sp-toggle-pressed-border);
      --_border-active: var(--sp-toggle-pressed-border);
    }

    :host([variant='outline']) button[aria-pressed='true'] {
      --_border: var(--sp-toggle-pressed-border-outline);
    }

    /* Disabled keeps the pressed state readable: pressed is the disabled surface, resting is flat. */
    :host([variant='outline']) button:disabled {
      --_fill: transparent;
      --_border: var(--sp-color-border-subtle);
    }

    :host([variant]) button[aria-pressed='true']:disabled {
      --_fill: var(--sp-color-surface-disabled);
      --_color: var(--sp-color-foreground-disabled);
      --_border: transparent;
    }

    :host([variant='outline']) button[aria-pressed='true']:disabled {
      --_border: var(--sp-color-border-subtle);
    }

    @media (forced-colors: active) {
      button {
        border-color: ButtonText;
      }

      :host([variant='ghost']) button:not([aria-pressed='true']) {
        border-color: transparent;
      }

      button[aria-pressed='true'] {
        forced-color-adjust: none;
        border-color: Highlight;
        background: Highlight;
        color: HighlightText;
      }

      button:disabled,
      button[aria-pressed='true']:disabled {
        border-color: GrayText;
        background: Canvas;
        color: GrayText;
      }
    }
  `,
];
