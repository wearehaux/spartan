// Create the page "Docs / Button" and build the first part of the Button documentation from template instances: header, in-context hero scene, and the sections anatomy, sizes and density, properties, states, variants, modes, usage, tokens and accessibility, using real Button instances
const VID = {bg:'7:2',surface:'7:3',muted:'7:5',subtle:'291:2',fg:'7:8',fgMuted:'7:9',border:'7:12',borderSubtle:'7:13',borderStrong:'7:14',primary:'7:16'};
const vc = {};
async function V(k){ const id = VID[k]||k; if(!vc[id]) vc[id] = await figma.variables.getVariableByIdAsync('VariableID:'+id); return vc[id]; }
async function paint(k){ return [figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:.5,g:.5,b:.5}},'color',await V(k))]; }
const TS = {display:'S:35c5c77e2fe04aa367cb9235fe94aa0c62470fea,',h2:'S:506ca37a9550cd80364f75134a430cc71db0aba2,',h3:'S:df70bd1aa5385ae74763dbe7fc852065fc6f134b,',bodyL:'S:8f529004439aa188712274875b5668dcec494de5,',body:'S:356d8eaa937d9f5da65e3eb123aed8104d4cdd43,',caption:'S:7b3bc4f27080ba75200755d330400784a4d8acec,',label:'S:fa2ce82a3135120a2f618f333b29cebd3e000a89,',labelCap:'S:3d9866ccf30ab6ab5edf1b3535799bc1ba44f82a,',code:'S:bad9c13bee54b3259fda49b846847c63e68a020b,'};
for (const [family,style] of [['Inter','Regular'],['Inter','Medium'],['Inter','Semi Bold'],['Inter','Bold'],['IBM Plex Mono','Regular']]) await figma.loadFontAsync({family,style});
async function T(parent,str,ts,col,w){ const t=figma.createText(); await t.setTextStyleIdAsync(TS[ts]); t.characters=str; t.fills=await paint(col||'fg'); t.name=str.slice(0,28); parent.appendChild(t); if(w==='fill'){ t.textAutoResize='HEIGHT'; t.layoutSizingHorizontal='FILL'; } else if(w){ t.textAutoResize='HEIGHT'; t.resize(w,t.height);} return t; }
function AL(parent,dir,name,gap,pad){ const f=figma.createAutoLayout(dir,{name,itemSpacing:gap||0}); f.fills=[]; f.clipsContent=false; if(pad!=null){ const p=Array.isArray(pad)?pad:[pad,pad]; f.paddingTop=f.paddingBottom=p[0]; f.paddingLeft=f.paddingRight=p[1]; } if(parent) parent.appendChild(f); return f; }
async function stroke(n,k,w){ n.strokes=await paint(k); n.strokeWeight=w||1; n.strokeAlign='INSIDE'; }
async function SK(parent,w,h){ const r=figma.createRectangle(); r.name='Skeleton'; r.resize(w,h||10); r.cornerRadius=Math.min(6,(h||10)/2); r.fills=await paint('subtle'); parent.appendChild(r); return r; }
const C = {header:'1151:17',preview:'1151:31',section:'1151:35',hero:'1151:40',example:'1151:42',guideline:'1151:59',footer:'1151:104'};
const comp = {}; for (const k in C) comp[k] = await figma.getNodeByIdAsync(C[k]);
function setP(inst,obj){ const m={}; for (const k in inst.componentProperties){ const b=k.split('#')[0]; if (b in obj) m[k]=obj[b]; } inst.setProperties(m); }
function I(parent,key,props,variant){ const c = comp[key]; const main = c.type==='COMPONENT_SET' ? (variant ? c.children.find(v=>v.name===variant) : c.defaultVariant) : c; const i = main.createInstance(); parent.appendChild(i); if(props) setP(i,props); return i; }
const slot = (inst,name) => inst.findAllWithCriteria({types:['SLOT']}).find(n=>n.name===name);
const BSET = await figma.getNodeByIdAsync('21:27');
function B(parent,label,o={}){ const i=BSET.defaultVariant.createInstance(); parent.appendChild(i); i.setProperties({'Label#21:2':label, Variant:o.v||'Primary', Size:o.s||'Base', State:o.st||'Default','Show left icon#238:0':!!o.l,'Show right icon#238:26':!!o.r}); return i; }
const cols = {}; for (const c of await figma.variables.getLocalVariableCollectionsAsync()) cols[c.name]=c;
const setMode = (node,colName,modeName) => node.setExplicitVariableModeForCollection(cols[colName], cols[colName].modes.find(m=>m.name===modeName).modeId);

