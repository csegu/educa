const fs=require('fs'),vm=require('vm');
const ctx={console,window:{},document:{}};vm.createContext(ctx);
for(const f of ['data/spain.js','data/relief.js','data/rivers.js','js/themes.js','js/storage.js','js/medals.js','js/game.js']) vm.runInContext(fs.readFileSync(f,'utf8')+(f.endsWith('game.js')?';this.Game=Game;':''),ctx,{filename:f});
const run=s=>vm.runInContext(s,ctx);
const ok=(c,m)=>{console.log((c?'OK  ':'FAIL')+' '+m);if(!c)process.exitCode=1};
ok(run('ELEMENTS.length')===62,'62 elementos');
ok(run('new Set(ELEMENTS.map(e=>e.id)).size')===62,'ids únicos');
ok(run('ELEMENTS.filter(e=>e.levels.length==2).length')===7,'7 uniprovinciales');
ok(run('ELEMENTS.filter(e=>e.levels.includes("ccaa")).length')===19,'19 ccaa');
ok(run('ELEMENTS.filter(e=>e.levels.includes("provincia")).length')===50,'50 provincias');
// svg ids
const html=fs.readFileSync('index.html','utf8');
const miss=JSON.parse(run('JSON.stringify(ELEMENTS.map(e=>e.svgId))')).filter(i=>!html.includes('id="'+i+'"'));
ok(miss.length===0,'svgIds en index.html '+miss);
const ids=[...html.matchAll(/<(?:path|g) id="((?:ccaa|prov)-[^"]+)"/g)].map(m=>m[1]);
ok(ids.length===62,'zonas en SVG: '+ids.length);
// partidas
for(const kind of ['where','name'])for(const level of ['ccaa','provincia','mixed'])for(const mode of ['quick','complete']){
  let g=run(`Game.start({kind:"${kind}",level:"${level}",mode:"${mode}"})`);ctx.g=g;
  const seen=[];let n=0,missFirst=0,id;
  while((id=run('Game.next(g)'))!==null){
    if(g.phase==='main')seen.push(id);
    if(kind==='name'){const o=run(`Game.options(g,"${id}")`);
      const names=o.map(x=>run(`displayName(getElement("${x}"))`));
      if(o.length!==4||new Set(names).size!==4||o.filter(x=>x===id).length!==1){ok(false,'opciones '+id);}
      const lv=o.map(x=>run(`getElement("${x}").levels.join()`));
    }
    const wrong=(n%3===0)&&g.phase==='main';
    run(`Game.answer(g,${wrong?'"x"':'"'+id+'"'})`);n++;
  }
  const expTotal=mode==='quick'?10:{ccaa:19,provincia:50,mixed:62}[level];
  const lvOk=seen.every(i=>{const l=run(`getElement("${i}").levels.join()`);return level==='mixed'||l.includes(level)});
  ok(seen.length===expTotal&&new Set(seen).size===seen.length&&lvOk&&g.retry.length===0&&g.phase==='done',`${kind}/${level}/${mode}: ${seen.length} principales, ${n} totales, score ${g.score}, racha ${g.bestStreak}`);
}
// puntos
let g=run('Game.start({kind:"where",level:"ccaa",mode:"complete"})');ctx.g=g;
const pts=[];for(let i=0;i<8;i++){run('Game.next(g)');pts.push(run('Game.answer(g,g.currentId)').points)}
ok(pts.join()==='10,12,14,16,18,20,20,20','puntos con racha '+pts);
run('Game.next(g)');const r=run('Game.answer(g,"x")');ok(r.points===0&&g.streak===0,'fallo 0 puntos, racha a 0');
// medallas
const P=(s,c)=>({elements:{},stats:{}});
function prog(seen,corr){const e={};vm.runInContext('ELEMENTS',ctx).filter(x=>x.id==='ccaa-aragon'||x.parentId==='ccaa-aragon').forEach(x=>e[x.id]={seen,correct:corr});return {elements:e}}
ctx.p1=prog(3,3);ctx.p2=prog(10,8);ctx.p3=prog(10,6);ctx.p4=prog(10,5);ctx.p5=prog(2,2);
for(const [p,exp] of [['p1','oro'],['p2','plata'],['p3','bronce'],['p4',null],['p5',null]]){
  const m=run(`computeMedal("ccaa-aragon",${p})`);ok(m.medal===exp,`medalla ${p}: ${m.medal}`)}

