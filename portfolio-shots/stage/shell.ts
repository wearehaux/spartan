import { html, type TemplateResult } from 'lit';
import { icon } from './engine';
import { wordmark } from './logo';
const link = (ic: string, label: string, active: string, extra?: TemplateResult) => html`<a ?aria-current=${label === active}>${icon(ic)}<span>${label}</span>${extra ?? ''}</a>`;
export const shell = (active: string, bar: TemplateResult, body: TemplateResult) => html`<div class="app">
  <div class="side">
    <div class="top">${wordmark}<sp-icon-button variant="ghost" size="sm" label="Search">${icon('search')}</sp-icon-button></div>
    <div class="nav"><h6>Workspace</h6>${link('house', 'Overview', active)}${link('users', 'Members', active, html`<sp-badge size="sm" tone="neutral">24</sp-badge>`)}${link('bell', 'Notifications', active)}</div>
    <div class="nav"><h6>Billing</h6>${link('credit-card', 'Plan', active)}${link('receipt-text', 'Invoices', active)}${link('gauge', 'Usage', active)}${link('wallet', 'Payment methods', active)}</div>
    <div class="nav"><h6>Developers</h6>${link('key-round', 'API keys', active)}${link('webhook', 'Webhooks', active)}${link('scroll-text', 'Audit log', active)}</div>
    <div class="who"><sp-avatar name="Nadia Perera" size="sm" status="online"></sp-avatar><div><b>Nadia Perera</b><span>Fieldnote workspace</span></div>${icon('chevrons-up-down')}</div>
  </div>
  <div class="main"><div class="bar">${bar}</div><div class="body">${body}</div></div>
</div>`;
