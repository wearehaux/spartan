import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderCSSV2, resolveToken, tokenCssName, type TokenSourceV2 } from '@spartan/token-tools/figma-tokens';
import { validateTokenOwnership } from '@spartan/token-tools/token-ownership';
import { durationOf, motionDuration, motionEasing } from '../packages/components/src/components/shared/motion';

const s = JSON.parse(readFileSync('tokens/source.json', 'utf8')) as TokenSourceV2;
const byCss = new Map(s.tokens.map(t => [tokenCssName(t, s), t]));
const read = (p: string) => readFileSync(new URL(`../packages/components/src/components/${p}`, import.meta.url), 'utf8');
const resolve = (css: string, assign: Record<string, string>) => {
  const t = byCss.get(css);
  assert.ok(t, `${css} is not emitted`);
  return resolveToken(s, t.key, assign);
};

// Every mode combination the components can render in: four Styles, two densities, four color modes, four hues.
const matrix: Record<string, string>[] = [];
for (const style of ['Atlas', 'Selene', 'Helios', 'Ares']) for (const density of ['Relaxed', 'Compact'])
  for (const scheme of ['Light', 'Dark', 'Light High Contrast', 'Dark High Contrast']) for (const primary of ['Blue', 'Purple', 'Orange', 'Sky'])
    matrix.push({ style, density, 'semantic-color': scheme, primary });

// New Component token -> the variable its component read before the token existed.
const PREVIOUS: [string, string][] = [
  ['--sp-style-segmented-control-radius', '--sp-style-button-radius'],
  ['--sp-badge-radius', '--sp-radius-pill'],
  ['--sp-badge-padding-x-sm', '--sp-density-space-1-5'],
  ['--sp-badge-padding-x-lg', '--sp-density-space-2-5'],
  ['--sp-skeleton-fill', '--sp-color-border-subtle'],
  ['--sp-skeleton-text-height', '--sp-type-body-size'],
  ['--sp-skeleton-gap', '--sp-density-space-2'],
  ['--sp-spinner-size-sm', '--sp-density-control-icon-size-small'],
  ['--sp-spinner-size-md', '--sp-density-control-icon-size-base'],
  ['--sp-spinner-size-lg', '--sp-density-control-icon-size-large'],
  ['--sp-spinner-stroke-width', '--sp-border-width-emphasis'],
  ['--sp-kbd-height-sm', '--sp-density-space-5'],
  ['--sp-kbd-height-md', '--sp-density-space-6'],
  ['--sp-kbd-padding-x-sm', '--sp-density-space-1-5'],
  ['--sp-kbd-padding-x-md', '--sp-density-space-2'],
  ['--sp-kbd-gap', '--sp-density-space-1'],
  ['--sp-kbd-font-size-sm', '--sp-type-label-small-size'],
  ['--sp-kbd-font-size-md', '--sp-type-code-size'],
  ['--sp-kbd-line-height-sm', '--sp-type-label-small-line-height'],
  ['--sp-kbd-line-height-md', '--sp-type-code-line-height'],
  ['--sp-kbd-radius', '--sp-style-selection-radius'],
  ['--sp-kbd-background', '--sp-color-surface-muted'],
  ['--sp-kbd-foreground', '--sp-color-foreground-default'],
  ['--sp-kbd-border', '--sp-color-border-default'],
  ['--sp-separator-color', '--sp-color-border-default'],
  ['--sp-separator-thickness', '--sp-border-width-default'],
  ['--sp-separator-inset', '--sp-space-surface-padding'],
  ['--sp-separator-label-gap', '--sp-space-control-gap'],
  ['--sp-separator-label-foreground', '--sp-color-foreground-muted'],
  ['--sp-raised-shadow', '--sp-field-shadow'],
  ['--sp-raised-shadow-offset-y', '--sp-field-shadow-offset-y'],
  ['--sp-raised-shadow-blur', '--sp-field-shadow-blur'],
  ['--sp-raised-shadow-ambient', '--sp-field-shadow-ambient'],
  ['--sp-raised-shadow-ambient-offset-y', '--sp-field-shadow-ambient-offset-y'],
  ['--sp-raised-shadow-ambient-blur', '--sp-field-shadow-ambient-blur'],
  ['--sp-tabs-height-base', '--sp-button-height-base'],
  ['--sp-tabs-height-sm', '--sp-button-height-sm'],
  ['--sp-tabs-padding-x-base', '--sp-button-padding-x-base'],
  ['--sp-tabs-padding-x-sm', '--sp-button-padding-x-sm'],
  ['--sp-tabs-font-size-base', '--sp-button-font-size-base'],
  ['--sp-tabs-font-size-sm', '--sp-button-font-size-sm'],
  ['--sp-tabs-line-height-base', '--sp-button-line-height-base'],
  ['--sp-tabs-line-height-sm', '--sp-button-line-height-sm'],
  ['--sp-tabs-gap', '--sp-space-control-gap'],
  ['--sp-tabs-panel-gap', '--sp-space-stack-gap'],
  ['--sp-tabs-radius', '--sp-style-button-radius'],
  ['--sp-tabs-underline-radius', '--sp-style-selection-radius'],
  ['--sp-tabs-baseline-color', '--sp-color-border-default'],
  ['--sp-tabs-baseline-width', '--sp-border-width-default'],
  ['--sp-tabs-bar-color', '--sp-color-primary-default'],
  ['--sp-tabs-bar-width', '--sp-border-width-emphasis'],
  ['--sp-tabs-track-background', '--sp-color-surface-muted'],
  ['--sp-tabs-track-padding', '--sp-density-control-padding-y'],
  ['--sp-tabs-pill-background', '--sp-color-surface-default'],
  ['--sp-tabs-fade-size', '--sp-density-control-padding-x-base'],
  ['--sp-tabs-text', '--sp-color-foreground-muted'],
  ['--sp-tabs-text-hover', '--sp-color-foreground-default'],
  ['--sp-tabs-text-selected', '--sp-color-foreground-default'],
  ['--sp-tabs-text-disabled', '--sp-color-foreground-disabled'],
  ['--sp-tabs-focus-color', '--sp-button-focus-color'],
  ['--sp-tabs-focus-width', '--sp-button-focus-width'],
  ['--sp-segmented-control-height-lg', '--sp-button-height-lg'],
  ['--sp-segmented-control-inset', '--sp-density-space-0-5'],
  ['--sp-segmented-control-track-fill', '--sp-color-surface-muted'],
  ['--sp-segmented-control-track-border', '--sp-color-border-default'],
  ['--sp-segmented-control-indicator-fill', '--sp-color-surface-default'],
  ['--sp-segmented-control-indicator-border', '--sp-color-border-default'],
  ['--sp-segmented-control-text-default', '--sp-color-foreground-muted'],
  ['--sp-segmented-control-text-hover', '--sp-color-foreground-default'],
  ['--sp-segmented-control-text-checked', '--sp-color-foreground-default'],
  ['--sp-toggle-height-sm', '--sp-button-height-sm'],
  ['--sp-toggle-height-md', '--sp-button-height-base'],
  ['--sp-toggle-padding-x-sm', '--sp-density-space-2'],
  ['--sp-toggle-padding-x-md', '--sp-density-space-3'],
  ['--sp-toggle-padding-x-lg', '--sp-density-space-4'],
  ['--sp-toggle-icon-size-sm', '--sp-button-icon-size-sm'],
  ['--sp-toggle-icon-size-md', '--sp-button-icon-size-base'],
  ['--sp-toggle-icon-size-lg', '--sp-density-control-icon-size-large'],
  ['--sp-toggle-font-size-sm', '--sp-button-font-size-sm'],
  ['--sp-toggle-font-size-md', '--sp-button-font-size-base'],
  ['--sp-toggle-font-size-lg', '--sp-density-control-font-size-large'],
  ['--sp-toggle-line-height-sm', '--sp-button-line-height-sm'],
  ['--sp-toggle-line-height-md', '--sp-button-line-height-base'],
  ['--sp-toggle-line-height-lg', '--sp-density-control-line-height-large'],
  ['--sp-toggle-pressed-background', '--sp-color-secondary-active'],
  ['--sp-toggle-pressed-foreground', '--sp-color-foreground-default'],
  ['--sp-toggle-pressed-border', '--sp-color-border-default'],
  ['--sp-toggle-pressed-border-outline', '--sp-color-border-strong'],
  ['--sp-toggle-outline-border-default', '--sp-style-surface-border'],
  ['--sp-toggle-outline-border-hover', '--sp-color-border-strong'],
  ['--sp-toggle-focus-color', '--sp-button-focus-color'],
  ['--sp-toggle-focus-radius', '--sp-button-focus-radius'],
  ['--sp-toggle-focus-width', '--sp-button-focus-width'],
  ['--sp-toggle-focus-offset', '--sp-button-focus-offset'],
  ['--sp-slider-track-size-sm', '--sp-prim-space-1'],
  ['--sp-slider-track-size-base', '--sp-prim-space-optical-6'],
  ['--sp-slider-track-size-lg', '--sp-prim-space-2'],
  ['--sp-slider-thumb-size-sm', '--sp-prim-space-4'],
  ['--sp-slider-thumb-size-base', '--sp-prim-space-5'],
  ['--sp-slider-thumb-size-lg', '--sp-prim-space-6'],
  ['--sp-slider-target-size', '--sp-checkbox-target-size'],
  ['--sp-slider-mark-size', '--sp-prim-space-0-5'],
  ['--sp-slider-gap', '--sp-density-control-gap'],
  ['--sp-slider-radius', '--sp-switch-radius'],
  ['--sp-slider-range-background', '--sp-selection-background-checked'],
  ['--sp-slider-range-background-hover', '--sp-selection-background-hover'],
  ['--sp-slider-range-background-active', '--sp-selection-background-active'],
  ['--sp-slider-track-background', '--sp-selection-track'],
  ['--sp-slider-track-border-color', '--sp-color-border-default'],
  ['--sp-slider-thumb-background', '--sp-switch-thumb-color'],
  ['--sp-slider-focus-width', '--sp-button-focus-width'],
  ['--sp-slider-focus-offset', '--sp-button-focus-offset'],
  ['--sp-slider-focus-color', '--sp-selection-focus-color'],
  ['--sp-accordion-divider-color', '--sp-color-border-default'],
  ['--sp-accordion-divider-width', '--sp-border-width-default'],
  ['--sp-accordion-item-radius', '--sp-surface-radius'],
  ['--sp-accordion-trigger-min-height', '--sp-size-min-target'],
  ['--sp-accordion-trigger-padding-x', '--sp-space-control-padding-x'],
  ['--sp-accordion-trigger-padding-y', '--sp-space-control-padding-y'],
  ['--sp-accordion-content-padding-bottom', '--sp-space-stack-gap'],
  ['--sp-accordion-item-gap', '--sp-space-control-gap'],
  ['--sp-accordion-trigger-hover-background', '--sp-color-surface-subtle'],
  ['--sp-accordion-icon-size', '--sp-density-control-icon-size-small'],
  ['--sp-accordion-focus-color', '--sp-color-system-focus'],
  ['--sp-accordion-focus-width', '--sp-elevation-focus-width'],
  ['--sp-alert-padding-x', '--sp-density-space-4'],
  ['--sp-alert-padding-y', '--sp-density-space-3'],
  ['--sp-alert-gap', '--sp-density-space-3'],
  ['--sp-alert-radius', '--sp-surface-radius'],
  ['--sp-alert-icon-size', '--sp-button-icon-size-sm'],
  ['--sp-alert-dismiss-size', '--sp-icon-button-size-xs'],
  ['--sp-alert-dismiss-icon-size', '--sp-icon-button-icon-size-xs'],
  ['--sp-alert-dismiss-focus-color', '--sp-icon-button-focus-color'],
  ['--sp-alert-dismiss-focus-width', '--sp-icon-button-focus-width'],
  ['--sp-alert-dismiss-focus-offset', '--sp-density-space-0-5'],
];

