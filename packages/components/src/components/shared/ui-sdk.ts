// ui-sdk defines its elements on import and treats any environment with `customElements` as a
// browser. Lit's server DOM shim provides `customElements` without `document`, so load the
// ui-sdk entries only where a document exists.
export const inBrowser = typeof document !== 'undefined';
