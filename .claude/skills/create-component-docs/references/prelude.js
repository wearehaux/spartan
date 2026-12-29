// Shared prelude for every use_figma call that builds a Spartan documentation page.
// Paste it at the top of the script. Nothing persists between calls, so paste it every time.
// File: PhcMPmdpkpgxH3N83SvpBY. All ids below are verified in that file.

const VID = {bg:'7:2',surface:'7:3',muted:'7:5',subtle:'291:2',fg:'7:8',fgMuted:'7:9',inverse:'7:10',border:'7:12',borderSubtle:'7:13',borderStrong:'7:14',primary:'7:16'};
const vc = {};
async function V(k){ const id = VID[k]||k; if(!vc[id]) vc[id] = await figma.variables.getVariableByIdAsync('VariableID:'+id); return vc[id]; }
async function paint(k,op){ return [figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:.5,g:.5,b:.5},opacity:op==null?1:op},'color',await V(k))]; }
const TS = {display:'S:35c5c77e2fe04aa367cb9235fe94aa0c62470fea,',h2:'S:506ca37a9550cd80364f75134a430cc71db0aba2,',h3:'S:df70bd1aa5385ae74763dbe7fc852065fc6f134b,',bodyL:'S:8f529004439aa188712274875b5668dcec494de5,',body:'S:356d8eaa937d9f5da65e3eb123aed8104d4cdd43,',caption:'S:7b3bc4f27080ba75200755d330400784a4d8acec,',label:'S:fa2ce82a3135120a2f618f333b29cebd3e000a89,',labelCap:'S:3d9866ccf30ab6ab5edf1b3535799bc1ba44f82a,',code:'S:bad9c13bee54b3259fda49b846847c63e68a020b,'};
for (const [family,style] of [['Inter','Regular'],['Inter','Medium'],['Inter','Semi Bold'],['Inter','Bold'],['IBM Plex Mono','Regular']]) await figma.loadFontAsync({family,style});
const ELEV = 'S:49a92ffea179d17550c5c98b4ad8c136fc077bec,'; // Elevation/Surface

// Text. w: undefined = hug, 'fill' = fill parent and wrap, number = fixed width and wrap.
async function T(parent,str,ts,col,w){ const t=figma.createText(); await t.setTextStyleIdAsync(TS[ts]); t.characters=str; t.fills=await paint(col||'fg'); t.name=str.slice(0,28); parent.appendChild(t); if(w==='fill'){ t.textAutoResize='HEIGHT'; t.layoutSizingHorizontal='FILL'; } else if(w){ t.textAutoResize='HEIGHT'; t.resize(w,t.height);} return t; }
// Auto Layout frame, no fill, clip off (FIG-003). pad: number or [vertical, horizontal].
function AL(parent,dir,name,gap,pad){ const f=figma.createAutoLayout(dir,{name,itemSpacing:gap||0}); f.fills=[]; f.clipsContent=false; if(pad!=null){ const p=Array.isArray(pad)?pad:[pad,pad]; f.paddingTop=f.paddingBottom=p[0]; f.paddingLeft=f.paddingRight=p[1]; } if(parent) parent.appendChild(f); return f; }
async function stroke(n,k,w){ n.strokes=await paint(k); n.strokeWeight=w||1; n.strokeAlign='INSIDE'; }
// Skeleton bar. Use 'border' on muted or dark surfaces: 'subtle' is invisible there.
async function SK(parent,w,h,k){ const r=figma.createRectangle(); r.name='Skeleton'; r.resize(w,h||10); r.cornerRadius=Math.min(6,(h||10)/2); r.fills=await paint(k||'border'); parent.appendChild(r); return r; }
// Raised card: surface fill, Elevation/Surface, no stroke.
async function card(parent,name,w,pad,radius){ const c=AL(parent,'VERTICAL',name,16,pad==null?20:pad); if(w){ c.resize(w,100); c.primaryAxisSizingMode='AUTO'; } c.fills=await paint('surface'); c.cornerRadius=radius||16; await c.setEffectStyleIdAsync(ELEV); return c; }

// Template components on the page "Docs / Template parts" (never edit them from a component page build).
const C = {header:'1151:17',preview:'1151:31',section:'1151:35',hero:'1151:40',example:'1151:42',guideline:'1151:59',footer:'1151:104'};
const comp = {}; for (const k in C) comp[k] = await figma.getNodeByIdAsync(C[k]);
// Set component properties by their display name (the '#id' suffix is matched for you).
function setP(inst,obj){ const m={}; for (const k in inst.componentProperties){ const b=k.split('#')[0]; if (b in obj) m[k]=obj[b]; } inst.setProperties(m); }
// Instance of a template part. variant only for sets, for example 'Type=Do' or "Type=Don't" on guideline.
function I(parent,key,props,variant){ const c = comp[key]; const main = c.type==='COMPONENT_SET' ? (variant ? c.children.find(v=>v.name===variant) : c.defaultVariant) : c; const i = main.createInstance(); parent.appendChild(i); if(props) setP(i,props); return i; }
// Native slot inside an instance. Slots: hero 'Scene', section 'Preview', preview 'Content', example 'Content', guideline 'Content'.
const slot = (inst,name) => inst.findAllWithCriteria({types:['SLOT']}).find(n=>n.name===name);

