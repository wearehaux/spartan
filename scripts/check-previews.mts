/**
 * Checks the live previews on docs pages against the running docs app (pnpm dev, http://127.0.0.1:4310).
 *
 *   pnpm previews:check components/button templates/banner [--out dir] [--dark]
 *
 * For every preview on each page and every example tab it reports elements that never upgraded, page errors, and the
 * demo's result: played to the end, a broken step (with the step), or no demo. It saves a screenshot of each example,
 * taken after the demo has played, to --out (default .previews-check, git-ignored) so the result can be looked at.
 * Exits 1 when anything failed.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const outAt = args.indexOf('--out');
const out = outAt >= 0 ? args[outAt + 1] : '.previews-check';
const dark = args.includes('--dark');
const pages = args.filter((a, i) => !a.startsWith('--') && (outAt < 0 || i !== outAt + 1));
const base = process.env.DOCS_URL ?? 'http://127.0.0.1:4310';
if (!pages.length) {
  console.error('Name at least one page, for example: pnpm previews:check components/button');
  process.exit(2);
}
mkdirSync(out, { recursive: true });

// Page functions are plain strings: the TypeScript loader would otherwise add helpers the browser does not have.
const STATE = `(function (fig) {
  var stage = fig.querySelector('.sp-preview-stage');
  var undef = Array.from(stage.querySelectorAll('*')).filter(function (e) { return e.localName.indexOf('sp-') === 0 && !customElements.get(e.localName); }).map(function (e) { return e.localName; });
  return { runs: Number(stage.dataset.demoRuns || 0), error: stage.dataset.demoError || '', playing: stage.hasAttribute('data-playing'), undef: Array.from(new Set(undef)) };
})`;
const read = (f: number) => `(${STATE})(document.querySelectorAll('figure.sp-preview')[${f}])`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: dark ? 'dark' : 'light' });
let failed = 0;
for (const path of pages) {
  const errors: string[] = [];
  page.removeAllListeners('pageerror');
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${base}/docs/${path}`, { waitUntil: 'networkidle' });
  const figures = page.locator('figure.sp-preview');
  const count = await figures.count();
  console.log(`\n${path}: ${count} preview${count === 1 ? '' : 's'}`);
  if (!count) {
    console.log('  no previews on this page');
    failed++;
  }
  for (let f = 0; f < count; f++) {
    const fig = figures.nth(f);
    await fig.evaluate(e => e.scrollIntoView({ block: 'center' }));
    // A demo starts by itself once the preview is on screen; let that happen before reading the Animate button.
    await page.waitForTimeout(900);
    const tabs = fig.locator('.sp-preview-head [role=tablist] [role=tab]');
    const tabCount = Math.max(1, await tabs.count());
    for (let t = 0; t < tabCount; t++) {
      if ((await tabs.count()) > 0) await tabs.nth(t).click();
      const label = (await tabs.count()) > 0 ? await tabs.nth(t).innerText() : `preview ${f + 1}`;
      const animate = fig.locator('.sp-preview-actions button[aria-pressed]');
      const hasDemo = (await animate.count()) > 0;
      // Each tab starts from clean counters, so a result never carries over from the tab before.
      await fig.locator('.sp-preview-stage').evaluate(e => {
        delete (e as HTMLElement).dataset.demoRuns;
        delete (e as HTMLElement).dataset.demoError;
      });
      if (hasDemo) {
        // Start the demo if it is not already playing, then wait for it to play through once, or break.
        if ((await animate.getAttribute('aria-pressed')) !== 'true') await animate.click();
        await page.waitForFunction(`(function () { var s = ${read(f)}; return s.runs > 0 || !!s.error; })()`, undefined, { timeout: 30000 }).catch(() => {});
      } else {
        await page.waitForTimeout(900);
      }
      const state = (await page.evaluate(read(f))) as { runs: number; error: string; playing: boolean; undef: string[] };
      const file = join(out, `${path.replace(/\//g, '_')}-${f + 1}-${t + 1}.png`);
      await fig.screenshot({ path: file });
      const problems = [...(state.undef.length ? [`undefined elements: ${state.undef.join(', ')}`] : []), ...(state.error ? [`demo broke: ${state.error}`] : []), ...(hasDemo && !state.runs && !state.error ? ['demo did not finish within 30 s'] : [])];
      if (problems.length) failed++;
      console.log(`  ${problems.length ? 'FAIL' : 'ok  '} ${label}: ${hasDemo ? (state.runs ? 'demo played' : 'demo') : 'no demo'}${problems.length ? ' | ' + problems.join(' | ') : ''}  ${file}`);
      if (hasDemo && (await animate.getAttribute('aria-pressed')) === 'true') await animate.click();
    }
  }
  if (errors.length) {
    failed++;
    console.log(`  page errors:\n    ${[...new Set(errors)].join('\n    ')}`);
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
