'use strict';
/* sezg7music · uygulama: durum, ses grafiği, zamanlayıcı, editörler, klavye ve MIDI */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const T=Theory,SD=Sound,LIB=Library,mod=T.mod;
const MAXSTEPS=64,RH=16,LO=21,HI=108,LABW=58,DRH=34,PATS=4,LETTERS='ABCD';
let CW=26,toastT;
function toast(m){const el=$('#toast');el.textContent=m;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),4200)}

/* ================= AYARLAR ================= */
const CFG={theme:'system',accent:'teal',notes:'letter',a4:440,quant:1,countIn:1};
try{Object.assign(CFG,JSON.parse(store.get('sezg7music.cfg'))||{})}catch(e){}
const saveCfg=()=>store.set('sezg7music.cfg',JSON.stringify(CFG));
T.cfg.a4=CFG.a4;T.cfg.style=CFG.notes;

/* ================= DURUM ================= */
const S={bpm:88,bars:4,swing:.14,master:.8,reverb:.25,delay:.18,metro:false,rec:false,tracks:[],sel:0,samples:[],noteLen:2,kbOct:3,
  pat:0,chain:[0],secSel:0,mode:'loop',key:0,scale:'major',tool:'note',chordQ:'auto',kitText:''};
let arrDirty=true;
const PL=()=>S.bars*16;
const TOT=()=>S.mode==='song'?S.chain.length*PL():PL();
const stepDur=()=>60/S.bpm/4;
const sel=()=>S.tracks[S.sel];
const blankGrid=()=>Array.from({length:8},()=>Array(MAXSTEPS).fill(0));
const blankPat=()=>({notes:[],grid:blankGrid()});
const TP={get notes(){return this.pats[S.pat].notes},set notes(v){this.pats[S.pat].notes=v},get grid(){return this.pats[S.pat].grid},set grid(v){this.pats[S.pat].grid=v}};
const normGrid=g=>Array.from({length:8},(_,r)=>Array.from({length:MAXSTEPS},(_,i)=>(g&&g[r]&&g[r][i])?1:0));
const normPat=p=>({notes:Array.isArray(p&&p.notes)?p.notes.filter(n=>n&&isFinite(n.s)&&isFinite(n.m)&&isFinite(n.l)):[],grid:normGrid(p&&p.grid)});
const normPats=a=>Array.from({length:PATS},(_,i)=>normPat(a&&a[i]));
let uid=1;
function newTrack(o={}){
  const t=Object.assign(Object.create(TP),{id:'t'+(uid++),name:'Kanal',kind:'melodic',inst:'synth',vol:.8,mute:false,solo:false,color:0,sampleId:-1,pan:0,cut:20000,drive:0,rv:null,dl:null,patch:null,clips:[],drumKit:'standard',pats:null});
  const{notes,grid,pats,...rest}=o;
  Object.assign(t,rest);
  t.pats=pats?normPats(pats):normPats(null);
  if(!pats){if(notes)t.pats[0].notes=normPat({notes}).notes;if(grid)t.pats[0].grid=normGrid(grid)}
  if(t.rv==null)t.rv=t.kind==='drum'?.18:t.kind==='audio'?.3:.7;
  if(t.dl==null)t.dl=t.kind==='drum'?0:t.kind==='audio'?.1:.45;
  if(!SD.KITS[t.drumKit])t.drumKit='standard';
  if(t.kind==='melodic'&&t.inst!=='sample'&&!SD.INSTR[t.inst])t.inst='synth';
  return t;
}
const hydrate=t=>{Object.setPrototypeOf(t,TP);t.pats=normPats(t.pats);t.clips=t.clips||[];return t};
const kitOf=t=>SD.KITS[t.drumKit]||SD.KITS.standard;
const emptyTracks=()=>[newTrack({name:'Davul',kind:'drum'}),newTrack({name:'Bas',inst:'bass',color:1}),newTrack({name:'Akor',inst:'piano',color:2}),newTrack({name:'Melodi',inst:'pluck',color:3})];

/* ================= GERİ AL ================= */
const hist=[];
const mark=()=>{hist.push(JSON.stringify({t:S.tracks,k:S.kitText,c:S.chain,p:S.pat,key:S.key,sc:S.scale,b:S.bars}));if(hist.length>60)hist.shift();updUndo()};
const updUndo=()=>{const b=$('#btnUndo');if(b)b.disabled=!hist.length};
function undo(){
  if(!hist.length)return toast('Geri alınacak bir şey yok.');
  const h=JSON.parse(hist.pop());S.tracks=h.t.map(hydrate);S.kitText=h.k;S.chain=h.c;S.pat=h.p;S.bars=h.b;setKeyScale(h.key,h.sc,true);S.sel=Math.min(S.sel,S.tracks.length-1);
  refreshAll();updUndo();toast('Son değişiklik geri alındı');
}

/* ================= ŞARKI ================= */
function setKeyScale(key,scale,silent){
  S.key=mod(key,12);S.scale=T.SCALES[scale]?scale:'major';T.cfg.key=S.key;T.cfg.scale=S.scale;
  if(!silent)refreshAll();
}
function setSong(o){
  stopAll();
  S.bpm=Math.max(40,Math.min(220,o.bpm||88));S.bars=[1,2,3,4].includes(o.bars)?o.bars:4;S.swing=o.swing??.14;S.master=o.master??.8;S.reverb=o.reverb??.25;S.delay=o.delay??.18;
  const sc=o.scale||((o.mode==='major'||o.mode==='minor')?o.mode:null);
  setKeyScale(Number.isInteger(o.key)?o.key:S.key,sc||S.scale,true);
  S.chain=Array.isArray(o.chain)&&o.chain.length?o.chain.filter(n=>n>=0&&n<PATS).slice(0,16):[0];if(!S.chain.length)S.chain=[0];
  S.mode=(o.playMode||o.mode)==='song'?'song':'loop';S.pat=0;S.secSel=0;
  if(typeof o.kit==='string')S.kitText=o.kit.slice(0,90);
  const src=o.tracks&&o.tracks.length?o.tracks:null;
  S.tracks=(src||emptyTracks()).map(t=>newTrack({name:String(t.name||'Kanal').slice(0,24),kind:t.kind==='drum'?'drum':'melodic',inst:t.inst,vol:t.vol??.8,mute:!!t.mute,solo:!!t.solo,color:t.color||0,
    pan:t.pan||0,cut:t.cut||20000,drive:t.drive||0,rv:t.rv,dl:t.dl,patch:t.patch||null,drumKit:t.drumKit,notes:t.notes,grid:t.grid,pats:t.pats}));
  if(!S.tracks.some(t=>t.kind==='drum'))S.tracks.unshift(newTrack({name:'Davul',kind:'drum'}));
  S.sel=0;
  refreshAll();
}
const snap=()=>({v:3,key:S.key,scale:S.scale,playMode:S.mode,chain:S.chain,kit:S.kitText,bpm:S.bpm,bars:S.bars,swing:S.swing,master:S.master,reverb:S.reverb,delay:S.delay,
  tracks:S.tracks.filter(t=>t.kind!=='audio').map(t=>({name:t.name,kind:t.kind,inst:t.inst,vol:t.vol,mute:t.mute,solo:t.solo,color:t.color,pan:t.pan,cut:t.cut,drive:t.drive,rv:t.rv,dl:t.dl,patch:t.patch,drumKit:t.drumKit,pats:t.pats}))});
let saveT;
function save(){arrDirty=true;clearTimeout(saveT);saveT=setTimeout(()=>store.set('sezg7music.auto',JSON.stringify(snap())),400)}

/* ================= SES GRAFİĞİ ================= */
let ctx=null,bus=null;
function impulse(c){const len=c.sampleRate*2.4|0,b=c.createBuffer(2,len,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}return b}
function createBus(c,live){
  const master=c.createGain();
  const comp=c.createDynamicsCompressor();comp.threshold.value=-20;comp.ratio.value=8;comp.knee.value=8;comp.attack.value=.005;comp.release.value=.2;
  const sat=c.createWaveShaper(),curve=new Float32Array(2048);
  for(let i=0;i<2048;i++){const x=i/1023.5-1;curve[i]=Math.tanh(1.3*x)/Math.tanh(1.3)}
  sat.curve=curve;
  const out=c.createGain();out.gain.value=.85;master.connect(comp);comp.connect(sat);sat.connect(out);
  let analyser=null,rec=null,mAn=null;
  if(live){analyser=c.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.8;out.connect(analyser);analyser.connect(c.destination);rec=c.createMediaStreamDestination();out.connect(rec);mAn=c.createAnalyser();mAn.fftSize=512;out.connect(mAn)}
  else out.connect(c.destination);
  const rv=c.createConvolver();rv.buffer=impulse(c);const rvIn=c.createGain(),rvOut=c.createGain();rvIn.connect(rv);rv.connect(rvOut);rvOut.connect(master);
  const dl=c.createDelay(1.5),fb=c.createGain(),dlf=SD.filt(c,'lowpass',2800),dlIn=c.createGain(),dlOut=c.createGain();
  fb.gain.value=.38;dlIn.connect(dl);dl.connect(dlf);dlf.connect(fb);fb.connect(dl);dlf.connect(dlOut);dlOut.connect(master);
  return{c,live,master,rvIn,rvOut,dlIn,dlOut,dl,analyser,mAn,rec,tracks:{}};
}
function driveCurve(d){const n=1024,k=d*30,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=k<=0?x:(1+k)*x/(1+k*Math.abs(x))}return c}
function trackObj(b,t){
  if(!b.tracks[t.id]){
    const c=b.c,g=c.createGain(),flt=SD.filt(c,'lowpass',20000,.7),shp=c.createWaveShaper(),pan=c.createStereoPanner(),out=c.createGain(),rs=c.createGain(),ds=c.createGain();
    shp.oversample='2x';g.connect(flt);flt.connect(shp);shp.connect(pan);pan.connect(out);out.connect(b.master);out.connect(rs);rs.connect(b.rvIn);out.connect(ds);ds.connect(b.dlIn);
    let an=null;if(b.live){an=c.createAnalyser();an.fftSize=512;out.connect(an)}
    b.tracks[t.id]={g,flt,shp,pan,out,rs,ds,an,dv:-1};
  }
  return b.tracks[t.id];
}
const trackNode=(b,t)=>trackObj(b,t).g;
const audible=t=>!t.mute&&(!S.tracks.some(x=>x.solo)||t.solo);
function applyGains(b,immediate){
  if(!b)return;
  const set=(p,v)=>immediate?(p.value=v):p.setTargetAtTime(v,b.c.currentTime,.02);
  S.tracks.forEach(t=>{const o=trackObj(b,t);
    set(o.g.gain,audible(t)?t.vol:0);set(o.flt.frequency,t.cut||20000);o.pan.pan.value=t.pan||0;set(o.rs.gain,t.rv);set(o.ds.gain,t.dl);
    if(o.dv!==(t.drive||0)){o.shp.curve=driveCurve(t.drive||0);o.dv=t.drive||0}});
  set(b.master.gain,S.master);set(b.rvOut.gain,S.reverb*1.2);set(b.dlOut.gain,S.delay);set(b.dl.delayTime,60/S.bpm*.75);
}
function ensureAudio(){
  if(!ctx){const A=window.AudioContext||window.webkitAudioContext;ctx=new A();bus=createBus(ctx,true);applyGains(bus,true)}
  if(ctx.state==='suspended')ctx.resume();
  return ctx;
}
const AUD={},PEAK={};

