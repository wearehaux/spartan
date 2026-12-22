import { $, at, html, icon, type Shot } from '../engine';
import { shell } from '../shell';
const series = (n: number, a: number, b: number, w: number, s: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1) + Math.sin(i * 1.7 + s) * w);
const usd = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } as const, pct = { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;
const periods = [{ value: '30d', label: '30d', comparison: 'vs previous 30 days', metrics: [
  { id: 'r', label: 'Revenue', value: 196400, previous: 171250, trend: series(30, 5400, 7200, 500, 1), format: usd },
  { id: 'u', label: 'Active users', value: 12904, previous: 11720, trend: series(30, 380, 470, 40, 2) },
  { id: 'c', label: 'Conversion rate', value: 0.0398, previous: 0.0371, trend: series(30, 0.036, 0.041, 0.003, 3), format: pct },
  { id: 'h', label: 'Churn', value: 0.021, previous: 0.024, trend: series(30, 0.025, 0.02, 0.001, 4), format: pct, better: 'down' } ] }];
const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Nov and Dec match the "Active users" stat card (previous 11,720, now 12,904).
const now = [8900, 9250, 9050, 9600, 9900, 10150, 10700, 10500, 11050, 11480, 11720, 12904], before = [6900, 7200, 7150, 7500, 7900, 8050, 8300, 8650, 8600, 9000, 9350, 9700];
const ranges = [{ value: '12m', label: '12m', points: M.map((label, i) => ({ label, current: now[i], comparison: before[i] })) }];
const set = (k: string, v: string) => () => { document.documentElement.setAttribute(k, v); };
const scheme = 'data-sp-mode-color-scheme', style = 'data-sp-mode-style';
const go = (t: number, id: string, v: string, k: string): any[] => [{ t: t - 0.65, move: at(`#${id} >>> [part~=item][value=${v}]`), dur: 0.55 }, { t, click: true }, { t: t + 0.1, swap: set(k, v) }];
export const shot: Shot = {
  viewport: [1440, 810], dpr: 8 / 3, duration: 12.5, cursor: { x: 760, y: 200, scale: 1.15 },
  render: () => shell('Overview', html`
    <sp-segmented-control id="style" size="sm" aria-label="Style" value="Atlas" .items=${['Atlas', 'Selene', 'Helios', 'Ares'].map(value => ({ value, label: value }))}></sp-segmented-control>
    <sp-segmented-control id="scheme" size="sm" aria-label="Color scheme" value="Light" .items=${['Light', 'Dark'].map(value => ({ value, label: value }))}></sp-segmented-control>`, html`
    <sp-stat-cards heading="Overview" .periods=${periods}><sp-button slot="actions" size="sm" variant="primary">${icon('download', 'start')}Export</sp-button></sp-stat-cards>
    <div class="two"><sp-chart-card heading="Active users" description="Monthly unique users who signed in" variant="area" .ranges=${ranges}></sp-chart-card>
    <div class="col"><sp-usage-limit heading="Monthly usage" description="Resets on the 1st. Day 14 of 31." spend="1240" forecast="2180" cap="2500"></sp-usage-limit><div class="seats"><sp-progress label="Seats used" value="18" max="25" show-value></sp-progress></div></div></div>`),
  steps: [
    ...go(1.5, 'scheme', 'Dark', scheme), ...go(3.4, 'style', 'Selene', style), ...go(5.1, 'style', 'Helios', style), ...go(6.8, 'style', 'Ares', style),
    ...go(8.6, 'scheme', 'Light', scheme), ...go(10.3, 'style', 'Atlas', style),
    { t: 11.0, move: () => ({ x: 760, y: 200 }), dur: 0.6 }, { t: 11.2, run: () => (document.activeElement as HTMLElement)?.blur() },
  ],
};