// Instance of any library component or set by node id. props by display name.
async function X(parent,id,props,variantName){ const c = await figma.getNodeByIdAsync(id); const main = c.type==='COMPONENT_SET' ? (variantName ? c.children.find(v=>v.name===variantName) : c.defaultVariant) : c; const i = main.createInstance(); parent.appendChild(i); if(props) setP(i,props); return i; }
// Button (set 21:27), used for supporting actions in scenes.
const BSET = await figma.getNodeByIdAsync('21:27');
function B(parent,label,o={}){ const i=BSET.defaultVariant.createInstance(); parent.appendChild(i); i.setProperties({'Label#21:2':label, Variant:o.v||'Primary', Size:o.s||'Small', State:o.st||'Default','Show left icon#238:0':!!o.l,'Show right icon#238:26':!!o.r}); return i; }

// Variable modes. Collections: '03 Semantic Color' (Light, Dark, Light High Contrast, Dark High Contrast),
// '06 Density' (Relaxed, Compact), '07 Style' (Atlas, Selene, Helios, Ares), '02 Primary' (Blue, Purple, Orange, Sky).
const cols = {}; for (const c of await figma.variables.getLocalVariableCollectionsAsync()) cols[c.name]=c;
const setMode = (node,colName,modeName) => node.setExplicitVariableModeForCollection(cols[colName], cols[colName].modes.find(m=>m.name===modeName).modeId);

// Top-level frame of a component page: page background, logo top bar, breadcrumb chip.
async function shell(page,name,w,x,crumb){ const f=AL(page,'VERTICAL',name,40,64); f.resize(w,100); f.primaryAxisSizingMode='AUTO'; f.fills=await paint('bg'); f.cornerRadius=24; f.x=x; f.y=0;
  const top=AL(f,'HORIZONTAL','Top bar',0); top.layoutSizingHorizontal='FILL'; top.primaryAxisAlignItems='SPACE_BETWEEN'; top.counterAxisAlignItems='CENTER';
  const wm=(await figma.getNodeByIdAsync('395:2698')).children.find(c=>c.name==='Type=Wordmark'); const lg=wm.createInstance(); top.appendChild(lg); lg.visible=true; try{ lg.rescale(0.5);}catch(e){}
  const chip=AL(top,'HORIZONTAL','Breadcrumb chip',0,[5,10]); chip.cornerRadius=999; chip.fills=await paint('surface'); await T(chip,crumb,'caption','fgMuted'); return f; }

// LAST CALL OF EVERY BUILD. Bound paints sometimes keep the grey fallback and render grey.
// This rewrites each bound paint with its resolved color. skipSetIds: component set ids whose instances must not be touched.
// force = true rewrites every bound paint even when the stored color already matches; use it on a component set you just rebound.
async function fixPaints(root, skipSetIds, force){ const skip = new Set(skipSetIds||[]); const cache = {}; const getV = async id => cache[id] || (cache[id] = await figma.variables.getVariableByIdAsync(id));
  const inLib = x => { try { let p=x; while(p && p.type!=='PAGE'){ if(p.type==='INSTANCE' && p.mainComponent){ const o=p.mainComponent.parent; const pg=(()=>{ let q=p.mainComponent; while(q && q.type!=='PAGE') q=q.parent; return q; })(); if (pg && !pg.name.startsWith('Docs /')) return true; if (o && skip.has(o.id)) return true; } p=p.parent; } return false; } catch(e){ return true; } };
  async function refresh(node, prop){ const ps = node[prop]; if (!Array.isArray(ps) || !ps.length) return 0; let changed=0; const np=[];
    for (const p of ps){ const b = p.type==='SOLID' && p.boundVariables && p.boundVariables.color; if (!b){ np.push(p); continue; }
      const v = await getV(b.id); let val; try { val = v.resolveForConsumer(node).value; } catch(e){ np.push(p); continue; }
      const c = p.color; if (!force && Math.abs(c.r-val.r)<0.002 && Math.abs(c.g-val.g)<0.002 && Math.abs(c.b-val.b)<0.002){ np.push(p); continue; }
      const q = figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:val.r,g:val.g,b:val.b}},'color',v); np.push({...q,opacity:p.opacity,visible:p.visible}); changed++; }
    if (changed){ try { node[prop]=np; } catch(e){ return 0; } } return changed; }
  let n=0; for (const x of root.findAll(y=>{ try { return 'fills' in y && !inLib(y); } catch(e){ return false; } })){ try { n += await refresh(x,'fills'); if ('strokes' in x) n += await refresh(x,'strokes'); } catch(e){} } return n; }