/* ================= ZAMANLAMA ================= */
let playing=false,step=0,nextT=0,timer=null,queue=[],cinSteps=0,cinEnd=0;
function click(c,b,t,acc){const o=SD.osc(c,'square',acc?1900:1300,t,.04),g=SD.env(c,b.master,t,.12,.035);o.connect(g)}
function patAt(s){return S.mode==='song'?S.chain[Math.floor(s/PL())%S.chain.length]:S.pat}
function scheduleStep(c,b,s,t,metro){
  const sd=stepDur(),pln=PL(),pat=patAt(s),ls=s%pln;
  if(ls%2===1)t+=S.swing*sd*.6;
  if(metro&&S.metro&&ls%4===0)click(c,b,t,ls%16===0);
  S.tracks.forEach(tr=>{
    if(!audible(tr))return;
    const out=trackNode(b,tr);
    if(tr.kind==='drum'){const P=tr.pats[pat],fns=kitOf(tr).fns;for(let r=0;r<8;r++)if(P.grid[r][ls])fns[r](c,out,t,(ls%4===0?1:.82)*(.92+Math.random()*.08))}
    else if(tr.kind==='audio'){for(const k of tr.clips||[])if(k.s===s&&AUD[k.id]){const src=c.createBufferSource();src.buffer=AUD[k.id];src.connect(out);src.start(t)}}
    else{for(const n of tr.pats[pat].notes)if(n.s===ls)SD.playNote(c,out,tr,n.m,t,n.l*sd*.96,n.v||.85,S.samples)}
  });
}
function tick(){
  const tot=TOT();
  while(nextT<ctx.currentTime+.14){
    if(cinSteps>0){if(cinSteps%4===0)click(ctx,bus,nextT,cinSteps%16===0);queue.push({step:step,t:nextT});cinSteps--;nextT+=stepDur();continue}
    const s=step%tot;scheduleStep(ctx,bus,s,nextT,true);queue.push({step:s,t:nextT});
    nextT+=stepDur();step=(s+1)%tot;
  }
}
function playPos(){
  if(!playing||!ctx)return step;
  const now=ctx.currentTime;
  while(queue.length>1&&queue[1].t<=now)queue.shift();
  const q=queue[0];if(!q)return step;
  return q.step+Math.max(0,(now-q.t)/stepDur());
}
function startPlay(){
  ensureAudio();if(playing)return;playing=true;queue=[];nextT=ctx.currentTime+.08;
  cinSteps=(S.rec&&CFG.countIn>0)?CFG.countIn*16:0;cinEnd=cinSteps?nextT+cinSteps*stepDur():0;
  timer=setInterval(tick,25);setPlayUI();
}
function pausePlay(){if(!playing)return;step=Math.floor(playPos())%TOT();playing=false;cinSteps=0;clearInterval(timer);setPlayUI()}
function stopAll(){if(playing){clearInterval(timer);playing=false}step=0;queue=[];S.rec=false;cinSteps=0;setPlayUI()}
function setPlayUI(){
  $('#icoPlay').innerHTML=playing?'<path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/>':'<path d="M7 4.5v15l13-7.5z"/>';
  $('#btnPlay').setAttribute('aria-label',playing?'Duraklat':'Çal');
  const r=$('#btnRec');r.classList.toggle('armed',S.rec);r.setAttribute('aria-pressed',S.rec);
}
const recStep=()=>{const q=CFG.quant,p=playPos();return(Math.round(p/q)*q)%TOT()};
const canRecord=()=>S.rec&&playing&&ctx&&ctx.currentTime>=cinEnd;
/* kayıt, düzenlenen kalıba yazılır; şarkı modunda çalan kalıp farklıysa onu düzenlenen yap */
function recLocal(){const s=recStep();return s%PL()}

/* ================= EDİTÖR ================= */
const cv=$('#grid'),cx=cv.getContext('2d'),scroller=$('#scroller'),ph=$('#playhead');
let COL={};
function readColors(){COL={panel:css('--panel'),grid:css('--grid'),strong:css('--grid-strong'),blk:css('--blackrow'),alt:css('--baralt'),amber:css('--amber'),accent:css('--accent'),panel2:css('--panel2'),line:css('--line'),mute:css('--mute'),ink:css('--ink'),t:[0,1,2,3,4,5].map(i=>css('--t'+i))}}
function geom(t){const drum=t.kind==='drum';return{drum,rh:drum?DRH:RH,rows:drum?8:HI-LO+1}}
function buildLabels(){
  const t=sel(),L=$('#labels');L.innerHTML='';
  if(t.kind==='drum')kitOf(t).names.forEach((n,i)=>{const e=document.createElement('div');e.className='lab drum';e.style.height=DRH+'px';e.textContent=n;e.dataset.row=i;L.appendChild(e)});
  else for(let m=HI;m>=LO;m--){
    const e=document.createElement('div'),ins=T.inScale(m),tonic=mod(m-S.key,12)===0;
    e.className='lab key'+([1,3,6,8,10].includes(mod(m,12))?' blk':'')+(ins?' in':'')+(tonic?' tonic':'');e.style.height=RH+'px';e.dataset.m=m;
    if(ins||mod(m,12)===0)e.textContent=T.midiName(m);L.appendChild(e);
  }
}
function drawGrid(){
  const t=sel();if(!t||t.kind==='audio')return;
  const{drum,rh,rows}=geom(t),tot=PL(),W=tot*CW,H=rows*rh,dpr=Math.min(window.devicePixelRatio||1,2);
  cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';cx.setTransform(dpr,0,0,dpr,0,0);
  const col=COL.t[t.color%6];
  cx.fillStyle=COL.panel;cx.fillRect(0,0,W,H);
  for(let b=1;b<S.bars;b+=2){cx.fillStyle=COL.alt;cx.fillRect(b*16*CW,0,16*CW,H)}
  for(let r=0;r<rows;r++){
    const y=r*rh,m=HI-r;
    if(!drum){
      if(!T.inScale(m)){cx.fillStyle=COL.blk;cx.fillRect(0,y,W,rh)}
      else if(mod(m-S.key,12)===0){cx.globalAlpha=.1;cx.fillStyle=COL.accent;cx.fillRect(0,y,W,rh);cx.globalAlpha=1}
    }
    cx.fillStyle=(!drum&&m%12===0)?COL.strong:COL.grid;cx.fillRect(0,y+rh-1,W,1);
  }
  for(let i=0;i<=tot;i++){cx.fillStyle=i%16===0?COL.strong:i%4===0?COL.grid:COL.alt;cx.fillRect(i*CW,0,i%16===0?2:1,H)}
  const rr=(x,y,w,h)=>{cx.beginPath();cx.roundRect?cx.roundRect(x,y,w,h,3):cx.rect(x,y,w,h);cx.fill()};
  cx.fillStyle=col;
  if(drum){for(let r=0;r<rows;r++)for(let s=0;s<tot;s++)if(t.grid[r][s]){cx.globalAlpha=s%4===0?1:.8;rr(s*CW+2,r*rh+4,CW-4,rh-8)}cx.globalAlpha=1}
  else{
    cx.font='600 9px '+getComputedStyle(document.body).fontFamily;cx.textBaseline='middle';
    for(const n of t.notes){
      if(n.s>=tot||n.m<LO||n.m>HI)continue;
      const w=Math.min(n.l,tot-n.s)*CW-2,x=n.s*CW+1,y=(HI-n.m)*rh+1;
      cx.globalAlpha=.55+.45*(n.v||.85);cx.fillStyle=col;rr(x,y,w,rh-2);cx.globalAlpha=1;
      if(w>=22){cx.fillStyle='rgba(0,0,0,.72)';cx.fillText(T.midiName(n.m),x+4,y+rh/2)}
    }
  }
  cx.globalAlpha=1;ph.style.height=H+'px';
}
function refreshEditor(scrollToNotes){
  const t=sel(),drum=t.kind==='drum',aud=t.kind==='audio';
  $('#stage').hidden=aud;$('#audioPane').hidden=!aud;if(aud)renderAudioPane(t);
  $('#edTitle').textContent=t.name+' · kalıp '+LETTERS[S.pat];$('#edDot').style.setProperty('--c','var(--t'+(t.color%6)+')');
  $('#edSub').textContent=aud?'Ses kanalı · klipler aşağıda':drum?'Ritim sekansörü · '+kitOf(t).n+' seti':'Piyano roll · '+T.pcName(S.key)+' '+T.SCALES[S.scale].n.toLowerCase();
  buildLabels();drawGrid();
  if(scrollToNotes){const top=t.notes.length?Math.max(...t.notes.map(n=>n.m)):76;scroller.scrollTop=drum?0:Math.max(0,(HI-(top+4))*RH)}
}
function preview(t,row,m){
  ensureAudio();const out=trackNode(bus,t);
  if(t.kind==='drum')kitOf(t).fns[row](ctx,out,ctx.currentTime,.9);else SD.playNote(ctx,out,t,m,ctx.currentTime,.3,.8,S.samples);
}
$('#labels').addEventListener('pointerdown',e=>{const el=e.target.closest('.lab');if(!el)return;const t=sel();t.kind==='drum'?preview(t,+el.dataset.row):preview(t,0,+el.dataset.m)});

function chordFor(m){
  const q=S.chordQ;
  if(q==='auto'||q==='auto7'){
    const st7=T.steps7(S.scale),deg=st7.indexOf(mod(m-S.key,12));
    if(deg>=0){const d=T.diatonic(S.scale,S.key,deg,q==='auto7',48+S.key),b=d.notes[0];return d.notes.map(n=>n-b+m)}
    return T.chordNotes(m,'');
  }
  return T.chordNotes(m,q);
}
let drag=null;
function cell(e){const r=cv.getBoundingClientRect(),t=sel(),{rh,rows}=geom(t);return{s:Math.floor((e.clientX-r.left)/CW),row:Math.min(rows-1,Math.max(0,Math.floor((e.clientY-r.top)/rh)))}}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{
  const t=sel(),{s,row}=cell(e);if(s<0||s>=PL())return;
  ensureAudio();mark();cv.setPointerCapture(e.pointerId);
  if(t.kind==='drum'){const v=t.grid[row][s]?0:1;t.grid[row][s]=v;drag={mode:'paint',v};if(v)preview(t,row);drawGrid();return}
  const m=HI-row,i=t.notes.findIndex(n=>n.m===m&&s>=n.s&&s<n.s+n.l);
  if(i>=0){t.notes.splice(i,1);drag=null;drawGrid();save();return}
  if(e.button===2)return;
  const l=Math.min(S.noteLen,PL()-s);
  if(S.tool==='chord'){
    const ms=chordFor(m).filter(x=>x>=LO&&x<=HI),ns=ms.map(x=>({s,l,m:x,v:.8}));
    t.notes.push(...ns);drag={mode:'len',ns};
    ms.forEach(x=>preview(t,0,x));const c=T.detectChord(ms);if(c)toast('Akor: '+c.name);
  }else{const n={s,l,m,v:.85};t.notes.push(n);drag={mode:'len',ns:[n]};preview(t,0,m)}
  drawGrid();
});
cv.addEventListener('pointermove',e=>{
  if(!drag)return;const t=sel(),{s,row}=cell(e);
  if(drag.mode==='paint'){if(s>=0&&s<PL()&&t.grid[row][s]!==drag.v){t.grid[row][s]=drag.v;if(drag.v)preview(t,row);drawGrid()}}
  else{const s0=drag.ns[0].s,l=Math.max(1,Math.min(PL()-s0,s-s0+1));if(l!==drag.ns[0].l){drag.ns.forEach(n=>n.l=l);S.noteLen=l;drawGrid()}}
});
const endDrag=()=>{if(drag){drag=null;save()}};
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);

