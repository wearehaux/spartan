# Spartan tokens

Design tokens and the theme API for the Spartan Design System.

If you use `@iroshandezilva/spartan-components`, you already have this package. Install it on its own to style your own interface with Spartan tokens.

This is an early release. While the version is `0.x`, a minor version can contain breaking changes.

## Install

```sh
npm install @iroshandezilva/spartan-tokens
```

## Use

```css
@import '@iroshandezilva/spartan-tokens/tokens.css';

body {
  font-family: var(--sp-font-family-body);
}
```

| Import | Contains |
| --- | --- |
| `@iroshandezilva/spartan-tokens/tokens.css` | Every `--sp-*` variable and the theme selectors |
| `@iroshandezilva/spartan-tokens/tokens.json` | The tokens as data, with the CSS name of each |
| `@iroshandezilva/spartan-tokens` | `applyTheme`, `readTheme` and the theme constants |

## Theme

```js
import { applyTheme } from '@iroshandezilva/spartan-tokens';

applyTheme(document.documentElement, { style: 'Helios', colorScheme: 'Dark' });
```

Styles are `Atlas`, `Selene`, `Helios` and `Ares`. Hues are `Blue`, `Purple`, `Orange` and `Sky`. Density is `Relaxed` or `Compact`.

The stylesheet names Inter and IBM Plex Mono but does not load them, so load the fonts in your app.

## Documentation

[spartan-docs.iroshandezilva.workers.dev](https://spartan-docs.iroshandezilva.workers.dev)

## License

[MIT](LICENSE)
