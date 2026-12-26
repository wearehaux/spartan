import type { HTMLAttributes } from 'react';

// The components used directly in the site's TSX. MDX pages do not need this, because MDX tags are not type checked.
type Tag<Props = object> = HTMLAttributes<HTMLElement> & Props;
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'sp-badge': Tag<{ tone?: string }>;
      'sp-button': Tag<{ variant?: string }>;
      'sp-input': Tag<{ type?: string; placeholder?: string }>;
    }
  }
}