$('#btnClear').onclick=()=>{mark();const t=sel();t.notes=[];t.grid=blankGrid();drawGrid();save();toast(t.name+' kalıp '+LETTERS[S.pat]+' temizlendi')};
$('#btnRepeat').onclick=()=>{
  mark();const t=sel();
  if(t.kind==='drum')t.grid.forEach(r=>{for(let s=16;s<MAXSTEPS;s++)r[s]=r[s%16]});
  else{const first=t.notes.filter(n=>n.s<16);t.notes=[...first];for(let b=1;b<S.bars;b++)first.forEach(n=>t.notes.push({...n,s:n.s+16*b}))}
  drawGrid();save();toast('İlk ölçü '+S.bars+' ölçüye yayıldı');
};
$('#btnHuman').onclick=()=>{const t=sel();if(t.kind!=='melodic')return toast('İnsanlaştırma melodi kanallarında çalışır.');mark();t.notes.forEach(n=>{n.v=+Math.max(.35,Math.min(1,(n.v||.85)+(Math.random()-.5)*.2)).toFixed(2)});drawGrid();save();toast('Vuruş şiddetleri hafifçe oynatıldı')};
$('#btnScale').onclick=()=>{
  const t=sel();if(t.kind!=='melodic')return toast('Ölçeğe oturtma melodi kanallarında çalışır.');
  mark();let c=0;t.notes.forEach(n=>{if(!T.inScale(n.m)){n.m+=T.inScale(n.m-1)?-1:1;c++}});drawGrid();save();
  toast(c?c+' nota '+T.pcName(S.key)+' '+T.SCALES[S.scale].n.toLowerCase()+' ölçeğine oturtuldu':'Tüm notalar zaten ölçekte');
};
function setTool(v){S.tool=v;$$('#toolSeg button').forEach(b=>b.classList.toggle('on',b.dataset.tool===v));$('#chordSel').style.display=v==='chord'?'':'none'}
$('#toolSeg').onclick=e=>{const b=e.target.closest('[data-tool]');if(b)setTool(b.dataset.tool)};
{const sl=$('#chordSel');sl.innerHTML='<option value="auto">Ölçeğe göre (üçlü)</option><option value="auto7">Ölçeğe göre (dörtlü)</option>'+T.CHORDS.map(c=>`<option value="${c[0]||'maj'}">${esc(c[1])}</option>`).join('');
  sl.onchange=e=>{S.chordQ=e.target.value==='maj'?'':e.target.value};}
$('#zoomSeg').addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(!b)return;CW=+b.dataset.z;$$('#zoomSeg button').forEach(x=>x.classList.toggle('on',x===b));drawGrid()});

/* ================= PİYANO, KLAVYE, MIDI ================= */
const KEYMAP='awsedftgyhujkolp;',DRUMKEYS='asdfghjk',held=new Map();
function buildKeys(){
  const k=$('#kbd');k.innerHTML='';const start=(S.kbOct+1)*12;let lastW=null;
  for(let i=0;i<=48;i++){
    const m=start+i,pc=mod(m,12),black=[1,3,6,8,10].includes(pc),hint=i<KEYMAP.length?KEYMAP[i].toUpperCase():'',ins=T.inScale(m),tonic=mod(m-S.key,12)===0;
    const el=document.createElement('div');el.dataset.m=m;
    el.innerHTML=(hint?`<span class="hk">${hint}</span>`:'')+`<span class="nm">${esc(T.pcName(m)+(pc===0?Math.floor(m/12)-1:''))}</span>`;
    if(black){el.className='bk'+(ins?' in':' out');if(lastW)lastW.appendChild(el)}
    else{el.className='wk'+(ins?' in':' out')+(tonic?' tonic':'');k.appendChild(el);lastW=el}
  }
  $('#octShow').textContent='C'+S.kbOct;
}
function flash(m,on){$$('#kbd [data-m="'+m+'"]').forEach(e=>e.classList.toggle('on',on))}
function showChord(){
  const ms=[...held.values()].map(h=>h.midi);
  if(!ms.length){$('#chordName').textContent='—';$('#chordNotes').textContent='tuşlara bas';return}
  const c=T.detectChord(ms);$('#chordName').textContent=c?c.name:'';
  $('#chordNotes').textContent=[...ms].sort((a,b)=>a-b).map(T.midiName).join(' ')+(ms.length===1?' · '+Math.round(T.freq(ms[0]))+' Hz':'');
}
function press(id,midi,vel=.85){
  ensureAudio();let tr=sel();if(tr.kind!=='melodic')tr=S.tracks.find(x=>x.kind==='melodic');if(!tr)return;
  if(held.has(id))return;
  const v=SD.playNote(ctx,trackNode(bus,tr),tr,midi,ctx.currentTime,Infinity,vel,S.samples),h={v,tr,t0:ctx.currentTime,rec:null,midi};
  if(canRecord()&&tr===sel()){const n={s:recLocal(),l:1,m:midi,v:+vel.toFixed(2)};if(S.mode==='song'&&patAt(Math.floor(playPos()))!==S.pat)toast('Çalan kalıp ('+LETTERS[patAt(Math.floor(playPos()))]+') düzenlediğinden farklı. Kayıt '+LETTERS[S.pat]+' kalıbına gider.');tr.notes.push(n);h.rec=n;drawGrid()}
  held.set(id,h);flash(midi,true);showChord();
}
let sustain=false;const pend=new Set();
function lift(id,force){
  const h=held.get(id);if(!h)return;
  if(sustain&&!force&&id[0]==='m'){pend.add(id);return}
  held.delete(id);h.v.release(ctx.currentTime);
  if(h.rec){h.rec.l=Math.max(1,Math.min(PL()-h.rec.s,Math.round((ctx.currentTime-h.t0)/stepDur())));drawGrid();save()}
  flash(h.midi,false);showChord();
}
function padHit(row){
  ensureAudio();const t=sel();if(t.kind!=='drum')return;kitOf(t).fns[row](ctx,trackNode(bus,t),ctx.currentTime,.95);
  if(canRecord()){t.grid[row][recLocal()]=1;drawGrid();save()}
}
const kbd=$('#kbd'),cur={};
kbd.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-m]');if(!el)return;e.preventDefault();kbd.setPointerCapture&&kbd.setPointerCapture(e.pointerId);press('p'+e.pointerId,+el.dataset.m);cur[e.pointerId]=+el.dataset.m});
kbd.addEventListener('pointermove',e=>{
  if(cur[e.pointerId]==null)return;
  const el=document.elementFromPoint(e.clientX,e.clientY),k=el&&el.closest&&el.closest('#kbd [data-m]');if(!k)return;const m=+k.dataset.m;
  if(m!==cur[e.pointerId]){lift('p'+e.pointerId);cur[e.pointerId]=m;press('p'+e.pointerId,m)}
});
const kUp=e=>{if(cur[e.pointerId]!=null){lift('p'+e.pointerId);delete cur[e.pointerId]}};
kbd.addEventListener('pointerup',kUp);kbd.addEventListener('pointercancel',kUp);
$('#octDown').onclick=()=>{S.kbOct=Math.max(1,S.kbOct-1);buildKeys()};
$('#octUp').onclick=()=>{S.kbOct=Math.min(6,S.kbOct+1);buildKeys()};
const typing=e=>/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)&&e.target.type!=='range'&&e.target.type!=='button'&&e.target.type!=='checkbox';
document.addEventListener('keydown',e=>{
  if(typing(e)||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  const k=e.key.toLowerCase();
  if(e.code==='Space'){e.preventDefault();playing?pausePlay():startPlay();return}
  if(k==='z'){$('#octDown').click();return}if(k==='x'){$('#octUp').click();return}
  const t=sel();
  if(t.kind==='drum'){const r=DRUMKEYS.indexOf(k);if(r>=0)padHit(r);return}
  const i=KEYMAP.indexOf(k);if(i>=0)press('k'+k,(S.kbOct+1)*12+i);
});
document.addEventListener('keyup',e=>lift('k'+e.key.toLowerCase()));
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!typing(e)){e.preventDefault();undo()}});
const midiSt=$('#midiSt');
if(navigator.requestMIDIAccess){midiSt.textContent='MIDI aranıyor…';
  navigator.requestMIDIAccess().then(m=>{
    const h=ev=>{const[st,n,v]=ev.data,c=st&0xf0;
      if(c===144&&v>0)press('m'+n,n,v/127);
      else if(c===128||(c===144&&!v))lift('m'+n);
      else if(c===176&&n===64){sustain=v>=64;if(!sustain){[...pend].forEach(id=>lift(id,true));pend.clear()}}};
    const hook=()=>{m.inputs.forEach(i=>i.onmidimessage=h);const names=[...m.inputs.values()].map(i=>i.name);
      midiSt.textContent=names.length?'MIDI: '+names.join(', '):'MIDI klavye bağlı değil';midiSt.classList.toggle('on',names.length>0)};
    hook();m.onstatechange=hook;
  }).catch(()=>{midiSt.textContent='MIDI izni verilmedi'})}
else midiSt.textContent='MIDI bu tarayıcıda yok';

/* ================= KAYITLAR, SESLER, DIŞA AKTARMA ================= */
const takes=[];
const getBuf=async t=>{if(t.buffer)return t.buffer;ensureAudio();t.buffer=await ctx.decodeAudioData(await t.blob.arrayBuffer());return t.buffer};
function addTake(name,blob,buffer){const url=URL.createObjectURL(blob);takes.unshift({name,blob,url,buffer});renderTakes()}
function drawWave(c,buf){
  const w=c.clientWidth||300,h=40,dpr=Math.min(window.devicePixelRatio||1,2);c.width=w*dpr;c.height=h*dpr;
  const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  const d=buf.getChannelData(0),st=Math.max(1,Math.floor(d.length/w));g.fillStyle=COL.accent;
  for(let x=0;x<w;x++){let m=0;const s=x*st;for(let k=0;k<st;k+=3){const v=Math.abs(d[s+k]||0);if(v>m)m=v}const bh=Math.max(1,m*h*.95);g.fillRect(x,(h-bh)/2,1,bh)}
}
function renderTakes(){
  const L=$('#takes'),sl=$('#atTake');L.innerHTML='';
  sl.innerHTML=takes.length?takes.map((t,i)=>`<option value="${i}">${esc(t.name)}</option>`).join(''):'<option value="">Önce bir kayıt ekle</option>';
  if(!takes.length){L.innerHTML='<p class="hint" style="padding:0">Henüz kayıt yok. Mikrofonla kaydet, mix al ya da bir ses dosyası yükle. Sonra ses kanalına ekleyebilir, ton düzeltebilir ya da sample olarak çalabilirsin.</p>';return}
  takes.forEach(t=>{
    const el=document.createElement('div');el.className='take';
    el.innerHTML='<div class="n"></div><canvas class="wf"></canvas><audio controls preload="none"></audio><div class="a"><a>İndir</a><button class="mini-btn" data-a="ch">Seçili kanalda kullan</button><button class="mini-btn" data-a="clip">Ses kanalına ekle</button><button class="mini-btn" data-a="rev">Ters çevir</button></div>';
    el.querySelector('.n').textContent=t.name;el.querySelector('audio').src=t.url;
    const a=el.querySelector('a');a.href=t.url;a.download=t.name.replace(/[^\w.\- ]+/g,'')||'kayit';
    el.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const act=b.dataset.a;if(act==='ch')useAsSample(t);else if(act==='clip')clipTake(t);else if(act==='rev')reverseTake(t)});
    L.appendChild(el);
    getBuf(t).then(b=>drawWave(el.querySelector('.wf'),b)).catch(()=>{});
  });
}
async function useAsSample(t){
  const tr=sel().kind==='melodic'?sel():S.tracks.find(x=>x.kind==='melodic');if(!tr)return toast('Önce bir melodi kanalı ekle.');
  const b=await getBuf(t).catch(()=>null);if(!b)return toast('Bu ses dosyası çözülemedi.');
  mark();let id=S.samples.findIndex(s=>s.take===t);if(id<0){S.samples.push({name:t.name,buffer:b,take:t});id=S.samples.length-1}
  tr.inst='sample';tr.sampleId=id;refreshAll();toast(tr.name+' kanalı artık "'+t.name+'" sesini çalıyor. Tuşlarla perdesini değiştir.');
}
async function clipTake(t){
  const b=await getBuf(t).catch(()=>null);if(!b)return toast('Bu ses çözülemedi.');
  let tr=S.tracks.find(x=>x.kind==='audio');
  if(!tr&&S.tracks.length>=8)return toast('Önce bir kanal sil, sonra ses kanalı ekle.');
  mark();if(!tr){tr=newTrack({name:'Ses '+(S.tracks.length+1),kind:'audio',color:5,vol:.9});S.tracks.push(tr)}
  const bar=+$('#clipBar').value||1,id='a'+(uid++);AUD[id]=b;
  tr.clips=(tr.clips||[]).concat([{id,s:(bar-1)*16,name:t.name}]);
  S.sel=S.tracks.indexOf(tr);refreshAll();toast('"'+t.name+'" ses kanalının '+bar+'. ölçüsüne eklendi (Stüdyo sekmesinde)');
}
async function reverseTake(t){
  const b=await getBuf(t).catch(()=>null);if(!b)return toast('Bu ses çözülemedi.');ensureAudio();
  const nb=ctx.createBuffer(b.numberOfChannels,b.length,b.sampleRate);
  for(let c=0;c<b.numberOfChannels;c++){const s=b.getChannelData(c),o=nb.getChannelData(c);for(let i=0;i<s.length;i++)o[i]=s[s.length-1-i]}
  addTake(t.name.replace(/\.\w+$/,'')+' · ters.wav',wavBlob(nb),nb);toast('Ters çevrildi. Yeni kayıt listede.');
}
$('#fileIn').addEventListener('change',e=>{[...e.target.files].forEach(f=>addTake(f.name,f));e.target.value=''});

