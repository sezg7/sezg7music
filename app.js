/* app.js - corrected: reliable wiring order, theme, play/stop, keyboard, MIDI, auth, drum pads */
(function(){
  const qs = s => document.querySelector(s);
  const qsa = s => Array.from(document.querySelectorAll(s));
  const USERS_KEY = "sezg7_users";
  const CUR_KEY = "sezg7_current";
  const PROJ_KEY = "sezg7_projects";
  const SAMPLES_KEY = "sezg7_samples";
  function readJSON(k,d){ try{ return JSON.parse(localStorage.getItem(k)) || d; }catch(e){ return d; } }
  function writeJSON(k,v){ localStorage.setItem(k, JSON.stringify(v)); }

  // Audio
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();
  const master = audioCtx.createGain(); master.gain.value = 0.95; master.connect(audioCtx.destination);
  const destForRecord = audioCtx.createMediaStreamDestination(); master.connect(destForRecord);

  function midiToFreq(m){ return 440 * Math.pow(2,(m-69)/12); }

  // Basic synth voice
  function playVoiceSimple(freq,type='sine',dur=0.6,vel=1){
    const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq; o.connect(g); g.connect(master);
    const now = audioCtx.currentTime;
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.95*vel, now+0.01); g.gain.exponentialRampToValueAtTime(0.0001, now+dur);
    o.start(now); o.stop(now+dur+0.02);
  }

  // Drum synth fallbacks
  function kickSynth(){ const now=audioCtx.currentTime; const o=audioCtx.createOscillator(), g=audioCtx.createGain(); o.type='sine'; o.frequency.setValueAtTime(140,now); o.frequency.exponentialRampToValueAtTime(40,now+0.5); g.gain.setValueAtTime(1,now); g.gain.exponentialRampToValueAtTime(0.001,now+0.6); o.connect(g); g.connect(master); o.start(now); o.stop(now+0.7); }
  function snareSynth(){ const now=audioCtx.currentTime; const len=audioCtx.sampleRate*0.15|0; const b=audioCtx.createBuffer(1,len,audioCtx.sampleRate); const d=b.getChannelData(0); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1 - i/len); const s=audioCtx.createBufferSource(); s.buffer=b; const g=audioCtx.createGain(); g.gain.setValueAtTime(0.9,now); g.gain.exponentialRampToValueAtTime(0.0001,now+0.18); s.connect(g); g.connect(master); s.start(now); s.stop(now+0.18); }
  function hihatSynth(){ const now=audioCtx.currentTime; const len=Math.floor(audioCtx.sampleRate*0.05); const b=audioCtx.createBuffer(1,len,audioCtx.sampleRate); const d=b.getChannelData(0); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1 - i/len)*0.7; const s=audioCtx.createBufferSource(); s.buffer=b; const g=audioCtx.createGain(); g.gain.setValueAtTime(0.5,now); g.gain.exponentialRampToValueAtTime(0.0001,now+0.05); s.connect(g); g.connect(master); s.start(now); s.stop(now+0.05); }
  function clapSynth(){ const now=audioCtx.currentTime; const len=audioCtx.sampleRate*0.12|0; const b=audioCtx.createBuffer(1,len,audioCtx.sampleRate); const d=b.getChannelData(0); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1 - i/len); const s=audioCtx.createBufferSource(); s.buffer=b; const g=audioCtx.createGain(); g.gain.setValueAtTime(0.9,now); g.gain.exponentialRampToValueAtTime(0.0001,now+0.12); s.connect(g); g.connect(master); s.start(now); s.stop(now+0.12); }
  function tomSynth(){ const now=audioCtx.currentTime; const o=audioCtx.createOscillator(), g=audioCtx.createGain(); o.type='sine'; o.frequency.setValueAtTime(220,now); o.frequency.exponentialRampToValueAtTime(90,now+0.5); g.gain.setValueAtTime(0.8,now); g.gain.exponentialRampToValueAtTime(0.0001,now+0.6); o.connect(g); g.connect(master); o.start(now); o.stop(now+0.7); }

  const DRUM_MAP = { kick: kickSynth, snare: snareSynth, hihat: hihatSynth, clap: clapSynth, tom: tomSynth, ride: hihatSynth };

  // Build visual keyboard
  const KEY_MIDI = Array.from({length:88}, (_,i)=>21+i);
  const SEMI = ['A','A#','B','C','C#','D','D#','E','F','F#','G','G#'];
  function midiToLabel(m){ const octave = Math.floor(m/12)-1; const note = SEMI[(m-12)%12]; return note+octave; }

  function build88Keyboard(){
    const wrap = qs('#keyboard'); if(!wrap) return; wrap.innerHTML='';
    KEY_MIDI.forEach(m=>{
      const label = midiToLabel(m);
      const isSharp = label.includes('#');
      const el = document.createElement('div');
      el.className = 'key' + (isSharp? ' black':'');
      el.dataset.midi = m;
      el.dataset.freq = midiToFreq(m);
      el.innerHTML = `<div class="label">${label}</div>`;
      el.addEventListener('mousedown', ()=>{ playVoiceSimple(Number(el.dataset.freq)); el.classList.add('pressed'); setTimeout(()=>el.classList.remove('pressed'),120); });
      wrap.appendChild(el);
    });
  }

  // Arranger: create rows. Clicking step immediately toggles & plays.
  function buildArranger(){
    const steps = Math.max(1, Number(qs('#stepsInput')?.value) || 18);
    const arr = qs('#arranger'); if(!arr) return; arr.innerHTML='';
    const drumNames = ['kick','snare','hihat','clap','tom','ride'];
    drumNames.forEach(d=>{
      const row = document.createElement('div'); row.className='row drum-row';
      const lbl = document.createElement('div'); lbl.className='note-label'; lbl.textContent = d; row.appendChild(lbl);
      for(let i=0;i<steps;i++){
        const s = document.createElement('div'); s.className = `step b${i}`; s.dataset.step = i; s.dataset.track = d;
        s.addEventListener('click', ()=>{ s.classList.toggle('active'); const fn = DRUM_MAP[d]; if(fn) fn(); });
        s.addEventListener('contextmenu', e=>{ e.preventDefault(); selectStep(s); });
        row.appendChild(s);
      }
      arr.appendChild(row);
    });
    const pianoNotes = ['C','D','E','F','G','A','B'];
    pianoNotes.reverse().forEach(n=>{
      const row = document.createElement('div'); row.className='row';
      const lbl = document.createElement('div'); lbl.className='note-label'; lbl.textContent = n; row.appendChild(lbl);
      for(let i=0;i<steps;i++){
        const s = document.createElement('div'); s.className = `step b${i}`; s.dataset.step = i; s.dataset.note = n+'4';
        s.addEventListener('click', ()=>{ s.classList.toggle('active'); const note = s.dataset.note; if(note){ const base = note.slice(0,-1); const oct = Number(note.slice(-1)); const map=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']; const idx = map.indexOf(base); const midi = (oct+1)*12 + (idx>=0?idx:0); playVoiceSimple(midiToFreq(midi)); } });
        s.addEventListener('contextmenu', e=>{ e.preventDefault(); selectStep(s); });
        row.appendChild(s);
      }
      arr.appendChild(row);
    });
  }

  function selectStep(el){ qsa('.step.selected').forEach(x=>x.classList.remove('selected')); el.classList.add('selected'); window.__selectedStep = { el: el, step: Number(el.dataset.step), note: el.dataset.note || null, track: el.dataset.track || null }; }

  // Play column and highlight for visual feedback
  function playColumn(i){
    qsa(`#arranger .drum-row .b${i}.active`).forEach(el=>{ const track = el.dataset.track; const fn = DRUM_MAP[track]; if(fn) fn(); });
    qsa(`#arranger .row .b${i}.active[data-note]`).forEach(el=>{ const note = el.dataset.note; if(!note) return; const base = note.slice(0,-1); const oct = Number(note.slice(-1)); const baseMap = {'C':261.63,'C#':277.18,'D':293.66,'D#':311.13,'E':329.63,'F':349.23,'F#':369.99,'G':392,'G#':415.3,'A':440,'A#':466.16,'B':493.88}; const fRef = baseMap[base] || 440; const freq = fRef * Math.pow(2, oct-4); playVoiceSimple(freq); });
  }

  let playTimer = null;
  function startPlay(){
    stopPlay();
    const steps = Math.max(1, Number(qs('#stepsInput')?.value) || 18);
    const bpm = Number(qs('#bpmInput')?.value) || 120;
    const interval = (60/bpm)*1000/4;
    let idx=0;
    playTimer = setInterval(()=>{
      playColumn(idx);
      qsa(`#arranger .b${idx}`).forEach(s=> s.classList.add('playing'));
      setTimeout(()=> qsa(`#arranger .b${idx}`).forEach(s=> s.classList.remove('playing')), Math.max(40, interval-20));
      idx=(idx+1)%steps;
    }, interval);
  }
  function stopPlay(){ if(playTimer){ clearInterval(playTimer); playTimer=null; qsa('.playing').forEach(s=> s.classList.remove('playing')); } }

  // Computer keyboard mapping
  const KEYBOARD_MAP = ['a','w','s','e','d','f','t','g','y','h','u','j','k','o','l','p',';'];
  const activeKeys = new Set();
  function wireComputerKeyboard(){
    document.addEventListener('keydown', (e)=>{
      const k = e.key.toLowerCase();
      if(activeKeys.has(k)) return;
      const idx = KEYBOARD_MAP.indexOf(k);
      if(idx>=0){ const midi = 48 + idx; playVoiceSimple(midiToFreq(midi)); activeKeys.add(k); }
    });
    document.addEventListener('keyup', (e)=> activeKeys.delete(e.key.toLowerCase()));
  }

  // MIDI
  function wireMIDI(){
    if(!navigator.requestMIDIAccess) return;
    navigator.requestMIDIAccess().then(midi=>{
      midi.inputs.forEach(i=> i.onmidimessage = handleMIDIMessage );
      midi.onstatechange = ()=> midi.inputs.forEach(i=> i.onmidimessage = handleMIDIMessage );
    }).catch(()=>{});
  }
  function handleMIDIMessage(ev){
    const [status, note, velocity] = ev.data;
    const cmd = status & 0xf0;
    if(cmd === 144 && velocity>0){ playVoiceSimple(midiToFreq(note),'sine',0.8, velocity/127); }
  }

  // Sample upload and list
  function populateSampleList(){ const wrap = qs('#sampleList'); if(!wrap) return; wrap.innerHTML=''; const samples = readJSON(SAMPLES_KEY, {}); Object.keys(samples).forEach(k=>{ const btn=document.createElement('button'); btn.textContent=k; btn.addEventListener('click', ()=>{ wrap.dataset.selected=k; const a=new Audio(samples[k].data); a.play(); }); wrap.appendChild(btn); }); }
  qs('#sampleUpload')?.addEventListener('change', e=>{ const f = e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ const s = readJSON(SAMPLES_KEY, {}); s[f.name] = { name: f.name, data: r.result }; writeJSON(SAMPLES_KEY, s); populateSampleList(); }; r.readAsDataURL(f); });

  // Drum pads
  function wireDrumPads(){ qsa('.drum-pad').forEach(b=> b.addEventListener('click', ()=>{ const d=b.dataset.drum; const fn = DRUM_MAP[d]; if(fn) fn(); })); }

  // Projects UI
  function populateProjectsList(){ const wrap = qs('#projectsList'); if(!wrap) return; wrap.innerHTML=''; const projects = readJSON(PROJ_KEY, {}); Object.keys(projects).forEach(k=>{ const p=projects[k]; const el=document.createElement('div'); el.className='proj-row'; const meta=document.createElement('div'); meta.innerHTML=`<strong>${k}</strong><div class=\"proj-meta\">${p.owner||'guest'}</div>`; const load=document.createElement('button'); load.textContent='Load'; load.addEventListener('click', ()=> loadProject(k)); const del=document.createElement('button'); del.textContent='Delete'; del.addEventListener('click', ()=>{ if(confirm('Delete?')){ const pr=readJSON(PROJ_KEY, {}); delete pr[k]; writeJSON(PROJ_KEY, pr); populateProjectsList(); } }); el.appendChild(meta); el.appendChild(load); el.appendChild(del); wrap.appendChild(el); }); }
  function saveProject(name){ if(!name) name=prompt('Project name'); if(!name) return; const projects = readJSON(PROJ_KEY, {}); const rows = qsa('#arranger .row'); const arranger=[]; rows.forEach(r=>{ const label = r.querySelector('.note-label')? r.querySelector('.note-label').textContent : ''; const arr = Array.from(r.querySelectorAll('.step')).map(s=> s.classList.contains('active')?1:0); arranger.push({ label, steps: arr }); }); projects[name] = { owner: localStorage.getItem(CUR_KEY) || 'guest', arranger, bpm: Number(qs('#bpmInput').value)||120, steps: Math.max(1, Number(qs('#stepsInput')?.value)||18) }; writeJSON(PROJ_KEY, projects); populateProjectsList(); alert('Saved '+name); }
  function loadProject(name){ const p = readJSON(PROJ_KEY, {})[name]; if(!p) return alert('Not found'); if(p.steps) qs('#stepsInput').value = p.steps; buildArranger(); const rows = qsa('#arranger .row'); p.arranger.forEach((r,i)=>{ const row = rows[i]; if(!row) return; const stepEls = row.querySelectorAll('.step'); r.steps.forEach((v,si)=>{ if(stepEls[si]){ if(v) stepEls[si].classList.add('active'); else stepEls[si].classList.remove('active'); } }); }); qs('#bpmInput').value = p.bpm || 120; alert('Loaded'); }

  // Auth
  function wireAuth(){
    const modal = qs('#accountModal');
    qs('#authBtn')?.addEventListener('click', ()=> modal && modal.setAttribute('aria-hidden','false'));
    qs('#closeAccount')?.addEventListener('click', ()=> modal && modal.setAttribute('aria-hidden','true'));
    qs('#modalSignUp')?.addEventListener('click', ()=>{
      const nick = qs('#modalNick').value.trim(); const pass = qs('#modalPass').value;
      if(!nick||!pass){ qs('#modalMsg').textContent='Enter nickname and password'; return; }
      const u = readJSON(USERS_KEY, {}); if(u[nick]){ qs('#modalMsg').textContent='Nickname exists'; return; }
      u[nick]=pass; writeJSON(USERS_KEY, u); localStorage.setItem(CUR_KEY, nick); qs('#modalMsg').textContent='Signed up'; modal && modal.setAttribute('aria-hidden','true'); updateUserLabel(); populateProjectsList();
    });
    qs('#modalSignIn')?.addEventListener('click', ()=>{
      const nick = qs('#modalNick').value.trim(); const pass = qs('#modalPass').value;
      const u = readJSON(USERS_KEY, {}); if(u[nick] && u[nick]===pass){ localStorage.setItem(CUR_KEY, nick); qs('#modalMsg').textContent='Signed in'; modal && modal.setAttribute('aria-hidden','true'); updateUserLabel(); populateProjectsList(); } else qs('#modalMsg').textContent='Invalid credentials';
    });
    qs('#modalSignOut')?.addEventListener('click', ()=>{ localStorage.removeItem(CUR_KEY); updateUserLabel(); qs('#modalMsg').textContent='Signed out'; });
    updateUserLabel();
  }
  function updateUserLabel(){ qs('#userLabel').textContent = localStorage.getItem(CUR_KEY) || 'Guest'; }

  // Theme + audio resume + steps wiring
  function wireThemeAndGesture(){
    const t = qs('#themeToggle'); const stored = localStorage.getItem('sezg7_theme'); if(stored==='dark') document.body.classList.add('theme-dark');
    if(t){ t.checked = document.body.classList.contains('theme-dark'); t.addEventListener('change', ()=>{ if(t.checked){ document.body.classList.add('theme-dark'); localStorage.setItem('sezg7_theme','dark'); } else { document.body.classList.remove('theme-dark'); localStorage.setItem('sezg7_theme','light'); } }); }
    function resumeOnce(){ if(audioCtx && audioCtx.state==='suspended') audioCtx.resume().catch(()=>{}); document.removeEventListener('pointerdown', resumeOnce); document.removeEventListener('keydown', resumeOnce); }
    document.addEventListener('pointerdown', resumeOnce); document.addEventListener('keydown', resumeOnce);
    const s = qs('#stepsInput'); if(s) s.addEventListener('change', ()=>{ let v = Number(s.value)||18; v = Math.max(8, Math.min(1024, v)); s.value = v; buildArranger(); });
  }

  // init wiring - ensure order: functions defined -> wire -> add handlers
  document.addEventListener('DOMContentLoaded', async ()=>{
    try{ await generateBuiltInSamples(); }catch(e){}
    build88Keyboard(); buildArranger();
    wireDrumPads();
    wireLeftRecorder();
    wireMixRecorder();
    populateSampleList();
    populateProjectsList();
    // tabs
    qsa('.left-tab').forEach(btn=> btn.addEventListener('click', ()=>{ const tab=btn.dataset.tab; qsa('.tab-panel').forEach(p=> p.style.display='none'); const sel=qs('#tab-'+tab); if(sel) sel.style.display='block'; qsa('.left-tab').forEach(b=> b.classList.remove('active')); btn.classList.add('active'); }));
    wireAuth();
    wireThemeAndGesture();
    wireComputerKeyboard();
    wireMIDI();

    // play/stop buttons
    qs('#playGlobal')?.addEventListener('click', ()=>{ if(audioCtx.state==='suspended') audioCtx.resume().catch(()=>{}); startPlay(); });
    qs('#stopGlobal')?.addEventListener('click', ()=> stopPlay());

    qs('#startMixLeft')?.addEventListener('click', ()=> window.__mixController?.start && window.__mixController.start());
    qs('#stopMixLeft')?.addEventListener('click', ()=> window.__mixController?.stop && window.__mixController.stop());

    qs('#exportAudio')?.addEventListener('click', ()=> exportWav());
    qs('#exportAudioLeft')?.addEventListener('click', ()=> exportWav());
    qs('#saveProjectLeft')?.addEventListener('click', ()=> saveProject());
    qs('#newProjectLeft')?.addEventListener('click', ()=> buildArranger());

    qs('#startPitchDetect')?.addEventListener('click', ()=> startPitchDetect());
    qs('#stopPitchDetect')?.addEventListener('click', ()=> stopPitchDetect());
    qs('#captureNote')?.addEventListener('click', ()=> captureDetectedToSelected());

    window.addEventListener('storage', e=>{ if(e.key === SAMPLES_KEY) populateSampleList(); });
  });

  // fallback small generator for built-in samples
  async function generateBuiltInSamples(){
    if(readJSON(SAMPLES_KEY, {}) && Object.keys(readJSON(SAMPLES_KEY, {})).length>0) return;
    // keep this minimal and non-blocking
    const s = {}; writeJSON(SAMPLES_KEY, s);
  }

  // lightweight stubs for recorders (placeholders)
  function wireLeftRecorder(){
  let micRec = null; let micStream = null; let micParts = null;
  qs("#startMicLeft")?.addEventListener("click", async ()=>{
    try{
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micRec = new MediaRecorder(micStream);
      micParts = [];
      micRec.ondataavailable = e => micParts.push(e.data);
      micRec.onstop = ()=>{
        try{
          const blob = new Blob(micParts, { type: "audio/webm" });
          window.__lastMicBlob = blob;
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a"); a.href = url; a.download = "mic-left.webm"; a.textContent = "Mic recording";
          qs("#recordingsLeft")?.appendChild(a);
          qs("#recStatusLeft").textContent = "";
        }catch(e){ console.warn("mic onstop error", e); }
      };
      micRec.start();
      qs("#recStatusLeft").textContent = "Recording mic...";
    }catch(err){
      console.warn("mic error", err);
      qs("#recStatusLeft").textContent = "Microphone error";
    }
  });
  qs("#stopMicLeft")?.addEventListener("click", ()=>{
    try{
      if(micRec && micRec.state !== "inactive") micRec.stop();
      if(micStream){ micStream.getTracks().forEach(t=>t.stop()); micStream = null; }
    }catch(e){}
  });
}
  function wireMixRecorder(){
  let mixRec = null; let mixParts = null;
  const start = ()=>{
    try{
      if(mixRec && mixRec.state !== "inactive") return;
      mixParts = [];
      mixRec = new MediaRecorder(destForRecord.stream);
      mixRec.ondataavailable = e => mixParts.push(e.data);
      mixRec.onstop = ()=>{
        try{
          const blob = new Blob(mixParts, { type: "audio/webm" });
          window.__lastMixBlob = blob;
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a"); a.href = url; a.download = "mix.webm"; a.textContent = "Mix recording";
          qs("#recordings")?.appendChild(a);
          if(qs("#recStatus")) qs("#recStatus").textContent = "";
          if(qs("#exportStatusLeft")) qs("#exportStatusLeft").textContent = "";
        }catch(e){ console.warn("mix onstop error", e); }
      };
      mixRec.start();
      if(qs("#recStatus")) qs("#recStatus").textContent = "Recording mix...";
      if(qs("#exportStatusLeft")) qs("#exportStatusLeft").textContent = "Recording mix...";
    }catch(err){
      console.warn("mix start error", err);
      if(qs("#recStatus")) qs("#recStatus").textContent = "Mix record error";
      if(qs("#exportStatusLeft")) qs("#exportStatusLeft").textContent = "Mix record error";
    }
  };
  const stop = ()=>{ try{ if(mixRec && mixRec.state !== "inactive") mixRec.stop(); }catch(e){} };
  window.__mixController = { start, stop };
  qs("#recordMix")?.addEventListener("click", ()=> start());
  qs("#startMixLeft")?.addEventListener("click", ()=> start());
  qs("#stopMixLeft")?.addEventListener("click", ()=> stop());
  qs("#startMic")?.addEventListener("click", ()=> start());
  qs("#stopMic")?.addEventListener("click", ()=> stop());
}

  // expose debug
  window.__sezg7 = { audioCtx, playVoiceSimple, buildArranger };
})();