const old = figma.root.children.filter(p=>p.name==='Docs / Button'); for (const p of old) p.remove();
const page = figma.createPage(); page.name='Docs / Button'; figma.root.insertChild(3,page); await figma.setCurrentPageAsync(page);
const doc = AL(page,'VERTICAL','Button / Documentation',72,64); doc.resize(1280,100); doc.primaryAxisSizingMode='AUTO'; doc.fills=await paint('bg'); doc.cornerRadius=24; doc.x=0; doc.y=0;
I(doc,'header',{Breadcrumb:'Components / Actions / Button',Title:'Button',Description:'An action button with seven variants, two sizes, four styles and form support.'});

// Hero scene
const hero = I(doc,'hero'); const sc = slot(hero,'Scene'); sc.primaryAxisAlignItems='MIN'; sc.paddingTop=56;
const win = AL(sc,'VERTICAL','App window',0); win.resize(912,100); win.primaryAxisSizingMode='AUTO'; win.fills=await paint('surface'); win.cornerRadius=16; await stroke(win,'borderSubtle'); await win.setEffectStyleIdAsync('S:49a92ffea179d17550c5c98b4ad8c136fc077bec,');
const bar = AL(win,'HORIZONTAL','Top bar',0,[14,20]); bar.layoutSizingHorizontal='FILL'; bar.primaryAxisAlignItems='SPACE_BETWEEN'; bar.counterAxisAlignItems='CENTER'; bar.strokes=await paint('borderSubtle'); bar.strokeTopWeight=0;bar.strokeLeftWeight=0;bar.strokeRightWeight=0;bar.strokeBottomWeight=1;
await SK(bar,140,12); const barAct = AL(bar,'HORIZONTAL','Actions',8); B(barAct,'Share',{v:'Ghost',s:'Small'}); B(barAct,'New project',{s:'Small',l:true});
const body = AL(win,'HORIZONTAL','Body',0); body.layoutSizingHorizontal='FILL';
const side = AL(body,'VERTICAL','Sidebar',16,[24,20]); side.resize(200,100); side.primaryAxisSizingMode='AUTO'; for (const w of [120,90,140,100,72,128,96]) await SK(side,w,10);
const main = AL(body,'VERTICAL','Main',20,28); main.layoutSizingHorizontal='FILL'; main.strokes=await paint('borderSubtle'); main.strokeTopWeight=0;main.strokeBottomWeight=0;main.strokeRightWeight=0;main.strokeLeftWeight=1;
const mh = AL(main,'VERTICAL','Page title',8); await T(mh,'Projects','h2','fg'); await SK(mh,260,10);
const cards = AL(main,'HORIZONTAL','Project cards',16); cards.layoutSizingHorizontal='FILL';
for (let i=0;i<3;i++){ const cd=AL(cards,'VERTICAL','Project card',14,16); cd.layoutSizingHorizontal='FILL'; cd.cornerRadius=12; await stroke(cd,'borderSubtle'); await SK(cd,96,12); await SK(cd,140,8); await SK(cd,110,8); B(cd,'Open',{v:'Secondary',s:'Small'}); }
const dz = AL(main,'HORIZONTAL','Danger zone',16,[16,20]); dz.layoutSizingHorizontal='FILL'; dz.primaryAxisAlignItems='SPACE_BETWEEN'; dz.counterAxisAlignItems='CENTER'; dz.cornerRadius=12; await stroke(dz,'borderSubtle');
const dzc = AL(dz,'VERTICAL','Copy',4); await T(dzc,'Delete this workspace','label','fg'); await T(dzc,'This removes every project and cannot be undone.','body','fgMuted'); B(dz,'Delete workspace',{v:'Danger Subtle'});
const more = AL(main,'VERTICAL','More rows',12); for (const w of [420,360,300]) await SK(more,w,10);

// Sections
async function section(title, bodyText){ const s = I(doc,'section',{Title:title,Body:bodyText}); return slot(s,'Preview'); }
async function preview(parent,label){ const p = I(parent,'preview',{Label:label}); p.layoutSizingHorizontal='FILL'; return p; }
async function modeRow(parent,label,colName,modeName,build){ const r = AL(parent,'VERTICAL','Mode / '+label,10,[14,16]); r.layoutSizingHorizontal='FILL'; r.cornerRadius=10; setMode(r,colName,modeName); r.fills=await paint('bg'); await stroke(r,'borderSubtle'); await T(r,label,'labelCap','fgMuted'); const row = AL(r,'HORIZONTAL','Buttons',8); build(row); return r; }
const out = {page:page.id, doc:doc.id};