let mixRec=null,mixStarted=false;
$('#btnMix').onclick=()=>{
  if(mixRec){mixRec.stop();return}
  ensureAudio();
  const mt=['audio/webm;codecs=opus','audio/webm','audio/ogg','audio/mp4'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));
  if(!mt)return toast('Bu tarayıcı mix kaydını desteklemiyor. WAV dışa aktarmayı dene.');
  const parts=[];mixRec=new MediaRecorder(bus.rec.stream,{mimeType:mt});
  mixRec.ondataavailable=e=>e.data.size&&parts.push(e.data);
  mixRec.onstop=()=>{const ext=mt.includes('ogg')?'ogg':mt.includes('mp4')?'m4a':'webm';addTake('Mix kaydı '+new Date().toLocaleTimeString('tr-TR')+'.'+ext,new Blob(parts,{type:mt}));mixRec=null;$('#btnMix').textContent='Mix kaydı';$('#btnMix').classList.remove('live');if(mixStarted){pausePlay();mixStarted=false}};
  mixRec.start();$('#btnMix').textContent='Kaydı bitir';$('#btnMix').classList.add('live');
  if(!playing){startPlay();mixStarted=true}
};
let micRec=null,micStream=null;
$('#btnMic').onclick=async()=>{
  if(micRec){micRec.stop();return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return toast('Mikrofon bu ortamda kullanılamıyor.');
  try{micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
  catch(e){return toast('Mikrofona erişilemedi. Bu önizlemede mikrofon kapalı olabilir. Dosyayı kendi bilgisayarında açınca çalışır.')}
  const parts=[];micRec=new MediaRecorder(micStream);
  micRec.ondataavailable=e=>e.data.size&&parts.push(e.data);
  micRec.onstop=()=>{micStream.getTracks().forEach(t=>t.stop());addTake('Mikrofon '+new Date().toLocaleTimeString('tr-TR'),new Blob(parts,{type:micRec.mimeType||'audio/webm'}));micRec=null;$('#btnMic').textContent='Mikrofon';$('#btnMic').classList.remove('live')};
  micRec.start();$('#btnMic').textContent='Kaydı bitir';$('#btnMic').classList.add('live');
};
function wavBlob(buf){
  const nc=buf.numberOfChannels,len=buf.length,sr=buf.sampleRate,dv=new DataView(new ArrayBuffer(44+len*nc*2));
  const w=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');dv.setUint32(4,36+len*nc*2,true);w(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,nc,true);dv.setUint32(24,sr,true);dv.setUint32(28,sr*nc*2,true);dv.setUint16(32,nc*2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,len*nc*2,true);
  const ch=[...Array(nc)].map((_,i)=>buf.getChannelData(i));let o=44;
  for(let i=0;i<len;i++)for(let c=0;c<nc;c++){const v=Math.max(-1,Math.min(1,ch[c][i]));dv.setInt16(o,v<0?v*32768:v*32767,true);o+=2}
  return new Blob([dv],{type:'audio/wav'});
}
async function exportWav(){
  const btn=$('#btnWav');btn.disabled=true;btn.textContent='Hazırlanıyor…';
  try{
    ensureAudio();const loops=S.mode==='song'?1:+$('#loops').value,sd=stepDur(),tot=TOT(),sr=ctx.sampleRate,len=loops*tot*sd+3;
    const oc=new OfflineAudioContext(2,Math.ceil(sr*len),sr),b=createBus(oc,false);applyGains(b,true);
    for(let l=0;l<loops;l++)for(let s=0;s<tot;s++)scheduleStep(oc,b,s,(l*tot+s)*sd,false);
    const r=await oc.startRendering();
    addTake('sezg7music '+S.bpm+'bpm.wav',wavBlob(r),r);
    toast('WAV hazır ('+Math.round(r.duration)+' sn). Ses laboratuvarında dinleyip indirebilirsin.');
    return r;
  }catch(e){console.error(e);toast('Dışa aktarma başarısız oldu.')}
  finally{btn.disabled=false;btn.textContent='WAV dışa aktar'}
}
$('#btnWav').onclick=exportWav;
$('#btnWavTop').onclick=async()=>{location.hash='lab';await exportWav()};

/* ================= ARANJMAN, KALIP VE ŞARKI SIRASI ================= */
let AW=12;const ROWH=60,RULER=26;
const arrCv=$('#arrCv'),actx=arrCv.getContext('2d'),arrPh=$('#arrPh'),arrScroll=$('#arrScroll');
function rr(g,x,y,w,h,r){g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h);g.fill()}
const secList=()=>S.mode==='song'?S.chain:[S.pat];
function peaksOf(id){if(PEAK[id])return PEAK[id];const d=AUD[id].getChannelData(0),n=Math.min(600,Math.floor(d.length/256))||1,st=Math.floor(d.length/n),a=new Float32Array(n);
  for(let k=0;k<n;k++){let m=0;for(let i=k*st,e=Math.min(d.length,i+st);i<e;i+=4){const v=Math.abs(d[i]);if(v>m)m=v}a[k]=m}return PEAK[id]=a}
function drawArr(){
  const secs=secList(),pln=PL(),tot=secs.length*pln;AW=Math.max(4,Math.floor(((arrScroll.clientWidth||600)-4)/tot));
  const W=tot*AW,n=S.tracks.length,H=RULER+Math.max(n,1)*ROWH,dpr=Math.min(window.devicePixelRatio||1,2);
  arrCv.width=W*dpr;arrCv.height=H*dpr;arrCv.style.width=W+'px';arrCv.style.height=H+'px';arrPh.style.height=H+'px';
  const g=actx;g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle=COL.panel;g.fillRect(0,0,W,H);
  S.tracks.forEach((t,i)=>{
    const y=RULER+i*ROWH,c=COL.t[t.color%6],on=audible(t);
    if(i===S.sel){g.globalAlpha=.09;g.fillStyle=c;g.fillRect(0,y,W,ROWH);g.globalAlpha=1}
    g.fillStyle=COL.grid;g.fillRect(0,y+ROWH-1,W,1);
    const y0=y+9,h=ROWH-18;
    g.globalAlpha=on?.2:.07;g.fillStyle=c;rr(g,2,y0,W-4,h,7);
    secs.forEach((pi,si)=>{
      const x0=si*pln*AW;g.globalAlpha=on?1:.35;g.fillStyle=c;
      if(t.kind==='drum'){const P=t.pats[pi];for(let r=0;r<8;r++)for(let s=0;s<pln;s++)if(P.grid[r][s])g.fillRect(x0+2+s*AW+1,y0+r*(h/8)+1,Math.max(1,AW-2),Math.max(2,h/8-2))}
      else if(t.kind==='melodic'){const P=t.pats[pi];if(P.notes.length){let lo=127,hi=0;P.notes.forEach(q=>{lo=Math.min(lo,q.m);hi=Math.max(hi,q.m)});const span=Math.max(7,hi-lo+1);
        P.notes.forEach(q=>{if(q.s>=pln)return;const w=Math.max(2,Math.min(q.l,pln-q.s)*AW-2);g.fillRect(x0+2+q.s*AW,y0+4+(hi-q.m)/span*(h-10),w,4)})}}
    });
    if(t.kind==='audio')(t.clips||[]).forEach(k=>{const b=AUD[k.id];if(!b)return;const pk=peaksOf(k.id),w=Math.max(4,b.duration/stepDur()*AW),x=2+k.s*AW,mid=y0+h/2;
      g.globalAlpha=(on?1:.35)*.85;g.fillStyle=c;rr(g,x,y0,w,h,5);
      g.globalAlpha=(on?1:.35)*.9;g.fillStyle=COL.panel;for(let q=0;q<w-2;q++){const v=pk[Math.floor(q/(w-2)*pk.length)]||0;g.fillRect(x+1+q,mid-v*h*.45,1,Math.max(1,v*h*.9))}});
    g.globalAlpha=1;
  });
  for(let i=0;i<=tot;i++){if(i%16===0||i%4===0){g.fillStyle=i%pln===0?COL.strong:COL.grid;g.fillRect(i*AW,RULER,i%pln===0?2:1,H-RULER)}}
  g.fillStyle=COL.panel2;g.fillRect(0,0,W,RULER);
  secs.forEach((pi,si)=>{if(pi===S.pat){g.globalAlpha=.22;g.fillStyle=COL.accent;g.fillRect(si*pln*AW,0,pln*AW,RULER);g.globalAlpha=1}});
  g.fillStyle=COL.line;g.fillRect(0,RULER-1,W,1);
  g.font='600 11px '+getComputedStyle(document.body).fontFamily;
  secs.forEach((pi,si)=>{
    g.fillStyle=COL.ink;g.fillText(LETTERS[pi],si*pln*AW+6,RULER-9);
    g.fillStyle=COL.mute;for(let b=0;b<S.bars;b++)if(b>0||AW>14)g.fillText(String(si*S.bars+b+1),(si*pln+b*16)*AW+(b===0?20:6),RULER-9);
  });
  g.fillStyle=COL.grid;for(let i=0;i<tot;i+=4)g.fillRect(i*AW,RULER-6,1,6);
}
arrCv.addEventListener('pointerdown',e=>{
  const r=arrCv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  if(y<RULER){
    const was=playing;if(was)pausePlay();
    const gs=Math.max(0,Math.min(secList().length*PL()-1,Math.floor(x/AW)));
    if(S.mode==='song'){S.secSel=Math.floor(gs/PL());setPat(S.chain[S.secSel])}
    step=gs;if(was)startPlay();return;
  }
  const i=Math.floor((y-RULER)/ROWH);if(i>=0&&i<S.tracks.length)selectTrack(i);
});
function selectTrack(i){S.sel=i;renderLanes();refreshEditor(true);drawArr();syncInspector()}
function instOptions(cur){
  let h='';SD.CATS.forEach(c=>{h+=`<optgroup label="${c}">`+Object.entries(SD.INSTR).filter(([,v])=>v.cat===c).map(([k,v])=>`<option value="${k}"${cur===k?' selected':''}>${esc(v.n)}</option>`).join('')+'</optgroup>'});
  return h+`<option value="sample"${cur==='sample'?' selected':''}>Sample</option>`;
}
function renderLanes(){
  const L=$('#lanes');L.innerHTML='';
  S.tracks.forEach((t,i)=>{
    const el=document.createElement('div');el.className='lane'+(i===S.sel?' sel':'');el.dataset.i=i;el.style.setProperty('--c','var(--t'+(t.color%6)+')');
    const drum=t.kind==='drum';
    el.innerHTML=`<div class="lane-r1"><span class="dot"></span><input class="lane-name" data-act="name" value="${esc(t.name)}" aria-label="Kanal adı">
        <button class="ms m${t.mute?' on':''}" data-act="mute" aria-pressed="${!!t.mute}" title="Sustur">M</button>
        <button class="ms s${t.solo?' on':''}" data-act="solo" aria-pressed="${!!t.solo}" title="Solo">S</button>
        ${!drum&&S.tracks.length>2?'<button class="del" data-act="del" aria-label="Kanalı sil" title="Kanalı sil">×</button>':''}</div>
      <div class="lane-r2">${drum?'<span class="kindtag">Davul · '+esc(kitOf(t).n)+'</span>':t.kind==='audio'?'<span class="kindtag">Ses kanalı · '+(t.clips||[]).length+' klip</span>':`<select data-act="inst" aria-label="Enstrüman">${instOptions(t.inst)}</select>`}
        <input type="range" min="0" max="100" value="${Math.round(t.vol*100)}" data-act="vol" aria-label="Kanal sesi"></div>`;
    L.appendChild(el);
  });
}
function setInst(t,v){
  if(v==='sample'){
    if(!S.samples.length){toast('Önce Ses laboratuvarından bir ses yükle ya da kaydet, sonra "Seçili kanalda kullan"a bas.');renderLanes();syncInspector();return}
    mark();t.inst='sample';if(t.sampleId<0)t.sampleId=0;toast('Sample: '+S.samples[t.sampleId].name)
  }else{mark();t.inst=v;t.patch=null}
  renderLanes();syncInspector();save();dsSync();
  ensureAudio();if(t.kind==='melodic')SD.playNote(ctx,trackNode(bus,t),t,60,ctx.currentTime,.5,.8,S.samples);
}
$('#lanes').addEventListener('click',e=>{
  const el=e.target.closest('.lane');if(!el)return;const i=+el.dataset.i,t=S.tracks[i],act=e.target.dataset.act;
  if(act==='mute'){t.mute=!t.mute;applyGains(bus);renderLanes();arrDirty=true;save();return}
  if(act==='solo'){t.solo=!t.solo;applyGains(bus);renderLanes();arrDirty=true;save();return}
  if(act==='del'){mark();S.tracks.splice(i,1);S.sel=Math.min(S.sel,S.tracks.length-1);refreshAll();return}
  if(act)return;
  if(i!==S.sel)selectTrack(i);
});
$('#lanes').addEventListener('input',e=>{
  const el=e.target.closest('.lane');if(!el)return;const t=S.tracks[+el.dataset.i];
  if(e.target.dataset.act==='vol'){t.vol=e.target.value/100;applyGains(bus);save()}
  if(e.target.dataset.act==='name'){t.name=e.target.value;if(S.tracks[S.sel]===t)refreshEditorTitle();save()}
});
$('#lanes').addEventListener('change',e=>{if(e.target.dataset.act==='inst')setInst(S.tracks[+e.target.closest('.lane').dataset.i],e.target.value)});
function refreshEditorTitle(){const t=sel();$('#edTitle').textContent=t.name+' · kalıp '+LETTERS[S.pat];$('#inName').textContent=t.name}
$('#btnAddTrack').onclick=()=>{
  if(S.tracks.length>=8)return toast('En fazla 8 kanal ekleyebilirsin.');
  mark();const n=S.tracks.length;S.tracks.push(newTrack({name:'Kanal '+(n+1),inst:'synth',color:n%6}));S.sel=n;refreshAll();
};
$('#btnAddAudio').onclick=()=>{if(S.tracks.length>=8)return toast('En fazla 8 kanal ekleyebilirsin.');mark();const n=S.tracks.length;S.tracks.push(newTrack({name:'Ses '+(n+1),kind:'audio',color:5,vol:.9}));S.sel=n;refreshAll()};
function renderAudioPane(t){
  const P=$('#audioPane'),cl=t.clips||[];
  P.innerHTML=cl.length?cl.map((c,i)=>`<div class="proj"><span>${esc(c.name||'Klip')}</span><small style="color:var(--mute)">Ölçü ${Math.floor(c.s/16)+1}</small><button class="mini-btn" data-rm="${i}">Kaldır</button></div>`).join(''):
  '<p class="hint" style="padding:8px 0">Bu kanalda henüz klip yok. Ses laboratuvarında bir kaydın altındaki "Ses kanalına ekle"yi kullan.</p>';
}
$('#audioPane').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;const t=sel();mark();t.clips.splice(+b.dataset.rm,1);refreshAll()});