// Batch 3 overlay components: new Component token -> the variable its component read before the token existed.
const FG = '--sp-color-foreground-default';
const SURFACE = (c: string): [string, string][] => [
  [`--sp-${c}-radius`, '--sp-surface-radius'],
  [`--sp-${c}-background`, '--sp-surface-background'],
  [`--sp-${c}-border`, '--sp-surface-border'],
  [`--sp-${c}-border-width`, '--sp-surface-border-width'],
];
const PREVIOUS_OVERLAYS: [string, string][] = [
  ['--sp-tooltip-background', FG],
  ['--sp-tooltip-foreground', '--sp-color-foreground-inverse'],
  ['--sp-tooltip-radius', '--sp-style-selection-radius'],
  ['--sp-tooltip-font-size', '--sp-type-label-small-size'],
  ['--sp-tooltip-line-height', '--sp-type-label-small-line-height'],
  ['--sp-tooltip-weight', '--sp-type-label-small-weight'],
  ['--sp-tooltip-edge-gap', '--sp-density-space-2'],
  ...SURFACE('popover'),
  ['--sp-popover-foreground', FG],
  ['--sp-dialog-padding', '--sp-surface-content-padding'],
  ['--sp-dialog-gap', '--sp-space-stack-gap'],
  ['--sp-dialog-inset', '--sp-space-stack-gap'],
  ...SURFACE('dialog'),
  ['--sp-dialog-sheet-radius', '--sp-radius-drawer'],
  ['--sp-dialog-foreground', FG],
  ['--sp-dialog-description-foreground', '--sp-color-foreground-muted'],
  ['--sp-dialog-enter-offset', '--sp-space-stack-gap'],
  ['--sp-dialog-header-gap', '--sp-space-control-gap'],
  ['--sp-dialog-footer-gap', '--sp-space-control-gap'],
  ['--sp-dialog-close-inset', '--sp-space-control-gap'],
  ['--sp-dialog-close-size', '--sp-icon-button-size-sm'],
  ...SURFACE('drawer'),
  ['--sp-drawer-foreground', FG],
  ['--sp-drawer-description-foreground', '--sp-color-foreground-muted'],
  ['--sp-drawer-backdrop', '--sp-color-backdrop-drawer'],
  ['--sp-drawer-padding', '--sp-surface-content-padding'],
  ['--sp-drawer-gap', '--sp-space-stack-gap'],
  ['--sp-drawer-title-gap', '--sp-density-space-1'],
  ['--sp-drawer-footer-gap', '--sp-space-control-gap'],
  ['--sp-drawer-edge-gap', '--sp-density-space-12'],
  ['--sp-drawer-size-small', '--sp-density-drawer-width-small'],
  ['--sp-drawer-size-medium', '--sp-density-drawer-width-medium'],
  ['--sp-drawer-size-large', '--sp-density-drawer-width-large'],
  ['--sp-drawer-close-size', '--sp-density-control-height-small'],
  ['--sp-drawer-close-icon-size', '--sp-density-control-icon-size-base'],
  ['--sp-drawer-close-radius', '--sp-style-selection-radius'],
  ['--sp-drawer-close-foreground', '--sp-color-foreground-muted'],
  ['--sp-drawer-close-hover-background', '--sp-color-surface-muted'],
  ['--sp-drawer-close-hover-foreground', FG],
  ['--sp-drawer-close-focus-color', '--sp-button-focus-color'],
  ['--sp-drawer-close-focus-width', '--sp-button-focus-width'],
  ['--sp-drawer-close-focus-offset', '--sp-button-focus-offset'],
  ['--sp-drawer-grip-width', '--sp-density-space-10'],
  ['--sp-drawer-grip-height', '--sp-density-space-1'],
  ['--sp-drawer-grip-radius', '--sp-radius-pill'],
  ['--sp-drawer-grip-color', '--sp-color-border-strong'],
  ['--sp-toast-padding-x', '--sp-density-space-4'],
  ['--sp-toast-padding-y', '--sp-density-space-3'],
  ['--sp-toast-gap', '--sp-density-space-3'],
  ['--sp-toast-content-gap', '--sp-density-space-1'],
  ['--sp-toast-stack-peek', '--sp-density-space-3'],
  ['--sp-toast-viewport-inset', '--sp-density-space-4'],
  ...SURFACE('toast'),
  ['--sp-toast-foreground', FG],
  ['--sp-toast-description-foreground', '--sp-color-foreground-muted'],
  ['--sp-toast-icon-size', '--sp-button-icon-size-sm'],
  ['--sp-toast-close-size', '--sp-icon-button-size-xs'],
  ['--sp-toast-close-icon-size', '--sp-icon-button-icon-size-xs'],
  ['--sp-toast-close-foreground', '--sp-color-foreground-muted'],
  ['--sp-toast-close-hover-foreground', FG],
  ['--sp-toast-action-height', '--sp-button-height-sm'],
  ['--sp-toast-action-padding-x', '--sp-button-padding-x-sm'],
  ['--sp-toast-spinner-stroke-width', '--sp-spinner-stroke-width'],
  ['--sp-toast-spinner-duration', '--sp-spinner-ring-duration'],
  ['--sp-toast-spinner-reduced-motion-duration', '--sp-spinner-reduced-motion-duration'],
  ['--sp-toast-move-duration', '--sp-motion-duration-slow'],
  ['--sp-toast-fade-duration', '--sp-motion-duration-base'],
  ['--sp-toast-focus-color', '--sp-button-focus-color'],
  ['--sp-toast-focus-width', '--sp-button-focus-width'],
  ['--sp-toast-focus-offset', '--sp-button-focus-offset'],
  ['--sp-hover-card-width', '--sp-popover-width'],
  ['--sp-hover-card-padding', '--sp-popover-padding'],
  ...SURFACE('hover-card'),
  ['--sp-hover-card-foreground', FG],
  ['--sp-hover-card-gap', '--sp-space-control-gap'],
  ['--sp-hover-card-viewport-inset', '--sp-density-space-2'],
];

