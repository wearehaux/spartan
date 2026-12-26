// Read-only snapshot of the Spartan DS Figma library, for figma-release.
// Run the body through figma_execute (Console MCP) or use_figma (official MCP).
// Set PART first: 'meta', 'components', 'variables' or 'styles'. Save each result
// as <dir>/<PART>.json. It never changes the file.
const PART = 'components';

function hash(s) {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); }
  return (x >>> 0).toString(16).padStart(8, '0');
}
function round(v) {
  if (typeof v === 'number') return Math.round(v * 10000) / 10000;
  if (Array.isArray(v)) return v.map(round);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) o[k] = round(v[k]); return o; }
  return v;
}
function safe(n, k) {
  try { const v = n[k]; return v === figma.mixed || typeof v === 'symbol' ? 'mixed' : v; } catch (e) { return undefined; }
}
const KEYS = ['visible', 'opacity', 'fills', 'strokes', 'strokeWeight', 'effects', 'cornerRadius',
  'layoutMode', 'itemSpacing', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom',
  'primaryAxisAlignItems', 'counterAxisAlignItems', 'layoutSizingHorizontal', 'layoutSizingVertical',
  'clipsContent', 'characters', 'fontSize', 'fontName', 'lineHeight', 'letterSpacing', 'boundVariables'];
function sig(n) {
  const parts = [n.type, n.name, Math.round(n.width || 0), Math.round(n.height || 0)];
  for (const k of KEYS) { const v = safe(n, k); if (v !== undefined) parts.push(k + ':' + JSON.stringify(round(v))); }
  if ('children' in n) for (const c of n.children) parts.push(sig(c));
  return parts.join('|');
}

let result;
if (PART === 'meta') {
  result = { fileName: figma.root.name, fileKey: figma.fileKey || null, pages: figma.root.children.map(p => ({ id: p.id, name: p.name })) };
} else if (PART === 'components') {
  await figma.loadAllPagesAsync();
  const components = {};
  for (const page of figma.root.children) {
    for (const n of page.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] })) {
      if (n.type === 'COMPONENT' && n.parent && n.parent.type === 'COMPONENT_SET') continue;
      let defs = {};
      try { defs = n.componentPropertyDefinitions || {}; } catch (e) { defs = {}; }
      const props = {};
      for (const [k, d] of Object.entries(defs)) {
        props[k.split('#')[0]] = { type: d.type, default: d.defaultValue, options: d.variantOptions ? [...d.variantOptions] : undefined };
      }
      components[n.id] = { name: n.name, type: n.type, page: page.name, description: n.description || '', props, hash: hash(sig(n)) };
    }
  }
  result = { components };
} else if (PART === 'variables') {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const collections = {}; const modeName = {};
  for (const c of cols) {
    collections[c.id] = { name: c.name, modes: c.modes.map(m => m.name) };
    for (const m of c.modes) modeName[m.modeId] = m.name;
  }
  const vars = await figma.variables.getLocalVariablesAsync();
  const nameById = {}; for (const v of vars) nameById[v.id] = v.name;
  const variables = {};
  for (const v of vars) {
    const values = {};
    for (const [mid, val] of Object.entries(v.valuesByMode)) {
      values[modeName[mid] || mid] = val && typeof val === 'object' && val.type === 'VARIABLE_ALIAS'
        ? { alias: nameById[val.id] || val.id } : round(val);
    }
    variables[v.id] = { name: v.name, collection: collections[v.variableCollectionId] ? collections[v.variableCollectionId].name : v.variableCollectionId, type: v.resolvedType, scopes: [...v.scopes].sort(), values };
  }
  result = { collections, variables };
} else if (PART === 'styles') {
  const styles = {};
  const kinds = [['PAINT', 'getLocalPaintStylesAsync'], ['TEXT', 'getLocalTextStylesAsync'], ['EFFECT', 'getLocalEffectStylesAsync'], ['GRID', 'getLocalGridStylesAsync']];
  for (const [type, fn] of kinds) {
    for (const s of await figma[fn]()) {
      const body = type === 'PAINT' ? s.paints : type === 'EFFECT' ? s.effects : type === 'GRID' ? s.layoutGrids
        : { fontName: s.fontName, fontSize: s.fontSize, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing };
      styles[s.id] = { name: s.name, type, description: s.description || '', hash: hash(JSON.stringify(round(body)) + JSON.stringify(s.boundVariables || {})) };
    }
  }
  result = { styles };
}
return Object.assign({ schema: 'spartan.figma-snapshot.v1', part: PART }, result);