{ const pv = await section('Anatomy','A Button combines a label with optional leading and trailing icons.\n\n1. Container: the native button. Code part: button.\n2. Start icon: slot start. Figma: Left icon.\n3. Label: the default slot.\n4. End icon: slot end. Figma: Right icon.\n\nAn icon slot takes no space until something is slotted. Swap icons on the instance; do not detach it.');
  const p = await preview(pv,'Anatomy / Button'); const s = slot(p,'Content'); const st = AL(s,'VERTICAL','Anatomy',16); st.counterAxisAlignItems='CENTER'; B(st,'Add to collection',{l:true,r:true}); await T(st,'2 Start icon   ·   3 Label   ·   4 End icon   ·   1 Container','caption','fgMuted'); }
{ const pv = await section('Sizes and density','Base is the default. Small is the compact control for dense toolbars and table rows. Every variant comes in both sizes.\n\nRelaxed: Base 40 px, Small 32 px.\nCompact: Base 32 px, Small 28 px.\n\nChange density with the 06 Density variable mode. There is no 48 px Large size.');
  for (const d of ['Relaxed','Compact']) { const p = await preview(pv,'Density / '+d); setMode(p,'06 Density',d); const s = slot(p,'Content'); B(s,'Small',{s:'Small'}); B(s,'Base'); B(s,'Small',{s:'Small',v:'Secondary'}); B(s,'Base',{v:'Secondary'}); } }
{ const pv = await section('Properties','Set these on one instance in the properties panel.\n\nVariant: Primary, Secondary, Danger, Ghost, Dashed, Danger Subtle, Warning. Code: variant.\nSize: Small, Base. Code: size sm or base.\nLabel: the action text. Code: default slot.\nShow left icon, Left icon: code slot start.\nShow right icon, Right icon: code slot end.\nState: Default, Hover, Pressed, Focus, Disabled, Loading.\n\nCode only: type, name and value for forms.');
  const p = await preview(pv,'Properties / Button'); const s = slot(p,'Content'); B(s,'Add item',{v:'Secondary'}); B(s,'Add item',{v:'Secondary',l:true}); B(s,'Add item',{v:'Secondary',r:true}); B(s,'Add item',{v:'Secondary',l:true,r:true}); }
{ const pv = await section('States','The six Figma states map to behavior in code, not to properties.\n\nDefault: no state applied.\nHover: :hover, on devices that support hover.\nPressed: :active.\nFocus: :focus-visible, a 2 px ring drawn 4 px outside the edge.\nDisabled: disabled, or a disabled fieldset ancestor.\nLoading: loading. The label and layout are kept.');
  for (const v of ['Primary','Secondary']) { const p = await preview(pv,'States / '+v); const s = slot(p,'Content'); for (const st of ['Default','Hover','Pressed','Focus','Disabled','Loading']) B(s,st,{v,st}); } }
{ const pv = await section('Variants','Match the visual emphasis to the action.\n\nPrimary: the main action in a group.\nSecondary: a supporting action beside the primary.\nDanger: a destructive action with strong emphasis.\nDanger Subtle: a destructive action with softer emphasis.\nGhost: a low-emphasis action with minimal framing.\nDashed: an action that adds content to a collection.\nWarning: an action that needs care before it runs.');
  const p = await preview(pv,'Variants / Button'); const s = slot(p,'Content'); for (const v of ['Primary','Secondary','Danger','Danger Subtle','Ghost','Dashed','Warning']) B(s,v,{v}); }