/* kalıplar */
function setPat(p){S.pat=p;if(S.mode==='song'&&S.chain[S.secSel]!==p){const i=S.chain.indexOf(p);if(i>=0)S.secSel=i}refreshEditor(false);syncSongUI();arrDirty=true;save()}
function patHas(p){return S.tracks.some(t=>t.kind==='drum'?t.pats[p].grid.some(r=>r.some(Boolean)):t.kind==='melodic'&&t.pats[p].notes.length)}
function syncSongUI(){
  $$('#patSeg button').forEach(b=>{const p=+b.dataset.pat;b.classList.toggle('on',p===S.pat);b.dataset.has=patHas(p)?'1':'0'});
  $$('#modeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.mode===S.mode));
  const C=$('#chain');C.innerHTML='';
  S.chain.forEach((p,i)=>{const b=document.createElement('button');b.className='sec'+(i===S.secSel?' cur':'');b.dataset.i=i;b.setAttribute('aria-label','Bölüm '+(i+1)+', kalıp '+LETTERS[p]);
    b.innerHTML=`${LETTERS[p]}${S.chain.length>1?'<span class="x" data-rm="'+i+'" aria-label="Bölümü kaldır">×</span>':''}`;C.appendChild(b)});
  $('#kitLabel').textContent=S.kitText||'';
}
$('#patSeg').onclick=e=>{const b=e.target.closest('[data-pat]');if(b)setPat(+b.dataset.pat)};
$('#modeSeg').onclick=e=>{const b=e.target.closest('[data-mode]');if(!b)return;S.mode=b.dataset.mode;step=step%TOT();syncSongUI();drawArr();save()};
$('#chain').onclick=e=>{
  const rm=e.target.closest('[data-rm]');
  if(rm){mark();S.chain.splice(+rm.dataset.rm,1);S.secSel=Math.min(S.secSel,S.chain.length-1);step=step%TOT();syncSongUI();drawArr();save();return}
  const b=e.target.closest('.sec');if(!b)return;
  S.secSel=+b.dataset.i;setPat(S.chain[S.secSel]);if(!playing)step=S.secSel*PL();
};
$('#btnChainAdd').onclick=()=>{if(S.chain.length>=16)return toast('En fazla 16 bölüm eklenebilir.');mark();S.chain.push(S.pat);S.secSel=S.chain.length-1;syncSongUI();drawArr();save();toast('Kalıp '+LETTERS[S.pat]+' şarkının sonuna eklendi')};
$('#btnChainSet').onclick=()=>{mark();S.chain[S.secSel]=S.pat;syncSongUI();drawArr();save();toast((S.secSel+1)+'. bölüm artık kalıp '+LETTERS[S.pat])};
$('#btnPatCopy').onclick=()=>{
  const to=+$('#patCopyTo').value;if(to===S.pat)return toast('Aynı kalıbı kendisine kopyalayamazsın.');
  mark();S.tracks.forEach(t=>{t.pats[to]=JSON.parse(JSON.stringify(t.pats[S.pat]))});syncSongUI();arrDirty=true;save();toast('Kalıp '+LETTERS[S.pat]+' → '+LETTERS[to]+' kopyalandı. Şimdi '+LETTERS[to]+' üzerinde değişiklik yapabilirsin.');
};
$('#btnPatClear').onclick=()=>{mark();S.tracks.forEach(t=>{t.pats[S.pat]=blankPat()});refreshAll();toast('Kalıp '+LETTERS[S.pat]+' boşaltıldı')};

/* ================= KANAL PANELİ ================= */
function syncInspector(){
  const t=sel();if(!t)return;
  $('#inName').textContent=t.name;$('#inPan').value=Math.round((t.pan||0)*100);
  $('#inCut').value=Math.round(100*Math.log((t.cut||20000)/200)/Math.log(100));$('#inDrive').value=Math.round((t.drive||0)*100);
  $('#inRv').value=Math.round(t.rv*100);$('#inDl').value=Math.round(t.dl*100);
  const drum=t.kind==='drum',aud=t.kind==='audio';
  $('#inInst').closest('label').hidden=drum||aud;$('#rowKit').hidden=!drum;$('#btnDesign').hidden=drum||aud;
  if(!drum&&!aud)$('#inInst').innerHTML=instOptions(t.inst);
  if(drum)$('#inKit').innerHTML=Object.entries(SD.KITS).map(([k,v])=>`<option value="${k}"${t.drumKit===k?' selected':''}>${esc(v.n)}</option>`).join('');
}
$('#inInst').onchange=e=>setInst(sel(),e.target.value);
$('#inKit').onchange=e=>{const t=sel();mark();t.drumKit=e.target.value;buildLabels();renderLanes();syncInspector();refreshEditorTitle();$('#edSub').textContent='Ritim sekansörü · '+kitOf(t).n+' seti';save();ensureAudio();kitOf(t).fns[0](ctx,trackNode(bus,t),ctx.currentTime,.9);setTimeout(()=>kitOf(t).fns[1](ctx,trackNode(bus,t),ctx.currentTime,.9),260)};
['inPan','inCut','inDrive','inRv','inDl'].forEach(id=>$('#'+id).addEventListener('input',e=>{
  const t=sel();if(!t)return;const v=+e.target.value;
  if(id==='inPan')t.pan=v/100;else if(id==='inCut')t.cut=200*Math.pow(100,v/100);else if(id==='inDrive')t.drive=v/100;else if(id==='inRv')t.rv=v/100;else t.dl=v/100;
  applyGains(bus);save();
}));
$('#btnDesign').onclick=()=>{location.hash='lab';setTimeout(()=>$('#dsBox').scrollIntoView({behavior:'smooth',block:'start'}),60)};

/* ================= MİKSER ================= */
function renderMixer(){
  const M=$('#mixer');M.innerHTML='';
  S.tracks.forEach((t,i)=>{
    const el=document.createElement('div');el.className='strip';el.dataset.i=i;el.style.setProperty('--c','var(--t'+(t.color%6)+')');
    el.innerHTML=`<div class="nm" title="${esc(t.name)}">${esc(t.name)}</div>
      <div class="ms-row"><button class="ms m${t.mute?' on':''}" data-act="mute" aria-label="Sustur">M</button><button class="ms s${t.solo?' on':''}" data-act="solo" aria-label="Solo">S</button></div>
      <div class="fadewrap"><input class="fader" type="range" min="0" max="100" value="${Math.round(t.vol*100)}" data-act="vol" aria-label="${esc(t.name)} sesi"><div class="meter"><i></i></div></div>
      <div class="db">${Math.round(t.vol*100)}</div>
      <label class="knob">Pan<input type="range" min="-100" max="100" value="${Math.round((t.pan||0)*100)}" data-act="pan"></label>
      <label class="knob">Reverb<input type="range" min="0" max="100" value="${Math.round(t.rv*100)}" data-act="rv"></label>
      <label class="knob">Delay<input type="range" min="0" max="100" value="${Math.round(t.dl*100)}" data-act="dl"></label>
      ${t.kind==='melodic'?`<select data-act="inst" aria-label="Enstrüman">${instOptions(t.inst)}</select>`:t.kind==='drum'?`<select data-act="kit" aria-label="Davul seti">${Object.entries(SD.KITS).map(([k,v])=>`<option value="${k}"${t.drumKit===k?' selected':''}>${esc(v.n)}</option>`).join('')}</select>`:''}`;
    M.appendChild(el);
  });
  const m=document.createElement('div');m.className='strip master';m.style.setProperty('--c','var(--accent)');
  m.innerHTML=`<div class="nm">Ana çıkış</div><div class="fadewrap"><input class="fader" type="range" min="0" max="100" value="${Math.round(S.master*100)}" data-act="master" aria-label="Ana ses"><div class="meter"><i></i></div></div><div class="db">${Math.round(S.master*100)}</div>
    <label class="knob">Reverb dönüşü<input type="range" min="0" max="100" value="${Math.round(S.reverb*100)}" data-act="reverb"></label>
    <label class="knob">Delay dönüşü<input type="range" min="0" max="100" value="${Math.round(S.delay*100)}" data-act="delay"></label>`;
  M.appendChild(m);
}
$('#mixer').addEventListener('input',e=>{
  const st=e.target.closest('.strip'),act=e.target.dataset.act;if(!st||!act)return;const v=+e.target.value,t=S.tracks[+st.dataset.i];
  if(act==='master'||act==='reverb'||act==='delay'){S[act]=v/100;$('#'+act).value=v;if(act==='master')st.querySelector('.db').textContent=v}
  else if(t){if(act==='vol'){t.vol=v/100;st.querySelector('.db').textContent=v}else if(act==='pan')t.pan=v/100;else if(act==='rv')t.rv=v/100;else if(act==='dl')t.dl=v/100}
  applyGains(bus);save();
});
$('#mixer').addEventListener('click',e=>{const st=e.target.closest('.strip'),act=e.target.dataset.act;if(!st||!t0(st))return;const t=S.tracks[+st.dataset.i];
  if(act==='mute'){t.mute=!t.mute}else if(act==='solo'){t.solo=!t.solo}else return;applyGains(bus);renderMixer();renderLanes();arrDirty=true;save()});
function t0(st){return st.dataset.i!=null}
$('#mixer').addEventListener('change',e=>{
  const st=e.target.closest('.strip'),act=e.target.dataset.act;if(!st||st.dataset.i==null)return;const t=S.tracks[+st.dataset.i];
  if(act==='inst')setInst(t,e.target.value);else if(act==='kit'){mark();t.drumKit=e.target.value;renderLanes();save()}
});
const meterLvl=[];
function updateMeters(){
  if(!bus)return;
  $$('#mixer .strip').forEach((st,k)=>{
    const t=S.tracks[+st.dataset.i];let an=null;
    if(st.classList.contains('master'))an=bus.mAn;else if(t&&bus.tracks[t.id])an=bus.tracks[t.id].an;
    let lv=0;
    if(an){const d=new Uint8Array(an.fftSize);an.getByteTimeDomainData(d);let m=0;for(let i=0;i<d.length;i++){const v=Math.abs(d[i]-128)/128;if(v>m)m=v}lv=m}
    meterLvl[k]=Math.max(lv,(meterLvl[k]||0)*.9);
    st.querySelector('.meter i').style.height=Math.min(100,Math.round(Math.pow(meterLvl[k],.6)*100))+'%';
  });
}

/* ================= PARÇALAR (kütüphane) ================= */
function songCard(s,i){
  const bars=Array.from({length:12},(_,j)=>`<i style="height:${22+((j*37+i*53)%70)}%"></i>`).join('');
  return`<button class="songcard" data-song="${i}" style="--c:var(--t${s.color})" aria-label="${esc(s.name)} parçasını yükle"><span class="tg">${esc(s.tag)}</span><span class="kit-bars">${bars}</span><b>${esc(s.name)}</b><small>${esc(s.desc)}</small>
    <span class="meta"><i>${s.bpm} BPM</i><i>${esc(kname(s.key))} ${esc(T.SCALES[s.scale].n.split(' (')[0].toLowerCase())}</i></span></button>`;
}
const kname=pc=>{const b=T.SHARP[mod(pc,12)];return CFG.notes==='solfege'?({C:'Do',D:'Re',E:'Mi',F:'Fa',G:'Sol',A:'La',B:'Si'})[b[0]]+b.slice(1):b};
function renderLibrary(){
  $('#songGrid').innerHTML=LIB.SONGS.map(songCard).join('')+`<button class="songcard" id="songEmpty" style="--c:var(--mute)"><span class="tg">Sıfırdan</span><b>Boş proje</b><small>Dört boş kanal. Bir akor dizisi seç ya da notaları kendin yaz.</small></button>
    <button class="songcard" id="songRandom" style="--c:var(--accent)"><span class="tg">Sürpriz</span><b>İlham ver</b><small>Rastgele tür, ton ve notalar</small></button>`;
  const sev=$('#optSeventh').checked;
  $('#progGrid').innerHTML=LIB.PROGS.map(p=>{
    const ch=p.d.map(d=>T.diatonic(S.scale,S.key,d,sev||!!p.seventh,48+S.key));
    return`<div class="progcard"><b>${esc(p.n)}</b><div class="rn">${esc(ch.map(c=>c.roman).join('  '))}</div><div class="ch">${esc(ch.map(c=>c.name).join('  '))}</div>
      <div class="btns"><button class="mini-btn" data-prog="${p.id}" data-w="chord">Akor</button><button class="mini-btn" data-prog="${p.id}" data-w="bass">Bas</button><button class="mini-btn" data-prog="${p.id}" data-w="mel">Melodi</button></div></div>`}).join('');
  $('#drumLib').innerHTML=Object.entries(LIB.DRUMPATS).map(([k,v])=>`<div class="progcard"><b>${esc(v.n)}</b><div class="btns"><button class="mini-btn" data-drum="${k}">Uygula</button></div></div>`).join('');
  const t=sel();$('#libTarget').textContent='Hedef: '+t.name+' · kalıp '+LETTERS[S.pat]+' · '+kname(S.key)+' '+T.SCALES[S.scale].n.split(' (')[0].toLowerCase();
}
function loadSong(s,key){
  mark();const o=LIB.build(s,key??s.key);S.mode='song';setSong(o);S.mode='song';syncSongUI();location.hash='studio';toast(s.name+' yüklendi. Bölümleri A, B, C kalıplarında düzenleyebilirsin.');
}
$('#tab-parcalar').addEventListener('click',e=>{
  const sc=e.target.closest('[data-song]');if(sc)return loadSong(LIB.SONGS[+sc.dataset.song]);
  if(e.target.closest('#songEmpty')){mark();S.kitText='Boş proje';setSong({tracks:null,bpm:90,scale:S.scale,key:S.key});location.hash='studio';toast('Boş proje hazır. Notaları tıklayarak yaz.');return}
  if(e.target.closest('#songRandom')){const s=LIB.SONGS[Math.floor(Math.random()*LIB.SONGS.length)];loadSong(s,Math.floor(Math.random()*12));return}
  const pb=e.target.closest('[data-prog]');
  if(pb){
    const p=LIB.PROGS.find(x=>x.id===pb.dataset.prog),t=sel();
    if(t.kind!=='melodic')return toast('Önce Stüdyo sekmesinde bir melodi kanalı seç (akor, bas veya melodi kanalı).');
    mark();const w=pb.dataset.w;
    if(w==='chord')t.notes=LIB.writeChords(p,S.key,S.scale,{seventh:$('#optSeventh').checked||!!p.seventh,arp:$('#optArp').checked});
    else if(w==='bass')t.notes=LIB.writeBass(p,S.key,S.scale);
    else t.notes=T.makeMelody({key:S.key,scale:S.scale,degs:p.d,bars:4,density:.55,center:72});
    refreshEditor(true);arrDirty=true;save();toast(p.n+' → '+t.name+' ('+({chord:'akorlar',bass:'bas hattı',mel:'melodi'})[w]+', kalıp '+LETTERS[S.pat]+')');return;
  }
  const db=e.target.closest('[data-drum]');
  if(db){const t=S.tracks.find(x=>x.kind==='drum');if(!t)return;mark();t.grid=LIB.drumGrid(db.dataset.drum,'A');refreshEditor(false);arrDirty=true;save();toast('Davul kalıbı uygulandı ('+LIB.DRUMPATS[db.dataset.drum].n+', kalıp '+LETTERS[S.pat]+')')}
});
$('#optSeventh').onchange=$('#optArp').onchange=renderLibrary;

/* ================= SES LABORATUVARI ================= */
/* ton düzeltme */
const atCv=$('#atCv');let atRes=null;
function drawAT(){
  const w=atCv.clientWidth||400,h=130,dpr=Math.min(window.devicePixelRatio||1,2);atCv.width=w*dpr;atCv.height=h*dpr;
  const g=atCv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  g.font='500 10px '+getComputedStyle(document.body).fontFamily;
  if(!atRes){g.fillStyle=COL.mute;g.fillText('Bir kayıt seçip "Tonu düzelt"e bas.',12,h/2);return}
  const{before,after}=atRes;let lo=127,hi=0;for(const a of[before,after])for(const v of a)if(v>0){lo=Math.min(lo,v);hi=Math.max(hi,v)}
  if(hi<=lo){g.fillStyle=COL.mute;g.fillText('Bu kayıtta belirgin bir perde bulunamadı.',12,h/2);return}
  lo=Math.floor(lo)-2;hi=Math.ceil(hi)+2;const y=m=>h-6-(m-lo)/(hi-lo)*(h-12);
  for(let m=lo;m<=hi;m++)if(T.inScale(m)){g.fillStyle=COL.grid;g.fillRect(0,y(m),w,1);if(mod(m-S.key,12)===0||hi-lo<16){g.fillStyle=COL.mute;g.fillText(T.midiName(m),3,y(m)-2)}}
  const n=before.length,x=i=>i/(n-1||1)*w;
  const line=(arr,col,wd,al)=>{g.globalAlpha=al;g.strokeStyle=col;g.lineWidth=wd;g.beginPath();let on=false;arr.forEach((v,i)=>{if(v>0){on?g.lineTo(x(i),y(v)):g.moveTo(x(i),y(v));on=true}else on=false});g.stroke();g.globalAlpha=1};
  line(before,COL.mute,1.5,.7);line(after,COL.accent,2,1);
}
$('#atAmt').oninput=e=>$('#atAmtO').textContent=e.target.value+'%';
$('#atSpeed').oninput=e=>$('#atSpO').textContent=(+e.target.value*3)+' ms';
$('#btnAutotune').onclick=async()=>{
  const t=takes[+$('#atTake').value];if(!t)return toast('Önce bir kayıt ekle (mikrofon, mix kaydı ya da ses yükle).');
  const b=await getBuf(t).catch(()=>null);if(!b)return toast('Bu ses çözülemedi.');
  const btn=$('#btnAutotune'),pg=$('#atProg');btn.disabled=true;pg.hidden=false;
  try{
    const r=await SD.autotune(b.getChannelData(0),b.sampleRate,{key:S.key,scale:S.scale,amount:+$('#atAmt').value/100,speed:+$('#atSpeed').value*3},p=>{pg.firstElementChild.style.width=Math.round(p*100)+'%'});
    const nb=ctx.createBuffer(1,r.data.length,b.sampleRate);nb.getChannelData(0).set(r.data);
    atRes=r;drawAT();addTake(t.name.replace(/\.\w+$/,'')+' · '+kname(S.key)+' '+T.SCALES[S.scale].n.split(' (')[0].toLowerCase()+' ton düzeltmeli.wav',wavBlob(nb),nb);
    toast('Ton düzeltildi. Yeni kayıt listenin başında.');
  }catch(e){console.error(e);toast('Ton düzeltme başarısız oldu.')}
  finally{btn.disabled=false;setTimeout(()=>pg.hidden=true,600)}
};
/* canlı akort cihazı */
let tun=null;const tunCv=$('#tunerCv');
$('#btnTuner').onclick=async()=>{
  if(tun){tun.stream.getTracks().forEach(x=>x.stop());tun.src.disconnect();tun=null;$('#btnTuner').textContent='Akort cihazını aç';$('#tunerNote').textContent='—';$('#tunerSub').textContent='Mikrofonu aç, bir ses çıkar';drawTuner(null);return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return toast('Mikrofon bu ortamda kullanılamıyor.');
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
  catch(e){return toast('Mikrofona erişilemedi. Bu önizlemede mikrofon kapalı olabilir. Dosyayı kendi bilgisayarında açınca çalışır.')}
  ensureAudio();const src=ctx.createMediaStreamSource(stream),an=ctx.createAnalyser();an.fftSize=2048;src.connect(an);
  tun={stream,src,an,buf:new Float32Array(2048),hist:[],n:0};$('#btnTuner').textContent='Akort cihazını kapat';
};
function drawTuner(cents){
  const g=tunCv.getContext('2d'),w=tunCv.width,h=tunCv.height;g.clearRect(0,0,w,h);
  g.fillStyle=COL.grid;g.fillRect(0,h-14,w,2);for(let c=-50;c<=50;c+=10){g.fillStyle=c===0?COL.accent:COL.mute;g.fillRect(w/2+c*(w/110),h-22,c===0?3:1,c===0?20:10)}
  if(cents!=null){const x=w/2+Math.max(-55,Math.min(55,cents))*(w/110);g.fillStyle=Math.abs(cents)<8?COL.accent:COL.amber;g.beginPath();g.moveTo(x,h-24);g.lineTo(x-7,h-40);g.lineTo(x+7,h-40);g.fill()}
}
function tunerTick(){
  if(!tun)return;if(++tun.n%3)return;
  tun.an.getFloatTimeDomainData(tun.buf);const f=SD.detectPitch(tun.buf,ctx.sampleRate,0,2048,.01);
  if(!f){if(tun.hist.length)tun.hist.shift();if(!tun.hist.length){$('#tunerNote').textContent='—';$('#tunerSub').textContent='Ses bekleniyor…';drawTuner(null)}return}
  tun.hist.push(T.midiOfFreq(f));if(tun.hist.length>5)tun.hist.shift();
  const m=[...tun.hist].sort((a,b)=>a-b)[Math.floor(tun.hist.length/2)],r=Math.round(m),c=(m-r)*100;
  $('#tunerNote').textContent=T.midiName(r);
  $('#tunerSub').textContent=Math.round(f)+' Hz · '+(c>0?'+':'')+Math.round(c)+' sent'+(T.inScale(r)?' · ölçe uygun':' · ölçe dışı');
  drawTuner(c);
}
/* enstrüman tasarımı */
const pw=(v,a,b)=>a*Math.pow(b/a,v/100),ipw=(x,a,b)=>100*Math.log(x/a)/Math.log(b/a);
const WAVES=[['sine','Sinüs'],['triangle','Üçgen'],['sawtooth','Testere'],['square','Kare']];
const DS=[
  {k:'wave',n:'Dalga',sel:WAVES,osc:true},
  {k:'wave2',n:'İkinci dalga',sel:[['none','Yok'],...WAVES],osc:true},
  {k:'interval',n:'İkinci dalga aralığı',sel:[[.5,'Alt oktav'],[1,'Aynı perde'],[1.5,'Beşli'],[2,'Üst oktav']],osc:true,num:true},
  {k:'mix',n:'İkinci dalga seviyesi',min:0,max:100,to:v=>v/100,from:x=>x*100,f:x=>Math.round(x*100)+'%',osc:true},
  {k:'detune',n:'Detune (kalınlık)',min:0,max:100,to:v=>v*.4,from:x=>x/.4,f:x=>Math.round(x)+' sent',osc:true},
  {k:'a',n:'Atak',min:0,max:100,to:v=>pw(v,.001,2),from:x=>ipw(x,.001,2),f:x=>x<.1?Math.round(x*1000)+' ms':x.toFixed(2)+' sn'},
  {k:'d',n:'Bozunum',min:0,max:100,to:v=>pw(v,.02,4),from:x=>ipw(x,.02,4),f:x=>x<.1?Math.round(x*1000)+' ms':x.toFixed(2)+' sn'},
  {k:'s',n:'Sürdürme',min:0,max:100,to:v=>v/100,from:x=>x*100,f:x=>Math.round(x*100)+'%'},
  {k:'r',n:'Bırakma',min:0,max:100,to:v=>pw(v,.02,4),from:x=>ipw(x,.02,4),f:x=>x<.1?Math.round(x*1000)+' ms':x.toFixed(2)+' sn'},
  {k:'lp',n:'Filtre kesimi',min:0,max:100,to:v=>pw(v,100,14000),from:x=>ipw(x,100,14000),f:x=>Math.round(x)+' Hz'},
  {k:'q',n:'Rezonans',min:0,max:100,to:v=>.3+v*.12,from:x=>(x-.3)/.12,f:x=>x.toFixed(1)},
  {k:'lpEnv',n:'Filtre zarfı',min:0,max:100,to:v=>v*60,from:x=>x/60,f:x=>Math.round(x)+' Hz'},
  {k:'vibDepth',n:'Vibrato',min:0,max:100,to:v=>v*.4,from:x=>x/.4,f:x=>Math.round(x)+' sent'},
  {k:'dist',n:'Bozma',min:0,max:100,to:v=>v/100,from:x=>x*100,f:x=>Math.round(x*100)+'%'},
  {k:'g',n:'Seviye',min:0,max:100,to:v=>.2+v*.014,from:x=>(x-.2)/.014,f:x=>x.toFixed(2)}
];
function dsDefaults(t){
  const b=SD.spec(t.inst==='sample'?'synth':t.inst,null);
  return{wave:(b.osc[0]&&b.osc[0][0])||'sawtooth',wave2:'none',interval:1,mix:.5,detune:6,a:b.a,d:b.d,s:b.s,r:b.r,lp:b.lp,q:b.q??.8,lpEnv:b.lpEnv||0,vibDepth:b.vib?b.vib[1]:0,dist:b.dist||0,g:b.g};
}
function dsBuild(){
  $('#dsBox').innerHTML=DS.map(d=>d.sel?
    `<div class="ctl" data-k="${d.k}"><label>${d.n}</label><select data-k="${d.k}">${d.sel.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></div>`:
    `<div class="ctl" data-k="${d.k}"><label>${d.n}<output></output></label><input type="range" min="${d.min}" max="${d.max}" data-k="${d.k}"></div>`).join('');
}
function dsSync(){
  const t=sel(),box=$('#dsBox');if(!box.children.length)dsBuild();
  const ok=t&&t.kind==='melodic'&&t.inst!=='sample',ks=ok&&SD.INSTR[t.inst]&&SD.INSTR[t.inst].ks;
  $('#dsFor').textContent=ok?t.name+' · '+SD.INSTR[t.inst].n+(t.patch?' (özelleştirilmiş)':''):'Stüdyo sekmesinde bir melodi kanalı seç (sample kanalları hariç)';
  const def=ok?dsDefaults(t):{},val=ok?{...def,...(t.patch||{})}:{};
  DS.forEach(d=>{
    const c=box.querySelector('.ctl[data-k="'+d.k+'"]');c.classList.toggle('off',!ok||(ks&&d.osc));
    if(!ok)return;
    if(d.sel){c.querySelector('select').value=String(val[d.k])}
    else{c.querySelector('input').value=Math.round(d.from(val[d.k]));c.querySelector('output').textContent=d.f(val[d.k])}
  });
}
$('#dsBox').addEventListener('input',e=>{
  const k=e.target.dataset.k,t=sel();if(!k||!t||t.kind!=='melodic'||t.inst==='sample')return;
  const d=DS.find(x=>x.k===k);if(!t.patch){mark();t.patch={}}
  let v;if(d.sel)v=d.num?+e.target.value:e.target.value;else v=d.to(+e.target.value);
  t.patch[k]=v;if(d.osc&&k!=='wave'&&k!=='wave2'&&t.patch.wave==null)t.patch.wave=dsDefaults(t).wave;
  if(!d.sel)e.target.closest('.ctl').querySelector('output').textContent=d.f(v);
  $('#dsFor').textContent=t.name+' · '+SD.INSTR[t.inst].n+' (özelleştirilmiş)';save();
});
$('#dsBox').addEventListener('change',e=>{if(e.target.tagName==='SELECT')e.target.dispatchEvent(new Event('input',{bubbles:true}))});
$('#btnDsTest').onclick=()=>{
  const t=sel();if(!t||t.kind!=='melodic')return toast('Bir melodi kanalı seç.');ensureAudio();
  [0,4,7,12].forEach((i,k)=>SD.playNote(ctx,trackNode(bus,t),t,60+S.key%12+i,ctx.currentTime+k*.22,.5,.8,S.samples));
};
$('#btnDsReset').onclick=()=>{const t=sel();if(t&&t.patch){mark();t.patch=null;save();dsSync();toast('Hazır sese dönüldü')}};

/* ================= AYARLAR ================= */
const ACC={teal:['#3ddcae','#0e8a6d'],blue:['#5eb0ff','#2a7fd4'],violet:['#a78bfa','#7a5bd6'],pink:['#ff7aa8','#d6457f'],amber:['#ffb547','#c9780a'],lime:['#b6e04a','#6f8d12']};
const mq=window.matchMedia('(prefers-color-scheme: dark)');
const effTheme=()=>document.documentElement.dataset.theme||(mq.matches?'dark':'light');
function applyAppearance(){
  const r=document.documentElement;
  if(CFG.theme==='light'||CFG.theme==='dark')r.dataset.theme=CFG.theme;else delete r.dataset.theme;
  const dark=effTheme()==='dark',a=ACC[CFG.accent]||ACC.teal;
  r.style.setProperty('--accent',dark?a[0]:a[1]);r.style.setProperty('--accent-ink',dark?'#04170f':'#ffffff');
  readColors();arrDirty=true;if(curTab==='studio')drawGrid();
}
mq.addEventListener&&mq.addEventListener('change',applyAppearance);
function syncSettings(){
  $$('#themeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.v===CFG.theme));
  $$('#notesSeg button').forEach(b=>b.classList.toggle('on',b.dataset.v===CFG.notes));
  $$('#quantSeg button').forEach(b=>b.classList.toggle('on',+b.dataset.v===CFG.quant));
  $$('#countSeg button').forEach(b=>b.classList.toggle('on',+b.dataset.v===CFG.countIn));
  $('#a4').value=CFG.a4;$('#a4O').textContent=CFG.a4+' Hz';
  $$('#swatches .swatch').forEach(s=>s.classList.toggle('on',s.dataset.v===CFG.accent));
}
$('#swatches').innerHTML=Object.entries(ACC).map(([k,v])=>`<button class="swatch" data-v="${k}" style="--sw:${v[0]}" aria-label="${k} vurgu rengi"></button>`).join('');
$('#themeSeg').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;CFG.theme=b.dataset.v;saveCfg();applyAppearance();syncSettings()};
$('#swatches').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;CFG.accent=b.dataset.v;saveCfg();applyAppearance();syncSettings()};
$('#notesSeg').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;CFG.notes=b.dataset.v;T.cfg.style=CFG.notes;saveCfg();syncSettings();refreshAll()};
$('#quantSeg').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;CFG.quant=+b.dataset.v;saveCfg();syncSettings()};
$('#countSeg').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;CFG.countIn=+b.dataset.v;saveCfg();syncSettings()};
$('#a4').oninput=e=>{CFG.a4=+e.target.value;T.cfg.a4=CFG.a4;$('#a4O').textContent=CFG.a4+' Hz';saveCfg()};
/* projeler */
const PK='sezg7music.projects';
const projs=()=>{try{return JSON.parse(store.get(PK))||{}}catch(e){return{}}};
function renderProjects(){
  const L=$('#pList');L.innerHTML='';const p=projs(),keys=Object.keys(p);
  if(!keys.length)L.innerHTML='<p class="hint" style="padding:0">Kayıtlı proje yok.</p>';
  keys.forEach(k=>{const el=document.createElement('div');el.className='proj';el.innerHTML='<span></span><button class="mini-btn">Yükle</button><button class="mini-btn">Sil</button>';
    el.querySelector('span').textContent=k;const[l,d]=el.querySelectorAll('button');
    l.onclick=()=>{mark();setSong(p[k]);location.hash='studio';toast(k+' yüklendi')};
    d.onclick=()=>{const q=projs();delete q[k];store.set(PK,JSON.stringify(q));renderProjects()};L.appendChild(el)});
}
$('#pSave').onclick=()=>{const n=$('#pName').value.trim();if(!n)return toast('Projeye bir ad ver.');const p=projs();p[n]=snap();store.set(PK,JSON.stringify(p));renderProjects();toast('"'+n+'" kaydedildi')};
$('#pNew').onclick=()=>{mark();S.kitText='Boş proje';setSong({tracks:null,bpm:90,scale:S.scale,key:S.key});location.hash='studio';toast('Boş proje hazır')};
$('#pDemo').onclick=()=>{mark();loadSong(LIB.SONGS[0])};
$('#pCopy').onclick=async()=>{const j=JSON.stringify(snap());$('#pJson').value=j;try{await navigator.clipboard.writeText(j);toast('JSON kopyalandı')}catch(e){$('#pJson').select();toast('Metni seçtim, Ctrl+C ile kopyala.')}};
$('#pImport').onclick=()=>{try{const o=JSON.parse($('#pJson').value);if(!o.tracks)throw 0;mark();setSong(o);location.hash='studio';toast('Proje yüklendi')}catch(e){toast('Geçerli bir proje JSON metni yapıştır.')}};
$('#btnReset').onclick=()=>{$('#resetConfirm').hidden=false;$('#btnReset').hidden=true};
$('#btnReset3').onclick=()=>{$('#resetConfirm').hidden=true;$('#btnReset').hidden=false};
$('#btnReset2').onclick=()=>{['sezg7music.auto','sezg7music.cfg','sezg7music.projects','sezg7music.theme'].forEach(store.del);location.reload()};

