import { SpCombobox } from './sp-combobox.js';
import { SpComboboxItem, SpComboboxGroup, SpComboboxSeparator } from './sp-combobox-item.js';
for (const [name, element] of [['sp-combobox', SpCombobox], ['sp-combobox-item', SpComboboxItem], ['sp-combobox-group', SpComboboxGroup], ['sp-combobox-separator', SpComboboxSeparator]] as const)
    if (!customElements.get(name))
        customElements.define(name, element);
export { SpCombobox, SpComboboxItem, SpComboboxGroup, SpComboboxSeparator };
export type { ComboboxSize, ComboboxAppearance, ComboboxFilter, ComboboxItem, ComboboxGroup, ComboboxSeparator, ComboboxEntry } from './sp-combobox.js';
