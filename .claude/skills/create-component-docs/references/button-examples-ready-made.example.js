// Finish the Button page: give the guideline example area a muted card, add the "Examples in context" block (light and dark twins), the "Ready-made" block and the footer
const VID = {bg:'7:2',surface:'7:3',muted:'7:5',subtle:'291:2',fg:'7:8',fgMuted:'7:9',border:'7:12',borderSubtle:'7:13'};
const vc = {};
async function V(k){ const id = VID[k]||k; if(!vc[id]) vc[id] = await figma.variables.getVariableByIdAsync('VariableID:'+id); return vc[id]; }
async function paint(k){ return [figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:.5,g:.5,b:.5}},'color',await V(k))]; }
const TS = {h2:'S:506ca37a9550cd80364f75134a430cc71db0aba2,',h3:'S:df70bd1aa5385ae74763dbe7fc852065fc6f134b,',bodyL:'S:8f529004439aa188712274875b5668dcec494de5,',body:'S:356d8eaa937d9f5da65e3eb123aed8104d4cdd43,',caption:'S:7b3bc4f27080ba75200755d330400784a4d8acec,',label:'S:fa2ce82a3135120a2f618f333b29cebd3e000a89,',labelCap:'S:3d9866ccf30ab6ab5edf1b3535799bc1ba44f82a,'};
for (const [family,style] of [['Inter','Regular'],['Inter','Medium'],['Inter','Semi Bold'],['Inter','Bold'],['IBM Plex Mono','Regular']]) await figma.loadFontAsync({family,style});
async function T(parent,str,ts,col,w){ const t=figma.createText(); await t.setTextStyleIdAsync(TS[ts]); t.characters=str; t.fills=await paint(col||'fg'); t.name=str.slice(0,28); parent.appendChild(t); if(w==='fill'){ t.textAutoResize='HEIGHT'; t.layoutSizingHorizontal='FILL'; } else if(w){ t.textAutoResize='HEIGHT'; t.resize(w,t.height);} return t; }
function AL(parent,dir,name,gap,pad){ const f=figma.createAutoLayout(dir,{name,itemSpacing:gap||0}); f.fills=[]; f.clipsContent=false; if(pad!=null){ const p=Array.isArray(pad)?pad:[pad,pad]; f.paddingTop=f.paddingBottom=p[0]; f.paddingLeft=f.paddingRight=p[1]; } if(parent) parent.appendChild(f); return f; }
async function stroke(n,k,w){ n.strokes=await paint(k); n.strokeWeight=w||1; n.strokeAlign='INSIDE'; }
async function SK(parent,w,h){ const r=figma.createRectangle(); r.name='Skeleton'; r.resize(w,h||10); r.cornerRadius=Math.min(6,(h||10)/2); r.fills=await paint('subtle'); parent.appendChild(r); return r; }
function setP(inst,obj){ const m={}; for (const k in inst.componentProperties){ const b=k.split('#')[0]; if (b in obj) m[k]=obj[b]; } inst.setProperties(m); }
const slot = (inst,name) => inst.findAllWithCriteria({types:['SLOT']}).find(n=>n.name===name);
const BSET = await figma.getNodeByIdAsync('21:27');
function B(parent,label,o={}){ const i=BSET.defaultVariant.createInstance(); parent.appendChild(i); i.setProperties({'Label#21:2':label, Variant:o.v||'Primary', Size:o.s||'Base', State:o.st||'Default','Show left icon#238:0':!!o.l,'Show right icon#238:26':!!o.r}); return i; }
const sem = await figma.variables.getVariableCollectionByIdAsync('VariableCollectionId:4:4');
const page = await figma.getNodeByIdAsync('1152:16'); await figma.setCurrentPageAsync(page);
const doc = await figma.getNodeByIdAsync('1152:17');

// guideline: muted card behind the example area (component level)
const gset = await figma.getNodeByIdAsync('1151:59'); let gfix = 0;
for (const v of gset.children) for (const s of v.findAllWithCriteria({types:['SLOT']})) { s.fills = await paint('muted'); s.cornerRadius = 12; gfix++; }

const exC = await figma.getNodeByIdAsync('1151:42'); const footC = await figma.getNodeByIdAsync('1151:104');
async function block(title, text){ const b = AL(doc,'VERTICAL',title,24); b.layoutSizingHorizontal='FILL'; const h = AL(b,'VERTICAL','Heading',8); h.layoutSizingHorizontal='FILL'; await T(h,title,'h2','fg'); const t = await T(h,text,'body','fgMuted',640); return b; }
async function example(row, title, desc, mode, build){ const e = exC.createInstance(); row.appendChild(e); e.layoutSizingHorizontal='FILL'; setP(e,{Title:title,Description:desc}); const s = slot(e,'Content');
  const scene = AL(s,'VERTICAL','Scene / '+mode,0,24); scene.counterAxisAlignItems='CENTER'; scene.primaryAxisAlignItems='CENTER'; scene.minHeight=220; scene.cornerRadius=12; scene.setExplicitVariableModeForCollection(sem, sem.modes.find(m=>m.name===mode).modeId); scene.fills=await paint('bg'); try{ scene.layoutSizingHorizontal='FILL'; }catch(e){}
  await build(scene); return e; }