// relieve: datos y temas
ok(run('RELIEF.length')===22,'22 elementos de relieve');
ok(run('new Set(RELIEF.map(e=>e.id)).size')===22,'ids de relieve únicos');
ok(run('RELIEF.filter(e=>e.kind==="pico").length')===7,'7 picos');
ok(run('THEMES.relieve.elements===RELIEF&&THEMES.politico.elements===ELEMENTS'),'THEMES apunta a los datos');
ok(run('RELIEF.every(e=>!ELEMENTS.some(x=>x.id===e.id))'),'ids de relieve sin colisión con ELEMENTS');
// relieve: 12 combinaciones, con y sin picos
for(const peaks of [false,true])for(const kind of ['where','name'])for(const level of ['relieve'])for(const mode of ['quick','complete']){
  const g=run(`Game.start({theme:"relieve",includePeaks:${peaks},kind:"${kind}",level:"${level}",mode:"${mode}"})`);ctx.g=g;
  const seen=[];let n=0,id,optOk=true;
  while((id=run('Game.next(g)'))!==null){
    if(g.phase==='main')seen.push(id);
    if(kind==='name'){const o=run(`Game.options(g,"${id}")`);
      const names=o.map(x=>run(`displayName(Game.element("relieve","${x}"))`));
      if(o.length!==4||new Set(names).size!==4||o.filter(x=>x===id).length!==1||(!peaks&&o.some(x=>x.startsWith('pico-'))))optOk=false;
      if(run(`Game.element("relieve","${id}").kind`)==='sistema'&&!o.slice().every(x=>run(`Game.element("relieve","${x}")`)))optOk=false;}
    run(`Game.answer(g,${n%3===0&&g.phase==='main'?'"x"':'"'+id+'"'})`);n++;
  }
  const base=15;
  const full=base+(peaks?7:0);
  const exp=mode==='quick'?Math.min(10,full):full;
  const peaksSeen=seen.filter(i=>i.startsWith('pico-')).length;
  const lvOk=seen.every(i=>{const e=run(`Game.element("relieve","${i}")`);return e.kind==='pico'?peaks:e.levels.includes('relieve')});
  ok(seen.length===exp&&new Set(seen).size===seen.length&&lvOk&&optOk&&g.phase==='done'&&(mode==='quick'||peaksSeen===(peaks?7:0)),
    `relieve/${kind}/${level}/${mode}/picos=${peaks}: ${seen.length} principales (esperadas ${exp}), ${n} totales`);
}
for(const [lv,peaks,exp] of [['relieve',false,15],['relieve',true,22]])
  ok(run(`Game.pool("relieve","${lv}",${peaks}).length`)===exp,`cola relieve ${lv} picos=${peaks}: ${exp}`);

// medalla de Relieve
function rprog(seen,corr,peakSeen){const e={};vm.runInContext('RELIEF',ctx).forEach(x=>{
  if(x.kind==='pico'){if(peakSeen!==undefined)e[x.id]={seen:peakSeen,correct:peakSeen}}else e[x.id]={seen,correct:corr}});return {elements:e}}
for(const [s,c,exp] of [[3,3,'oro'],[10,10,'oro'],[10,8,'plata'],[10,6,'bronce'],[10,5,null],[2,2,null]]){
  ctx.rp=rprog(s,c);const m=run('computeReliefMedal(false,rp)');
  ok(m.medal===exp&&m.total===15,`medalla relieve ${s}/${c}: ${m.medal}, total ${m.total}`)}
