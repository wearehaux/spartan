import icons from '../icons.json';
import { $, at, html, type Shot } from '../engine';
import { wordmark } from '../logo';
const badge = (tone: string, text: string, dot = false) => { const b = $('#badge'); b.tone = tone; b.dot = dot; b.textContent = text; };
const glyph = (n: string) => { $('#goi').innerHTML = (icons as Record<string, string>)[n]; };
export const shot: Shot = {
  viewport: [880, 495], dpr: 3840 / 880, duration: 10, cursor: { x: 700, y: 415, scale: 1.1 },
  render: () => html`<div class="cluster"><div class="hd">${wordmark}</div><div class="set">
    <div class="row"><div class="w-people"><sp-avatar-group id="people" size="md" spacing="loose" max="6" label="Reviewers"><sp-avatar name="Nadia Perera"></sp-avatar><sp-avatar name="Tom Okafor"></sp-avatar><sp-avatar name="Ines Duarte"></sp-avatar></sp-avatar-group></div>
      <div class="w-badge"><sp-badge id="badge" size="lg" tone="neutral">Draft</sp-badge></div>
      <sp-segmented-control id="env" aria-label="Environment" value="preview" .items=${[{ value: 'preview', label: 'Preview' }, { value: 'staging', label: 'Staging' }, { value: 'production', label: 'Production' }]}></sp-segmented-control></div>
    <div class="row even"><sp-switch id="gate" size="base" appearance="boxed" placement="end" label="Require approval" description="Two reviewers sign off first" style="width:296px"></sp-switch>
      <div class="float" style="width:300px"><sp-progress id="roll" label="Rollout" value="0" max="100" show-value></sp-progress></div></div>
    <div class="row"><sp-select id="who" aria-label="Release window" value="now" style="width:210px" .items=${[{ value: 'now', label: 'Release now' }, { value: 'mon', label: 'Monday, 9:00' }]}></sp-select>
      <sp-button id="go" variant="primary" style="width:128px"><svg slot="start" id="goi" class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"></svg><span id="gol">Publish</span></sp-button></div>
  </div></div>`,
  ready: () => {
    glyph('rocket');
    $('#env').addEventListener('change', () => badge('info', 'Ready for review', true));
    $('#gate').addEventListener('change', () => { if (!$('#gate').checked) return; const a = document.createElement('sp-avatar') as any; a.name = 'Yuki Mori'; a.id = 'fourth'; $('#people').append(a); });
  },
  steps: [
    { t: 0.8, move: at('#env >>> [part~=item][value=production]'), dur: 0.6 }, { t: 1.5, click: true },
    { t: 2.3, move: at('#gate >>> .box'), dur: 0.65 }, { t: 3.05, click: true },
    { t: 3.9, move: at('#go', 40, 12), dur: 0.6 }, { t: 4.6, click: true }, { t: 4.7, run: () => { $('#go').loading = true; badge('warning', 'Publishing', true); } },
    ...[8, 22, 41, 63, 84, 100].map((v, i) => ({ t: 4.9 + i * 0.24, run: () => { $('#roll').value = v; } })),
    { t: 6.45, run: () => { $('#go').loading = false; $('#go').variant = 'secondary'; $('#gol').textContent = 'Roll back'; glyph('undo-2'); badge('success', 'Live', true); } },
    { t: 8.2, click: true }, { t: 8.3, run: () => { $('#go').variant = 'primary'; $('#gol').textContent = 'Publish'; glyph('rocket'); $('#roll').value = 0; badge('neutral', 'Draft'); $('#env').value = 'preview'; $('#gate').checked = false; $('#fourth')?.remove(); } },
    { t: 8.9, move: () => ({ x: 700, y: 415 }), dur: 0.5 }, { t: 9.0, run: () => (document.activeElement as HTMLElement)?.blur() },
  ],
};