async function card(parent,w){ const c = AL(parent,'VERTICAL','Card',16,20); c.resize(w,100); c.primaryAxisSizingMode='AUTO'; c.fills=await paint('surface'); c.cornerRadius=12; await stroke(c,'borderSubtle'); return c; }
const scenes = [
 ['Confirm a destructive action','Secondary cancels, Danger confirms. The safe action comes first.', async s=>{ const c=await card(s,340); await T(c,'Delete project?','h3','fg'); await T(c,'This removes the project and its files. You cannot undo this.','body','fgMuted','fill'); const r=AL(c,'HORIZONTAL','Actions',8); r.layoutSizingHorizontal='FILL'; r.primaryAxisAlignItems='MAX'; B(r,'Cancel',{v:'Secondary'}); B(r,'Delete project',{v:'Danger'}); }],
 ['Form actions','One Primary submits the form. Loading keeps the label width while the request runs.', async s=>{ const c=await card(s,340); for (let i=0;i<2;i++){ const f=AL(c,'VERTICAL','Field',8); f.layoutSizingHorizontal='FILL'; await SK(f,90,8); const inp=AL(f,'HORIZONTAL','Input',0,[13,12]); inp.layoutSizingHorizontal='FILL'; inp.cornerRadius=8; await stroke(inp,'border'); await SK(inp,140,8); } const r=AL(c,'HORIZONTAL','Actions',8); r.layoutSizingHorizontal='FILL'; r.primaryAxisAlignItems='MAX'; B(r,'Cancel',{v:'Ghost'}); B(r,'Save changes',{st:'Loading'}); }],
 ['Table toolbar','Small buttons keep a dense toolbar light. Only the create action is Primary.', async s=>{ const c=await card(s,400); const r=AL(c,'HORIZONTAL','Toolbar',8); r.layoutSizingHorizontal='FILL'; r.counterAxisAlignItems='CENTER'; B(r,'Filter',{v:'Secondary',s:'Small',l:true}); B(r,'Export',{v:'Ghost',s:'Small'}); const sp=AL(r,'HORIZONTAL','Spacer',0); sp.layoutSizingHorizontal='FILL'; sp.resize(sp.width,1); B(r,'Add row',{s:'Small',l:true}); for (const w of [320,280,300]){ const row=AL(c,'HORIZONTAL','Row',12); await SK(row,10,10); await SK(row,w,10); } }],
 ['Empty collection','Dashed invites the first item. It reads as a place to add, not a command.', async s=>{ const c=await card(s,340); c.counterAxisAlignItems='CENTER'; await T(c,'No members yet','h3','fg'); const t=await T(c,'Invite people to work on this project with you.','body','fgMuted','fill'); t.textAlignHorizontal='CENTER'; B(c,'Add member',{v:'Dashed',l:true}); }]
];
const ex = await block('Examples in context','Real compositions built from Button instances, shown in Light and Dark. Copy a scene, then swap labels and icons on the instances.');
for (const [title,desc,build] of scenes){ const row = AL(ex,'HORIZONTAL','Example pair',24); row.layoutSizingHorizontal='FILL'; await example(row,title,desc,'Light',build); await example(row,title+' · Dark','The same scene with 03 Semantic Color set to Dark.','Dark',build); }

const rm = await block('Ready-made','Common button groups, ready to copy into a design. Each one is a plain Auto Layout frame of Button instances.');
const groups = [
 ['Dialog actions', r=>{B(r,'Cancel',{v:'Secondary'});B(r,'Confirm');}],
 ['Destructive pair', r=>{B(r,'Keep',{v:'Secondary'});B(r,'Delete',{v:'Danger'});}],
 ['Soft destructive', r=>{B(r,'Cancel',{v:'Ghost'});B(r,'Remove access',{v:'Danger Subtle'});}],
 ['Wizard steps', r=>{B(r,'Back',{v:'Secondary',l:true});B(r,'Continue',{r:true});}],
 ['Toolbar, small', r=>{B(r,'Filter',{v:'Secondary',s:'Small',l:true});B(r,'Sort',{v:'Secondary',s:'Small'});B(r,'New',{s:'Small',l:true});}],
 ['Proceed with care', r=>{B(r,'Review',{v:'Secondary'});B(r,'Override limit',{v:'Warning'});}],
 ['Add to a list', r=>{B(r,'Add item',{v:'Dashed',l:true});}],
 ['Saving', r=>{B(r,'Cancel',{v:'Ghost',st:'Disabled'});B(r,'Save',{st:'Loading'});}]
];
const grid = AL(rm,'HORIZONTAL','Ready-made grid',16); grid.layoutSizingHorizontal='FILL'; grid.layoutWrap='WRAP'; grid.counterAxisSpacing=16;
for (const [name,build] of groups){ const cell = AL(grid,'VERTICAL','Ready-made / '+name,16,20); cell.resize(276,100); cell.primaryAxisSizingMode='AUTO'; cell.minHeight=132; cell.primaryAxisAlignItems='SPACE_BETWEEN'; cell.fills=await paint('muted'); cell.cornerRadius=12; await T(cell,name,'labelCap','fgMuted'); const r = AL(cell,'HORIZONTAL',name,8); r.counterAxisAlignItems='CENTER'; build(r); }

const f = footC.createInstance(); doc.appendChild(f); f.layoutSizingHorizontal='FILL'; setP(f,{Breadcrumb:'Components / Actions / Button'});
return {gfix, ex:ex.id, rm:rm.id, footer:f.id, h:Math.round(doc.height)};