// Batch 4 components: new Component token -> the variable its component read before the token existed.
// Card media size, body size, the Avatar group overlap ratios and the Stepper halo offset are authored
// or primitive numbers and have their own tests below.
const MUTED = '--sp-color-foreground-muted';
const AUTHORED = ['--sp-card-media-size', '--sp-card-body-min-size', '--sp-avatar-group-overlap-ratio-tight', '--sp-avatar-group-overlap-ratio-default', '--sp-avatar-group-overlap-ratio-loose'];
const PREVIOUS_BATCH4: [string, string][] = [
  // Card
  ['--sp-card-radius', '--sp-surface-radius'],
  ['--sp-card-background', '--sp-surface-background'],
  ['--sp-card-border', '--sp-surface-border'],
  ['--sp-card-border-width', '--sp-surface-border-width'],
  ['--sp-card-shadow', '--sp-surface-shadow'],
  ['--sp-card-shadow-offset-y', '--sp-surface-shadow-offset-y'],
  ['--sp-card-shadow-blur', '--sp-surface-shadow-blur'],
  ['--sp-card-shadow-ambient', '--sp-surface-shadow-ambient'],
  ['--sp-card-shadow-ambient-offset-y', '--sp-surface-shadow-ambient-offset-y'],
  ['--sp-card-shadow-ambient-blur', '--sp-surface-shadow-ambient-blur'],
  ['--sp-card-foreground', FG],
  ['--sp-card-description-foreground', MUTED],
  ['--sp-card-padding-x-sm', '--sp-density-space-3'],
  ['--sp-card-padding-y-sm', '--sp-density-space-3'],
  ['--sp-card-padding-x-lg', '--sp-density-space-6'],
  ['--sp-card-padding-y-lg', '--sp-density-space-6'],
  ['--sp-card-gap', '--sp-density-form-group-gap'],
  ['--sp-card-gap-sm', '--sp-density-space-2'],
  ['--sp-card-gap-lg', '--sp-space-stack-gap'],
  ['--sp-card-title-gap', '--sp-density-space-1'],
  ['--sp-card-action-gap', '--sp-density-control-gap'],
  ['--sp-card-title-size', '--sp-type-body-large-size'],
  ['--sp-card-title-line-height', '--sp-type-body-large-line-height'],
  ['--sp-card-title-family', '--sp-type-body-large-family'],
  ['--sp-card-title-letter-spacing', '--sp-type-body-large-letter-spacing'],
  ['--sp-card-title-size-sm', '--sp-type-label-size'],
  ['--sp-card-title-line-height-sm', '--sp-type-label-line-height'],
  ['--sp-card-title-family-sm', '--sp-type-label-family'],
  ['--sp-card-title-letter-spacing-sm', '--sp-type-label-letter-spacing'],
  ['--sp-card-title-weight', '--sp-type-label-weight'],
  ['--sp-card-variant-border-width', '--sp-border-width-default'],
  ['--sp-card-outline-background', '--sp-color-surface-default'],
  ['--sp-card-outline-border', '--sp-color-border-default'],
  ['--sp-card-filled-background', '--sp-color-surface-muted'],
  ['--sp-card-filled-border', '--sp-color-border-subtle'],
  ['--sp-card-elevated-background', '--sp-color-surface-elevated'],
  ['--sp-card-elevated-border', '--sp-color-border-subtle'],
  ['--sp-card-elevated-shadow', '--sp-color-shadow-elevation-contact'],
  ['--sp-card-elevated-shadow-offset-y', '--sp-elevation-md-contact-offset-y'],
  ['--sp-card-elevated-shadow-blur', '--sp-elevation-md-contact-blur'],
  ['--sp-card-elevated-shadow-ambient', '--sp-color-shadow-elevation-ambient'],
  ['--sp-card-elevated-shadow-ambient-offset-y', '--sp-elevation-md-ambient-offset-y'],
  ['--sp-card-elevated-shadow-ambient-blur', '--sp-elevation-md-ambient-blur'],
  ['--sp-card-selected-border', '--sp-color-system-control-default'],
  ['--sp-card-selected-border-width', '--sp-border-width-emphasis'],
  ['--sp-card-focus-color', '--sp-color-system-focus'],
  ['--sp-card-focus-width', '--sp-elevation-focus-width'],
  ['--sp-card-focus-offset', '--sp-elevation-focus-offset'],
  ['--sp-card-hover-tint-opacity', '--sp-opacity-5'],
  ['--sp-card-pressed-tint-opacity', '--sp-opacity-10'],
  ['--sp-card-duration', '--sp-motion-duration-fast'],
  // Breadcrumb
  ['--sp-breadcrumb-font-size-md', '--sp-density-control-font-size-small'],
  ['--sp-breadcrumb-line-height-md', '--sp-density-control-line-height-small'],
  ['--sp-breadcrumb-icon-size-md', '--sp-density-control-icon-size-small'],
  ['--sp-breadcrumb-gap-md', '--sp-density-control-gap'],
  ['--sp-breadcrumb-ellipsis-size-md', '--sp-button-height-xs'],
  ['--sp-breadcrumb-font-size-sm', '--sp-type-label-small-size'],
  ['--sp-breadcrumb-line-height-sm', '--sp-type-label-small-line-height'],
  ['--sp-breadcrumb-icon-size-sm', '--sp-density-space-3'],
  ['--sp-breadcrumb-gap-sm', '--sp-density-space-1-5'],
  ['--sp-breadcrumb-ellipsis-size-sm', '--sp-density-space-5'],
  ['--sp-breadcrumb-item-gap', '--sp-density-space-1'],
  ['--sp-breadcrumb-underline-offset', '--sp-density-space-0-5'],
  ['--sp-breadcrumb-radius', '--sp-style-button-radius'],
  ['--sp-breadcrumb-link-color', MUTED],
  ['--sp-breadcrumb-link-hover-color', FG],
  ['--sp-breadcrumb-page-color', FG],
  ['--sp-breadcrumb-page-weight', '--sp-type-label-weight'],
  ['--sp-breadcrumb-separator-color', MUTED],
  ['--sp-breadcrumb-hover-background', '--sp-style-button-ghost-background-hover'],
  ['--sp-breadcrumb-pressed-background', '--sp-style-button-ghost-background-pressed'],
  ['--sp-breadcrumb-focus-color', '--sp-button-focus-color'],
  ['--sp-breadcrumb-focus-width', '--sp-button-focus-width'],
  ['--sp-breadcrumb-focus-offset', '--sp-button-focus-offset'],
  ['--sp-breadcrumb-menu-width', '--sp-dropdown-menu-width-small'],
  ['--sp-breadcrumb-menu-scale-from', '--sp-motion-overlay-scale-from'],
  ['--sp-breadcrumb-duration', '--sp-motion-duration-fast'],
  // Pagination
  ['--sp-pagination-height-base', '--sp-button-height-base'],
  ['--sp-pagination-height-sm', '--sp-button-height-sm'],
  ['--sp-pagination-padding-x', '--sp-button-padding-x-sm'],
  ['--sp-pagination-step-padding-x', '--sp-button-padding-x-base'],
  ['--sp-pagination-font-size-base', '--sp-button-font-size-base'],
  ['--sp-pagination-font-size-sm', '--sp-button-font-size-sm'],
  ['--sp-pagination-line-height-base', '--sp-button-line-height-base'],
  ['--sp-pagination-line-height-sm', '--sp-button-line-height-sm'],
  ['--sp-pagination-icon-size-base', '--sp-button-icon-size-base'],
  ['--sp-pagination-icon-size-sm', '--sp-button-icon-size-sm'],
  ['--sp-pagination-gap', '--sp-density-space-1'],
  ['--sp-pagination-inner-gap', '--sp-density-control-gap'],
  ['--sp-pagination-row-gap', '--sp-space-stack-gap'],
  ['--sp-pagination-radius', '--sp-style-button-radius'],
  ['--sp-pagination-border-width', '--sp-style-button-border-width'],
  ['--sp-pagination-focus-color', '--sp-button-focus-color'],
  ['--sp-pagination-focus-width', '--sp-button-focus-width'],
  ['--sp-pagination-focus-offset', '--sp-button-focus-offset'],
  ['--sp-pagination-focus-radius', '--sp-button-focus-radius'],
  ['--sp-pagination-foreground', FG],
  ['--sp-pagination-muted-foreground', MUTED],
  ['--sp-pagination-disabled-foreground', '--sp-color-foreground-disabled'],
  ['--sp-pagination-disabled-background', '--sp-color-surface-disabled'],
  ['--sp-pagination-disabled-border', '--sp-color-border-subtle'],
  ['--sp-pagination-current-background', '--sp-toggle-pressed-background'],
  ['--sp-pagination-current-foreground', '--sp-toggle-pressed-foreground'],
  ['--sp-pagination-current-border', '--sp-toggle-pressed-border-outline'],
  // Progress
  ['--sp-progress-track-size-sm', '--sp-density-space-1'],
  ['--sp-progress-track-size-base', '--sp-density-space-2'],
  ['--sp-progress-track-size-lg', '--sp-density-space-3'],
  ['--sp-progress-radius', '--sp-field-radius'],
  ['--sp-progress-gap', '--sp-space-control-gap'],
  ['--sp-progress-rail', '--sp-color-surface-muted'],
  ['--sp-progress-rail-border', '--sp-color-border-default'],
  ['--sp-progress-stripe-size', '--sp-density-space-4'],
  ['--sp-progress-stripe-color', '--sp-color-surface-default'],
  ['--sp-progress-stripe-opacity', '--sp-opacity-30'],
  ['--sp-progress-fill-duration', '--sp-motion-duration-base'],
  ['--sp-progress-foreground', FG],
  ['--sp-progress-muted-foreground', MUTED],
  ['--sp-progress-ring-size-sm', '--sp-density-control-icon-size-base'],
  ['--sp-progress-ring-size-base', '--sp-density-space-12'],
  ['--sp-progress-ring-size-lg', '--sp-density-space-16'],
  ['--sp-progress-ring-stroke-sm', '--sp-border-width-emphasis'],
  ['--sp-progress-ring-stroke-base', '--sp-density-space-1'],
  ['--sp-progress-ring-stroke-lg', '--sp-density-space-1-5'],
  ['--sp-progress-ring-rail', '--sp-color-border-default'],
  ['--sp-progress-fill-primary', '--sp-color-primary-default'],
  ['--sp-progress-fill-neutral', MUTED],
  ['--sp-progress-fill-success', '--sp-color-success-default'],
  ['--sp-progress-fill-warning', '--sp-color-warning-default'],
  ['--sp-progress-fill-danger', '--sp-color-danger-default'],
  ['--sp-progress-fill-edge-primary', '--sp-color-primary-default'],
  ['--sp-progress-fill-edge-neutral', MUTED],
  ['--sp-progress-fill-edge-success', '--sp-color-success-border'],
  ['--sp-progress-fill-edge-warning', '--sp-color-warning-border'],
  ['--sp-progress-fill-edge-danger', '--sp-color-danger-border'],
  ['--sp-progress-current-rail-opacity', '--sp-opacity-25'],
  ['--sp-progress-indeterminate-duration', '--sp-skeleton-duration'],
  ['--sp-progress-ring-duration', '--sp-spinner-ring-duration'],
  ['--sp-progress-stripe-duration', '--sp-motion-duration-slow'],
  // Meter
  ['--sp-meter-track-size-sm', '--sp-density-space-1'],
  ['--sp-meter-track-size-base', '--sp-density-space-2'],
  ['--sp-meter-track-size-lg', '--sp-density-space-3'],
  ['--sp-meter-radius', '--sp-field-radius'],
  ['--sp-meter-gap', '--sp-space-control-gap'],
  ['--sp-meter-rail', '--sp-color-surface-muted'],
  ['--sp-meter-rail-border', '--sp-color-border-default'],
  ['--sp-meter-stripe-size', '--sp-density-space-4'],
  ['--sp-meter-stripe-color', '--sp-color-surface-default'],
  ['--sp-meter-stripe-opacity', '--sp-opacity-30'],
  ['--sp-meter-fill-duration', '--sp-motion-duration-base'],
  ['--sp-meter-foreground', FG],
  ['--sp-meter-muted-foreground', MUTED],
  ['--sp-meter-fill-optimal', '--sp-color-success-default'],
  ['--sp-meter-fill-suboptimal', '--sp-color-warning-default'],
  ['--sp-meter-fill-critical', '--sp-color-danger-default'],
  ['--sp-meter-fill-edge-optimal', '--sp-color-success-border'],
  ['--sp-meter-fill-edge-suboptimal', '--sp-color-warning-border'],
  ['--sp-meter-fill-edge-critical', '--sp-color-danger-border'],
  // Stepper
  ['--sp-stepper-indicator-size-md', '--sp-density-control-height-small'],
  ['--sp-stepper-indicator-size-sm', '--sp-density-control-height-extra-small'],
  ['--sp-stepper-indicator-radius', '--sp-style-button-radius'],
  ['--sp-stepper-indicator-border-width', '--sp-border-width-default'],
  ['--sp-stepper-focus-radius', '--sp-style-field-focus-radius'],
  ['--sp-stepper-font-size-md', '--sp-type-label-size'],
  ['--sp-stepper-line-height-md', '--sp-type-label-line-height'],
  ['--sp-stepper-weight-md', '--sp-type-label-weight'],
  ['--sp-stepper-font-size-sm', '--sp-type-label-small-size'],
  ['--sp-stepper-line-height-sm', '--sp-type-label-small-line-height'],
  ['--sp-stepper-weight-sm', '--sp-type-label-small-weight'],
  ['--sp-stepper-meta-font-size', '--sp-type-caption-size'],
  ['--sp-stepper-meta-line-height', '--sp-type-caption-line-height'],
  ['--sp-stepper-description-font-size-md', '--sp-type-body-small-size'],
  ['--sp-stepper-description-line-height-md', '--sp-type-body-small-line-height'],
  ['--sp-stepper-description-font-size-sm', '--sp-type-caption-size'],
  ['--sp-stepper-description-line-height-sm', '--sp-type-caption-line-height'],
  ['--sp-stepper-gap', '--sp-density-control-gap'],
  ['--sp-stepper-text-gap', '--sp-density-space-0-5'],
  ['--sp-stepper-padding-x', '--sp-density-space-2'],
  ['--sp-stepper-padding-y', '--sp-density-space-1'],
  ['--sp-stepper-step-gap', '--sp-density-space-6'],
  ['--sp-stepper-nav-gap', '--sp-density-space-3'],
  ['--sp-stepper-summary-gap', '--sp-density-space-1'],
  ['--sp-stepper-connector-width', '--sp-border-width-emphasis'],
  ['--sp-stepper-connector-gap', '--sp-density-space-1'],
  ['--sp-stepper-connector-min-length', '--sp-density-space-6'],
  ['--sp-stepper-connector-color', '--sp-color-border-default'],
  ['--sp-stepper-connector-color-complete', '--sp-color-success-default'],
  ['--sp-stepper-hover-background', '--sp-style-button-ghost-background-hover'],
  ['--sp-stepper-pressed-background', '--sp-style-button-ghost-background-pressed'],
  ['--sp-stepper-foreground', FG],
  ['--sp-stepper-muted-foreground', MUTED],
  ['--sp-stepper-disabled-foreground', '--sp-color-foreground-disabled'],
  ['--sp-stepper-upcoming-border', '--sp-color-border-strong'],
  ['--sp-stepper-current-background', '--sp-color-system-control-default'],
  ['--sp-stepper-current-foreground', '--sp-color-system-control-foreground'],
  ['--sp-stepper-complete-background', '--sp-color-success-default'],
  ['--sp-stepper-complete-foreground', '--sp-color-success-foreground'],
  ['--sp-stepper-error-background', '--sp-color-danger-default'],
  ['--sp-stepper-error-foreground', '--sp-color-danger-foreground'],
  ['--sp-stepper-error-border', '--sp-color-danger-border'],
  ['--sp-stepper-error-text', '--sp-color-danger-text'],
  ['--sp-stepper-locked-background', '--sp-color-surface-disabled'],
  ['--sp-stepper-locked-border', '--sp-color-border-default'],
  ['--sp-stepper-focus-color', '--sp-color-system-focus'],
  ['--sp-stepper-focus-width', '--sp-elevation-focus-width'],
  ['--sp-stepper-focus-offset', '--sp-elevation-focus-offset'],
  ['--sp-stepper-halo-width', '--sp-border-width-default'],
  ['--sp-stepper-halo-offset', '--sp-prim-space-0-5'],
  ['--sp-stepper-duration', '--sp-motion-duration-fast'],
  // Avatar group
  ['--sp-avatar-group-ring-width', '--sp-border-width-emphasis'],
  ['--sp-avatar-group-ring-color', '--sp-color-surface-default'],
  ['--sp-avatar-group-radius', '--sp-radius-pill'],
  ['--sp-avatar-group-square-radius', '--sp-style-field-radius'],
  ['--sp-avatar-group-foreground', FG],
  ['--sp-avatar-group-overflow-hover-background', '--sp-color-border-default'],
  ['--sp-avatar-group-focus-color', '--sp-color-focus-ring-default'],
  ['--sp-avatar-group-focus-width', '--sp-button-focus-width'],
  ['--sp-avatar-group-focus-offset', '--sp-button-focus-offset'],
  ['--sp-avatar-group-overflow-font-size-32', '--sp-avatar-initials-font-size-32'],
  ['--sp-avatar-group-overflow-line-height-32', '--sp-avatar-initials-line-height-32'],
  ['--sp-avatar-group-overflow-font-size-40', '--sp-avatar-initials-font-size-40'],
  ['--sp-avatar-group-overflow-line-height-40', '--sp-avatar-initials-line-height-40'],
  ['--sp-avatar-group-overflow-font-size-48', '--sp-avatar-initials-font-size-48'],
  ['--sp-avatar-group-overflow-line-height-48', '--sp-avatar-initials-line-height-48'],
  ['--sp-avatar-group-overflow-font-size-64', '--sp-avatar-initials-font-size-64'],
  ['--sp-avatar-group-overflow-line-height-64', '--sp-avatar-initials-line-height-64'],
];

