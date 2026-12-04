import { SpSlider } from './sp-slider.js';
if (!customElements.get('sp-slider')) customElements.define('sp-slider', SpSlider);
export { SpSlider };
export type { SliderSize, SliderOrientation, SliderMark, SliderFormat, SliderValue } from './sp-slider.js';
