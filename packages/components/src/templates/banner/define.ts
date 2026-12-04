import { SpBanner } from './sp-banner.js';

if (!customElements.get('sp-banner')) customElements.define('sp-banner', SpBanner);

export { SpBanner };
export type { BannerTone, BannerVariant, BannerActionDetail } from './sp-banner.js';
