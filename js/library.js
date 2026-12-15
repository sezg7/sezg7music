'use strict';
/* sezg7music · hazır parçalar, akor dizileri, davul kalıpları ve parça üreteci */
const Library=(()=>{
  const T=Theory;
  /* davul kalıpları: satır = kit sırası (0 kick,1 snare,2 clap/rim,3 hat,4 open hat,5 tom,6 ride,7 perküsyon) */
  const DRUMPATS={
    lofi:{n:'Lo-fi',p:[[0,[0,7,10]],[1,[4,12]],[3,[2,6,10,14]]]},
    boom:{n:'Boom bap',p:[[0,[0,6,10]],[1,[4,12]],[3,[0,2,4,6,8,10,12,14]],[4,[14]]]},
    house:{n:'Dört vuruş',p:[[0,[0,4,8,12]],[2,[4,12]],[3,[2,6,10,14]],[4,[6,14]]]},
    pop:{n:'Pop',p:[[0,[0,8,10]],[1,[4,12]],[3,[0,2,4,6,8,10,12,14]]]},
    ambient:{n:'Seyrek',p:[[6,[0,8]],[0,[0]],[3,[14]]]},
    trap:{n:'Trap',p:[[0,[0,7,10]],[1,[8]],[2,[8]],[3,[0,2,4,6,8,10,12,14,15]],[4,[14]]]},
    synth:{n:'Synthwave',p:[[0,[0,4,8,12]],[1,[4,12]],[3,[2,6,10,14]],[5,[15]]]},
    bossa:{n:'Bossa nova',p:[[0,[0,6,8,14]],[2,[3,6,10,13]],[3,[0,2,4,6,8,10,12,14]]]},
    rock:{n:'Rock',p:[[0,[0,8,10]],[1,[4,12]],[3,[0,2,4,6,8,10,12,14]],[6,[]]]},
    reggae:{n:'One drop',p:[[0,[8]],[1,[8]],[3,[0,2,4,6,8,10,12,14]],[2,[4,12]]]},
    maksum:{n:'Maksum 4/4',p:[[0,[0,8]],[1,[2,6,12]],[2,[4,10,14]],[3,[]]]}
  };
  const PROGS=[
    {id:'p1',n:'Pop klasiği',d:[0,4,5,3],t:'I V vi IV'},
    {id:'p2',n:'50\'ler',d:[0,5,3,4],t:'I vi IV V'},
    {id:'p3',n:'Caz turnike',d:[1,4,0,5],t:'ii V I vi',seventh:true},
    {id:'p4',n:'Hüzünlü',d:[5,3,0,4],t:'vi IV I V'},
    {id:'p5',n:'Epik minör',d:[0,5,2,6],t:'i VI III VII'},
    {id:'p6',n:'Andaluz inişi',d:[0,6,5,4],t:'i VII VI V'},
    {id:'p7',n:'Rock',d:[0,3,4,3],t:'I IV V IV'},
    {id:'p8',n:'Sakin dönüş',d:[0,2,3,4],t:'I iii IV V',seventh:true},
    {id:'p9',n:'Hicaz seyri',d:[0,1,0,3],t:'I II I iv'}
  ];
  /* hazır parçalar */
  const SONGS=[
    {id:'lofi',name:'Lo-fi Sabah',tag:'Sakin',bpm:78,swing:.22,key:0,scale:'major',prog:[0,5,3,4],progB:[3,4,2,5],seventh:true,chord:'epiano',mel:'vibes',bass:'bass',kit:'lofi',drum:'lofi',density:.45,bassPat:[[0,4],[8,3]],chordPat:[[0,14],[10,4]],desc:'Yumuşak e-piyano, vibrafon, tozlu davul',color:0},
    {id:'boom',name:'Boom Bap',tag:'Hip-hop',bpm:90,swing:.12,key:9,scale:'minor',prog:[5,3,0,4],progB:[0,5,3,4],seventh:false,chord:'piano',mel:'pluck',bass:'bass',kit:'standard',drum:'boom',density:.55,bassPat:[[0,3],[6,2],[10,3],[14,2]],chordPat:[[0,15]],desc:'Sert davul, minör melodi',color:1},
    {id:'house',name:'Gece Dansı',tag:'House',bpm:124,swing:0,key:7,scale:'major',prog:[0,4,5,3],progB:[3,4,0,5],seventh:false,chord:'synth',mel:'pluck',bass:'bass',kit:'standard',drum:'house',density:.45,bassPat:[[2,2],[6,2],[10,2],[14,2]],chordPat:[[2,2],[6,2],[10,2],[14,2]],desc:'Dört vuruş, pompalayan bas',color:2},
    {id:'pop',name:'Pop Yükseliş',tag:'Pop',bpm:112,swing:.03,key:7,scale:'major',prog:[0,4,5,3],progB:[3,0,4,5],seventh:false,chord:'strings',mel:'lead',bass:'bass',kit:'acoustic',drum:'pop',density:.8,bassPat:[[0,6],[8,6]],chordPat:[[0,15]],desc:'Parlak akorlar, akılda kalan melodi',color:3},
    {id:'ambient',name:'Sis ve Yıldız',tag:'Ambient',bpm:70,swing:0,key:2,scale:'major',prog:[5,3,0,4],progB:[3,4,5,0],seventh:true,chord:'pad',mel:'bell',bass:'sub',kit:'lofi',drum:'ambient',density:.25,bassPat:[[0,15]],chordPat:[[0,16]],desc:'Geniş pad, seyrek vuruşlar',color:4},
    {id:'trap',name:'Gece Vardiyası',tag:'Trap',bpm:140,swing:0,key:0,scale:'minor',prog:[0,5,2,6],progB:[5,6,0,0],seventh:false,chord:'epiano',mel:'bell',bass:'sub',kit:'k808',drum:'trap',density:.4,bassPat:[[0,6],[7,3],[10,5]],chordPat:[[0,7],[8,7]],desc:'808 bas, hızlı hi-hat',color:1},
    {id:'synth',name:'Neon Otoyol',tag:'Synthwave',bpm:100,swing:0,key:9,scale:'minor',prog:[0,5,2,6],progB:[5,6,0,4],seventh:false,chord:'synth',mel:'lead',bass:'bass',kit:'standard',drum:'synth',density:.6,bassPat:[[0,2],[2,2],[4,2],[6,2],[8,2],[10,2],[12,2],[14,2]],chordPat:[[0,8],[8,8]],arp:false,desc:'Sekizlik bas, parlak lead',color:3},
    {id:'bossa',name:'Kıyıda Bossa',tag:'Bossa nova',bpm:130,swing:.04,key:2,scale:'major',prog:[1,4,0,5],progB:[3,4,0,0],seventh:true,chord:'nylon',mel:'flute',bass:'bass',kit:'acoustic',drum:'bossa',density:.5,bassPat:[[0,3],[6,2],[8,3],[14,2]],chordPat:[[0,3],[3,3],[6,2],[10,3],[13,3]],desc:'Naylon gitar, dörtlü akorlar, flüt',color:2},
    {id:'rock',name:'Garaj Provası',tag:'Rock',bpm:124,swing:0,key:4,scale:'major',prog:[0,3,4,3],progB:[3,4,0,4],power:true,chord:'eguitar',mel:'eguitar',bass:'ebass',kit:'acoustic',drum:'rock',density:.5,bassPat:[[0,2],[2,2],[4,2],[6,2],[8,2],[10,2],[12,2],[14,2]],chordPat:[[0,3],[4,3],[8,3],[12,3]],desc:'Güç akorları, elektro gitar',color:1},
    {id:'hicaz',name:'Hicaz Akşamı',tag:'Doğu',bpm:96,swing:0,key:2,scale:'hicaz',prog:[0,1,0,3],progB:[3,1,0,0],seventh:false,chord:'strings',mel:'saz',bass:'bass',kit:'darbuka',drum:'maksum',density:.55,bassPat:[[0,3],[8,3]],chordPat:[[0,15]],desc:'Saz, yaylılar, darbuka',color:0},
    {id:'reggae',name:'Plaj Reggae',tag:'Reggae',bpm:76,swing:.08,key:7,scale:'major',prog:[0,3,0,4],progB:[3,3,0,4],seventh:false,chord:'org',mel:'clarinet',bass:'bass',kit:'standard',drum:'reggae',density:.4,bassPat:[[0,3],[6,2],[10,3]],chordPat:[[2,2],[6,2],[10,2],[14,2]],desc:'Org vuruşları, yumuşak bas',color:2},
    {id:'ballad',name:'Akustik Akşam',tag:'Balad',bpm:84,swing:0,key:0,scale:'major',prog:[0,4,5,3],progB:[3,4,0,5],seventh:false,chord:'guitar',mel:'violin',bass:'ebass',kit:'acoustic',drum:'ambient',density:.4,bassPat:[[0,8],[8,8]],chordPat:null,arp:true,desc:'Parmak tekniği gitar, keman',color:4},
    {id:'cine',name:'Sinematik Gölge',tag:'Film müziği',bpm:60,swing:0,key:9,scale:'minor',prog:[0,5,2,6],progB:[5,3,0,4],seventh:true,chord:'strings',mel:'cello',bass:'sub',kit:'lofi',drum:'ambient',density:.2,bassPat:[[0,16]],chordPat:[[0,16]],desc:'Geniş yaylılar, çello',color:5}
  ];
  const mod=T.mod;
  const emptyGrid=()=>Array.from({length:8},()=>Array(64).fill(0));
  const rng=Math.random;

  function drumGrid(patId,variant){
    const g=emptyGrid(),pat=DRUMPATS[patId].p;
    for(let b=0;b<4;b++){
      const o=b*16;
      pat.forEach(([r,st])=>{
        if(variant==='C'&&r!==0&&r!==3&&r!==6)return;
        st.forEach(s=>{if(variant==='C'&&r===3&&s%4)return;g[r][o+s]=1});
      });
      if(variant==='B'){
        if(b%2)g[4][o+14]=1;
        if(b===3){g[1][o+13]=g[1][o+14]=g[1][o+15]=1;g[5][o+12]=1}
        if(b===0)g[6][o]=1;
      }
      if(variant==='A'&&b===3&&patId!=='ambient'&&patId!=='reggae'&&patId!=='maksum')g[4][o+14]=1;
    }
    return g;
  }
  function chordNotes(s,deg,sec){
    const key=s.key;
    if(s.power){const r=48+key+T.steps7(s.scale)[mod(deg,7)];return[r,r+7,r+12]}
    return T.diatonic(s.scale,key,deg,!!s.seventh).notes;
  }
  function build(s,key=s.key){
    s={...s,key};
    const sec={A:{prog:s.prog,dens:s.density},B:{prog:s.progB||s.prog,dens:Math.min(1,s.density+.25)},C:{prog:s.prog,dens:0}};
    const pats={drum:[],bass:[],chord:[],mel:[]};
    ['A','B','C'].forEach((k,pi)=>{
      const pr=sec[k].prog;
      const voiced=T.voiceLead(pr.map(d=>chordNotes(s,d,k)),s.power?40:54,s.power?64:76);
      const chords=[],bass=[],mel=[];
      pr.forEach((d,b)=>{
        const o=b*16,notes=voiced[b];
        if(s.arp){
          const order=[0,1,2,1,notes.length>3?3:2,1,2,1];
          for(let i=0;i<8;i++){const m=notes[order[i]%notes.length];chords.push({s:o+i*2,l:k==='C'?4:2,m:i===0?m-12:m,v:k==='B'?.72:.6});if(k==='C'&&i>=3)break}
        }else{
          const pat=k==='C'?[[0,16]]:(k==='B'&&s.chordPat&&s.chordPat.length<3?s.chordPat.concat([[8,6]]).slice(0,3):s.chordPat);
          notes.forEach(m=>pat.forEach(([st,l])=>chords.push({s:o+st,l:Math.min(l,16-st),m,v:k==='B'?.68:.58})));
        }
        const root=48+s.key+T.steps7(s.scale)[mod(d,7)]-24-(mod(48+s.key+T.steps7(s.scale)[mod(d,7)],12)>6?0:0);
        const bm=root<28?root+12:root;
        const bp=k==='C'?[[0,16]]:s.bassPat;
        bp.forEach(([st,l],i)=>bass.push({s:o+st,l:Math.min(l,16-st),m:(k==='B'&&i===bp.length-1&&bp.length>2)?bm+12:bm,v:.85}));
      });
      if(k!=='C'){
        const m=T.makeMelody({key:s.key,scale:s.scale,degs:pr,bars:4,density:sec[k].dens,center:k==='B'?76:72,rng});
        mel.push(...m);
      }
      pats.drum.push(drumGrid(s.drum,k));pats.bass.push({notes:bass,grid:emptyGrid()});pats.chord.push({notes:chords,grid:emptyGrid()});pats.mel.push({notes:mel,grid:emptyGrid()});
    });
    const blank=()=>({notes:[],grid:emptyGrid()});
    const wrapDrum=pats.drum.map(g=>({notes:[],grid:g}));
    wrapDrum.push(blank());[pats.bass,pats.chord,pats.mel].forEach(a=>a.push(blank()));
    return{bpm:s.bpm,swing:s.swing,bars:4,key,scale:s.scale,chain:[2,0,0,1,1,0],mode:'song',kit:s.name+' · '+s.bpm+' BPM · '+T.pcName(key)+' '+T.SCALES[s.scale].n.toLowerCase(),
      tracks:[
        {name:'Davul',kind:'drum',color:0,vol:.85,drumKit:s.kit,pats:wrapDrum},
        {name:'Bas',inst:s.bass,color:1,vol:.85,pats:pats.bass},
        {name:s.chord==='guitar'||s.chord==='nylon'||s.chord==='eguitar'?'Gitar':'Akor',inst:s.chord,color:2,vol:.7,pats:pats.chord},
        {name:'Melodi',inst:s.mel,color:3,vol:.62,pats:pats.mel}]};
  }
  /* seçili kanala akor / bas / melodi yazan üreteçler (tek kalıp, 4 ölçü) */
  function writeChords(prog,key,scale,opts={}){
    const out=[],voiced=T.voiceLead(prog.d.map(d=>T.diatonic(scale,key,d,!!(opts.seventh??prog.seventh)).notes),52,74);
    prog.d.forEach((d,b)=>voiced[b].forEach(m=>out.push({s:b*16,l:opts.arp?2:14,m,v:.65},...(opts.arp?[]:[{s:b*16+10,l:4,m,v:.55}]))));
    return out;
  }
  function writeBass(prog,key,scale){
    const out=[];prog.d.forEach((d,b)=>{const r=36+key+T.steps7(scale)[mod(d,7)];const rr=r<33?r+12:r;
      out.push({s:b*16,l:3,m:rr,v:.9},{s:b*16+6,l:2,m:rr,v:.8},{s:b*16+10,l:3,m:rr,v:.85},{s:b*16+14,l:2,m:rr+12,v:.7})});
    return out;
  }
  return{SONGS,PROGS,DRUMPATS,build,drumGrid,writeChords,writeBass,emptyGrid};
})();
