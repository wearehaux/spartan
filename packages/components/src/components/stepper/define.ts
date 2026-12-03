import { SpStepper, SpStep } from './sp-stepper.js';

if (!customElements.get('sp-step')) customElements.define('sp-step', SpStep);
if (!customElements.get('sp-stepper')) customElements.define('sp-stepper', SpStepper);

export { SpStepper, SpStep };
export type { StepItem, StepOverride, StepStatus, StepperOrientation, StepperLabelPlacement, StepperSize, StepperLabels, StepperChangeDetail } from './sp-stepper.js';
