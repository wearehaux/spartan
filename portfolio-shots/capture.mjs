// Records a stage shot frame by frame with a fake clock. Usage: node capture.mjs <shot> <out.mp4> [--at 1.2,3.4]
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { mkdirSync } from 'node:fs';
const here = import.meta.dirname, [name, out, flag, list] = process.argv.slice(2), FPS = 30;
const SIZES = { 'component-cluster': [880, 495, 3840 / 880] };
const [w, h, dpr] = SIZES[name] ?? [1440, 810, 8 / 3];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr })).newPage();
page.on('pageerror', e => console.error('PAGE', e.message)); page.on('console', m => m.type() === 'error' && console.error('CONSOLE', m.text()));
await page.clock.install({ time: new Date('2026-12-22T09:00:00Z') });
await page.goto('file://' + path.join(here, 'stage/index.html'));
await page.evaluate(n => mount(n), name);
for (let i = 0; i < 25; i++) { await page.clock.runFor(100); await page.evaluate(() => { tick(100); return new Promise(r => setTimeout.call ? Promise.resolve().then(r) : r()); }); await page.waitForTimeout(20); }
await page.evaluate(n => begin(n), name); await page.clock.runFor(50); await page.evaluate(() => tick(1000));
const { duration } = await page.evaluate(n => info(n), name), total = Math.round(duration * FPS);
const stills = flag === '--at' ? new Set(list.split(',').map(t => Math.round(t * FPS))) : null;
mkdirSync(path.dirname(out), { recursive: true });
const ff = stills ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-vf', 'scale=1920:1080:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'inherit', 'inherit'] });
let up = -1, ms = 0, fade = -1; const last = stills ? Math.max(...stills) : total - 1;
for (let i = 0; i <= last; i++) {
  const T = i / FPS, s = await page.evaluate(t => frame(t), T);
  await page.mouse.move(Math.max(0, s.x), Math.max(0, s.y));
  if (s.click) { await page.mouse.down(); up = i + 3; }
  if (i === up) await page.mouse.up();
  if (s.swap) { // theme change: hold the old frame on top and fade it out, so the layout never moves
    await page.evaluate(() => { document.querySelector('#cursor').style.visibility = 'hidden'; });
    const old = (await page.screenshot({ type: 'png' })).toString('base64');
    await page.evaluate(async ([b, t]) => { const im = new Image(); im.id = 'swap'; im.src = 'data:image/png;base64,' + b; await im.decode(); document.body.append(im); applySwap(t); document.querySelector('#cursor').style.visibility = ''; }, [old, T]); fade = i;
  }
  if (fade >= 0) { const p = (i - fade) / 9; await page.evaluate(p => { const im = document.querySelector('#swap'); if (p >= 1) im.remove(); else im.style.opacity = String((1 - p) ** 2); }, p); if (p >= 1) fade = -1; }
  const step = Math.round((i + 1) * 1000 / FPS) - ms; ms += step;
  await page.clock.runFor(step); await page.evaluate(d => tick(d), step);
  if (stills) { if (stills.has(i)) await page.screenshot({ path: `${out}-${T.toFixed(2).padStart(5, '0')}.png` }); }
  else { const buf = await page.screenshot({ type: 'png' }); if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain'); if (i % 60 === 0) console.log(name, `${i}/${total}`); }
}
if (ff) { ff.stdin.end(); await once(ff, 'close'); }
await browser.close(); console.log('done', name);
