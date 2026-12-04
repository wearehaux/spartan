import { SpAccordion } from './sp-accordion.js';
import { SpAccordionItem } from './sp-accordion-item.js';

if (!customElements.get('sp-accordion')) customElements.define('sp-accordion', SpAccordion);
if (!customElements.get('sp-accordion-item')) customElements.define('sp-accordion-item', SpAccordionItem);

export { SpAccordion, SpAccordionItem };
export type { AccordionType, AccordionVariant, AccordionItemData, AccordionChangeDetail, AccordionOpenCompleteDetail } from './sp-accordion.js';
