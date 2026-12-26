import { $, at, html, icon, type Shot } from '../engine';
import { shell } from '../shell';
type S = 'paid' | 'due' | 'overdue' | 'refunded';
const TONE = { paid: ['Paid', 'success'], due: ['Due', 'info'], overdue: ['Overdue', 'danger'], refunded: ['Refunded', 'neutral'] } as const;
const ROWS: [string, string, string, string, string, string, string, S][] = [
  ['INV-2084', 'Harbor & Pine', 'Business', 'Dec 18, 2026', 'Jan 1, 2027', 'Visa 4242', '$1,440.00', 'due'],
  ['INV-2083', 'Luma Health', 'Team', 'Dec 17, 2026', 'Dec 31, 2026', 'Amex 1009', '$620.00', 'paid'],
  ['INV-2082', 'Kestrel Logistics', 'Business', 'Dec 15, 2026', 'Dec 29, 2026', 'Visa 8810', '$2,160.00', 'refunded'],
  ['INV-2081', 'Oakline', 'Starter', 'Dec 12, 2026', 'Dec 26, 2026', 'Mastercard 5521', '$96.00', 'paid'],
  ['INV-2080', 'Tandem Studio', 'Team', 'Dec 11, 2026', 'Dec 25, 2026', 'Visa 3307', '$480.00', 'refunded'],
  ['INV-2079', 'Brightside Labs', 'Business', 'Dec 2, 2026', 'Dec 16, 2026', 'Bank transfer', '$3,200.00', 'overdue'],
  ['INV-2078', 'Meadow Foods', 'Team', 'Dec 1, 2026', 'Dec 15, 2026', 'Visa 7714', '$540.00', 'paid'],
  ['INV-2077', 'Corvid Media', 'Team', 'Nov 28, 2026', 'Dec 12, 2026', 'Amex 2045', '$715.00', 'refunded'],
  ['INV-2076', 'Northwind Print', 'Business', 'Nov 26, 2026', 'Dec 10, 2026', 'Visa 1188', '$860.00', 'paid'],
  ['INV-2075', 'Alder Clinic', 'Starter', 'Nov 25, 2026', 'Dec 9, 2026', 'Mastercard 6402', '$96.00', 'paid'],
];
const cur = (v: string) => Number(v.replace(/[$,]/g, ''));
const row = (r: (typeof ROWS)[number]) => html`<div class="tr" data-s=${r[7]} id=${r[0]}><sp-checkbox aria-label=${`Select ${r[0]}`}></sp-checkbox><span class="num">${r[0]}</span><span class="cust"><sp-avatar name=${r[1]} size="sm" shape="square"></sp-avatar>${r[1]}</span><span class="mut">${r[2]}</span><span class="mut">${r[3]}</span><span class="mut">${r[4]}</span><span class="pay mut">${icon('credit-card')}${r[5]}</span><span class="amt">${r[6]}</span><span><sp-badge size="sm" tone=${TONE[r[7]][1]} dot>${TONE[r[7]][0]}</sp-badge></span>${icon('ellipsis')}</div>`;
const H = 41;
const place = (show: (s: S) => boolean, animate: boolean) => {
  let y = 0;
  for (const el of document.querySelectorAll<HTMLElement>('.rows .tr')) {
    const on = show(el.dataset.s as S), was = el.dataset.on !== '0', from = Number(el.dataset.y ?? y);
    Object.assign(el.style, { position: 'absolute', left: '0', right: '0', top: '0' });
    const to = on ? y : from; if (on) y += H;
    const a = { transform: `translateY(${was ? from : to}px)`, opacity: was ? 1 : 0 }, b = { transform: `translateY(${to}px)`, opacity: on ? 1 : 0 };
    el.style.transform = b.transform; el.style.opacity = String(b.opacity); el.dataset.y = String(to); el.dataset.on = on ? '1' : '0';
    if (animate) el.animate([a, b], { duration: on && was ? 260 : on ? 200 : 140, delay: on && !was ? 80 : 0, easing: on && was ? 'cubic-bezier(.42,0,.58,1)' : 'cubic-bezier(0,0,.58,1)', fill: 'backwards' });
  }
};
const text = (s: string, v: string) => { $(s).textContent = v; };
const refunded = ROWS.filter(r => r[7] === 'refunded');
const total = refunded.reduce((n, r) => n + cur(r[6]), 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const sel = (on: boolean) => { for (const r of refunded) { const el = document.getElementById(r[0])!; el.toggleAttribute('data-sel', on); (el.querySelector('sp-checkbox') as any).checked = on; } };
const kpi = (l: string, v: string, tone: string, d: string) => html`<div class="kpi"><div class="l">${l}<sp-badge size="sm" tone=${tone}>${d}</sp-badge></div><div class="v">${v}</div></div>`;
let filter: any;
export const shot: Shot = {
  viewport: [1440, 810], dpr: 8 / 3, duration: 12, cursor: { x: 1010, y: 560, scale: 1.15 },
  theme: { density: 'Compact' },
  render: () => shell('Invoices', html`
    <sp-breadcrumb size="sm" .items=${[{ value: 's', label: 'Settings', href: '#' }, { value: 'b', label: 'Billing', href: '#' }, { value: 'i', label: 'Invoices' }]}></sp-breadcrumb>
    <div class="r"><sp-avatar-group size="sm" spacing="loose" max="3" label="Billing admins"><sp-avatar name="Nadia Perera"></sp-avatar><sp-avatar name="Tom Okafor"></sp-avatar><sp-avatar name="Ines Duarte"></sp-avatar><sp-avatar name="Yuki Mori"></sp-avatar><sp-avatar name="Sam Lindqvist"></sp-avatar></sp-avatar-group><sp-button size="sm" variant="secondary">Share</sp-button></div>`, html`
    <div class="title"><div><h1>Invoices</h1><p>Track what customers owe, what they paid and what you refunded.</p></div><div class="r"><sp-button size="sm" variant="secondary">${icon('download', 'start')}Export</sp-button><sp-button size="sm" variant="primary">${icon('plus', 'start')}New invoice</sp-button></div></div>
    <div class="kpis">${kpi('Outstanding', '$4,640.00', 'info', '2 open')}${kpi('Overdue', '$3,200.00', 'danger', '1 late')}${kpi('Paid, last 30 days', '$2,212.00', 'success', '5 paid')}${kpi('Refunded', total, 'neutral', '3 refunds')}</div>
    <div class="tcard">
      <div class="tools"><div class="h">All invoices <sp-badge size="sm" tone="neutral"><span id="count">10</span></sp-badge></div>
        <sp-input size="sm" aria-label="Search invoices" placeholder="Search invoices">${icon('search', 'start')}</sp-input>
        <sp-select id="filter" size="sm" aria-label="Filter by status" value="all" .items=${[{ value: 'all', label: 'All statuses' }, ...Object.entries(TONE).map(([value, [label]]) => ({ value, label }))]}></sp-select>
        <sp-button size="sm" variant="secondary">${icon('calendar', 'start')}Last 30 days</sp-button><sp-icon-button size="sm" variant="secondary" label="Table settings">${icon('sliders-horizontal')}</sp-icon-button></div>
      <div class="tr hd"><sp-checkbox id="all" aria-label="Select all"></sp-checkbox><span>Invoice</span><span>Customer</span><span>Plan</span><span>Issued</span><span>Due</span><span>Method</span><span class="amt">Amount</span><span>Status</span><span></span></div>
      <div class="rows">${ROWS.map(row)}</div>
      <div class="bulk"><span>3 selected</span><i></i><sp-button size="sm" variant="ghost">${icon('download', 'start')}Download</sp-button><sp-button size="sm" variant="ghost">${icon('send', 'start')}Send receipt</sp-button><sp-icon-button id="clear" size="sm" variant="ghost" label="Clear selection">${icon('x')}</sp-icon-button></div>
      <div class="foot"><span id="showing">Showing 1 to 10 of 10</span><sp-pagination size="sm" page="1" count="1"></sp-pagination></div>
    </div>`),
  ready: () => {
    place(() => true, false); filter = $('#filter');
    filter.addEventListener('change', () => { const f = filter.value; place(s => f === 'all' || s === f, true); const n = f === 'all' ? ROWS.length : refunded.length; text('#count', String(n)); text('#showing', `Showing 1 to ${n} of ${n}`); });
    const bulk = (on: boolean) => { sel(on); const b = $('.bulk'); if (on) b.toggleAttribute('data-open', true); const a = b.animate(on ? [{ opacity: 0, transform: 'translateY(8px) scale(.96)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(6px) scale(.98)' }], { duration: on ? 260 : 160, easing: on ? 'cubic-bezier(.32,.72,0,1)' : 'cubic-bezier(0,0,.58,1)', fill: 'both' }); if (!on) a.finished.then(() => { b.toggleAttribute('data-open', false); a.cancel(); }); };
    $('#all').addEventListener('change', () => bulk($('#all').checked));
    $('#clear').addEventListener('click', () => { $('#all').checked = false; bulk(false); });
  },
  steps: [
    { t: 0.7, move: at('#filter >>> [part~=trigger]', 20), dur: 0.65 }, { t: 1.4, click: true },
    { t: 1.95, move: at('#filter >>> [part~=item][value=refunded]', -10), dur: 0.5 }, { t: 2.6, click: true },
    { t: 3.7, move: at('#all', 7, 6), dur: 0.7 }, { t: 4.5, click: true },
    { t: 5.6, move: at('.bulk sp-button:nth-of-type(2)', 44, 10), dur: 0.55 },
    { t: 7.0, move: at('#clear'), dur: 0.45 }, { t: 7.55, click: true },
    { t: 8.2, move: at('#filter >>> [part~=trigger]', 20), dur: 0.65 }, { t: 8.9, click: true },
    { t: 9.4, move: at('#filter >>> [part~=item][value=all]', -10), dur: 0.4 }, { t: 9.95, click: true },
    { t: 10.6, move: () => ({ x: 1010, y: 560 }), dur: 0.7 }, { t: 10.8, run: () => (document.activeElement as HTMLElement)?.blur() },
  ],
};
