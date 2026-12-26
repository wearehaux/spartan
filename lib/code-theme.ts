/**
 * The code colors of the docs site, after the Figma code block: ink for code, purple for tags and keywords, green for
 * strings, muted for comments. Every color is a token, so one theme serves Light, Dark and high contrast.
 */
const color = (name: string) => `var(--sp-color-${name})`;

export const codeTheme = {
  name: 'spartan-docs',
  type: 'light' as const,
  colors: { 'editor.foreground': color('foreground-default'), 'editor.background': color('surface-default') },
  settings: [
    { settings: { foreground: color('foreground-default'), background: color('surface-default') } },
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: color('foreground-muted') } },
    { scope: ['string', 'punctuation.definition.string', 'support.type.property-name.json'], settings: { foreground: color('success-text') } },
    { scope: ['entity.name.tag', 'keyword.control', 'storage'], settings: { foreground: color('accent-text') } },
  ],
};

export const codeThemes = { light: codeTheme, dark: codeTheme };
