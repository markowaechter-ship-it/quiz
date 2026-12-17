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

  window.PixelAudio = Object.freeze({
    toggle,
    enabled: () => on,
    speechAvailable: () => Boolean(germanVoice()),
    stop,
    play
  });
})();
