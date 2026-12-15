'use strict';
/* sezg7music · müzik teorisi: ölçekler, nota adları, akorlar, melodi üretimi */
const Theory=(()=>{
  const SCALES={
    major:{n:'Majör',st:[0,2,4,5,7,9,11],parent:'major'},
    minor:{n:'Doğal minör',st:[0,2,3,5,7,8,10],parent:'minor'},
    harmonic:{n:'Armonik minör',st:[0,2,3,5,7,8,11],parent:'harmonic'},
    dorian:{n:'Dorian',st:[0,2,3,5,7,9,10],parent:'dorian'},
    mixolydian:{n:'Miksolidyen',st:[0,2,4,5,7,9,10],parent:'mixolydian'},
    hicaz:{n:'Hicaz (12 sese yaklaştırılmış)',st:[0,1,4,5,7,8,10],parent:'hicaz'},
    majpent:{n:'Majör pentatonik',st:[0,2,4,7,9],parent:'major'},
    minpent:{n:'Minör pentatonik',st:[0,3,5,7,10],parent:'minor'},
    blues:{n:'Blues',st:[0,3,5,6,7,10],parent:'minor'}
  };
  const cfg={a4:440,style:'letter',key:0,scale:'major'};
  const SHARP=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const FLAT=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
  const SOL={C:'Do',D:'Re',E:'Mi',F:'Fa',G:'Sol',A:'La',B:'Si'};
  const FLAT_MAJOR=[5,10,3,8,1,6];
  const MAJ_OFFSET={major:0,minor:3,harmonic:3,dorian:10,mixolydian:5,hicaz:3,majpent:0,minpent:3,blues:3};
  const mod=(n,m)=>((n%m)+m)%m;
  const useFlats=()=>FLAT_MAJOR.includes((cfg.key+(MAJ_OFFSET[cfg.scale]||0))%12);
  function pcName(pc){
    const b=(useFlats()?FLAT:SHARP)[mod(pc,12)];
    return cfg.style==='solfege'?SOL[b[0]]+b.slice(1):b;
  }
  const midiName=m=>pcName(m)+(Math.floor(m/12)-1);
  const freq=m=>cfg.a4*Math.pow(2,(m-69)/12);
  const midiOfFreq=f=>69+12*Math.log2(f/cfg.a4);
  const inScale=(m,key=cfg.key,scale=cfg.scale)=>SCALES[scale].st.includes(mod(m-key,12));
  const steps7=scale=>SCALES[SCALES[scale].parent].st;
  /* i. derece: yedili ölçek üzerinde oktav taşmalı sıra */
  const degNote=(st,i)=>st[mod(i,7)]+12*Math.floor(i/7);

  const CHORDS=[
    ['','Majör',[0,4,7]],['m','Minör',[0,3,7]],['dim','Azaltılmış',[0,3,6]],['aug','Artırılmış',[0,4,8]],
    ['sus2','sus2',[0,2,7]],['sus4','sus4',[0,5,7]],['7','Dominant 7',[0,4,7,10]],['maj7','Majör 7',[0,4,7,11]],
    ['m7','Minör 7',[0,3,7,10]],['m7b5','Yarı azaltılmış',[0,3,6,10]],['dim7','Azaltılmış 7',[0,3,6,9]],
    ['6','Majör 6',[0,4,7,9]],['m6','Minör 6',[0,3,7,9]],['5','Güç akoru',[0,7]]
  ];
  function detectChord(midis){
    if(!midis.length)return null;
    const sorted=[...midis].sort((a,b)=>a-b),bass=mod(sorted[0],12);
    const pcs=[...new Set(sorted.map(m=>mod(m,12)))];
    if(pcs.length<2)return{name:midiName(sorted[0]),root:pcs[0],notes:1};
    let best=null;
    for(const r of pcs){
      const rel=pcs.map(p=>mod(p-r,12)).sort((a,b)=>a-b).join(',');
      for(const[sym,,iv]of CHORDS){
        if(iv.join(',')===rel){
          const score=(r===bass?2:0)+(sym===''||sym==='m'?1:0)-(sym==='5'?1:0);
          if(!best||score>best.score)best={score,r,sym};
        }
      }
    }
    if(!best)return{name:pcs.map(pcName).join(' '),root:bass,notes:pcs.length};
    return{name:pcName(best.r)+best.sym+(best.r!==bass?'/'+pcName(bass):''),root:best.r,notes:pcs.length};
  }
  function chordNotes(rootMidi,sym){const c=CHORDS.find(x=>x[0]===sym)||CHORDS[0];return c[2].map(i=>rootMidi+i)}

  /* ölçü içi akor: deg=0..6, base=tonik midi */
  function diatonic(scale,key,deg,seventh,base){
    const st=steps7(scale),b=base??(48+key);
    const idx=[0,2,4].concat(seventh?[6]:[]).map(k=>degNote(st,deg+k));
    const notes=idx.map(i=>b+i);
    const third=idx[1]-idx[0],fifth=idx[2]-idx[0];
    const R=['I','II','III','IV','V','VI','VII'][deg%7];
    let q='maj';
    if(third===3&&fifth===7)q='min';else if(third===3&&fifth===6)q='dim';else if(third===4&&fifth===8)q='aug';
    let roman=q==='min'||q==='dim'?R.toLowerCase():R;
    if(q==='dim')roman+='°';if(q==='aug')roman+='+';
    if(seventh){const s=idx[3]-idx[0];
      if(q==='maj')roman+=s===11?'maj7':'7';else if(q==='min')roman+='7';
      else if(q==='dim')roman=roman.replace('°','')+(s===9?'°7':'ø7');}
    const rootPc=mod(key+st[mod(deg,7)],12);
    return{notes,roman,rootPc,quality:q,name:detectChord(notes).name};
  }
  /* ses yönlendirmeli akor dizilimi: önceki akora en yakın çevrim */
  function voiceLead(chords,lo=52,hi=74){
    let prev=null;
    return chords.map(ch=>{
      let n=[...ch].sort((a,b)=>a-b);
      while(n[n.length-1]>hi)n=n.map(m=>m-12);
      while(n[0]<lo)n=n.map(m=>m+12);
      if(prev){
        const cen=a=>a.reduce((s,x)=>s+x,0)/a.length,pc=cen(prev);
        let best=n,bd=Math.abs(cen(n)-pc),cur=n;
        for(let i=0;i<n.length*2;i++){
          cur=[...cur.slice(1),cur[0]+12];
          const cand=cur[cur.length-1]>hi?cur.map(m=>m-12):cur;
          const d=Math.abs(cen(cand)-pc);if(d<bd&&cand[0]>=lo-4&&cand[cand.length-1]<=hi+4){bd=d;best=cand}
        }
        n=best;
      }
      prev=n;return n;
    });
  }

  /* ritim kalıpları: [adım, uzunluk] */
  const RHY={
    sparse:[[[0,6],[8,6]],[[0,4],[6,2],[8,8]],[[0,3],[4,4],[10,6]],[[2,4],[8,4],[12,4]]],
    mid:[[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4]],[[0,3],[3,1],[4,2],[8,3],[11,1],[12,4]],[[0,2],[3,1],[6,2],[8,2],[11,1],[12,4]]],
    dense:[[[0,2],[2,1],[3,1],[4,2],[6,2],[8,2],[10,1],[11,1],[12,2],[14,2]],[[0,2],[2,2],[4,2],[6,2],[8,2],[10,2],[12,2],[14,2]]]
  };
  const pick=(a,r)=>a[Math.floor(r()*a.length)];
  /* kurallı melodi: güçlü vuruşta akor sesi, zayıfta ölçek komşusu, ark konturu, tonikte çözülme */
  function makeMelody({key,scale,degs,bars=4,density=.5,center=72,rng=Math.random,steps=16}){
    const st=SCALES[scale].st,st7=steps7(scale);
    const pool=[];for(let m=center-10;m<=center+11;m++)if(inScale(m,key,scale))pool.push(m);
    const near=(set,t)=>set.reduce((b,x)=>Math.abs(x-t)<Math.abs(b-t)?x:b,set[0]);
    const kind=density<.35?'sparse':density<.7?'mid':'dense';
    const r0=pick(RHY[kind],rng),r1=pick(RHY[kind],rng);
    const out=[];let prev=near(pool,center);
    for(let b=0;b<bars;b++){
      const ch=diatonic(scale,key,degs[b%degs.length],false,48+key).notes.map(m=>mod(m,12));
      const chordPool=pool.filter(m=>ch.includes(mod(m,12)));
      const rh=b%2===0?r0:r1,last=b===bars-1;
      const target=b<bars/2?center+4:center-2;
      rh.forEach(([pos,len],i)=>{
        let m;
        const strong=pos%4===0;
        const lastEv=last&&i===rh.length-1;
        if(lastEv){m=near(pool.filter(x=>mod(x-key,12)===0),prev)}
        else if(strong){
          const cand=chordPool.filter(x=>Math.abs(x-prev)<=5);
          m=(cand.length&&rng()<.85?pick(cand,rng):near(chordPool,prev+(target-prev)*.2));
        }else{
          const k=pool.indexOf(near(pool,prev)),dir=rng()<.7?(target>prev?1:-1):(rng()<.5?1:-1),stepN=rng()<.75?1:2;
          m=pool[Math.max(0,Math.min(pool.length-1,k+dir*stepN))];
        }
        prev=m;
        out.push({s:b*steps+pos,l:Math.max(1,Math.min(len,steps-pos)),m,v:+(strong?.88:.72).toFixed(2)});
      });
    }
    return out;
  }
  return{SCALES,cfg,CHORDS,pcName,midiName,freq,midiOfFreq,inScale,steps7,diatonic,detectChord,chordNotes,voiceLead,makeMelody,mod,
    SHARP,FLAT};
})();