test('Component tokens added for the batch 1 and 2 components keep the value each component read before', () => {
  for (const [token, previous] of PREVIOUS) for (const assign of matrix) {
    assert.deepEqual(resolve(token, assign), resolve(previous, assign), `${token} versus ${previous} at ${JSON.stringify(assign)}`);
  }
});

test('status border roles reproduce the default fill every outline badge and alert used', () => {
  for (const tone of ['success', 'information', 'danger']) for (const assign of matrix) {
    assert.deepEqual(resolve(`--sp-color-${tone}-border`, assign), resolve(`--sp-color-${tone}-default`, assign), `${tone} at ${JSON.stringify(assign)}`);
  }
  const warning = byCss.get('--sp-color-warning-border')!;
  assert.equal(warning.collection, 'semantic-color', 'warning keeps its own palette role');
});

test('avatar glyph sizes are the half of each avatar size they replace', () => {
  for (const n of ['32', '40', '48', '64']) assert.equal(resolve(`--sp-avatar-icon-size-${n}`, {}), (resolve(`--sp-avatar-size-${n}`, {}) as number) / 2);
});

test('skeleton shimmer, ratio and literal metrics keep their previous values', () => {
  assert.match(renderCSSV2(s), /--sp-skeleton-shine: color-mix\(in srgb, var\(--sp-color-surface-default\) var\(--sp-opacity-60\), transparent\);/);
  assert.match(renderCSSV2(s), /--sp-skeleton-last-line-width: 60%;/);
  assert.equal(resolve('--sp-slider-length-vertical', {}), 192);
  assert.equal(resolve('--sp-alert-content-min-inline-size', {}), resolve('--sp-density-space-16', {}) as number * 3);
});

