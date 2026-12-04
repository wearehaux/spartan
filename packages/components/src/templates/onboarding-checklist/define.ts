import { SpOnboardingChecklist } from './sp-onboarding-checklist.js';

if (!customElements.get('sp-onboarding-checklist')) customElements.define('sp-onboarding-checklist', SpOnboardingChecklist);

export { SpOnboardingChecklist };
export type { OnboardingStep, OnboardingChecklistVariant, OnboardingChecklistChangeDetail, OnboardingChecklistActionDetail, OnboardingChecklistToggleDetail } from './sp-onboarding-checklist.js';
