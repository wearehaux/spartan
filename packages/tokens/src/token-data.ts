// The shape of @iroshandezilva/spartan-tokens/tokens.json: the authored tokens without their Figma provenance.

export type TokenColor = { r: number; g: number; b: number; a: number };
/** Points at another token by its key. */
export type TokenAlias = { alias: string };
/** A color drawn at an opacity from 0 to 100. */
export type TokenAlphaColor = { alpha: { color: TokenAlias | TokenColor; opacity: TokenAlias | number } };
export type TokenDataValue = number | string | boolean | TokenColor | TokenAlias | TokenAlphaColor;

export interface TokenEntry {
  key: string;
  name: string;
  /** The CSS custom property in tokens.css, for example `--sp-button-height-base`. */
  cssName: string;
  /** The key of the collection that owns the token. */
  collection: string;
  type: 'COLOR' | 'FLOAT' | 'STRING' | 'BOOLEAN';
  unit?: 'px' | 'percent';
  /** One value for each mode of the collection, by mode name. */
  values: Record<string, TokenDataValue>;
}

export interface TokenCollection {
  key: string;
  name: string;
  cssPrefix: string;
  modes: { name: string }[];
  /** Independent attributes that the modes are split into. Each mode is one combination of axis values. */
  axes?: { key: string; values: string[] }[];
  /** For each mode name, its value on every axis. */
  modeAxes?: Record<string, Record<string, string>>;
}

export interface TokenData {
  schema: 'spartan.tokens.v2';
  version: string;
  collections: TokenCollection[];
  tokens: TokenEntry[];
}