test('Motion lives in Semantic Foundation as durations and easing control points', () => {
  assert.doesNotThrow(() => validateTokenOwnership(s));
  for (const name of ['fast', 'base', 'slow']) assert.equal(byCss.get(`--sp-motion-duration-${name}`)?.collection, 'semantic-foundation');
  assert.deepEqual(['fast', 'base', 'slow'].map(n => resolve(`--sp-motion-duration-${n}`, {})), [150, 200, 400]);
  const curve = (name: string) => ['x1', 'y1', 'x2', 'y2'].map(c => resolve(`--sp-motion-easing-${name}-${c}`, {}));
  // The CSS keywords the components used before: ease-out and ease-in-out.
  assert.deepEqual(curve('standard'), [0, 0, 0.58, 1]);
  assert.deepEqual(curve('loop'), [0.42, 0, 0.58, 1]);
  assert.deepEqual([800, 1200, 2000, 1600], ['--sp-spinner-ring-duration', '--sp-spinner-dots-duration', '--sp-spinner-reduced-motion-duration', '--sp-skeleton-duration'].map(n => resolve(n, {})));
  // A duration is a plain number of milliseconds, so it never carries a unit that CSS cannot use in a time slot.
  for (const t of s.tokens.filter(x => x.key.startsWith('semantic-foundation.motion.duration.') || /^component\.(spinner|skeleton)\..*duration$/.test(x.key))) assert.equal(t.unit, undefined, t.key);
});

