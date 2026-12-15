'use strict';
/* sezg7music · ses: enstrümanlar, davul setleri, perde tespiti ve ton düzeltme (DSP) */
const Sound=(()=>{
  const noiseCache=new WeakMap();
  function noiseBuf(c){let b=noiseCache.get(c);if(!b){b=c.createBuffer(1,c.sampleRate*1.5|0,c.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noiseCache.set(c,b)}return b}
  function nz(c,t,dur,loop){const s=c.createBufferSource();s.buffer=noiseBuf(c);s.loop=!!loop;s.start(t,Math.random()*.4);if(dur)s.stop(t+dur+.02);return s}
  function env(c,out,t,peak,dec){const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(peak,.0002),t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+dec);g.connect(out);return g}
  function filt(c,type,f,q){const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;if(q!=null)b.Q.value=q;return b}
  function osc(c,type,f,t,dur){const o=c.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.start(t);o.stop(t+dur+.02);return o}

  /* ===== davul setleri (veriye dayalı) ===== */
  const D={
    kick:({f0=160,f1=42,dec=.5,click=.22})=>(c,o,t,v)=>{const os=osc(c,'sine',f0,t,dec+.1);os.frequency.exponentialRampToValueAtTime(f1,t+.14);os.connect(env(c,o,t,v,dec));
      const n=nz(c,t,.03),h=filt(c,'highpass',2200);n.connect(h);h.connect(env(c,o,t,click*v,.025))},
    snare:({nf=1900,nd=.2,tf=210,td=.13,nm=.55,tm=.5})=>(c,o,t,v)=>{const n=nz(c,t,nd+.05),b=filt(c,'bandpass',nf,.7);n.connect(b);b.connect(env(c,o,t,nm*v,nd));
      const os=osc(c,'triangle',tf,t,td+.05);os.frequency.exponentialRampToValueAtTime(tf*.72,t+.1);os.connect(env(c,o,t,tm*v,td))},
    clap:({f=1500,dec=.16})=>(c,o,t,v)=>{[0,.011,.022,.034].forEach((d,i)=>{const n=nz(c,t+d,.15),b=filt(c,'bandpass',f,1.1);n.connect(b);b.connect(env(c,o,t+d,.5*v,i===3?dec:.02))})},
    hat:({hp=7500,dec=.05,g=.32})=>(c,o,t,v)=>{const n=nz(c,t,dec+.03),h=filt(c,'highpass',hp);n.connect(h);h.connect(env(c,o,t,g*v,dec))},
    tom:({f0=200,f1=95,dec=.4})=>(c,o,t,v)=>{const os=osc(c,'sine',f0,t,dec+.1);os.frequency.exponentialRampToValueAtTime(f1,t+.25);os.connect(env(c,o,t,.8*v,dec))},
    ride:({bp=9500,dec=.9,g=.2})=>(c,o,t,v)=>{const n=nz(c,t,dec+.1),h=filt(c,'bandpass',bp,.5);n.connect(h);h.connect(env(c,o,t,g*v,dec));
      [3100,4700].forEach(f=>{const os=osc(c,'square',f,t,dec*.5),hp=filt(c,'highpass',6000);os.connect(hp);hp.connect(env(c,o,t,.03*v,dec*.5))})},
    cow:({f1=587,f2=845,dec=.28})=>(c,o,t,v)=>{const m=c.createGain();m.connect(filt(c,'bandpass',900,.8)).connect(env(c,o,t,.3*v,dec));[f1,f2].forEach(f=>osc(c,'square',f,t,.3).connect(m))},
    /* darbuka ve perküsyon */
    dum:()=>(c,o,t,v)=>{const os=osc(c,'sine',130,t,.5);os.frequency.exponentialRampToValueAtTime(72,t+.18);os.connect(env(c,o,t,.95*v,.38));const n=nz(c,t,.04),l=filt(c,'lowpass',900);n.connect(l);l.connect(env(c,o,t,.2*v,.04))},
    tek:()=>(c,o,t,v)=>{const os=osc(c,'sine',390,t,.12);os.connect(env(c,o,t,.5*v,.09));const n=nz(c,t,.08),b=filt(c,'bandpass',3200,1.2);n.connect(b);b.connect(env(c,o,t,.4*v,.06))},
    ka:()=>(c,o,t,v)=>{const n=nz(c,t,.08),h=filt(c,'highpass',2600);n.connect(h);h.connect(env(c,o,t,.4*v,.05));osc(c,'sine',560,t,.06).connect(env(c,o,t,.25*v,.05))},
    slap:()=>(c,o,t,v)=>{const n=nz(c,t,.18),b=filt(c,'bandpass',1800,.9);n.connect(b);b.connect(env(c,o,t,.55*v,.12));osc(c,'sine',310,t,.1).connect(env(c,o,t,.3*v,.08))},
    def:()=>(c,o,t,v)=>{[0,.03,.06].forEach(d=>{const n=nz(c,t+d,.25),b=filt(c,'bandpass',6000,.8);n.connect(b);b.connect(env(c,o,t+d,.22*v,.2))})},
    zil:()=>(c,o,t,v)=>{[4100,5300,6700,7300].forEach(f=>{const os=osc(c,'square',f,t,.5),h=filt(c,'highpass',6500);os.connect(h);h.connect(env(c,o,t,.04*v,.5))})},
    bendir:()=>(c,o,t,v)=>{const os=osc(c,'sine',95,t,.6);os.frequency.exponentialRampToValueAtTime(70,t+.3);os.connect(env(c,o,t,.8*v,.5));const n=nz(c,t,.1),l=filt(c,'lowpass',2000);n.connect(l);l.connect(env(c,o,t,.2*v,.08))},
    tef:()=>(c,o,t,v)=>{for(let i=0;i<7;i++){const n=nz(c,t+i*.018,.05),h=filt(c,'highpass',9000);n.connect(h);h.connect(env(c,o,t+i*.018,.14*v,.04))}}
  };
  const mk=(names,fns,lp)=>({names,fns:lp?fns.map(f=>(c,o,t,v)=>{const l=filt(c,'lowpass',lp);l.connect(o);f(c,l,t,v)}):fns});
  const N8=['Kick','Snare','Clap','Hi-Hat','Open Hat','Tom','Ride','Cowbell'];
  const KITS={
    standard:{n:'Standart',...mk(N8,[D.kick({}),D.snare({}),D.clap({}),D.hat({}),D.hat({hp:7000,dec:.33,g:.3}),D.tom({}),D.ride({}),D.cow({})])},
    k808:{n:'808',...mk(N8,[D.kick({f0:120,f1:38,dec:1.1,click:.1}),D.snare({nf:2400,nd:.18,tf:190,td:.1,nm:.6,tm:.45}),D.clap({f:1200,dec:.22}),D.hat({hp:10000,dec:.03,g:.28}),D.hat({hp:9500,dec:.22,g:.26}),D.tom({f0:150,f1:70,dec:.6}),D.ride({bp:11000,dec:.6,g:.15}),D.cow({f1:540,f2:800,dec:.3})])},
    acoustic:{n:'Akustik',...mk(['Kick','Snare','Rim','Hi-Hat','Open Hat','Tom','Ride','Crash'],[D.kick({f0:130,f1:55,dec:.32,click:.35}),D.snare({nf:3200,nd:.28,tf:185,td:.18,nm:.7,tm:.4}),D.clap({f:2400,dec:.05}),D.hat({hp:9000,dec:.045,g:.3}),D.hat({hp:8500,dec:.4,g:.28}),D.tom({f0:140,f1:85,dec:.5}),D.ride({bp:8000,dec:1.2,g:.2}),D.ride({bp:6500,dec:1.6,g:.26})])},
    lofi:{n:'Lo-fi',...mk(N8,[D.kick({f0:140,f1:48,dec:.45,click:.1}),D.snare({nf:1500,nd:.2,tf:190,td:.13,nm:.5,tm:.5}),D.clap({f:1300,dec:.14}),D.hat({hp:6500,dec:.05,g:.3}),D.hat({hp:6000,dec:.28,g:.26}),D.tom({f0:170,f1:85,dec:.4}),D.ride({bp:7500,dec:.8,g:.16}),D.cow({})],5200)},
    darbuka:{n:'Darbuka ve def',...mk(['Düm','Tek','Ka','Slap','Def','Zil','Bendir','Tef'],[D.dum(),D.tek(),D.ka(),D.slap(),D.def(),D.zil(),D.bendir(),D.tef()])}
  };

  /* ===== Karplus-Strong tel sesi (önceden hesaplanmış tampon) ===== */
  const ksCache=new Map();
  function ksBuf(c,midi,p){
    const key=c.sampleRate+'|'+midi+'|'+(p.id||'')+p.damp+p.bright;
    if(ksCache.has(key))return ksCache.get(key);
    const sr=c.sampleRate,f=Theory.freq(midi),N=Math.max(2,Math.round(sr/f)),len=Math.floor(sr*(p.len||2.6)),out=new Float32Array(len),ring=new Float32Array(N);
    let lp=0;for(let i=0;i<N;i++){const r=Math.random()*2-1;lp+=(r-lp)*p.bright;ring[i]=lp*(1+(1-p.bright)*1.5)}
    for(let n=0,idx=0;n<len;n++){const nx=(idx+1)%N,v=ring[idx];out[n]=v;ring[idx]=p.damp*.5*(v+ring[nx]);idx=nx}
    const b=c.createBuffer(1,len,sr);b.getChannelData(0).set(out);
    const res={buf:b,rate:(sr/N)/f};ksCache.set(key,res);if(ksCache.size>500)ksCache.delete(ksCache.keys().next().value);
    return res;
  }

  /* ===== enstrümanlar =====
     osc=[tip,çarpan,detune(cent),seviye]; a/d/s/r zarf; lp süzgeç; lpEnv/lpDec süzgeç zarfı; q rezonans
     vib=[Hz,cent,gecikme]; noise={f,g}; fm={r,idx,dec}; formants=[Hz...]; ks={damp,bright,len}; dist=0..1 */
  const INSTR={
    piano:{n:'Piyano',cat:'Tuşlu',osc:[['triangle',1,0,1],['sine',2,0,.35],['sine',3,0,.12]],a:.004,d:1.1,s:.1,r:.35,lp:3600,lpEnv:2600,lpDec:.5,g:.95},
    epiano:{n:'E-Piyano',cat:'Tuşlu',osc:[['sine',1,0,.9]],fm:{r:14,idx:.9,dec:.12},a:.002,d:1.2,s:.15,r:.35,lp:5000,lpEnv:0,g:.8},
    org:{n:'Org',cat:'Tuşlu',osc:[['square',1,0,.5],['sine',2,0,.4],['sine',4,0,.25]],a:.01,d:.6,s:.9,r:.15,lp:2800,lpEnv:0,g:.6},
    accordion:{n:'Akordeon',cat:'Tuşlu',osc:[['sawtooth',1,-6,.5],['square',1,6,.4],['sawtooth',2,0,.15]],a:.06,d:.3,s:.85,r:.15,lp:2600,lpEnv:0,vib:[5.2,6,.2],g:.55},
    strings:{n:'Yaylı topluluk',cat:'Yaylı',osc:[['sawtooth',1,-9,.5],['sawtooth',1,0,.5],['sawtooth',1,9,.5]],a:.32,d:.4,s:.8,r:.7,lp:2200,lpEnv:0,vib:[5,5,.4],g:.55},
    violin:{n:'Keman',cat:'Yaylı',osc:[['sawtooth',1,-4,.6],['sawtooth',1,4,.6]],a:.12,d:.3,s:.85,r:.2,lp:3400,lpEnv:1200,lpDec:.3,vib:[5.8,14,.25],noise:{f:4000,g:.03},g:.6},
    cello:{n:'Çello',cat:'Yaylı',osc:[['sawtooth',1,-5,.6],['sawtooth',1,5,.6],['square',1,0,.2]],a:.15,d:.3,s:.85,r:.25,lp:1500,lpEnv:700,lpDec:.35,vib:[5,10,.3],g:.7},
    guitar:{n:'Akustik gitar',cat:'Telli',ks:{damp:.9965,bright:.55,len:3},osc:[],a:.002,d:2.5,s:.5,r:.25,lp:7000,lpEnv:0,g:1.1},
    nylon:{n:'Naylon gitar',cat:'Telli',ks:{damp:.994,bright:.3,len:3},osc:[],a:.002,d:2.5,s:.5,r:.3,lp:4500,lpEnv:0,g:1.2},
    eguitar:{n:'Elektro gitar',cat:'Telli',ks:{damp:.998,bright:.75,len:3},dist:.55,osc:[],a:.002,d:3,s:.6,r:.2,lp:3800,lpEnv:0,g:.6},
    saz:{n:'Saz (yaklaşık)',cat:'Telli',ks:{damp:.9935,bright:.9,len:2.2},osc:[['square',2,0,.04]],a:.002,d:1.6,s:.2,r:.2,lp:6500,lpEnv:0,g:1.1},
    harp:{n:'Arp',cat:'Telli',ks:{damp:.9985,bright:.35,len:4},osc:[],a:.002,d:3.5,s:.6,r:.5,lp:6000,lpEnv:0,g:1.1},
    flute:{n:'Flüt',cat:'Üflemeli',osc:[['sine',1,0,.9],['triangle',2,0,.12]],a:.08,d:.4,s:.85,r:.25,lp:3000,lpEnv:0,vib:[5,8,.4],noise:{f:5000,g:.06},g:.55},
    ney:{n:'Ney (yaklaşık)',cat:'Üflemeli',osc:[['sine',1,0,.8],['sine',2,0,.1]],a:.12,d:.4,s:.85,r:.3,lp:3000,lpEnv:0,vib:[4.6,14,.5],noise:{f:3200,g:.16},g:.6},
    clarinet:{n:'Klarnet',cat:'Üflemeli',osc:[['square',1,0,.6],['sine',3,0,.15]],a:.05,d:.3,s:.85,r:.15,lp:1800,lpEnv:600,lpDec:.2,vib:[5,5,.4],g:.55},
    brass:{n:'Pirinç',cat:'Üflemeli',osc:[['sawtooth',1,-4,.5],['sawtooth',1,4,.5]],a:.06,d:.5,s:.8,r:.2,lp:900,lpEnv:2600,lpDec:.4,g:.7},
    marimba:{n:'Marimba',cat:'Vurmalı',osc:[['sine',1,0,1]],fm:{r:4,idx:.7,dec:.06},a:.001,d:.5,s:0,r:.2,lp:6000,lpEnv:0,g:1},
    vibes:{n:'Vibrafon',cat:'Vurmalı',osc:[['sine',1,0,1]],fm:{r:4,idx:.3,dec:.4},a:.002,d:2.2,s:0,r:.5,lp:7000,lpEnv:0,vib:[5.5,0,0],g:.9},
    bell:{n:'Çan',cat:'Vurmalı',osc:[['sine',1,0,.8],['sine',2.76,0,.35],['sine',5.4,0,.15]],a:.001,d:1.8,s:0,r:.4,lp:9000,lpEnv:0,g:.75},
    synth:{n:'Synth',cat:'Synth',osc:[['sawtooth',1,-8,.5],['square',1,8,.4]],a:.01,d:.3,s:.55,r:.2,lp:1400,lpEnv:4000,lpDec:.3,g:.65},
    pluck:{n:'Pluck',cat:'Synth',osc:[['sawtooth',1,-7,.5],['sawtooth',1,7,.5],['square',.5,0,.3]],a:.002,d:.3,s:0,r:.12,lp:800,lpEnv:4800,lpDec:.24,g:.75},
    lead:{n:'Lead',cat:'Synth',osc:[['square',1,-6,.5],['sawtooth',1,6,.5]],a:.01,d:.2,s:.8,r:.2,lp:2600,lpEnv:1800,lpDec:.2,vib:[5.5,10,.3],g:.55},
    pad:{n:'Pad',cat:'Synth',osc:[['triangle',1,-5,.6],['triangle',1,5,.6],['sine',.5,0,.4]],a:.8,d:.5,s:.7,r:1.2,lp:1800,lpEnv:0,g:.65},
    choir:{n:'Koro (aaa)',cat:'Synth',osc:[['sawtooth',1,-7,.5],['sawtooth',1,7,.5]],formants:[800,1150,2900],a:.35,d:.4,s:.85,r:.6,lp:4000,lpEnv:0,vib:[5,9,.4],g:.9},
    bass:{n:'Bas',cat:'Bas',osc:[['sine',1,0,.9],['square',1,0,.22]],a:.005,d:.25,s:.65,r:.1,lp:650,lpEnv:600,lpDec:.15,g:1.05},
    ebass:{n:'Elektrik bas',cat:'Bas',ks:{damp:.9975,bright:.28,len:2.4},osc:[['sine',1,0,.25]],a:.002,d:1.8,s:.5,r:.12,lp:900,lpEnv:0,g:1.5},
    sub:{n:'Sub 808',cat:'Bas',osc:[['sine',1,0,1]],a:.002,d:1.2,s:0,r:.5,lp:300,lpEnv:0,g:1.1}
  };
  const CATS=['Tuşlu','Yaylı','Telli','Üflemeli','Vurmalı','Synth','Bas'];

  const distCurves=new Map();
  function distCurve(a){const k=Math.round(a*20);if(!distCurves.has(k)){const n=1024,c=new Float32Array(n),g=1+a*30;for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(g*x)/Math.tanh(g)}distCurves.set(k,c)}return distCurves.get(k)}

  function synthVoice(c,out,sp,midi,t,vel){
    const f=Theory.freq(midi),peak=vel*sp.g*(sp.ks?1:1.2/Math.sqrt(Math.max(1,sp.osc.length)));
    const e=c.createGain();
    e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(peak,t+sp.a);e.gain.setTargetAtTime(peak*sp.s,t+sp.a,Math.max(.01,sp.d/3));
    const src=c.createGain(),stops=[];
    const filtNode=filt(c,'lowpass',1000,sp.q??.8),base=sp.kt===false?sp.lp:Math.max(sp.lp,f*3);
    filtNode.frequency.setValueAtTime(base+(sp.lpEnv||0),t);if(sp.lpEnv)filtNode.frequency.setTargetAtTime(base,t,Math.max(.01,(sp.lpDec||.3)/3));
    let tail=src;
    if(sp.dist){const sh=c.createWaveShaper();sh.curve=distCurve(sp.dist);sh.oversample='2x';src.connect(sh);tail=sh}
    if(sp.formants){const sum=c.createGain();sp.formants.forEach(fr=>{const b=filt(c,'bandpass',fr,5);tail.connect(b);b.connect(sum)});sum.connect(filtNode)}
    else tail.connect(filtNode);
    filtNode.connect(e);e.connect(out);
    const oscs=[];
    let lfo=null,lfoG=null;
    if(sp.vib&&sp.vib[1]>0){lfo=c.createOscillator();lfo.frequency.value=sp.vib[0];lfoG=c.createGain();lfoG.gain.setValueAtTime(0,t);lfoG.gain.linearRampToValueAtTime(sp.vib[1],t+(sp.vib[2]||.2)+.3);lfo.connect(lfoG);lfo.start(t);stops.push(lfo)}
    if(sp.ks){
      const k=ksBuf(c,midi,{...sp.ks,id:sp.id}),s=c.createBufferSource();s.buffer=k.buf;s.playbackRate.value=k.rate;s.connect(src);s.start(t);stops.push(s);
    }
    sp.osc.forEach(([ty,mu,de,ga],i)=>{
      const o=c.createOscillator();o.type=ty;o.frequency.value=f*mu;o.detune.value=de;
      const g=c.createGain();g.gain.value=ga;o.connect(g);g.connect(src);o.start(t);stops.push(o);oscs.push(o);
      if(lfoG)lfoG.connect(o.detune);
      if(i===0&&sp.fm){const m=c.createOscillator();m.frequency.value=f*sp.fm.r;const mg=c.createGain();mg.gain.setValueAtTime(sp.fm.idx*f*sp.fm.r,t);mg.gain.setTargetAtTime(sp.fm.idx*f*sp.fm.r*.04,t,sp.fm.dec/3);m.connect(mg);mg.connect(o.frequency);m.start(t);stops.push(m)}
    });
    if(sp.noise&&sp.noise.g>0){const n=nz(c,t,0,true),b=filt(c,'bandpass',sp.noise.f,1),g=c.createGain();g.gain.value=sp.noise.g;n.connect(b);b.connect(g);g.connect(src);stops.push(n)}
    let done=false;
    return{release(tt){if(done)return;done=true;tt=Math.max(tt,c.currentTime);const g=e.gain;
      if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(tt);else g.cancelScheduledValues(tt);
      g.setTargetAtTime(0,tt,Math.max(.01,sp.r/3));stops.forEach(o=>{try{o.stop(tt+sp.r*2+.05)}catch(e){}})}};
  }
  function sampleVoice(c,out,buf,midi,t,vel){
    const s=c.createBufferSource();s.buffer=buf;s.playbackRate.value=2**((midi-60)/12);
    const g=c.createGain();g.gain.value=vel;s.connect(g);g.connect(out);s.start(t);
    const long=buf.duration>3;
    return{release(tt){if(!long)return;tt=Math.max(tt,c.currentTime);g.gain.setTargetAtTime(0,tt,.05);try{s.stop(tt+.4)}catch(e){}}};
  }
  /* kullanıcı ayarlı ses = hazır ses + üzerine yazılan alanlar */
  function spec(instId,patch){
    const base=INSTR[instId]||INSTR.synth,p=patch||{};
    if(!patch)return{...base,id:instId};
    const sp={...base,id:instId+'*'};
    ['a','d','s','r','lp','q','lpEnv','lpDec','g','dist'].forEach(k=>{if(p[k]!=null)sp[k]=p[k]});
    if(p.lp!=null)sp.kt=false;
    if(p.vibDepth!=null)sp.vib=[p.vibRate||5,p.vibDepth,.3];
    if(!sp.ks&&(p.wave||p.wave2)){
      const w1=p.wave||(base.osc[0]&&base.osc[0][0])||'sawtooth',det=p.detune??6,o=[[w1,1,-det,.6],[w1,1,det,.6]];
      if(p.wave2&&p.wave2!=='none')o.push([p.wave2,p.interval||1,0,(p.mix??.5)]);
      sp.osc=o;sp.fm=null;
    }
    return sp;
  }
  function playNote(c,out,track,midi,t,dur,vel,samples){
    const smp=track.inst==='sample'?samples[track.sampleId]:null;
    const v=smp?sampleVoice(c,out,smp.buffer,midi,t,vel):synthVoice(c,out,spec(track.inst==='sample'?'synth':track.inst,track.patch),midi,t,vel);
    if(isFinite(dur))v.release(t+dur);
    return v;
  }

  /* ===== perde tespiti (otokorelasyon + oktav hatası düzeltme + parabolik yumuşatma) ===== */
  function detectPitch(d,sr,i0,N,thr=.01){
    let e0=0;for(let i=0;i<N;i++)e0+=d[i0+i]*d[i0+i];if(Math.sqrt(e0/N)<thr)return 0;
    const minL=Math.floor(sr/1000),maxL=Math.min(Math.floor(sr/65),N-200),rs=new Float32Array(maxL+2);let best=0;
    for(let L=minL;L<=maxL;L++){let c=0,e1=0,e2=0;for(let i=0;i<N-L;i++){const a=d[i0+i],b=d[i0+i+L];c+=a*b;e1+=a*a;e2+=b*b}rs[L]=c/Math.sqrt(e1*e2+1e-9);if(rs[L]>best)best=rs[L]}
    if(best<.6)return 0;
    let bl=0;for(let L=minL+1;L<maxL;L++){if(rs[L]>=best*.93&&rs[L]>=rs[L-1]&&rs[L]>=rs[L+1]){bl=L;break}}
    if(!bl)return 0;
    const a=rs[bl-1],b=rs[bl],c2=rs[bl+1],den=a-2*b+c2,sh=den?.5*(a-c2)/den:0;
    return sr/(bl+sh);
  }
  /* tane tane (granüler) değişken perde kaydırma */
  function pitchShiftVar(inp,ratioAt,N,H){
    const out=new Float32Array(inp.length),ws=new Float32Array(inp.length),win=new Float32Array(N);
    for(let i=0;i<N;i++)win[i]=.5-.5*Math.cos(2*Math.PI*i/N);
    let p=0;
    for(let o=0;o<inp.length;o+=H){
      const r=ratioAt(o),pi=Math.floor(p);
      for(let k=0;k<N;k++){const oi=o+k;if(oi>=out.length)break;const ii=pi+k;const x=(ii>=0&&ii<inp.length)?inp[ii]:0;out[oi]+=x*win[k];ws[oi]+=win[k]}
      p+=H*r;
    }
    for(let i=0;i<out.length;i++)out[i]=ws[i]>1e-3?out[i]/ws[i]:0;
    return out;
  }
  /* ton düzeltme: ölçüye kilitle, hız = geçiş süresi (ms), miktar = 0..1 */
  async function autotune(d,sr,o,onProgress){
    const N=1280,H=512,st=Theory.SCALES[o.scale].st,nF=Math.max(1,Math.floor((d.length-N)/H)+1),hopS=H/sr;
    const mIn=new Float32Array(nF),mOut=new Float32Array(nF),raw=new Float32Array(nF);
    for(let j=0;j<nF;j++){
      if(j%10===0){onProgress&&onProgress(j/nF);await new Promise(r=>setTimeout(r,0))}
      const f=detectPitch(d,sr,j*H,N);raw[j]=f?Theory.midiOfFreq(f):0;
    }
    /* tek kare sapmalarını ortanca süzgeçle ele */
    for(let j=0;j<nF;j++){const w=[raw[Math.max(0,j-1)],raw[j],raw[Math.min(nF-1,j+1)]].filter(x=>x>0);mIn[j]=raw[j]>0&&w.length>=2?w.sort((a,b)=>a-b)[Math.floor(w.length/2)]:0}
    const alpha=o.speed<=0?1:1-Math.exp(-hopS/(o.speed/1000));
    let cur=0;const rat=new Float32Array(nF);
    for(let j=0;j<nF;j++){
      const m=mIn[j];let tgt=0;
      if(m>0){let best=null,bd=99;for(let k=Math.round(m)-3;k<=Math.round(m)+3;k++){if(!st.includes(Theory.mod(k-o.key,12)))continue;const dd=Math.abs(k-m);if(dd<bd){bd=dd;best=k}}
        if(best!=null)tgt=Math.max(-12,Math.min(12,(best-m)*o.amount));
        cur+=(tgt-cur)*alpha;mOut[j]=m+cur;
      }else{cur*=.8;mOut[j]=0}
      rat[j]=Math.pow(2,cur/12);
    }
    const out=pitchShiftVar(d,oo=>{const x=oo/H,i=Math.floor(x),fr=x-i,a=rat[Math.min(i,nF-1)],c=rat[Math.min(i+1,nF-1)];return a+(c-a)*fr},1024,256);
    let pi=0,po=0;for(let i=0;i<d.length;i++)pi=Math.max(pi,Math.abs(d[i]));for(let i=0;i<out.length;i++)po=Math.max(po,Math.abs(out[i]));
    const g=po>0?pi/po:1;for(let i=0;i<out.length;i++)out[i]*=g;
    onProgress&&onProgress(1);
    return{data:out,before:mIn,after:mOut,hop:hopS};
  }
  return{INSTR,CATS,KITS,spec,playNote,synthVoice,sampleVoice,detectPitch,autotune,filt,osc,env,nz};
})();
