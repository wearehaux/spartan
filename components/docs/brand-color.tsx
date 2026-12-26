'use client';

import { HUES } from '@/lib/docs-theme';
import { siteTheme, useSiteTheme } from '../docs-theme';
import { RadioGroup } from './radio-group';

/** The hero's color control. It is the same setting as Primary color in Settings, so the whole site follows. */
export function BrandColor() {
  const { hue } = useSiteTheme();
  return (
    <div className="sp-brand-color">
      <span aria-hidden>Brand color</span>
      <RadioGroup label="Brand color" value={hue} options={HUES} onChange={value => siteTheme.set({ hue: value })}>
        {(option, props) => <button key={option} type="button" {...props} aria-label={option} data-sp-mode-primary={option} />}
      </RadioGroup>
    </div>
  );
}