test('motion helpers expand to calc and cubic-bezier over emitted variables', () => {
  assert.equal(String(motionDuration('fast')), 'calc(var(--sp-motion-duration-fast) * 1ms)');
  assert.equal(String(durationOf('--sp-skeleton-duration')), 'calc(var(--sp-skeleton-duration) * 1ms)');
  const easing = String(motionEasing('standard'));
  assert.match(easing, /^cubic-bezier\(/);
  for (const name of easing.match(/--sp-[a-z0-9-]+/g)!) assert.ok(byCss.has(name), name);
});

test('the twenty-five batch 1 to 4 components carry no literal durations or easing keywords', () => {
  for (const file of ['badge/sp-badge.styles.ts', 'avatar/sp-avatar.styles.ts', 'skeleton/sp-skeleton.styles.ts', 'spinner/sp-spinner.styles.ts', 'kbd/sp-kbd.styles.ts', 'separator/sp-separator.styles.ts', 'tabs/sp-tabs.styles.ts', 'segmented-control/sp-segmented-control.styles.ts', 'toggle/sp-toggle.styles.ts', 'slider/sp-slider.styles.ts', 'accordion/sp-accordion.styles.ts', 'alert/sp-alert.styles.ts', 'tooltip/sp-tooltip.styles.ts', 'popover/sp-popover.styles.ts', 'dialog/sp-dialog.styles.ts', 'drawer/sp-drawer.styles.ts', 'toast/sp-toaster.styles.ts', 'hover-card/sp-hover-card.styles.ts', 'card/sp-card.styles.ts', 'breadcrumb/sp-breadcrumb.styles.ts', 'pagination/sp-pagination.styles.ts', 'progress/sp-progress.styles.ts', 'meter/sp-meter.styles.ts', 'stepper/sp-stepper.styles.ts', 'avatar-group/sp-avatar-group.styles.ts']) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(css, /\b\d+(\.\d+)?m?s\b/, `${file} has a literal duration`);
    assert.doesNotMatch(css, /\bease(-in|-out|-in-out)?\b|cubic-bezier\(\s*[0-9]/, `${file} has a literal easing`);
  }
});

test('raised-control elevation aliases the Field recipe and is consumed by tabs, segmented control and slider', () => {
  for (const part of ['shadow', 'shadow-offset-y', 'shadow-blur', 'shadow-ambient', 'shadow-ambient-offset-y', 'shadow-ambient-blur'])
    for (const assign of matrix) assert.deepEqual(resolve(`--sp-raised-${part}`, assign), resolve(`--sp-field-${part}`, assign));
  for (const file of ['tabs/sp-tabs.styles.ts', 'segmented-control/sp-segmented-control.styles.ts', 'slider/sp-slider.styles.ts']) assert.match(read(file), /elevationShadow\('raised'\)/, file);
});

test('Component tokens added for the batch 3 overlay components keep the value each component read before', () => {
  for (const [token, previous] of PREVIOUS_OVERLAYS) for (const assign of matrix) {
    assert.deepEqual(resolve(token, assign), resolve(previous, assign), `${token} versus ${previous} at ${JSON.stringify(assign)}`);
  }
});

test('overlay arrow sizes and edge gaps keep the 8px literals they replace', () => {
  for (const name of ['tooltip', 'popover', 'hover-card']) for (const assign of matrix) assert.equal(resolve(`--sp-${name}-arrow-size`, assign), 8, `${name} at ${JSON.stringify(assign)}`);
  for (const assign of matrix) assert.equal(resolve('--sp-tooltip-edge-gap', assign), 8);
});

test('the overlay enter scale is one Motion value that Popover, Tooltip, Hover Card and Dialog alias', () => {
  assert.equal(byCss.get('--sp-motion-overlay-scale-from')?.collection, 'semantic-foundation');
  assert.equal(resolve('--sp-motion-overlay-scale-from', {}), 0.96);
  assert.equal(byCss.get('--sp-motion-overlay-scale-from')?.unit, undefined, 'a scale is a bare number, so it works in scale: and scale()');
  for (const name of ['--sp-tooltip-scale-from', '--sp-popover-scale-from', '--sp-hover-card-scale-from', '--sp-dialog-enter-scale']) for (const assign of matrix) assert.equal(resolve(name, assign), 0.96, name);
});

test('dialog size steps equal the maximum width times the factors they replace', () => {
  const base = resolve('--sp-dialog-max-width-default', {}) as number;
  assert.equal(resolve('--sp-dialog-max-width-sm', {}), base * 0.75);
  assert.equal(resolve('--sp-dialog-max-width-lg', {}), base * 1.5);
});

test('toast width and stack step keep the literal and derived values they replace', () => {
  for (const assign of matrix) {
    assert.equal(resolve('--sp-toast-width', assign), (resolve('--sp-popover-width', assign) as number) + (resolve('--sp-density-space-16', assign) as number), JSON.stringify(assign));
    assert.equal(resolve('--sp-toast-stack-scale-step', assign), 0.05);
  }
  assert.match(renderCSSV2(s), /--sp-toast-width: 352px;/);
});

test('toast durations are plain millisecond numbers read through durationOf', () => {
  for (const key of ['spinner-duration', 'spinner-reduced-motion-duration', 'move-duration', 'fade-duration']) assert.equal(byCss.get(`--sp-toast-${key}`)?.unit, undefined, key);
  const css = read('toast/sp-toaster.styles.ts');
  for (const key of ['spinner-duration', 'spinner-reduced-motion-duration', 'move-duration', 'fade-duration']) assert.match(css, new RegExp(`durationOf\\('--sp-toast-${key}'\\)`), key);
});

test('overlay Component tokens never alias into Style and Style never aliases back to them', () => {
  assert.doesNotThrow(() => validateTokenOwnership(s));
  for (const t of s.tokens.filter(x => /^component\.(tooltip|popover|dialog|drawer|toast|hover-card)\./.test(x.key))) assert.equal(t.collection, 'component', t.key);
});

test('each batch 3 style file reads its own Component tokens and no longer reads the Surface or Density variables directly', () => {
  const expected: Record<string, RegExp> = {
    'tooltip/sp-tooltip.styles.ts': /--sp-tooltip-(background|radius|font-size|arrow-size|edge-gap|scale-from)/g,
    'popover/sp-popover.styles.ts': /--sp-popover-(radius|background|border|border-width|foreground|arrow-size|scale-from)/g,
    'dialog/sp-dialog.styles.ts': /--sp-dialog-(padding|gap|inset|radius|sheet-radius|background|border|border-width|foreground|enter-scale|enter-offset|max-width-sm|max-width-lg|header-gap|footer-gap|close-inset|close-size)/g,
    'drawer/sp-drawer.styles.ts': /--sp-drawer-(radius|background|border|border-width|foreground|backdrop|padding|gap|size-small|edge-gap|close-size|grip-width|grip-radius)/g,
    'toast/sp-toaster.styles.ts': /--sp-toast-(width|padding-x|gap|stack-peek|stack-scale-step|viewport-inset|radius|background|border|border-width|icon-size|close-size|action-height|move-duration|focus-color)/g,
    'hover-card/sp-hover-card.styles.ts': /--sp-hover-card-(width|padding|radius|background|border|border-width|gap|viewport-inset|arrow-size|scale-from)/g,
  };
  for (const [file, pattern] of Object.entries(expected)) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const used = new Set(css.match(pattern));
    assert.ok(used.size >= 6, `${file} reads only ${[...used].join(', ')}`);
    assert.doesNotMatch(css, /var\(--sp-(surface-(radius|background|border|border-width|content-padding)|space-(stack-gap)|radius-drawer|density-drawer-width-[a-z]+|color-backdrop-drawer)\)/, `${file} still reads a Surface, Density or drawer variable that a Component token now owns`);
  }
});

