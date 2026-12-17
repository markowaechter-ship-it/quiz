(() => {
  'use strict';

  // Pixel uses only this device's sound generator and installed German voices.
  // No audio context is opened, and no speech is queued, until someone opts in.
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const motifs = Object.freeze({
    neutral:    { wave: 'triangle', notes: [[72, 0, .075], [76, .085, .085]] },
    good:       { wave: 'square',   notes: [[72, 0, .075], [76, .085, .075], [81, .17, .14]] },
    bad:        { wave: 'triangle', notes: [[65, 0, .09], [61, .10, .15]] },
    checkpoint: { wave: 'triangle', notes: [[67, 0, .075], [74, .085, .08], [72, .18, .08], [79, .27, .17]] },
    finale:     { wave: 'triangle', notes: [[69, 0, .10], [72, .11, .10], [76, .22, .10], [74, .34, .11], [81, .48, .24]] }
  });

  const played = new Set();
  const activeNotes = new Set();
  let context;
  let on = false;
  let toggleVersion = 0;
  let currentSpeech;

  function germanVoice() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return null;
    try {
      const voiceList = window.speechSynthesis.getVoices();
      // localService must be explicitly true. Do not let the browser choose a
      // default voice: some defaults send the entered text to a remote service.
      const language = voice => (voice.lang || '').toLowerCase().replace(/_/g, '-');
      const localGerman = voiceList.filter(voice =>
        voice.localService === true && /^(de)(-|$)/.test(language(voice))
      );
      return localGerman.find(voice => language(voice) === 'de-ch')
        || localGerman.find(voice => language(voice) === 'de-de')
        || localGerman[0] || null;
    } catch {
      return null;
    }
  }

  function stopSpeech() {
    if (!currentSpeech) return;
    currentSpeech = undefined;
    try { window.speechSynthesis.cancel(); } catch { /* speech can be unavailable */ }
  }

  function stop() {
    stopSpeech();
    const now = context?.currentTime || 0;
    for (const { oscillator, envelope } of activeNotes) {
      try {
        envelope.gain.cancelScheduledValues(now);
        envelope.gain.setValueAtTime(0, now);
        oscillator.stop(now);
      } catch { /* a note may already have ended */ }
    }
    activeNotes.clear();
  }

  async function toggle() {
    const version = ++toggleVersion;
    on = !on;
    if (!on) {
      stop();
      return false;
    }

    if (AudioContext) {
      try {
        if (!context || context.state === 'closed') context = new AudioContext();
        if (context.state !== 'running') {
          // Call toggle from the click handler to satisfy autoplay restrictions.
          // A blocked resume is allowed to stay pending; don't freeze the UI.
          const resumed = context.resume();
          let timer;
          try {
            await Promise.race([resumed, new Promise(resolve => {
              timer = window.setTimeout(resolve, 500);
            })]);
          } finally {
            window.clearTimeout(timer);
          }
        }
      } catch { /* the local speech channel may still work */ }
    }

    if (version !== toggleVersion) return on;
    if (context?.state !== 'running' && !germanVoice()) on = false;
    return on;
  }

  function playMotif(kind, withSpeech) {
    if (context?.state !== 'running') return false;
    const motif = Object.prototype.hasOwnProperty.call(motifs, kind) ? motifs[kind] : motifs.neutral;
    const when = context.currentTime + .015;
    const peak = (motif.wave === 'square' ? .024 : .045) * (withSpeech ? .45 : 1);
    let any = false;

    for (const [note, offset, seconds] of motif.notes) {
      const start = when + offset;
      const end = start + seconds;
      try {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        const sound = { oscillator, envelope };
        oscillator.type = motif.wave;
        oscillator.frequency.value = 440 * (2 ** ((note - 69) / 12));
        envelope.gain.setValueAtTime(.0001, start);
        envelope.gain.exponentialRampToValueAtTime(peak, start + .016);
        envelope.gain.exponentialRampToValueAtTime(.0001, end);
        oscillator.connect(envelope);
        envelope.connect(context.destination);
        oscillator.onended = () => {
          activeNotes.delete(sound);
          oscillator.disconnect();
          envelope.disconnect();
        };
        oscillator.start(start);
        oscillator.stop(end + .02);
        activeNotes.add(sound);
        any = true;
      } catch { /* an interrupted audio context should never interrupt the quiz */ }
    }
    return any;
  }

  function say(text, voice) {
    try {
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 1.05;
      utterance.pitch = 1.10;
      utterance.volume = .78;
      const clearCurrent = () => {
        if (currentSpeech === utterance) currentSpeech = undefined;
      };
      utterance.onend = clearCurrent;
      utterance.onerror = clearCurrent;
      stopSpeech();
      currentSpeech = utterance;
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      currentSpeech = undefined;
      return false;
    }
  }

  function play(event) {
    if (!on || !event) return false;
    const { id, text, kind = 'neutral', speak = false } = event;
    if ((typeof id !== 'string' && typeof id !== 'number') || id === '' || played.has(id)) return false;
    const line = speak && typeof text === 'string' ? text.trim().slice(0, 240) : '';
    const voice = line ? germanVoice() : null;
    const spoken = voice ? say(line, voice) : false;
    const sounded = playMotif(kind, spoken);
    if (spoken || sounded) played.add(id);
    return spoken || sounded;
  }

  // Short effects for show moments. Same opt-in rule: silent until "Ton an".
  const effects = Object.freeze({
    lock:   { wave: 'square',   peak: .018, notes: [[84, 0, .045], [91, .05, .06]] },
    tick:   { wave: 'square',   peak: .012, notes: [[96, 0, .025]] },
    whoosh: { wave: 'triangle', peak: .04,  notes: [[60, 0, .05], [64, .04, .05], [67, .08, .05], [72, .12, .05], [76, .16, .05], [79, .2, .09]] },
    drum:   { wave: 'triangle', peak: .05,  notes: Array.from({ length: 12 }, (_, i) => [43 + (i % 2), i * .07, .05]) },
    coin:   { wave: 'square',   peak: .02,  notes: [[88, 0, .06], [93, .065, .14]] },
    rank:   { wave: 'triangle', peak: .045, notes: [[72, 0, .07], [79, .08, .07], [84, .16, .16]] }
  });

  function tone(note, start, seconds, wave, peak) {
    try {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const sound = { oscillator, envelope };
      oscillator.type = wave;
      oscillator.frequency.value = 440 * (2 ** ((note - 69) / 12));
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(peak, start + .012);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + seconds);
      oscillator.connect(envelope);
      envelope.connect(context.destination);
      oscillator.onended = () => { activeNotes.delete(sound); oscillator.disconnect(); envelope.disconnect(); };
      oscillator.start(start);
      oscillator.stop(start + seconds + .02);
      activeNotes.add(sound);
      return true;
    } catch { return false; }
  }

  function sfx(name) {
    if (!on || context?.state !== 'running') return false;
    const effect = Object.prototype.hasOwnProperty.call(effects, name) ? effects[name] : null;
    if (!effect) return false;
    const when = context.currentTime + .01;
    return effect.notes.map(([note, offset, seconds]) => tone(note, when + offset, seconds, effect.wave, effect.peak)).some(Boolean);
  }

  // A quiet chiptune loop per phase. 'urgent' plays the question loop faster.
  const loops = Object.freeze({
    lobby:    { bpm: 104, wave: 'triangle', bass: [45, 45, 52, 52, 50, 50, 52, 47], lead: [69, 0, 72, 0, 76, 74, 72, 0, 69, 0, 72, 0, 74, 0, 71, 0] },
    question: { bpm: 132, wave: 'square',   bass: [40, 40, 40, 43, 41, 41, 41, 38], lead: [0, 76, 0, 76, 0, 77, 0, 76, 0, 74, 0, 74, 0, 72, 0, 71] }
  });
  let loopName = null, loopTimer, loopStep = 0, loopNext = 0, urgent = false;

  function music(name) {
    const wanted = on && context?.state === 'running' ? name : null;
    const base = wanted === 'urgent' ? 'question' : wanted;
    urgent = wanted === 'urgent';
    if (base === loopName) return;
    window.clearInterval(loopTimer);
    loopTimer = undefined;
    loopName = base && loops[base] ? base : null;
    if (!loopName) return;
    loopStep = 0;
    loopNext = context.currentTime + .05;
    loopTimer = window.setInterval(() => {
      if (!on || context?.state !== 'running' || !loopName) { music(null); return; }
      const loop = loops[loopName];
      const step = 60 / (loop.bpm * (urgent ? 1.35 : 1)) / 2;
      while (loopNext < context.currentTime + .2) {
        const bass = loop.bass[Math.floor(loopStep / 2) % loop.bass.length];
        if (loopStep % 2 === 0) tone(bass, loopNext, step * 1.6, 'triangle', .03);
        const lead = loop.lead[loopStep % loop.lead.length];
        if (lead) tone(lead, loopNext, step * .8, loop.wave, loop.wave === 'square' ? .009 : .02);
        loopNext += step;
        loopStep++;
      }
    }, 80);
  }

  const stopAll = () => { music(null); stop(); };

  window.PixelAudio = Object.freeze({
    toggle: async () => { const result = await toggle(); if (!result) music(null); return result; },
    enabled: () => on,
    speechAvailable: () => Boolean(germanVoice()),
    stop: stopAll,
    stopSpeech: stop,
    play,
    sfx,
    music
  });
})();
