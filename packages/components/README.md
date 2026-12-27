# Spartan components

Accessible, themeable web components for the Spartan Design System, built with [Lit](https://lit.dev). They are custom elements, so they work in plain HTML and in any framework that supports custom elements.

This is an early release. While the version is `0.x`, a minor version can contain breaking changes.

## Install

```sh
npm install @iroshandezilva/spartan-components
```

## Use

Load the token stylesheet once, then import the components you need. Each import registers its element. The bare package import registers all of them.

```js
import '@iroshandezilva/spartan-components/tokens.css';
import '@iroshandezilva/spartan-components/button';
```

```html
<sp-button>Save changes</sp-button>
```

The package is made for a bundler such as Vite. To get a class without registering its element, import the `/class` entry, for example `@iroshandezilva/spartan-components/button/class`.

Spartan type uses Inter and IBM Plex Mono. The stylesheet names the fonts but does not load them, so load them in your app.

## Theme

Five independent settings control the look: style, color scheme, high contrast, hue and density.

```js
import { applyTheme } from '@iroshandezilva/spartan-components/theme';

applyTheme(document.documentElement, {
  style: 'Selene',
  colorScheme: 'Dark',
  highContrast: false,
  hue: 'Purple',
  density: 'Compact',
});
```

## Documentation

Every component has a page with live previews at [spartan-docs.iroshandezilva.workers.dev](https://spartan-docs.iroshandezilva.workers.dev).

## License

[MIT](LICENSE). The icons inside the components come from [Phosphor](https://phosphoricons.com) (MIT); see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
