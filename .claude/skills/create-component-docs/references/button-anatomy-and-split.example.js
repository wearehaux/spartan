// Restructure the Button page: fix hero button sizes, replace the old anatomy with a full-width annotated anatomy stage (drawn callouts plus native Figma annotations), remove the tokens section, tighten section spacing, and move Examples in context and Ready-made into their own frames beside the main documentation frame. Also tint the helmet outline in the header component.
const VID = {bg:'7:2',surface:'7:3',muted:'7:5',subtle:'291:2',fg:'7:8',fgMuted:'7:9',inverse:'7:10',border:'7:12',borderSubtle:'7:13',borderStrong:'7:14',primary:'7:16'};
const vc = {};
async function V(k){ const id = VID[k]||k; if(!vc[id]) vc[id] = await figma.variables.getVariableByIdAsync('VariableID:'+id); return vc[id]; }
async function paint(k,op){ return [figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:.5,g:.5,b:.5},opacity:op==null?1:op},'color',await V(k))]; }
const TS = {h2:'S:506ca37a9550cd80364f75134a430cc71db0aba2,',body:'S:356d8eaa937d9f5da65e3eb123aed8104d4cdd43,',caption:'S:7b3bc4f27080ba75200755d330400784a4d8acec,',label:'S:fa2ce82a3135120a2f618f333b29cebd3e000a89,',labelCap:'S:3d9866ccf30ab6ab5edf1b3535799bc1ba44f82a,',code:'S:bad9c13bee54b3259fda49b846847c63e68a020b,'};
for (const [family,style] of [['Inter','Regular'],['Inter','Medium'],['Inter','Semi Bold'],['Inter','Bold'],['IBM Plex Mono','Regular']]) await figma.loadFontAsync({family,style});
async function T(parent,str,ts,col,w){ const t=figma.createText(); await t.setTextStyleIdAsync(TS[ts]); t.characters=str; t.fills=await paint(col||'fg'); t.name=str.slice(0,28); parent.appendChild(t); if(w==='fill'){ t.textAutoResize='HEIGHT'; t.layoutSizingHorizontal='FILL'; } else if(w){ t.textAutoResize='HEIGHT'; t.resize(w,t.height);} return t; }
function AL(parent,dir,name,gap,pad){ const f=figma.createAutoLayout(dir,{name,itemSpacing:gap||0}); f.fills=[]; f.clipsContent=false; if(pad!=null){ const p=Array.isArray(pad)?pad:[pad,pad]; f.paddingTop=f.paddingBottom=p[0]; f.paddingLeft=f.paddingRight=p[1]; } if(parent) parent.appendChild(f); return f; }
const ELEV = 'S:49a92ffea179d17550c5c98b4ad8c136fc077bec,';
const out = {};
// brand
const cover = figma.root.children[0]; await figma.setCurrentPageAsync(cover);
const wordmark = (await figma.getNodeByIdAsync('395:2698')).children.find(c=>c.name==='Type=Wordmark');
// header helmet tint + hero card (components)
const tp = await figma.getNodeByIdAsync('1151:16'); await figma.setCurrentPageAsync(tp);
const hc = await figma.getNodeByIdAsync('1151:17'); const hel = hc.findOne(n=>n.name==='Spartan outline'); if (hel){ hel.strokes=await paint('primary',0.55); hel.strokeWeight=1.5; hel.fills=await paint('primary',0.06); out.helmet={x:Math.round(hel.x),y:Math.round(hel.y),vis:hel.visible,idx:hc.children.indexOf(hel)}; }
const heroC = await figma.getNodeByIdAsync('1151:40'); heroC.cornerRadius=20; heroC.strokes=[]; await heroC.setEffectStyleIdAsync(ELEV);