/* ================= ÜST ÇUBUK ================= */
function syncControls(){
  $('#bpm').value=S.bpm;$('#swing').value=Math.round(S.swing*100);
  $$('#barsSeg button').forEach(b=>b.classList.toggle('on',+b.dataset.bars===S.bars));
  $('#btnMetro').setAttribute('aria-pressed',!!S.metro);$('#btnMetro').classList.toggle('on',!!S.metro);
  ['master','reverb','delay'].forEach(k=>$('#'+k).value=Math.round(S[k]*100));
  const ks=$('#keySel');ks.innerHTML=Array.from({length:12},(_,i)=>`<option value="${i}">${esc(kname(i))}</option>`).join('');ks.value=S.key;
  const ss=$('#scaleSel');if(!ss.children.length)ss.innerHTML=Object.entries(T.SCALES).map(([k,v])=>`<option value="${k}">${esc(v.n)}</option>`).join('');ss.value=S.scale;
  $('#atKey').textContent=kname(S.key)+' '+T.SCALES[S.scale].n.split(' (')[0].toLowerCase();
}
$('#btnPlay').onclick=()=>playing?pausePlay():startPlay();
$('#btnStop').onclick=()=>{stopAll();arrScroll.scrollLeft=0;scroller.scrollLeft=0};
$('#btnRec').onclick=()=>{
  S.rec=!S.rec;if(S.rec&&!playing)startPlay();setPlayUI();
  if(S.rec)toast((CFG.countIn&&cinSteps?CFG.countIn+' ölçü geri sayım, sonra ':'')+(sel().kind==='drum'?'A S D F G H J K tuşlarıyla davul çal.':'piyano tuşları ya da MIDI klavyeyle çal. Notalar '+(CFG.quant===1?'1/16':'1/8')+' adımlara oturur.'));
};
$('#bpm').oninput=e=>{const v=+e.target.value;if(v>=40&&v<=220){S.bpm=v;applyGains(bus);save()}};
$('#swing').oninput=e=>{S.swing=e.target.value/100;save()};
$('#barsSeg').onclick=e=>{const b=e.target.closest('[data-bars]');if(!b)return;S.bars=+b.dataset.bars;step=step%TOT();syncControls();drawGrid();arrDirty=true;save()};
$('#btnMetro').onclick=()=>{S.metro=!S.metro;syncControls()};
['master','reverb','delay'].forEach(k=>$('#'+k).oninput=e=>{S[k]=e.target.value/100;applyGains(bus);save()});
$('#keySel').onchange=e=>{
  const nv=+e.target.value;let d=nv-S.key;if(d>6)d-=12;if(d<-6)d+=12;if(!d)return;
  mark();S.tracks.forEach(t=>{if(t.kind==='melodic')t.pats.forEach(p=>p.notes.forEach(n=>n.m=Math.max(LO,Math.min(HI,n.m+d))))});
  setKeyScale(nv,S.scale);toast('Melodiler '+kname(nv)+' tonuna taşındı');
};
$('#scaleSel').onchange=e=>{setKeyScale(S.key,e.target.value);toast('Ölçek: '+kname(S.key)+' '+T.SCALES[S.scale].n.split(' (')[0].toLowerCase()+'. Ölçü dışı satırlar koyulaştı. "Ölçeğe oturt" notaları çeker.')};