const four = row => { B(row,'Save',{}); B(row,'Cancel',{v:'Secondary'}); B(row,'Delete',{v:'Danger'}); B(row,'Details',{v:'Ghost'}); };
{ const pv = await section('Modes','Button has no shape or theme property. Variable modes do the work.\n\nColor scheme and contrast: 03 Semantic Color, with Light, Dark and a high contrast mode for each.\nStyle: 07 Style. Atlas, Selene, Helios and Ares own the corner radius, the Secondary treatment and the state colors. Helios is the pill and Ares is square.\nHue: 02 Primary sets the brand color of Primary. The focus ring does not change with hue.');
  const p1 = await preview(pv,'Color scheme and contrast'); const s1 = slot(p1,'Content'); const st1 = AL(s1,'VERTICAL','Modes',8); st1.layoutSizingHorizontal='FILL';
  for (const m of ['Light','Dark','Light High Contrast','Dark High Contrast']) await modeRow(st1,m,'03 Semantic Color',m,four);
  const p2 = await preview(pv,'Style'); const s2 = slot(p2,'Content'); const st2 = AL(s2,'VERTICAL','Modes',8); st2.layoutSizingHorizontal='FILL';
  for (const m of ['Atlas','Selene','Helios','Ares']) await modeRow(st2,m,'07 Style',m,four);
  const p3 = await preview(pv,'Hue'); const s3 = slot(p3,'Content'); const st3 = AL(s3,'VERTICAL','Modes',8); st3.layoutSizingHorizontal='FILL';
  for (const m of ['Blue','Purple','Orange','Sky']) await modeRow(st3,m,'02 Primary',m,row=>{ B(row,'Primary',{}); B(row,'Focus',{st:'Focus'}); B(row,'Secondary',{v:'Secondary'}); }); }
{ const pv = await section('Usage','Use a clear verb and a deliberate hierarchy.\n\n• Keep one primary action in each group.\n• Use specific labels such as Save changes.\n• Keep size and density the same inside a group.\n• Keep Danger for destructive actions.');
  const pairs = [[['Do','One primary action per group.',r=>{B(r,'Cancel',{v:'Secondary',s:'Small'});B(r,'Save changes',{s:'Small'});}],["Don't",'Do not place two primary buttons side by side.',r=>{B(r,'Save',{s:'Small'});B(r,'Publish',{s:'Small'});}]],[['Do','Use Danger for an action that destroys data.',r=>{B(r,'Delete project',{v:'Danger',s:'Small'});}],["Don't",'Do not hide a destructive action behind Ghost.',r=>{B(r,'Delete project',{v:'Ghost',s:'Small'});}]]];
  for (const pr of pairs) { const row = AL(pv,'HORIZONTAL','Do and don\'t',24); for (const [type,text,build] of pr) { const g = I(row,'guideline',{Text:text},'Type='+type); build(slot(g,'Content')); } } }
{ const all = await figma.variables.getLocalVariablesAsync(); const names = all.filter(v=>/(^|\/)button(\/|$)/i.test(v.name)).map(v=>({n:v.name,c:Object.values(cols).find(c=>c.id===v.variableCollectionId).name}));
  out.buttonTokenCount = names.length;
  const pv = await section('Tokens','Button reads tokens from three collections. Nothing is hard coded.\n\n05 Component: anatomy such as padding and gaps.\n06 Density: height, type size, line height and icon size for Relaxed and Compact.\n07 Style: corner radius, the Secondary treatment and state recipes.\n\nColors resolve through 03 Semantic Color, so scheme and contrast apply without extra work.');
  const p = await preview(pv,'Tokens / Button'); const s = slot(p,'Content'); const list = AL(s,'VERTICAL','Token list',6); list.layoutSizingHorizontal='FILL';
  for (const t of names.slice(0,16)) { const r = AL(list,'HORIZONTAL','Token',8); r.layoutSizingHorizontal='FILL'; r.primaryAxisAlignItems='SPACE_BETWEEN'; r.counterAxisAlignItems='CENTER'; const chip = AL(r,'HORIZONTAL','Name chip',0,[3,8]); chip.cornerRadius=6; chip.fills=await paint('surface'); await stroke(chip,'border'); await T(chip,t.n,'code','fg'); await T(r,t.c,'caption','fgMuted'); }
  if (names.length>16) await T(list,'and '+(names.length-16)+' more in the variables panel','caption','fgMuted'); }
{ const pv = await section('Accessibility','• The shadow root holds a native button. Tab focuses it; Enter or Space activates it.\n• The focus ring shows on keyboard focus (:focus-visible), 2 px wide and 4 px outside the edge.\n• A disabled button leaves the tab order and does not fire click.\n• A loading button sets aria-busy and aria-disabled, stays focusable and ignores activation.\n• The accessible name is the label. Mark slotted icons aria-hidden.\n• High contrast applies through the semantic tokens. Contrast ratios are not measured yet.');
  const p = await preview(pv,'Keyboard and assistive states'); const s = slot(p,'Content'); B(s,'Focus',{st:'Focus'}); B(s,'Loading',{st:'Loading'}); B(s,'Disabled',{st:'Disabled'}); }
out.h = Math.round(doc.height);
return out;