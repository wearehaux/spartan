import './stage.css';
import '../../packages/components/dist/index.js';
import { render } from 'lit';
import { applySwap, frame, start, tick, type Shot } from './engine';
import { shot as sample } from './shots/sample-ui';
import { shot as theme } from './shots/theme-swap';
import { shot as cluster } from './shots/cluster';
import { shot as grid } from './shots/grid';
const shots: Record<string, Shot> = { 'component-cluster': cluster, 'component-grid': grid({ badge: '105 variants', toggle: '80 variants' }), 'sample-ui': sample, 'theme-swap': theme };
Object.assign(window, { shots, frame, tick, applySwap, info: (n: string) => { const s = shots[n]; return { viewport: s.viewport, dpr: s.dpr, duration: s.duration }; },
  mount: async (n: string) => { const s = shots[n]; for (const [k, v] of Object.entries(s.theme ?? {})) document.documentElement.setAttribute(`data-sp-mode-${k}`, v); render(s.render(), document.querySelector<HTMLElement>('#stage')!); await document.fonts.ready; },
  begin: async (n: string) => { await shots[n].ready?.(); start(shots[n]); } });