/* ================= SEKMELER ================= */
const TABS=['studio','parcalar','mikser','lab','ayarlar'];let curTab='studio';
function showTab(id){
  if(!TABS.includes(id))id='studio';curTab=id;
  $$('.tabpanel').forEach(p=>p.hidden=p.id!=='tab-'+id);
  $$('#tabs button').forEach(b=>{b.classList.toggle('on',b.dataset.tab===id);b.setAttribute('aria-selected',b.dataset.tab===id)});
  if(id==='studio'){arrDirty=true;refreshEditor(false)}
  if(id==='parcalar')renderLibrary();
  if(id==='mikser')renderMixer();
  if(id==='lab'){renderTakes();dsSync();drawAT();drawTuner(null)}
  if(id==='ayarlar'){syncSettings();renderProjects()}
}
$('#tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)location.hash=b.dataset.tab};
window.addEventListener('hashchange',()=>showTab(location.hash.slice(1)));

/* ================= TÜMÜNÜ YENİLE ================= */
function refreshAll(){
  readColors();syncControls();renderLanes();refreshEditor(true);applyGains(bus);setPlayUI();arrDirty=true;syncInspector();buildKeys();syncSongUI();
  if(curTab==='lab'){renderTakes();dsSync()}if(curTab==='mikser')renderMixer();if(curTab==='parcalar')renderLibrary();
  save();
}

/* ================= GÖRSEL DÖNGÜ ================= */
const viz=$('#viz'),vx=viz.getContext('2d');let fd=null,lastClock='',lastSec=-1;
function drawViz(){
  const dpr=Math.min(window.devicePixelRatio||1,2),w=viz.clientWidth,h=viz.clientHeight;if(!w)return;
  if(viz.width!==w*dpr){viz.width=w*dpr;viz.height=h*dpr}
  vx.setTransform(dpr,0,0,dpr,0,0);vx.clearRect(0,0,w,h);
  const N=40,gap=2,bw=(w-gap*(N-1))/N;
  if(bus&&bus.analyser){if(!fd)fd=new Uint8Array(bus.analyser.frequencyBinCount);bus.analyser.getByteFrequencyData(fd)}
  for(let i=0;i<N;i++){
    let v=0;if(fd&&bus){const a=Math.floor(Math.pow(i/N,2.1)*fd.length*.55)+1,b=Math.floor(Math.pow((i+1)/N,2.1)*fd.length*.55)+2;let m=0;for(let k=a;k<b;k++)m=Math.max(m,fd[k]);v=m/255}
    const bh=Math.max(2,v*h);vx.fillStyle=COL.accent;vx.globalAlpha=.35+.65*v;vx.fillRect(i*(bw+gap),h-bh,bw,bh);
  }
  vx.globalAlpha=1;
}
function frame(){
  requestAnimationFrame(frame);
  const tot=TOT(),pos=playing?playPos():step,p=((pos%tot)+tot)%tot,pln=PL();
  const si=Math.floor(p)%pln,c=(Math.floor(si/16)+1)+' . '+(Math.floor(si%16/4)+1)+' . '+(si%4+1)+(S.mode==='song'?'  '+LETTERS[patAt(Math.floor(p))]:'');
  if(c!==lastClock){lastClock=c;$('#clock').textContent=c}
  if(curTab==='studio'){
    const lp=p%pln,show=S.mode==='loop'||patAt(Math.floor(p))===S.pat;
    ph.style.transform='translateX('+(LABW+lp*CW)+'px)';ph.style.opacity=show?1:.15;
    arrPh.style.transform='translateX('+(S.mode==='song'?p*AW:(S.pat===patAt(Math.floor(p))?lp:lp)*AW)+'px)';
    if(playing&&show){const x=LABW+lp*CW;if(x>scroller.scrollLeft+scroller.clientWidth-50||x<scroller.scrollLeft+LABW)scroller.scrollLeft=Math.max(0,x-LABW-30)}
    if(playing){const ax=p*AW*(S.mode==='song'?1:1);if(ax>arrScroll.scrollLeft+arrScroll.clientWidth-60||ax<arrScroll.scrollLeft)arrScroll.scrollLeft=Math.max(0,ax-60)}
    if(S.mode==='song'){const s2=Math.floor(p/pln);if(s2!==lastSec){lastSec=s2;$$('#chain .sec').forEach((b,i)=>b.classList.toggle('play',playing&&i===s2))}}
    if(arrDirty){arrDirty=false;drawArr()}
    drawViz();
  }
  if(curTab==='mikser')updateMeters();
  if(curTab==='lab')tunerTick();
}

/* ================= BAŞLAT ================= */
readColors();applyAppearance();syncSettings();
setTool('note');
{
  let o=null;try{o=JSON.parse(store.get('sezg7music.auto'))}catch(e){}
  if(o&&o.tracks&&o.tracks.length){S.kitText='Kayıtlı çalışman';setSong(o)}
  else{const s=LIB.SONGS[0];S.kitText='';setSong(LIB.build(s))}
}
showTab(location.hash.slice(1));renderTakes();updUndo();frame();
window.sezg7={S,T,SD,LIB,exportWav,setSong,startPlay,stopAll,getCtx:()=>ctx,CFG,hist};
})();
