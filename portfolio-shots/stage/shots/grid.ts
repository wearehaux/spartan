import { $, at, html, icon, type Shot } from '../engine';
// Variant counts read from the component sets in Spartan DS on 2026-12-22.
const cell = (name: string, meta: string, ui: unknown) => html`<div class="cell"><div class="pad"><div class="chip">${ui}</div></div><div class="cap">${name}<span>${meta}</span></div></div>`;
const seg = (id: string, items: string[]) => items.map(value => ({ value: value.toLowerCase(), label: value }));
const set = (t: number, fn: () => void) => ({ t, run: fn });
const ramp = (t0: number, a: number, b: number, d: number, fn: (v: number) => void) => Array.from({ length: Math.round(d * 30) }, (_, i, n = Math.round(d * 30)) => { const p = (i + 1) / n, e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2; return set(t0 + i / 30, () => fn(a + (b - a) * e)); });
export const shot = (counts: { badge: string; toggle: string }): Shot => ({
  viewport: [1440, 810], dpr: 8 / 3, duration: 10, cursor: { x: 1010, y: 396, scale: 1.25 },
  render: () => html`<div class="grid9"><div class="cells">
    ${cell('Button', '84 variants', html`<sp-button id="b" variant="primary">${icon('check', 'start')}<span>Save changes</span></sp-button>`)}
    ${cell('Segmented control', '14 item variants', html`<sp-segmented-control id="sg" aria-label="View" value="list" .items=${seg('v', ['List', 'Grid', 'Board'])}></sp-segmented-control>`)}
    ${cell('Switch', '48 variants', html`<sp-switch id="sw" size="lg" label="Email updates" placement="end" style="width:190px"></sp-switch>`)}
    ${cell('Slider', '144 variants', html`<sp-slider id="sl" label="Volume" value="30" show-value style="width:240px"></sp-slider>`)}
    ${cell('Checkbox', '36 variants', html`<div style="display:grid;gap:2px"><sp-checkbox label="Tokens" checked></sp-checkbox><sp-checkbox id="ck" label="Components"></sp-checkbox></div>`)}
    ${cell('Badge', counts.badge, html`<div style="display:flex;gap:10px"><sp-badge size="lg" tone="neutral">Draft</sp-badge><sp-badge id="bd" size="lg" tone="info" dot>In review</sp-badge></div>`)}
    ${cell('Meter', '45 variants', html`<sp-meter id="mt" label="Storage" value="38" max="100" low="60" high="85" optimum="20" show-value style="width:240px"></sp-meter>`)}
    ${cell('Pagination', '28 item variants', html`<sp-pagination id="pg" size="sm" page="2" count="5"></sp-pagination>`)}
    ${cell('Toggle', counts.toggle, html`<div style="display:flex;gap:8px"><sp-toggle variant="outline" icon-only label="Bold" pressed>${icon('bold', 'start')}</sp-toggle><sp-toggle id="tg" variant="outline" icon-only label="Grid">${icon('grid-2x2', 'start')}</sp-toggle><sp-toggle variant="outline" icon-only label="List">${icon('list', 'start')}</sp-toggle></div>`)}
  </div></div>`,
  steps: [
    { t: 0.7, move: at('#sg >>> [part~=item][value=board]'), dur: 0.7 }, { t: 1.5, click: true },
    { t: 2.3, move: at('#sw >>> .box'), dur: 0.6 }, { t: 3.0, click: true },
    ...ramp(1.9, 30, 72, 0.9, v => { $('#sl').value = Math.round(v); }), ...ramp(7.4, 72, 30, 0.9, v => { $('#sl').value = Math.round(v); }),
    set(3.6, () => { $('#bd').tone = 'success'; $('#bd').textContent = 'Approved'; }), set(8.1, () => { $('#bd').tone = 'info'; $('#bd').textContent = 'In review'; }),
    { t: 3.7, move: at('#ck >>> .box', 6, 5), dur: 0.65 }, { t: 4.45, click: true },
    set(2.7, () => { $('#mt').value = 71; }), set(6.9, () => { $('#mt').value = 38; }),
    { t: 5.0, move: at('#pg >>> [part~=item]:nth-of-type(1)'), dur: 0.01 },
    { t: 5.0, move: at('#b', 44, 10), dur: 0.65 }, { t: 5.75, click: true }, set(5.85, () => { $('#b').loading = true; }), set(7.1, () => { $('#b').loading = false; }),
    set(4.2, () => { $('#pg').page = 3; }), set(8.5, () => { $('#pg').page = 2; }),
    set(5.3, () => { $('#tg').pressed = true; }), set(8.9, () => { $('#tg').pressed = false; }),
    set(7.8, () => { $('#sg').value = 'list'; }), set(8.3, () => { $('#sw').checked = false; }), set(8.7, () => { $('#ck').checked = false; }),
    { t: 7.5, move: () => ({ x: 1010, y: 396 }), dur: 0.8 }, set(8.2, () => { (document.activeElement as HTMLElement)?.blur(); }),
  ].filter(s => !(s as any).dur || (s as any).dur > 0.05) as Shot['steps'],
});
