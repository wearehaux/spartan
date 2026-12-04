import { css } from 'lit';
import { motionDuration, motionEasing } from '../../components/shared/motion.js';

// Usage limit reads the Meter fill roles for the spend key (the same band the meter shows), the muted
// foreground role for the dashed forecast marker and the default foreground role for the cap marker. Status
// color only ever accompanies words (the badge and the alert).
export const usageLimitStyles = css`
  :host {
    --_gap: var(--sp-density-space-3);
    --_marker-overhang: calc(var(--sp-density-space-1) * -1);
    --_forecast-color: var(--sp-color-foreground-muted);
    --_cap-color: var(--sp-color-foreground-default);
    --_stagger: calc(${motionDuration('instant')} * 0.4);
    display: block;
    container-type: inline-size;
    min-inline-size: 0;
    color: var(--sp-color-foreground-default);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
  }
  :host([hidden]) { display: none; }

  .card { display: grid; min-inline-size: 0; }
  .body { display: grid; gap: var(--_gap); min-inline-size: 0; }

  .figures { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--sp-density-space-2); }
  .spend {
    font-family: var(--sp-type-title-family), system-ui, sans-serif;
    font-size: var(--sp-type-title-size);
    font-weight: var(--sp-type-title-weight);
    line-height: var(--sp-type-title-line-height);
    letter-spacing: var(--sp-type-title-letter-spacing);
    font-variant-numeric: tabular-nums;
  }
  .of {
    color: var(--sp-color-foreground-muted);
    font-family: var(--sp-type-body-family), system-ui, sans-serif;
    font-size: var(--sp-type-body-size);
    line-height: var(--sp-type-body-line-height);
  }

  .scale { position: relative; padding-block: var(--sp-density-space-1); }
  .meter { display: block; }
  .marker {
    position: absolute;
    inset-block: 0;
    margin-block: var(--_marker-overhang);
    inset-inline-start: 0;
    inline-size: 100%;
    pointer-events: none;
    translate: calc(var(--_p) * 100%) 0;
    transition: translate ${motionDuration('base')} ${motionEasing('loop')};
  }
  :host(:dir(rtl)) .marker { translate: calc(var(--_p) * -100%) 0; }
  .forecast { --_p: var(--_forecast); }
  .cap { --_p: var(--_cap); }
  :host([data-instant]) .cap { transition: none; }
  .line {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    inline-size: 2px;
    margin-inline-start: -1px;
    border-radius: 2px;
  }
  .forecast .line { inline-size: 0; border-inline-start: 2px dashed var(--_forecast-color); }
  .cap .line { background: var(--_cap-color); }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--sp-density-space-1) var(--sp-density-space-4);
    margin: 0;
    padding: 0;
    list-style: none;
    color: var(--sp-color-foreground-muted);
    font-family: var(--sp-type-caption-family), system-ui, sans-serif;
    font-size: var(--sp-type-caption-size);
    line-height: var(--sp-type-caption-line-height);
  }
  .legend li { display: inline-flex; align-items: center; gap: var(--sp-density-space-1-5); }
  .legend strong { color: var(--sp-color-foreground-default); font-weight: var(--sp-type-label-weight); font-variant-numeric: tabular-nums; }
  .key { display: inline-block; inline-size: 12px; block-size: 8px; border-radius: 2px; }
  .key-spend { background: var(--sp-meter-fill-optimal); }
  :host([data-band='suboptimal']) .key-spend { background: var(--sp-meter-fill-suboptimal); }
  :host([data-band='critical']) .key-spend { background: var(--sp-meter-fill-critical); }
  .key-forecast { inline-size: 0; block-size: 12px; border-radius: 0; border-inline-start: 2px dashed var(--_forecast-color); }
  .key-cap { inline-size: 2px; block-size: 12px; background: var(--_cap-color); }

  .notice {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    transition:
      grid-template-rows ${motionDuration('base')} ${motionEasing('standard')},
      opacity ${motionDuration('fast')} ${motionEasing('standard')};
  }
  .notice[data-open] { grid-template-rows: 1fr; opacity: 1; }
  .notice-inner { min-block-size: 0; overflow: hidden; }
  /* The body gap would leave a hole above a closed notice. */
  .notice:not([data-open]) { margin-block-start: calc(var(--_gap) * -1); }

  .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--sp-density-space-2); inline-size: 100%; }

  .sr {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  /* Entrance, only with animate or play(): the forecast and cap markers and the legend fade in after the
     spend starts rolling, 40 ms apart. */
  :host([data-entering]) .marker,
  :host([data-entering]) .legend li {
    animation: sp-usage-rise ${motionDuration('base')} ${motionEasing('emphasized')} backwards;
  }
  :host([data-entering]) .forecast { animation-delay: calc(var(--_stagger) * 1); }
  :host([data-entering]) .cap { animation-delay: calc(var(--_stagger) * 2); }
  :host([data-entering]) .legend li:nth-child(2) { animation-delay: calc(var(--_stagger) * 1); }
  :host([data-entering]) .legend li:nth-child(3) { animation-delay: calc(var(--_stagger) * 2); }
  @keyframes sp-usage-rise { from { opacity: 0; transform: translateY(var(--sp-density-space-1)); } }
  @keyframes sp-usage-fade { from { opacity: 0; } }
  :host([data-entering='fade']) .marker,
  :host([data-entering='fade']) .legend li { animation-name: sp-usage-fade; }

  @media (prefers-reduced-motion: reduce) {
    .marker { transition: none; }
    .notice { transition: opacity ${motionDuration('fast')} ${motionEasing('standard')}; }
  }

  @media (forced-colors: active) {
    .cap .line, .key-cap { background: CanvasText; }
    .forecast .line, .key-forecast { border-color: GrayText; }
    .key-spend { background: Highlight; }
  }
`;