// un elemento con 2 intentos impide la medalla
ctx.rp=rprog(10,10);ctx.rp.elements['sub-sur']={seen:2,correct:2};
ok(run('computeReliefMedal(false,rp)').medal===null&&run('computeReliefMedal(false,rp)').pending===1,'un elemento con <3 intentos impide la medalla');
// picos sin intentos: no afectan apagados, sí encendidos
ctx.rp=rprog(10,10);
ok(run('computeReliefMedal(false,rp)').medal==='oro','picos apagados: pico sin visitar no afecta');
ok(run('computeReliefMedal(true,rp)').medal===null&&run('computeReliefMedal(true,rp)').total===22,'picos encendidos: pico sin visitar impide la medalla');
ctx.rp=rprog(10,10,3);ok(run('computeReliefMedal(true,rp)').medal==='oro','picos encendidos y visitados: oro');
// picos con fallos solo cuentan si están encendidos
ctx.rp=rprog(10,10);vm.runInContext('RELIEF',ctx).filter(x=>x.kind==='pico').forEach(x=>ctx.rp.elements[x.id]={seen:10,correct:0});
ok(run('computeReliefMedal(false,rp)').medal==='oro'&&run('computeReliefMedal(true,rp)').medal!=='oro','picos fallados solo bajan la medalla si están encendidos');
ok(run('RIVERS.length')===8,'8 ríos');
ok(run('THEMES.rios.elements===RIVERS'),'tema rios enlaza RIVERS');
ok(run('RIVERS.filter(r=>r.vertiente==="atlantica").length')===5&&run('RIVERS.filter(r=>r.vertiente==="mediterranea").length')===3,'5 atlánticos y 3 mediterráneos');
ok(run('RIVERS.every(r=>r.type==="line"&&r.svgId===r.id&&VERTIENTES.some(v=>v.id===r.vertiente))'),'ríos: type line, svgId e vertiente válidos');
// --- Motor con ríos (SPEC 03, paso 2) ---
['where','name'].forEach(kind=>['quick','complete'].forEach(mode=>{
  const g=run(`Game.start({theme:"rios",kind:"${kind}",level:"rio",mode:"${mode}"})`);
  const want=mode==='quick'?5:8;
  ok(g.queue.length===want&&g.total===want,`ríos ${kind}/${mode}: cola de ${want}`);
  ok(new Set(g.queue).size===g.queue.length&&g.queue.every(id=>id.startsWith('rio-')),`ríos ${kind}/${mode}: sin duplicados y ids rio-`);
  if(kind==='name'){
    let allOk=true;
    for(let i=0;i<20;i++){const id=g.queue[i%g.queue.length];const o=run(`Game.options(${JSON.stringify(g)},${JSON.stringify(id)})`);
      if(o.length!==4||new Set(o).size!==4||o.filter(x=>x===id).length!==1||!o.every(x=>x.startsWith('rio-')))allOk=false;}
    ok(allOk,`ríos name/${mode}: 4 opciones distintas (3 ríos distintos), correcta una vez`);
  }
}));
{
  const g=run('Game.start({theme:"rios",kind:"where",level:"rio",mode:"complete"})');
  const seen=[];let id;
  while((id=run(`Game.next(${JSON.stringify(g)})`))!==null){seen.push(id);break;}
  ok(run('Game.element("rios","rio-ebro").names[0].text')==='Ebro','Game.element encuentra ríos');
}
// --- Juego de vertiente (SPEC 03, paso 3) ---
['quick','complete'].forEach(mode=>{
  const want=mode==='quick'?5:8;
  const g=run(`Game.start({theme:"rios",kind:"watershed",level:"rio",mode:"${mode}"})`);
  ok(g.queue.length===want&&new Set(g.queue).size===want,`vertiente/${mode}: cola de ${want} sin duplicados`);
  const o=run('Game.watershedOptions()');
  ok(o.length===2&&o[0]!==o[1]&&JSON.stringify(o)===JSON.stringify(run('Game.watershedOptions()')),`vertiente/${mode}: 2 opciones distintas, orden fijo`);
  let good=true;
  run.g=g;ctx.gg=g;
  let id;
  while((id=run('Game.next(gg)'))!==null){
    const right=run(`Game.element("rios",${JSON.stringify(id)}).vertiente`);
    if(o.filter(x=>x===right).length!==1)good=false;
    const wrong=o.find(x=>x!==right);
    // acierta pares, falla impares
    const hit=g.answered%2===0;
    ctx.pick=hit?right:wrong;
    const res=run('Game.answer(gg,pick)');
    if(res.correct!==hit||res.correctId!==id||res.correctOption!==right)good=false;
    if(g.phase==='main'&&g.asked>want)good=false;
  }
  ok(good,`vertiente/${mode}: correcta una sola vez, acierto/fallo bien resueltos, correctId = río`);
  ok(g.phase==='done'&&g.hits>0&&g.missed.length>0&&g.score>0,`vertiente/${mode}: repaso de fallos, puntos y racha`);
});
{
  // acertar suma seen y correct al mismo id del río
  ctx.window={localStorage:null};ctx.window.localStorage={getItem(){return null},setItem(){}};
  run('progressCache=null');
  const g=run('Game.start({theme:"rios",kind:"watershed",level:"rio",mode:"quick"})');
  ctx.gg=g;const id=run('Game.next(gg)');
  ctx.rid=id;ctx.pick=run(`Game.element("rios",rid).vertiente`);
  const res=run('Game.answer(gg,pick)');
  run('recordAnswer(rid,true)');
  const st=run('getElementStats(rid)');
  ok(res.correct&&st.seen===1&&st.correct===1&&Object.keys(run('loadProgress().elements')).length===1,'vertiente: acertar suma seen y correct al id del río (sin otra clave)');
}
// --- Medalla de Ríos (SPEC 03, paso 4) ---
{
  const rvprog=(seen,correct,n=8)=>{const e={};run('RIVERS').slice(0,n).forEach(r=>e[r.id]={seen,correct,lastSeen:'2026-12-04'});return JSON.stringify({version:1,elements:e,stats:{}})};
  const m0=(s,c,n)=>{ctx.vp=JSON.parse(rvprog(s,c,n));return run('computeRiverMedal(vp)')};
  ok(run('computeRiverMedal({elements:{}})').medal===null&&run('computeRiverMedal({elements:{}})').total===8,'ríos: sin progreso, sin medalla y total 8');
  [[10,5,null],[10,6,'bronce'],[10,7,'bronce'],[10,8,'plata'],[10,9,'plata'],[20,19,'oro'],[10,10,'oro']].forEach(([s,c,exp])=>{
    const m=m0(s,c);ok(m.medal===exp,`medalla ríos ${s}/${c}: ${m.medal}`)});
  ok(m0(3,3,7).medal===null&&m0(3,3,7).pending===1,'ríos: un río sin intentos impide la medalla');
  { const p=JSON.parse(rvprog(10,10));p.elements['rio-ebro'].seen=2;ctx.vp=p;
    ok(run('computeRiverMedal(vp)').medal===null&&run('computeRiverMedal(vp)').pending===1,'ríos: un río con <3 intentos bloquea la medalla'); }
  { const p=JSON.parse(rvprog(10,10));p.elements['ccaa-aragon']={seen:50,correct:0};ctx.vp=p;
    ok(run('computeRiverMedal(vp)').medal==='oro','ríos: el progreso de otros temas no afecta'); }
}
// --- Mapa de ríos en index.html (SPEC 03, paso 13) ---
{
  const blk=(html.match(/<!-- RIVERS-MAP:START -->([\s\S]*?)<!-- RIVERS-MAP:END -->/)||[])[1]||'';
  const svgIds=[...blk.matchAll(/<g id="(rio-[a-z]+)" class="river">/g)].map(m=>m[1]).sort();
  const dataIds=JSON.parse(run('JSON.stringify(RIVERS.map(r=>r.svgId))')).sort();
  ok(blk.includes('id="map-rios"')&&JSON.stringify(svgIds)===JSON.stringify(dataIds),'ríos: los 8 svgId existen en #map-rios y viceversa');
  ok((blk.match(/class="line"/g)||[]).length===8&&(blk.match(/class="hit"/g)||[]).length===8,'ríos: cada río tiene .line y .hit');
}
