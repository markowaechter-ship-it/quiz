(() => {
  'use strict';

  // Standings race: after every reveal the avatars grow legs and race from
  // their old score to their new one. plan() decides who does what (pure, so
  // it can be tested); start() draws it on one full-screen canvas.

  const PAL = {
    k: '#1b1030', w: '#ffffff', y: '#ffd35a', Y: '#b07d16', r: '#ff5d7a', R: '#a3243f',
    b: '#4fb8ff', B: '#1c4f8e', g: '#5fe08f', G: '#1e6b43', h: '#8a5a34', H: '#5a3a22',
    n: '#d7d3e6', N: '#7d7d98', f: '#ff9a3c', F: '#d9541e', v: '#a98bff', m: '#ff8fc0'
  };
  const S = {
    crown: ['y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yryybyyry', 'YYYYYYYYY'],
    rocket: ['rr....................', '.rrr..................', '.rrrrwwwwwwwwwwwwrr...', 'nnrrwwwwwwwwbbwwwrrrr.', 'nnrrwwwwwwwwbbwwwrrrrr', 'nnrrnnnnnnnnnnnnnrrrr.', '.rrrrnnnnnnnnnnnnrr...', '.rrr..................', 'rr....................'],
    chicken: ['..............rr..', '.............rrr..', '.............wwww.', 'ww...........wkww.', 'www..........wwwff', 'wwwwwwwwwwwwwwwr..', '.wwwwnnnnwwwwww...', '.wwwwwnnnwwwww....', '...wwwwwwwww......'],
    toilet: ['nnn..............', 'nwn..............', 'nwn..............', 'nwnnnnnnnnnnnnnn.', 'nwwwwwwwwwwwwwwn.', 'nwwwwwwwwwwwwwn..', '.nnwwwwwwwwwnn...', '...nwwwwwwwn.....', '..nwwwwwwwwwn....'],
    dog: ['.......h.h..', 'h......hhhh.', 'h......hkhhk', '.hhhhhhhhhhh', '.hhhhhhhhrr.', '.hhhhhhhh...'],
    snail: ['....vvv...w.w', '...vRRRv..n.n', '..vRvvRRv.nn.', '..vRvRvRvnnn.', '..vvRRvvvnkn.', 'nnnnnnnnnnnn.'],
    pigeon: ['...NN..', '..NNkN.', '...NNNf', 'NNNNN..', '.NNNN..', '..f.f..'],
    banana: ['...hh...', '...yy...', '..yyyy..', '.yy.yyy.', 'yy...yyy'],
    cloud: ['....nnnn......', '..nnnnnnnn.nn.', '.nnnnnnnnnnnnn', 'nnnnnnnnnnnnnn', '.NNNNNNNNNNNN.'],
    weed: ['..hHhh..', '.hh.hHh.', 'hHh.h.hh', 'h.hHhh.h', 'hh.h.hHh', '.hHh.hh.', '..hhHh..'],
    cactus: ['..gg...', 'g.gg...', 'g.gg..g', 'gggg..g', '..gg..g', '..ggggg', '..gg...', '..gg...'],
    crab: ['r.......r', 'rr.k.k.rr', '.rrrrrrr.', '..rrrrr..', '.r.r.r.r.']
  };
  const LINES = {
    rocket: ['WUUUSCH!', 'Wo ist die Bremse?!', 'Platz daaa!'],
    chicken: ['Schneller, Berta!', 'Hü, Huhn!', 'Das ist Bio!'],
    toilet: ['Besetzt!', 'Ich muss mal. Vorbei.', 'Spülung läuft!'],
    pogo: ['Boing!', 'Mir wird schlecht!', 'Hoppla!'],
    dog: ['Der will nur spielen!', 'Braver Hund! BRAV!', 'Nicht die Hose!'],
    run: ['Ich komme!', 'Weg da!', 'Seitenstechen!'],
    sleep: ['Noch 5 Minuten …', 'Chrrr …', 'Weckt mich im Finale.'],
    treadmill: ['Gleich hab ich’s!', 'Komme ich voran?', 'Läuft bei mir!'],
    snail: ['Das zählt nicht!', 'Die hat geschummelt!', 'Ich lass sie gewinnen.'],
    pigeon: ['Bitte nicht kacken.', 'Ist sie weg?', 'Ich bin ein Baum.'],
    slip: ['Wer war das?!', 'Aua, mein Stolz!', 'BANANE!'],
    hook: ['Heee! Loslassen!', 'Falsche Richtung!', 'Meine Punkte!']
  };
  const FAST = ['chicken', 'toilet', 'pogo', 'dog', 'run'], IDLE = ['sleep', 'treadmill', 'snail', 'pigeon'];
  const WORLDS = ['stadion', 'mond', 'wueste', 'meer'];
  const PASSED = ['Hey!', 'Frechheit!', 'Na warte!'];
  const seed = text => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
  const noise = (a, b = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  // before/after: participants as the server sends them (sorted by score).
  function plan({ id = '', before = [], after = [], slipped = [] } = {}) {
    const old = new Map(before.map((p, i) => [p.name, { score: p.score, row: i }])), base = seed(id);
    const list = after.map((p, i) => {
      const was = old.get(p.name) || { score: 0, row: before.length + i };
      return { name: p.name, avatar: p.avatar, from: was.score, to: p.score, delta: p.score - was.score, oldRow: was.row, row: i };
    });
    [...list].sort((a, b) => a.oldRow - b.oldRow).forEach((p, i) => { p.startRow = i; });
    const top = Math.max(0, ...list.map(p => p.delta));
    const best = list.filter(p => p.delta === top && top > 0);
    // One rocket per race. On a tie the seed picks, so it is not always the leader.
    const rocket = best.length ? best[base % best.length] : null;
    let fast = base % FAST.length, idle = (base >>> 4) % IDLE.length;
    for (const p of [...list].sort((a, b) => a.startRow - b.startRow)) {
      p.act = p.delta < 0 ? (slipped.includes(p.name) ? 'slip' : 'hook')
        : p.delta === 0 ? (slipped.includes(p.name) ? 'slip' : IDLE[idle++ % IDLE.length])
          : p === rocket ? 'rocket' : FAST[fast++ % FAST.length];
      p.line = LINES[p.act][seed(id + p.name) % 3];
      p.rankFrom = 1 + list.filter(o => o.from > p.from).length;
      p.rankTo = 1 + list.filter(o => o.to > p.to).length;
      p.passed = list.some(o => o !== p && o.from < p.from && o.to > p.to);
      p.sigh = PASSED[seed(p.name + id) % 3];
    }
    // The spread fills the track, so even small gaps are visible.
    const all = list.flatMap(p => [p.from, p.to]), lo = Math.min(...all), hi = Math.max(...all);
    for (const p of list) { p.x0 = hi > lo ? (p.from - lo) / (hi - lo) : .4; p.x1 = hi > lo ? (p.to - lo) / (hi - lo) : .4; }
    const leader = list.length && list[0].to > 0 && list[0].to > (list[1]?.to ?? -1) ? list[0].name : null;
    const newLeader = !!leader && list[0].startRow > 0 && list[0].from < Math.max(...list.map(p => p.from));
    const tail = list[list.length - 1], last = list.length > 2 && tail.to < list[list.length - 2].to ? tail.name : null;
    const up = list.filter(p => p.delta > 0), still = list.filter(p => p.delta === 0), down = list.filter(p => p.delta < 0);
    const headline = !up.length && !down.length ? 'Niemand bewegt sich. Spannend!'
      : newLeader ? leader + ' klaut die Krone!'
        : down.length ? down[0].name + ' fährt rückwärts!'
          : !still.length ? 'Alle rennen! Keiner weiss, wohin.'
            : up.length === 1 ? up[0].name + ' rennt. Der Rest wartet auf den Bus.'
              : rocket.name + ' gibt Gas, ' + still[0].name + ' macht Pause.';
    return { id, players: list, leader, newLeader, last, headline, world: WORLDS[(base >>> 8) % WORLDS.length], frozen: !up.length && !down.length };
  }

  // ---------- Timeline (ms) ----------
  const T = { go: 1000, run: 2700, sort: 3900, crown: 4700, end: 6600 };

  // Every vehicle has its own way of getting from 0 to 1.
  function progress(act, t) {
    const u = clamp((t - T.go) / T.run);
    if (act === 'rocket') return u < .3 ? u * .06 : .018 + .982 * (1 - (1 - (u - .3) / .7) ** 3);
    if (act === 'chicken') { const steps = u * 4, i = Math.floor(steps), f = clamp((steps - i) * 1.6); return Math.min(1, (i + f * f * (3 - 2 * f)) / 4); }
    if (act === 'pogo') { const hop = u * 6, i = Math.floor(hop), f = hop - i; return Math.min(1, (i + clamp(f * 1.25)) / 6); }
    if (act === 'toilet') return u * u * (3 - 2 * u);
    if (act === 'slip') { const f = clamp((u - .25) / .5); return 1 - (1 - f) ** 3; }
    if (act === 'hook') return u < .2 ? 0 : Math.min(1, Math.floor((u - .2) / .8 * 5 + .5) / 5);
    return 1 - (1 - u) ** 1.7;
  }

  let current = null;

  function start(options, onEnd) {
    stop();
    if (typeof document === 'undefined' || !document.body) return false;
    const race = plan(options);
    if (race.players.length < 2) return false;
    const box = document.createElement('div'), canvas = document.createElement('canvas');
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return false;
    box.className = 'score-race';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Zwischenstand: ' + race.players.map(p => p.rankTo + '. ' + p.name + ', ' + p.to + ' Punkte').join('; '));
    const skip = document.createElement('button');
    skip.type = 'button'; skip.className = 'score-race-skip'; skip.textContent = '✕'; skip.title = 'Überspringen'; skip.setAttribute('aria-label', 'Zwischenstand überspringen');
    box.append(canvas, skip);
    document.body.append(box);
    const images = new Map(race.players.map(p => {
      const img = new Image();
      if (p.avatar) img.src = '/avatar/' + encodeURIComponent(p.avatar) + '.svg';
      return [p.name, img];
    }));
    const calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const self = { box, timers: [], done: false, onEnd };
    current = self;
    const began = performance.now(), length = calm ? 3500 : T.end;
    const sound = (name, ms) => { if (!calm) self.timers.push(setTimeout(() => window.PixelAudio?.sfx?.(name), ms)); };
    const acts = new Set(race.players.map(p => p.act));
    sound('drum', 150); sound('go', T.go);
    if (acts.has('rocket')) sound('whoosh', T.go + 800);
    if (acts.has('pogo')) for (let i = 0; i < 4; i++) sound('boing', T.go + 300 + i * 450);
    if (acts.has('slip')) sound('slip', T.go + 680);
    if (acts.has('chicken')) sound('cluck', T.go + 500);
    if (race.players.some(p => p.row !== p.startRow)) sound('rank', T.sort + 100);
    if (race.leader) sound('coin', T.crown + 420);
    self.timers.push(setTimeout(stop, length));
    box.addEventListener('click', stop);
    const view = painter(canvas, ctx, race, images);
    const frame = now => {
      if (self.done) return;
      view(calm ? T.end - 300 : now - began, calm);
      if (!calm || now - began < 800) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return true;
  }

  function stop() {
    const self = current;
    if (!self) return;
    current = null;
    self.done = true;
    self.timers.forEach(clearTimeout);
    self.box.classList.add('leaving');
    setTimeout(() => self.box.remove(), 260);
    self.onEnd?.();
  }

  // ---------- Drawing ----------
  const HEAD = 34, LANE = 24, STRIP = 8, ROW = LANE + STRIP;
  const TINT = ['#4fb8ff', '#ff8fc0', '#5fe08f', '#ffd35a', '#a98bff', '#ff9a3c', '#50e7ff', '#ff5d7a', '#c6f06a', '#e0d6ed'];
  const LOOK = {
    stadion: { sky: ['#1d1145', '#2c1a63'], lane: ['#8c3b3b', '#7d3234'], edge: '#f3d9c8' },
    mond: { sky: ['#05060f', '#0d1026'], lane: ['#6d7088', '#5f627a'], edge: '#a6a9c0' },
    wueste: { sky: ['#4a1d4f', '#b3543f'], lane: ['#d79a4f', '#c98b43'], edge: '#f0c47c' },
    meer: { sky: ['#06284d', '#0b4470'], lane: ['#1a6f86', '#176377'], edge: '#5fd0d8' }
  };

  function painter(canvas, ctx, race, images) {
    const n = race.players.length, look = LOOK[race.world];
    let unit = 1, W = 1, H = 1, top = 0, width = 0, height = 0, ratio = 1;
    const rect = (x, y, w, h, colour) => { ctx.fillStyle = colour; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    const sprite = (rows, x, y, { flip = false } = {}) => {
      rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = PAL[row[flip ? row.length - 1 - i : i]]; if (c) rect(Math.round(x) + i, Math.round(y) + j, 1, 1, c); } });
    };
    const text = (value, x, y, size, colour, { align = 'left', font = 'VT323', shadow = true } = {}) => {
      ctx.font = size + 'px ' + font + ',monospace'; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
      if (shadow) { ctx.fillStyle = '#120024'; ctx.fillText(value, x + .6, y + .6); }
      ctx.fillStyle = colour; ctx.fillText(value, x, y);
    };
    const fit = (value, size, max) => {
      ctx.font = size + 'px VT323,monospace';
      if (ctx.measureText(value).width <= max) return value;
      const chars = [...value];
      while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > max) chars.pop();
      return chars.join('') + '…';
    };

    function measure() {
      ratio = Math.min(3, window.devicePixelRatio || 1);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (w === width && h === height) return;
      width = w; height = h;
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
      // Whole device pixels per unit keep every sprite crisp.
      unit = Math.max(1, Math.floor(Math.min(canvas.height / (HEAD + n * ROW + 4), canvas.width / 118, 6.5 * ratio)));
      W = canvas.width / unit; H = canvas.height / unit;
      top = Math.max(0, Math.floor((H - HEAD - n * ROW) / 2));
    }

    function backdrop(t) {
      const bands = 8, orb = Math.max(10, top - 6);
      for (let i = 0; i < bands; i++) { ctx.fillStyle = i < bands / 2 ? look.sky[0] : look.sky[1]; ctx.globalAlpha = 1; ctx.fillRect(0, Math.floor(H / bands * i), W, Math.ceil(H / bands) + 1); }
      if (race.world === 'mond' || race.world === 'stadion') for (let i = 0; i < 70; i++) if (noise(i, Math.floor(t / 600 + i)) > .25) rect(noise(i) * W, noise(i, 7) * H, 1, 1, i % 9 ? '#b9b4da' : '#ffd35a');
      if (race.world === 'mond') { for (let j = -7; j <= 7; j++) { const w = Math.round(Math.sqrt(52 - j * j) || 0); rect(11 - w, orb + j, w * 2, 1, j > 0 ? '#2f7fd0' : '#4fb8ff'); } rect(8, orb - 4, 5, 3, '#5fe08f'); rect(12, orb + 1, 4, 3, '#5fe08f'); }
      if (race.world === 'wueste') for (let j = -8; j <= 8; j++) { const w = Math.round(Math.sqrt(66 - j * j) || 0); rect(11 - w, orb + j, w * 2, 1, '#ffd35a'); }
      if (race.world === 'meer') for (let i = 0; i < 26; i++) { const y = (noise(i, 2) * H + H - t * (.008 + noise(i) * .012)) % H; rect(noise(i, 3) * W + Math.sin(t / 400 + i) * 2, (y + H) % H, i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#8fe9ff'); }
    }

    function crowd(t) {
      const y = top + HEAD - 1, excited = t > T.go ? 1 : .35;
      for (let i = 0; i * 6 < W; i++) {
        const hop = Math.abs(Math.sin(t / (150 + noise(i) * 90) + i)) * 3 * excited;
        const c = TINT[Math.floor(noise(i, 4) * TINT.length)];
        rect(i * 6, y - 5 - hop, 4, 4, '#f2c09b'); rect(i * 6, y - 6 - hop, 4, 1, i % 2 ? '#5a3a22' : '#ffd35a');
        rect(i * 6 + 1, y - 4 - hop, 1, 1, '#1b1030'); rect(i * 6 + 3, y - 4 - hop, 1, 1, '#1b1030');
        rect(i * 6, y - 1 - hop, 4, 1 + Math.ceil(hop), c);
        if (noise(i, Math.floor(t / 500)) > .8) { rect(i * 6 - 1, y - 7 - hop, 1, 3, '#f2c09b'); rect(i * 6 + 4, y - 7 - hop, 1, 3, '#f2c09b'); }
      }
      rect(0, y, W, 1, look.edge);
    }

    // An avatar with legs. (x, y) is the point between its feet.
    function body(p, x, y, { step = 0, stride = 0, rot = 0, lift = 0, legs = true, squash = 1, colour } = {}) {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y - lift));
      if (rot) { ctx.translate(0, -10); ctx.rotate(rot); ctx.translate(0, 10); }
      if (squash !== 1) ctx.scale(2 - squash, squash);
      if (legs) for (const side of [0, 1]) {
        const a = step + side * Math.PI, dx = Math.round(Math.sin(a) * stride), up = stride ? Math.max(0, Math.round(Math.cos(a) * 2)) : 0;
        rect(-4 + side * 5 + dx * .5, -4, 2, 3 - up, colour); rect(-4 + side * 5 + dx, -1 - up, 4, 1, '#ffffff');
      }
      const img = images.get(p.name), off = legs ? 4 : 0;
      ctx.imageSmoothingEnabled = false;
      if (img?.complete && img.naturalWidth) ctx.drawImage(img, -8, -16 - off, 16, 16);
      else { rect(-6, -14 - off, 12, 14, colour); rect(-3, -10 - off, 2, 2, '#1b1030'); rect(2, -10 - off, 2, 2, '#1b1030'); }
      ctx.restore();
    }
    const puff = (x, y, t, k, colour = '#ffffff') => { for (let i = 0; i < 4; i++) { const a = (t / 320 + i / 4 + k) % 1; ctx.globalAlpha = (1 - a) * .75; rect(x - a * 14, y - 2 - a * 5 - noise(i, k) * 2, 2 + Math.round(a * 2), 2 + Math.round(a * 2), colour); } ctx.globalAlpha = 1; };
    const wheel = (x, y, t) => { rect(x, y, 3, 3, '#1b1030'); const q = Math.floor(t / 70) % 4; rect(x + [0, 2, 2, 0][q], y + [0, 0, 2, 2][q], 1, 1, '#d7d3e6'); };

    // Draws one player doing their thing; returns where the head is.
    function act(p, x, y, t, colour) {
      const moving = t > T.go && t < T.go + T.run, u = clamp((t - T.go) / T.run), idleStep = Math.abs(Math.sin(t / 260 + p.row)) * 1.2;
      let lift = 0;
      if (t > T.crown && p.name === race.leader) lift = Math.abs(Math.sin((t - T.crown) / 130)) * 4;
      if (t >= T.go + T.run && p.delta > 0) { body(p, x, y, { lift: lift || idleStep, colour, rot: p.name === race.leader ? Math.sin(t / 130) * .12 : 0 }); return 20 + lift; }
      switch (p.act) {
        case 'rocket': {
          const shake = u < .3 && moving ? Math.round(noise(Math.floor(t / 40))) : 0, hover = moving ? 3 + Math.sin(t / 90) * 1.5 : 0;
          if (moving) {
            const len = u < .3 ? 3 + u * 10 : 12;
            for (let i = 0; i < len; i++) { const h = Math.max(1, 5 - Math.floor(i / 2.6)); rect(x - 12 - i, y - 5 - hover - h / 2 + noise(i, Math.floor(t / 45)) * 2, 1, h, i < len / 3 ? '#ffffff' : i < len * .65 ? '#ffd35a' : '#ff6a3c'); }
            puff(x - 22, y - 2, t, 1, '#bdb6d6');
          }
          sprite(S.rocket, x - 11 + shake, y - 9 - hover); body(p, x + shake, y - 7 - hover, { legs: false, rot: moving && u > .3 ? -.12 : 0 });
          return 23 + hover;
        }
        case 'chicken': {
          const s = Math.floor(t / 70) % 2, bob = moving ? s : 0;
          for (const i of [0, 1]) { const dx = moving ? (s === i ? 2 : -1) : 0; rect(x - 3 + i * 4 + dx, y - 3, 1, 3, '#ff9a3c'); rect(x - 3 + i * 4 + dx, y - 1, 3, 1, '#ff9a3c'); }
          sprite(S.chicken, x - 10, y - 11 - bob); body(p, x - 2, y - 7 - bob, { legs: false, rot: moving ? (s ? .08 : -.08) : 0 });
          if (moving) for (let i = 0; i < 3; i++) { const a = (t / 600 + i / 3) % 1; rect(x - 12 - a * 10, y - 8 - Math.sin(a * 3) * 5, 2, 1, '#ffffff'); }
          return 23 + bob;
        }
        case 'toilet': {
          const tilt = moving ? Math.sin(t / 80) * .05 : 0;
          sprite(S.toilet, x - 8, y - 11); wheel(x - 6, y - 3, t * (moving ? 1 : 0)); wheel(x + 3, y - 3, t * (moving ? 1 : 0));
          if (moving) { for (let i = 0; i < 13; i++) rect(x - 9 - i, y - 10 + Math.round(Math.sin(t / 60 + i * .7) * 1.6), 1, 3, i % 4 ? '#ffffff' : '#d7d3e6'); }
          body(p, x + 1, y - 7, { legs: false, rot: tilt });
          return 23;
        }
        case 'pogo': {
          const f = (u * 6) % 1, jump = moving ? Math.sin(f * Math.PI) * 9 : 0, press = moving && (f < .12 || f > .88);
          rect(x, y - jump - 6, 1, 6, '#d7d3e6'); for (let i = 0; i < 3; i++) rect(x - 1 + i % 2, y - jump - 1 - i * (press ? 1 : 2), 2, 1, '#ff5d7a');
          rect(x - 3, y - jump - 7, 7, 1, '#7d7d98'); body(p, x, y - jump - (press ? 5 : 7), { legs: false, squash: press ? .85 : 1 });
          return 23 + jump;
        }
        case 'dog': {
          if (moving) { sprite(S.dog, x - 24 + Math.sin(t / 120) * 2, y - 8 - Math.floor(t / 80) % 2); for (const i of [0, 1]) rect(x - 22 + i * 6 + (Math.floor(t / 80) % 2), y - 2, 2, 2, '#8a5a34'); }
          body(p, x, y, { step: t / 42, stride: moving ? 4 : 0, colour, lift: moving ? Math.abs(Math.sin(t / 42)) * 2 : 0, rot: moving ? .14 : 0 });
          if (moving) { rect(x + 9, y - 19 + Math.floor(t / 90) % 3, 1, 2, '#8fe9ff'); rect(x - 10, y - 20 + Math.floor(t / 70) % 3, 1, 2, '#8fe9ff'); }
          return 20;
        }
        case 'run':
          if (moving) puff(x - 7, y, t, p.row, look.edge);
          body(p, x, y, { step: t / 55, stride: moving ? 4 : 0, colour, lift: moving ? Math.abs(Math.sin(t / 55)) * 2 : idleStep, rot: moving ? .16 : 0 });
          return 20;
        case 'sleep': {
          const lie = clamp((t - 500) / 350);
          body(p, x, y, { legs: lie < 1, colour, rot: lie * -1.45, lift: lie * -3, squash: 1 + Math.sin(t / 420) * .05 * lie });
          if (lie === 1) for (let i = 0; i < 3; i++) { const a = (t / 1700 + i / 3) % 1; ctx.globalAlpha = 1 - a; text('Z', x + 8 + a * 9 + Math.sin(a * 7) * 2, y - 11 - a * 12, 5 + a * 5, '#8fe9ff'); ctx.globalAlpha = 1; }
          return 17;
        }
        case 'treadmill': {
          rect(x - 12, y - 3, 24, 3, '#1b1030'); for (let i = 0; i < 6; i++) rect(x - 12 + ((i * 4 - t / 22) % 24 + 24) % 24, y - 3, 2, 1, '#d7d3e6');
          rect(x + 11, y - 14, 1, 12, '#7d7d98'); rect(x + 9, y - 15, 4, 2, '#ff5d7a');
          const go = t > 600;
          body(p, x - 1, y - 3, { step: t / 38, stride: go ? 4 : 0, colour, lift: go ? Math.abs(Math.sin(t / 38)) : 0 });
          if (go) for (let i = 0; i < 3; i++) { const a = (t / 380 + i / 3) % 1; rect(x - 9 - a * 6, y - 18 + a * a * 10, 1, 2, '#8fe9ff'); }
          return 23;
        }
        case 'snail': {
          const sx = x - 30 + clamp((t - 700) / 3400) * 56;
          body(p, x, y, { lift: idleStep, colour });
          ctx.save(); ctx.globalAlpha = .35; rect(x - 30, y - 1, Math.max(0, sx - x + 30), 1, '#ffffff'); ctx.restore();
          sprite(S.snail, sx, y - 6 + Math.floor(t / 260) % 2);
          return 20;
        }
        case 'pigeon': {
          const land = clamp((t - 600) / 700), px = x - 3 + (1 - land) * 30, py = y - 25 - (1 - land) * 14, flap = land < 1 && Math.floor(t / 80) % 2;
          body(p, x, y, { colour, squash: land === 1 && t < 1500 ? .9 : 1 });
          sprite(S.pigeon, px, py + (land === 1 && Math.floor(t / 420) % 2 ? 1 : 0)); if (flap) rect(px + 1, py - 1, 3, 3, '#7d7d98');
          if (t > 2600) { const f = clamp((t - 2600) / 350); if (f < 1) rect(x - 4, y - 19 + f * 6, 2, 2, '#ffffff'); else { rect(x - 5, y - 14, 4, 2, '#ffffff'); rect(x - 4, y - 12, 1, 2, '#ffffff'); } }
          return 26;
        }
        case 'slip': {
          const f = clamp((u - .25) / .5), fly = Math.sin(f * Math.PI) * 14, spin = f > 0 && f < 1;
          if (f > 0) { const a = clamp(f * 1.4); sprite(S.banana, x + 9 + a * 12, y - 5 - Math.sin(a * Math.PI) * 15); } else sprite(S.banana, x + 7, y - 5);
          body(p, x, y, { colour, rot: spin ? -f * Math.PI * 4 : f === 1 ? -1.45 : 0, lift: f === 1 ? -3 : fly, legs: f < 1, step: t / 45, stride: moving && f === 0 ? 4 : 2 });
          if (f === 1) for (let i = 0; i < 3; i++) { const a = t / 260 + i * 2.1; rect(x - 4 + Math.cos(a) * 9, y - 15 + Math.sin(a) * 3, 2, 2, '#ffd35a'); }
          return f === 1 ? 18 : 20 + fly;
        }
        default: { // hook
          const pull = moving && u > .2;
          if (t > 500 && t < T.go + T.run) { for (let i = 0; i < x - 6; i += 3) rect(i, y - 9 + (pull ? 0 : Math.sin(i / 9) * 2), 2, 1, '#d7d3e6'); rect(x - 8, y - 11, 2, 5, '#7d7d98'); rect(x - 7, y - 7, 3, 1, '#7d7d98'); }
          body(p, x, y, { step: t / 45, stride: pull ? 4 : 0, colour, rot: pull ? -.28 : 0 });
          if (pull) puff(x + 12, y, t, 2, look.edge);
          return 20;
        }
      }
    }

    function bubble(value, x, y, age) {
      const size = 8, pop = clamp(age / 120);
      ctx.font = size + 'px VT323,monospace';
      const w = Math.ceil(ctx.measureText(value).width) + 6, h = 9;
      // Beside the head if there is room, so names stay readable; else above it.
      const side = x + 14 + w < W ? x + 14 : x - 14 - w > 1 ? x - 14 - w : null;
      const bx = side === null ? clamp(Math.round(x - w / 2), 1, Math.max(1, W - w - 1)) : Math.round(side);
      const by = Math.round(Math.max(top + 1, side === null ? y - h - 3 + (1 - pop) * 4 : y + 1));
      ctx.globalAlpha = pop;
      rect(bx - 1, by, w + 2, h, '#1b1030'); rect(bx, by - 1, w, h + 2, '#1b1030'); rect(bx, by, w, h, '#ffffff');
      if (side === null) { const tip = clamp(Math.round(x), bx + 2, bx + w - 4); rect(tip, by + h, 3, 1, '#ffffff'); rect(tip + 1, by + h + 1, 1, 1, '#ffffff'); }
      else { const at = side > x ? bx - 2 : bx + w; rect(at, by + 3, 2, 3, '#ffffff'); rect(side > x ? bx - 3 : bx + w + 2, by + 4, 1, 1, '#ffffff'); }
      text(value, bx + 3, by + 7, size, '#1b1030', { shadow: false });
      ctx.globalAlpha = 1;
    }

    return function render(t) {
      measure();
      ctx.setTransform(unit, 0, 0, unit, 0, 0);
      backdrop(t);
      const left = 18, right = W - 26, sorted = clamp((t - T.sort) / 650), ease = sorted * sorted * (3 - 2 * sorted);
      const gridTop = top + HEAD;
      for (let i = 0; i < n; i++) {
        rect(0, gridTop + i * ROW, W, LANE, look.lane[i % 2]); rect(0, gridTop + i * ROW + LANE, W, 1, look.edge);
        for (let k = 0; k < W / 14; k++) rect(noise(k, i) * W, gridTop + i * ROW + 4 + noise(i, k) * (LANE - 8), 2, 1, look.edge + '55');
        if (race.world === 'wueste' && i % 2) sprite(S.cactus, (noise(i, 9) * .5 + .3) * W, gridTop + i * ROW + 3);
        if (race.world === 'meer' && i % 3 === 1) sprite(S.crab, ((t / 60 + i * 40) % (W + 20)) - 10, gridTop + i * ROW + 4);
      }
      // Finish line
      for (let y = 0; y < n * ROW; y += 2) for (let x = 0; x < 4; x += 2) rect(right + 12 + x, gridTop + y, 2, 2, (x + y) / 2 % 2 ? '#ffffff' : '#1b1030');
      crowd(t);
      // The headline waits until the race is over: no spoilers.
      text(t < T.go * .6 ? 'Auf die Plätze …' : t < T.go ? 'Fertig …' : t < T.go + 900 ? 'LOS!' : t < T.sort ? (race.frozen ? '… Hallo? Jemand da?' : 'Wer holt am meisten?') : race.headline, W / 2, top + 23, 9, '#ffffff', { align: 'center' });
      text('ZWISCHENSTAND', W / 2, top + 13, Math.min(9, W / 15), '#ffd35a', { align: 'center', font: 'PressStart' });

      // Rows that fall are drawn first, so climbers jump over them.
      // All name strips first, then all actors: nobody gets cut off mid-jump.
      const said = [], actors = [];
      for (const p of [...race.players].sort((a, b) => (a.startRow - a.row) - (b.startRow - b.row))) {
        const i = race.players.indexOf(p), colour = TINT[i % TINT.length], climbing = p.startRow > p.row && sorted > 0 && sorted < 1;
        const rowY = gridTop + (p.startRow + (p.row - p.startRow) * ease) * ROW, ground = rowY + LANE - (climbing ? Math.sin(sorted * Math.PI) * 10 : 0);
        const f = progress(p.act, t), x = left + (p.x0 + (p.x1 - p.x0) * f) * (right - left);
        rect(0, rowY + LANE, W, STRIP, '#1b1030'); rect(0, rowY + LANE, W, 1, colour);
        const score = Math.round(p.from + (p.to - p.from) * f), shown = sorted > .5 ? p.rankTo : p.rankFrom;
        const gain = p.delta && f > 0 ? (p.delta > 0 ? '+' : '−') + Math.abs(Math.round(p.delta * f)) : '';
        text(score + ' P', W - 3, rowY + LANE + 7, 8, '#ffffff', { align: 'right', shadow: false });
        ctx.font = '8px VT323,monospace';
        const scoreWidth = ctx.measureText(score + ' P').width;
        if (gain) text(gain, W - 8 - scoreWidth, rowY + LANE + 7, 8, p.delta > 0 ? '#5fe08f' : '#ff5d7a', { align: 'right', shadow: false });
        text(fit(shown + '. ' + p.name, 8, W - scoreWidth - 38), 3, rowY + LANE + 7, 8, colour, { shadow: false });
        actors.push({ p, x, ground, colour });
      }
      for (const { p, x, ground, colour } of actors) {
        const head = act(p, x, ground, t, colour);
        if (p.name === race.leader && t > T.crown) {
          const d = (t - T.crown) / 420, y = d < 1 ? -10 + (ground - head - 3 + 10) * d * d : ground - head - 3 - Math.abs(Math.sin((d - 1) * 3)) * 4 * Math.max(0, 1 - (d - 1) / 1.5);
          sprite(S.crown, x - 4, y);
          if (race.newLeader && d > 1) for (let k = 0; k < 22; k++) { const a = noise(k) * 6.28, r = Math.min(1, (d - 1) / 1.6) * (14 + noise(k, 2) * 24); rect(x + Math.cos(a) * r, ground - head + Math.sin(a) * r * .7 + (d - 1) ** 2 * 3, 2, 2, TINT[k % TINT.length]); }
        }
        if (p.name === race.last && t > T.crown) {
          const a = clamp((t - T.crown) / 500), cx = x - 7 - (1 - a) * 40;
          sprite(S.cloud, cx, ground - head - 8); for (let k = 0; k < 6; k++) rect(cx + 2 + k * 2, ground - head - 3 + (t / 28 + k * 5) % 14, 1, 2, '#4fb8ff');
        }
        const from = T.go + 250 + (p.startRow * 430) % 1500;
        if (t > from && t < from + 1250) said.push([p.line, x, ground - head, t - from]);
        else if (p.passed && t > T.sort + 150 && t < T.sort + 1300) said.push([p.sigh, x, ground - head, t - T.sort - 150]);
      }
      // Nobody moved: a tumbleweed takes the stage.
      if (race.frozen) {
        const a = clamp((t - T.go) / 4200), wx = -10 + a * (W + 20), wy = gridTop + n * ROW / 2 - Math.abs(Math.sin(t / 240)) * 9;
        ctx.save(); ctx.translate(wx, wy); ctx.rotate(t / 180); sprite(S.weed, -4, -4); ctx.restore();
      }
      for (const s of said) bubble(...s);
      if (t < 350) { ctx.fillStyle = '#120024'; const open = 1 - t / 350; ctx.fillRect(0, 0, W / 2 * open, H); ctx.fillRect(W - W / 2 * open, 0, W / 2 * open + 1, H); }
    };
  }

  window.PixelRace = Object.freeze({ plan, progress, start, stop, length: T.end });
})();
