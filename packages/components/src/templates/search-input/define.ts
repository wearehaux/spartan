import { SpSearchInput } from './sp-search-input.js';

if (!customElements.get('sp-search-input')) customElements.define('sp-search-input', SpSearchInput);

export { SpSearchInput };
export type { SearchFilter, SearchFilterOption, SearchSuggestion, SearchInputSearchDetail, SearchInputFilterChangeDetail, SearchInputQueryDetail } from './sp-search-input.js';
