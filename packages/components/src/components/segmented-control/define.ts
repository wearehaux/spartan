import { SpSegmentedControl } from './sp-segmented-control.js';
import { SpSegmentedControlOption } from './sp-segmented-control-option.js';

if (!customElements.get('sp-segmented-control-option')) customElements.define('sp-segmented-control-option', SpSegmentedControlOption);
if (!customElements.get('sp-segmented-control')) customElements.define('sp-segmented-control', SpSegmentedControl);

export { SpSegmentedControl, SpSegmentedControlOption };
export type { SegmentedControlSize, SegmentedControlItem } from './sp-segmented-control.js';