test('Component tokens added for the batch 4 components keep the value each component read before', () => {
  for (const [token, previous] of PREVIOUS_BATCH4) for (const assign of matrix) {
    assert.deepEqual(resolve(token, assign), resolve(previous, assign), `${token} versus ${previous} at ${JSON.stringify(assign)}`);
  }
});

test('Card media and body sizes keep the 192px they derived from space 16 times 3', () => {
  for (const name of ['--sp-card-media-size', '--sp-card-body-min-size']) for (const assign of matrix) {
    assert.equal(resolve(name, assign), (resolve('--sp-density-space-16', assign) as number) * 3, `${name} at ${JSON.stringify(assign)}`);
  }
  assert.match(renderCSSV2(s), /--sp-card-media-size: 192px;/);
  assert.match(renderCSSV2(s), /--sp-card-body-min-size: 192px;/);
});

test('Avatar group overlap ratios are bare numbers equal to the local ratios they replace', () => {
  const css = renderCSSV2(s);
  for (const [name, value] of [['tight', 0.4], ['default', 0.25], ['loose', 0.1]] as const) {
    assert.equal(byCss.get(`--sp-avatar-group-overlap-ratio-${name}`)?.unit, undefined, 'a ratio is a bare number, so it multiplies a length in calc()');
    assert.equal(resolve(`--sp-avatar-group-overlap-ratio-${name}`, {}), value);
    assert.match(css, new RegExp(`--sp-avatar-group-overlap-ratio-${name}: ${value};`));
  }
});

test('Stepper halo offset is the 2px literal it replaces, as a primitive space alias', () => {
  for (const assign of matrix) assert.equal(resolve('--sp-stepper-halo-offset', assign), 2, JSON.stringify(assign));
  assert.doesNotMatch(read('stepper/sp-stepper.styles.ts'), /--_halo-offset:\s*2px/);
});

test('the 44px minimum target is one shared role that Breadcrumb, Stepper, Avatar group and Pagination read instead of the Checkbox token', () => {
  assert.equal(byCss.get('--sp-size-min-target')?.collection, 'semantic-foundation');
  for (const assign of matrix) {
    assert.equal(resolve('--sp-size-min-target', assign), 44, JSON.stringify(assign));
    assert.deepEqual(resolve('--sp-size-min-target', assign), resolve('--sp-checkbox-target-size', assign), JSON.stringify(assign));
  }
  for (const file of ['breadcrumb/sp-breadcrumb.styles.ts', 'stepper/sp-stepper.styles.ts', 'avatar-group/sp-avatar-group.styles.ts', 'pagination/sp-pagination.styles.ts']) {
    const css = read(file);
    assert.match(css, /--sp-size-min-target/, file);
    assert.doesNotMatch(css, /--sp-checkbox-target-size/, `${file} still borrows the Checkbox target`);
  }
});

test('Progress and Meter own their tokens and still draw the same geometry', () => {
  for (const size of ['sm', 'base', 'lg']) for (const assign of matrix) {
    assert.equal(resolve(`--sp-meter-track-size-${size}`, assign), resolve(`--sp-progress-track-size-${size}`, assign), `${size} at ${JSON.stringify(assign)}`);
  }
  for (const key of ['radius', 'rail', 'rail-border', 'stripe-size', 'stripe-color', 'stripe-opacity']) for (const assign of matrix) {
    assert.deepEqual(resolve(`--sp-meter-${key}`, assign), resolve(`--sp-progress-${key}`, assign), `${key} at ${JSON.stringify(assign)}`);
  }
  for (const [track, px] of [['sm', 4], ['base', 8], ['lg', 12]] as const) assert.equal(resolve(`--sp-progress-track-size-${track}`, {}), px);
});