const page = await figma.getNodeByIdAsync('1152:16'); await figma.setCurrentPageAsync(page);
const doc = await figma.getNodeByIdAsync('1152:17'); doc.itemSpacing=32;
const BSET = await figma.getNodeByIdAsync('21:27');
// hero sizes
const hero = await figma.getNodeByIdAsync('1152:32'); let fixed=0;
for (const i of hero.findAllWithCriteria({types:['INSTANCE']})){ const p=i.componentProperties; if (p && p['Label#21:2'] && p.Size && p.Size.value!=='Small'){ i.setProperties({Size:'Small'}); fixed++; } }
out.heroFixed=fixed;
// remove old anatomy + tokens
for (const id of ['1152:229','1152:2449']){ const n = await figma.getNodeByIdAsync(id); if (n) n.remove(); }
// ---- Anatomy
const an = AL(null,'VERTICAL','Anatomy',24,32); doc.insertChild(2,an); an.layoutSizingHorizontal='FILL'; an.fills=await paint('surface'); an.cornerRadius=20; await an.setEffectStyleIdAsync(ELEV);
const ah = AL(an,'VERTICAL','Heading',8); ah.layoutSizingHorizontal='FILL'; await T(ah,'Anatomy','h2','fg'); await T(ah,'A Button combines a label with optional leading and trailing icons. An icon slot takes no space until something is slotted. The layers also carry Figma annotations: turn on annotations in Dev Mode to read them on the instance.','body','fgMuted',640);
const stage = figma.createFrame(); stage.name='Anatomy stage'; an.appendChild(stage); stage.resize(1088,420); stage.layoutSizingHorizontal='FILL'; stage.fills=await paint('muted'); stage.cornerRadius=12; stage.clipsContent=false;
const dotP = await paint('border'); for (let gx=32; gx<1088; gx+=64) for (let gy=34; gy<420; gy+=64){ const d=figma.createEllipse(); d.name='Grid dot'; d.resize(2,2); d.x=gx-1; d.y=gy-1; d.fills=dotP; stage.appendChild(d); }
const btn = BSET.defaultVariant.createInstance(); stage.appendChild(btn); btn.name='Button (shown at 300%)'; btn.setProperties({'Label#21:2':'Add to collection','Show left icon#238:0':true,'Show right icon#238:26':true});
try { btn.rescale(3); out.scaled=true; } catch(e){ out.scaled=String(e); }
btn.x=Math.round((1088-btn.width)/2); btn.y=Math.round((420-btn.height)/2);
const sb = stage.absoluteBoundingBox; const rel = n => { const b=n.absoluteBoundingBox; return {x:b.x-sb.x,y:b.y-sb.y,w:b.width,h:b.height}; };
const L = rel(btn.findOne(n=>n.name==='Left icon')), R = rel(btn.findOne(n=>n.name==='Right icon')), TX = rel(btn.findOne(n=>n.name==='label')), BX = rel(btn);
const ink = await paint('fg');
async function label(num,title,sub){ const g=AL(stage,'HORIZONTAL','Callout / '+title,10); g.counterAxisAlignItems='CENTER'; const b=AL(g,'HORIZONTAL','Badge',0); b.resize(24,24); b.primaryAxisSizingMode='FIXED'; b.counterAxisSizingMode='FIXED'; b.primaryAxisAlignItems='CENTER'; b.counterAxisAlignItems='CENTER'; b.cornerRadius=12; b.fills=ink; await T(b,String(num),'labelCap','inverse'); const c=AL(g,'VERTICAL','Copy',0); await T(c,title,'label','fg'); await T(c,sub,'caption','fgMuted'); return g; }
async function line(x,y,w,h){ const r=figma.createRectangle(); r.name='Leader'; r.resize(Math.max(1,w),Math.max(1,h)); r.x=x; r.y=y; r.fills=ink; stage.appendChild(r); return r; }
async function dot(x,y){ const d=figma.createEllipse(); d.name='Anchor'; d.resize(7,7); d.x=x-3.5; d.y=y-3.5; d.fills=ink; d.strokes=await paint('muted'); d.strokeWeight=2; d.strokeAlign='OUTSIDE'; stage.appendChild(d); }
async function vertical(box,up,num,title,sub){ const cx=Math.round(box.x+box.w/2); const y0 = up ? box.y : box.y+box.h; const y1 = up ? 92 : 420-92; await line(cx, Math.min(y0,y1), 1, Math.abs(y1-y0)); await dot(cx,y0); const g=await label(num,title,sub); g.x=Math.round(cx-12); g.y = up ? y1-g.height-8 : y1+8; }
await vertical(L,true,2,'Start icon','Slot start. Figma: Left icon');
await vertical(TX,false,3,'Label','Default slot. Figma: Label');
await vertical(R,true,4,'End icon','Slot end. Figma: Right icon');
{ const cy=Math.round(BX.y+BX.h/2); const x1=BX.x-96; await line(x1,cy,96,1); await dot(BX.x,cy); const g=await label(1,'Container','Native button. Part: button'); g.x=Math.round(x1-g.width-10); g.y=Math.round(cy-g.height/2); if (g.x<16){ g.x=16; } out.containerLabelX=g.x; }
// native annotations
let ann=0; const setA=(n,t)=>{ try{ n.annotations=[{label:t}]; ann++; }catch(e){ out.annErr=String(e); } };
setA(btn,'Container: the native button. Code part: button. Radius comes from 07 Style, height from 06 Density.');
setA(btn.findOne(n=>n.name==='Left icon'),'Start icon: code slot "start". Toggle with Show left icon, swap with Left icon.');
setA(btn.findOne(n=>n.name==='label'),'Label: the default slot. Set with the Label property.');
setA(btn.findOne(n=>n.name==='Right icon'),'End icon: code slot "end". Toggle with Show right icon, swap with Right icon.');
out.annotations=ann;
// ---- split examples and ready-made into their own frames
async function shell(name,w,x,crumb){ const f=AL(page,'VERTICAL',name,40,64); f.resize(w,100); f.primaryAxisSizingMode='AUTO'; f.fills=await paint('bg'); f.cornerRadius=24; f.x=x; f.y=0; const top=AL(f,'HORIZONTAL','Top bar',0); top.layoutSizingHorizontal='FILL'; top.primaryAxisAlignItems='SPACE_BETWEEN'; top.counterAxisAlignItems='CENTER'; const lg=wordmark.createInstance(); top.appendChild(lg); try{ lg.rescale(0.5);}catch(e){} const chip=AL(top,'HORIZONTAL','Breadcrumb chip',0,[5,10]); chip.cornerRadius=999; chip.fills=await paint('surface'); await T(chip,crumb,'caption','fgMuted'); return f; }
const ex = await figma.getNodeByIdAsync('1154:822'), rm = await figma.getNodeByIdAsync('1154:1455');
const exF = await shell('Button / Examples in context',1280,1280+96,'Button / Examples in context'); exF.appendChild(ex); ex.layoutSizingHorizontal='FILL';
const rmF = await shell('Button / Ready-made',720,1280+96+1280+96,'Button / Ready-made'); rmF.appendChild(rm); rm.layoutSizingHorizontal='FILL';
for (const t of rm.findAll(n=>n.type==='TEXT' && n.parent.name==='Heading')){ t.textAutoResize='HEIGHT'; t.layoutSizingHorizontal='FILL'; }
for (const c of rm.findAll(n=>n.name.startsWith('Ready-made / '))){ c.resize(288,c.height); c.strokes=[]; c.fills=await paint('surface'); c.cornerRadius=16; await c.setEffectStyleIdAsync(ELEV); }
out.frames={doc:doc.id,docH:Math.round(doc.height),anatomy:an.id,stage:stage.id,exF:exF.id,exH:Math.round(exF.height),rmF:rmF.id,rmH:Math.round(rmF.height)};
out.btn={w:Math.round(btn.width),h:Math.round(btn.height)};
return out;