test('Progress durations are plain millisecond numbers that keep the Skeleton, Spinner and Motion values they borrowed', () => {
  for (const key of ['indeterminate-duration', 'ring-duration', 'stripe-duration', 'fill-duration']) {
    assert.equal(byCss.get(`--sp-progress-${key}`)?.unit, undefined, key);
    assert.match(read('progress/sp-progress.styles.ts'), new RegExp(`durationOf\\('--sp-progress-${key}'\\)`), key);
  }
  assert.equal(resolve('--sp-progress-indeterminate-duration', {}), 1600);
  assert.equal(resolve('--sp-progress-ring-duration', {}), 800);
  assert.equal(resolve('--sp-progress-stripe-duration', {}), 400);
  assert.equal(resolve('--sp-progress-fill-duration', {}), 200);
  for (const name of ['card', 'breadcrumb', 'stepper', 'meter']) {
    const token = name === 'meter' ? '--sp-meter-fill-duration' : `--sp-${name}-duration`;
    assert.equal(byCss.get(token)?.unit, undefined, token);
    assert.match(read(`${name}/sp-${name}.styles.ts`), new RegExp(`durationOf\\('${token}'\\)`), token);
  }
});

test('Pagination current page aliases the Toggle pressed surface it borrowed', () => {
  for (const [token, previous] of [['background', 'background'], ['foreground', 'foreground'], ['border', 'border-outline']] as const) for (const assign of matrix) {
    assert.deepEqual(resolve(`--sp-pagination-current-${token}`, assign), resolve(`--sp-toggle-pressed-${previous}`, assign), `${token} at ${JSON.stringify(assign)}`);
  }
});

test('Card elevated shadow keeps the md Elevation role in every Style and the default shadow keeps the Surface recipe', () => {
  const css = read('card/sp-card.styles.ts');
  assert.doesNotMatch(css, /--sp-elevation-md|--sp-color-shadow-elevation|elevationShadow/, 'Card no longer reads the Elevation scale or the Surface shadow directly');
  for (const assign of matrix) {
    assert.equal(resolve('--sp-card-elevated-shadow-blur', assign), 8, JSON.stringify(assign));
    assert.equal(resolve('--sp-card-elevated-shadow-ambient-blur', assign), 24, JSON.stringify(assign));
    assert.deepEqual(resolve('--sp-card-shadow', assign), resolve('--sp-surface-shadow', assign), JSON.stringify(assign));
  }
});

test('Avatar group keeps the public ring color hook and falls back to its own ring color token', () => {
  assert.match(read('avatar-group/sp-avatar-group.styles.ts'), /--_ring-color:\s*var\(--avatar-group-ring-color,\s*var\(--sp-avatar-group-ring-color\)\)/);
});

test('batch 4 Component tokens stay in Component and never alias into Style, and Style never aliases back to them', () => {
  assert.doesNotThrow(() => validateTokenOwnership(s));
  const batch4 = /^component\.(card|breadcrumb|pagination|progress|meter|stepper|avatar-group)\./;
  assert.equal(s.tokens.filter(x => batch4.test(x.key)).length, PREVIOUS_BATCH4.length + AUTHORED.length + 2, 'two Card padding tokens existed before batch 4');
  for (const t of s.tokens.filter(x => batch4.test(x.key))) assert.equal(t.collection, 'component', t.key);
});

test('each batch 4 style file reads every Component token of its component and none of the variables a token now owns', () => {
  const files: Record<string, [string, RegExp]> = {
    card: ['card/sp-card.styles.ts', /^--sp-card-/],
    breadcrumb: ['breadcrumb/sp-breadcrumb.styles.ts', /^--sp-breadcrumb-/],
    pagination: ['pagination/sp-pagination.styles.ts', /^--sp-pagination-/],
    progress: ['progress/sp-progress.styles.ts', /^--sp-progress-/],
    meter: ['meter/sp-meter.styles.ts', /^--sp-meter-/],
    stepper: ['stepper/sp-stepper.styles.ts', /^--sp-stepper-/],
    'avatar-group': ['avatar-group/sp-avatar-group.styles.ts', /^--sp-avatar-group-/],
  };
  for (const [name, [file, prefix]] of Object.entries(files)) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const owned = [...byCss.keys()].filter(n => prefix.test(n));
    assert.ok(owned.length >= 15, `${name} has only ${owned.length} Component tokens`);
    for (const token of owned) {
      // Card builds its two shadow families from one helper, so those names are not written out.
      const viaFamily = name === 'card' && /^--sp-card-(elevated-)?shadow(-[a-z-]+)?$/.test(token);
      assert.ok(viaFamily || css.includes(token), `${file} never reads ${token}`);
    }
    assert.doesNotMatch(css, /var\(--sp-(checkbox-target-size|toggle-pressed-[a-z-]+|skeleton-duration|spinner-ring-duration|dropdown-menu-width-small|button-(height|padding-x|font-size|line-height|icon-size)-[a-z]+|button-focus-(color|width|offset|radius))\)/, `${file} still borrows a token of another component`);
  }
  assert.doesNotMatch(read('card/sp-card.styles.ts'), /var\(--sp-(surface-(radius|background|border|border-width|shadow[a-z-]*)|density-space-(1|2|3|6|16)|density-(form-group-gap|control-gap)|space-stack-gap|color-(surface|border|foreground)-[a-z]+|color-system-[a-z-]+|elevation-focus-[a-z]+)\)/, 'Card reads a Surface, Density, Semantic or Elevation variable that a Card token now owns');
});

test('Empty Component tokens alias Density, Semantic and type roles and stay out of Style', () => {
  const empty = s.tokens.filter(t => t.key.startsWith('component.empty.'));
  assert.equal(empty.length, 19);
  for (const t of empty) {
    assert.equal(t.collection, 'component', t.key);
    const value = t.values.Value as { alias?: string } | number;
    if (t.key !== 'component.empty.content-max-inline-size') assert.ok(typeof value === 'object' && value.alias && !value.alias.startsWith('style.'), `${t.key} aliases a non-Style role`);
  }
  assert.equal(resolve('--sp-empty-content-max-inline-size', {}), 384);
  for (const assign of matrix) {
    assert.deepEqual(resolve('--sp-empty-media-size', assign), resolve('--sp-density-control-height-base', assign));
    assert.deepEqual(resolve('--sp-empty-media-icon-size', assign), resolve('--sp-density-control-icon-size-large', assign));
    assert.deepEqual(resolve('--sp-empty-padding', assign), resolve('--sp-density-space-6', assign));
  }
  // Density changes the media tile: 40 and 24 Relaxed, 32 and 20 Compact.
  assert.deepEqual([resolve('--sp-empty-media-size', { density: 'Relaxed' }), resolve('--sp-empty-media-size', { density: 'Compact' })], [40, 32]);
  assert.deepEqual([resolve('--sp-empty-media-icon-size', { density: 'Relaxed' }), resolve('--sp-empty-media-icon-size', { density: 'Compact' })], [24, 20]);
});

test('Empty styles read every Empty Component token and no literal duration or easing', () => {
  const css = read('empty/sp-empty.styles.ts').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const t of s.tokens.filter(x => x.key.startsWith('component.empty.'))) assert.ok(css.includes(tokenCssName(t, s)), `${tokenCssName(t, s)} is not read`);
  assert.doesNotMatch(css, /\b\d+(\.\d+)?m?s\b/);
  assert.doesNotMatch(css, /\b(margin|padding|border)-(left|right)\b|(?<![-\w])(left|right)\s*:|text-align:\s*(left|right)/, 'physical left/right in Empty styles');
});
