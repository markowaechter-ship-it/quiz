(() => {
  'use strict';

  // The five mini games (rules, plans and points: minispiel.js on the server).
  // One full-screen canvas. The world is drawn at about 216 px height and shown
  // at whole-number scale; text goes on top in full resolution.
  // The scenes (arcade/mini-*.png) were lit with the pixelcore engine. The dark
  // ones hold three images on top of each other: lit picture, plain colours and
  // surface directions. light() uses them to light every pixel live, so the
  // search light and the torches really follow bricks, folds and columns.

  const PAL = {
    k: '#1b1030', w: '#ffffff', y: '#ffd35a', Y: '#b07d16', r: '#ff5d7a', R: '#a3243f', b: '#4fb8ff', B: '#1c4f8e',
    g: '#5fe08f', G: '#1e6b43', h: '#8a5a34', H: '#5a3a22', n: '#d7d3e6', N: '#7d7d98', f: '#ff9a3c', F: '#d9541e',
    v: '#a98bff', V: '#5d3fb0', m: '#ff8fc0', c: '#50e7ff', s: '#f2c09b', e: '#f6ecd2'
  };
  const TINT = ['#4fb8ff', '#ff8fc0', '#5fe08f', '#ffd35a', '#a98bff', '#ff9a3c', '#50e7ff', '#ff5d7a', '#c6f06a', '#e0d6ed'];
  const ROBOT = ['.........yy.........', '.........yy.........', '....cccccccccccc....', '...ccccccccccccccc..', '...ckkkkkkkkkkkkcc..', '.v.ckkkkkkkkkkkkcc.v', '.v.ckggkkkkkggkkcc.v', '.v.ckggkkkkkggkkcc.v', '.v.ckkkkkkkkkkkkcc.v', '.v.ckkkmmmmmmkkkcc.v', '...ckkkkkkkkkkkkcc..', '...ccccccccccccccc..', '.....vvvvvvvvvvv....', '....vvVVvvvvVVvvv...', '....vvvvvvvvvvvvv...', '....vvvvvyyvvvvvv...', '.....vvvvvvvvvvv....', '......NN....NN......', '......NN....NN......', '.....NNNN..NNNN.....'];
  const BACK = ROBOT.map((row, j) => j > 3 && j < 11 ? row.replace(/[kgm]/g, 'c') : row).map((row, j) => j === 6 || j === 8 ? row.slice(0, 7) + 'BBBBBB' + row.slice(13) : row);
  const S = {
    cup: ['yyyyyyyyyyy', 'y.ywyyyyY.y', 'y.ywyyyyY.y', '.yywyyyyYy.', '...yyyyY...', '....yyY....', '.....y.....', '....yyY....', '...yyyyY...'],
    cat: ['ff........ff', 'fmf......fmf', 'ffffffffffff', 'ffFfffffFfff', 'ffgkffffgkff', 'ffgkffffgkff', 'fffffmmfffff', 'wwfkffffkfww', '.fffkkkkfff.', '..ffffffff..', '..fwwwwwwf..', '..fwwwwwwf..'],
    gold: ['....yy....', '..yyyyyy..', '.yywwyyyY.', '.ywyyyyyY.', 'yywyykyyYY', 'yyyyykyyYY', '.yyyyyyyY.', '.yyyyyyYY.', '..yyyyYY..', '....YY....'],
    tomato: ['...GG...', '.rrGGrr.', 'rwrrrrrr', 'rrrrrrrR', 'rrrrrrrR', '.rrrrRR.'],
    hand: ['...kk..........', '..kwwk.........', '..kwwk.........', '..kwwk.........', '..kwwkkk.......', '..kwwkwwkkk....', '..kwwkwwkwwkkk.', '..kwwkwwkwwkwwk', 'kkkkwwwwwwwwwwk', 'kwwwwwwwwwwwwwk', 'kwwwwwwwwwwwwwk', '.kwwwwwwwwwwwnk', '.kkwwwwwwwwwnk.', '..kwwwwwwwwnnk.', '..kbbbbbbbbbbk.', '..kbBbbbbbbbbk.', '..kkkkkkkkkkkk.'],
    handDown: ['...kk..........', '..kwwk.........', '..kwwk.........', '..kwwkkk.......', '..kwwkwwkkk....', '..kwwkwwkwwkkk.', '..kwwkwwkwwkwwk', 'kkkkwwwwwwwwwwk', 'kwwwwwwwwwwwwwk', 'kwwwwwwwwwwwwwk', '.kwwwwwwwwwwwnk', '.kkwwwwwwwwwnk.', '..kwwwwwwwwnnk.', '..kbbbbbbbbbbk.', '..kbBbbbbbbbbk.', '..kkkkkkkkkkkk.'],
    grip: ['.kwk........kwk.', 'kwwwk......kwwwk', 'kwwwwk....kwwwwk', 'kwwwwwkkkkwwwwwk', 'kwwwwwwwwwwwwwwk', '.kwwwwwwwwwwwwk.', '..kkwwwwwwwwkk..', '....kkkkkkkk....'],
    splat: ['r...r...r..', '.r..rr.r...', '..rrrrrr..r', 'rrrrrrrrrr.', '.rrrRrrrrr.', 'r.rrrrrrrrr', '..rrrrRrr..', '.rrrrrrr.r.', 'r..rr.rr...'],
    bomb: ['.......hh...', '......h..h..', '....nnnn....', '..kkkkkkkk..', '.kkwwkkkkkk.', 'kkwwkkkkkkkk', 'kkwkkkkkkkkk', 'kkkkkkkkkkkk', 'kkkkkkkkkkkk', '.kkkkkkkkkk.', '..kkkkkkkk..', '....kkkk....'],
    apfel: ['.....h.gg.', '.....hgg..', '..rrrhrrr.', '.rrrrrrrrr', 'rrwrrrrrrR', 'rwrrrrrrrR', 'rrrrrrrrrR', '.rrrrrrrR.', '.rrrrrrRR.', '..rrr.RR..'],
    krone: ['y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yryybyyry', 'yyyyyyyyy', 'YYYYYYYYY'],
    schluessel: ['.yyy......', 'yy.yy.....', 'y...yyyyyy', 'yy.yy..y.y', '.yyy...y.y'],
    knochen: ['.ee.....ee.', 'eeee...eeee', '.eeeeeeeee.', '.eeeeeeeee.', 'eeee...eeee', '.ee.....ee.'],
    helm: ['....rr....', '...rrrr...', '..nnnnnn..', '.nnwnnnnN.', 'nnwnnnnnNN', 'nkkkkkkkkN', 'nnnkNnkNNN', 'nnnkNnkNN.', '.nnkNnkN..'],
    uhr: ['.YYYYYYY.', 'YYwwwwwYY', 'YwwwkwwwY', 'YwwwkwwwY', 'YwwwkkkwY', 'YwwwwwwwY', 'YwwwwwwwY', 'YYwwwwwYY', '.YYYYYYY.', '.YY...YY.'],
    globus: ['..bbbbb..Y', '.bggbbbb.Y', 'bgggbbgbbY', 'bbggbgggbY', 'bbbgbbggbY', 'bbbbbbgbbY', '.bgbbbbb.Y', '..bbbbbYY.', '....YY....', '..YYYYYY..'],
    buch: ['.RRRRRRRR', 'RrrrrrrrR', 'RryyyyrrR', 'RrrrrrrrR', 'RryyyyrrR', 'RrrrrrrrR', 'RrrrrrrrR', 'RwwwwwwwR', '.RRRRRRRR'],
    pilz: ['...rrrrr..', '.rrwrrrrr.', 'rrrrrrwrrr', 'rwrrrrrrrR', 'rrrrwrrrRR', '...eeee...', '...eeee...', '...eeee...', '..eeeeee..'],
    fisch: ['....ccc....', 'c..cccccc..', 'cccccccckc.', 'ccccccccccc', 'cccccccccc.', 'c..cccccc..', '....cc.....'],
    schwert: ['.....nw.....', '.....nw.....', '.....nw.....', '.....nw.....', '.....nw.....', '..yyyyyyyy..', '.....hH.....', '.....hH.....', '.....yy.....'],
    ei: ['...eee...', '..ewwee..', '.ewweeee.', '.eweeeee.', 'eeeeeeees', 'eeeeeeees', 'eeeeeeess', '.eeeeess.', '..sssss..']
  };
  // Closed hand seen from behind: back of the hand, four fingers on top, thumb on the left.
  const FIST = (() => {
    const w = 22, h = 13, g = Array.from({ length: h }, () => Array(w).fill('.')), put = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c; };
    put(3, 6, 20, 12, 'w'); put(0, 6, 3, 10, 'w');
    for (let i = 0; i < 4; i++) put(3 + i * 5, 0, 6 + i * 5, 6, 'w');
    for (const x of [7, 12, 17]) put(x, 1, x, 6, 'k');
    const out = g.map(r => r.slice());
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] === 'w') { const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (g[y + dy]?.[x + dx] ?? '.') === '.'); if (open) out[y][x] = 'k'; else if (y >= 11) out[y][x] = 'n'; }
    for (const [x, y] of [[3, 0], [6, 0], [8, 0], [11, 0], [13, 0], [16, 0], [18, 0], [21, 0]]) out[y][x] = '.';
    return out.map(r => r.join(''));
  })();
  S.fist = FIST;
  const NAMES = { apfel: 'Apfel', krone: 'Krone', schluessel: 'Schlüssel', knochen: 'Knochen', helm: 'Helm', uhr: 'Uhr', globus: 'Globus', buch: 'Buch', pilz: 'Pilz', fisch: 'Fisch', schwert: 'Schwert', ei: 'Ei' };
  // Where things can stand in the museum (feet, in scene pixels).
  const SLOTS = [[44, 158], [72, 158], [100, 158], [158, 158], [190, 158], [218, 158], [270, 158], [304, 158], [336, 158], [60, 184], [196, 186], [318, 183]];
  const HOLES = { jahrmarkt: [[46, 65, 65, 54], [159, 65, 65, 54], [273, 65, 65, 54], [46, 138, 65, 54], [159, 138, 65, 54], [273, 138, 65, 54]], bude: [[53, 48, 40, 38], [99, 48, 40, 38], [53, 104, 40, 38], [99, 104, 40, 38], [53, 160, 40, 38], [99, 160, 40, 38]] };
  const SCENE = { schaut: 'buehne', turm: 'turm', tomaten: 'jahrmarkt', museum: 'museum', bombe: 'keller' };
  const FULL = 216, WIDE = 384, VIEW = 3300, DW = 88, DH = 64; // VIEW: the last 3.3 s before the start are the countdown
  const ICONS = { tomaten: ['ok', 'no'], museum: [null, 'ok'] };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const noise = (a, b = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(x => x / 16 - .47);
  const sfx = name => window.PixelAudio?.sfx?.(name);
  const buzz = ms => window.PixelShow?.vibrate?.(ms);

  // ---------- Rules that run on the phone (pure, see test-minispiel.js) ----------
  // Is Pixel looking at time t? 0 = no, 0..1 = turning round, 2 = looking.
  function watching(looks, t) {
    for (const l of looks || []) if (t >= l.at && t < l.until) return t < l.see ? Math.min(.99, (t - l.at) / (l.see - l.at)) : l.fake ? .5 : 2;
    return 0;
  }
  const SNEAK = { speed: 100 / 10.5, mercy: 170, back: 22, stun: 1100 };
  function sneak(me, looks, t, dt, holding) {
    if (me.done || t < me.stun) return me;
    const look = watching(looks, t);
    me.seen = look === 2 ? me.seen + dt : 0;
    if (!holding) return me;
    if (look === 2 && me.seen > SNEAK.mercy) { me.v = Math.max(0, me.v - SNEAK.back); me.n++; me.stun = t + SNEAK.stun; me.caught = t; return me; }
    me.v = Math.min(100, me.v + SNEAK.speed * dt / 1000);
    if (me.v >= 100) me.done = true;
    return me;
  }
  // The tower: blocks hold their x. Half a body beside the top one: it falls and takes the top one with it.
  const swing = (t, height) => Math.sin(t / Math.max(330, 760 - height * 26)) * 34;
  function drop(blocks, x) {
    const top = blocks.length ? blocks.at(-1) : null;
    if (top === null) { blocks.push(x); return 'ok'; }
    const off = x - top;
    if (Math.abs(off) > 9) { blocks.pop(); return 'miss'; }
    blocks.push(Math.abs(off) <= 2.5 ? top : x);
    return Math.abs(off) <= 2.5 ? 'perfect' : 'ok';
  }
  const popAt = (pops, t, hole) => (pops || []).findIndex(p => p.hole === hole && t >= p.at && t <= p.until + 120);
  const worth = { pixel: 1, gold: 3, katze: -2 };

  // ---------- Pictures ----------
  const pictures = new Map();
  function picture(url) {
    if (!pictures.has(url)) { const img = new Image(); let tries = 0; img.onerror = () => { if (++tries <= 3) setTimeout(() => { img.src = url; }, 600 * tries); }; img.src = url; pictures.set(url, img); }
    return pictures.get(url);
  }
  const ready = img => img?.complete && img.naturalWidth > 0;
  const buffers = new Map();
  function scene(name) {
    if (buffers.has(name)) return buffers.get(name);
    const img = picture('/arcade/mini-' + name + '.png');
    if (!ready(img)) return null;
    const w = img.naturalWidth, dark = img.naturalHeight > FULL, c = document.createElement('canvas');
    c.width = w; c.height = img.naturalHeight;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const data = { img, w, dark, px: dark ? ctx.getImageData(0, 0, w, c.height).data : null };
    buffers.set(name, data);
    return data;
  }

  // Pictures load early and again after an error, so a scene never stays missing.
  if (typeof document !== 'undefined' && typeof setTimeout === 'function') setTimeout(() => ['buehne', 'turm', 'jahrmarkt', 'bude', 'museum', 'keller'].forEach(n => { picture('/arcade/mini-' + n + '.png'); picture('/arcade/mini-' + n + '-vorn.png'); }), 2500);

  // ---------- One running game ----------
  let game = null;

  // options: {s (server state), me (name or null), send(body), now()}
  function update(options) {
    const { s } = options, m = s.question?.mini;
    if (!m || s.phase !== 'question') { stop(); return false; }
    if (s.participants) for (const p of s.participants) if (p.avatar) picture('/avatar/' + encodeURIComponent(p.avatar) + '.svg');
    const key = [s.code, s.game, s.i].join(':');
    if (game?.key !== key) { stop(); game = create(key, options); }
    game?.receive(options);
    return !!game;
  }
  function stop() { if (game) { game.end(); game = null; } }

  function create(key, options) {
    if (typeof document === 'undefined' || !document.body) return null;
    const box = document.createElement('div'), canvas = document.createElement('canvas'), ctx = canvas.getContext?.('2d');
    if (!ctx) return null;
    const m = options.s.question.mini, id = m.id, plays = !!options.me && m.players.some(p => p.name === options.me);
    const calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    box.className = 'mini-game' + (plays ? ' playing' : '');
    box.setAttribute('role', 'application');
    box.setAttribute('aria-label', options.s.question.text + '. ' + m.rule);
    box.tabIndex = -1;
    box.append(canvas);
    document.body.append(box);
    document.body.classList.add('mini-on');
    const lo = document.createElement('canvas'), low = lo.getContext('2d', { willReadFrequently: true });
    const cast = document.createElement('canvas'), act = cast.getContext('2d', { willReadFrequently: true });
    let s = options.s, mini = m, send = options.send, me = options.me, stopped = false, W = 0, H = 0, unit = 1, G = low, bg = null, cam = 0, last = 0, reported = 0, lastBody = '';
    let cost = 0, buffer = null, flat = null, frameData = null;
    const mineNow = m.players.find(p => p.name === me);
    const mine = { v: mineNow?.v || 0, n: mineNow?.n || 0, done: !!mineNow?.done, seen: 0, stun: 0, caught: -9999, x: 500, y: 500 };
    const shown = new Map(), events = [], pointer = { down: false, x: 0, y: 0, hit: false, tap: false };
    const parts = [], shades = [], labels = [], rims = new Map();
    let fails = 0, lastFail = null, shakeAt = -1e9, shakeFor = 0, shakeAmp = 0, stopUntil = 0, anim = 0, wasExplain = true;
    const local = { ready: false, readySent: -1e9, hits: new Map(), pops: [], thrown: new Map(), glad: new Map(), blocks: Array.from({ length: id === 'turm' ? mine.v : 0 }, () => 0), falling: null, debris: [], say: '', sayAt: -9999, taken: new Set(), splats: [], wall: [], flying: [], dark: -9999, throwAt: 0, hideFrom: 0 };
    const name = () => id === 'tomaten' && canvas.width < canvas.height ? 'bude' : SCENE[id];
    const time = () => options.now() - s.startsAt;
    const tint = n => TINT[Math.max(0, mini.players.findIndex(p => p.name === n)) % TINT.length];
    const face = p => p?.avatar ? picture('/avatar/' + encodeURIComponent(p.avatar) + '.svg') : null;
    mini.players.forEach(face); picture('/arcade/mini-' + SCENE[id] + '.png'); if (id === 'tomaten') picture('/arcade/mini-bude.png');
    const explaining = () => time() < -VIEW;
    const ease = u => u * u * (3 - 2 * u);
    const say = (text, t) => { local.say = text; local.sayAt = t; };

    // ----- drawing basics (G is the low-res target) -----
    const rect = (x, y, w, h, colour) => { G.fillStyle = colour; G.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    // Every sprite is painted once and then copied.
    const painted = new Map();
    const sprite = (rows, x, y, { flip = false, scale = 1, swap } = {}) => {
      const id = swap ? JSON.stringify(swap) : '', mine = painted.get(rows) || painted.set(rows, new Map()).get(rows);
      if (!mine.has(id)) {
        const c = document.createElement('canvas'), p = c.getContext('2d'); c.width = rows[0].length; c.height = rows.length;
        rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const colour = swap?.[row[i]] || PAL[row[i]]; if (colour) { p.fillStyle = colour; p.fillRect(i, j, 1, 1); } } });
        mine.set(id, c);
      }
      const c = mine.get(id); x = Math.round(x); y = Math.round(y); G.imageSmoothingEnabled = false;
      if (flip) { G.save(); G.translate(x + c.width * scale, y); G.scale(-1, 1); G.drawImage(c, 0, 0, c.width * scale, c.height * scale); G.restore(); }
      else G.drawImage(c, x, y, c.width * scale, c.height * scale);
    };
    // Avatars get a light edge on the upper left and a dark one on the lower right.
    function rimmed(p) {
      const img = face(p); if (!ready(img)) return null;
      let c = rims.get(p.avatar); if (c) return c;
      c = document.createElement('canvas'); c.width = c.height = 16;
      const q = c.getContext('2d', { willReadFrequently: true }); q.imageSmoothingEnabled = false; q.drawImage(img, 0, 0, 16, 16);
      const d = q.getImageData(0, 0, 16, 16), a = d.data, src = new Uint8ClampedArray(a), al = (x, y) => x < 0 || y < 0 || x > 15 || y > 15 ? 0 : src[(y * 16 + x) * 4 + 3];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const i = (y * 16 + x) * 4; if (src[i + 3] < 110) continue;
        const lit = al(x, y - 1) < 110 || al(x - 1, y) < 110, dim = al(x, y + 1) < 110 || al(x + 1, y) < 110;
        if (lit && !dim) for (let k = 0; k < 3; k++) a[i + k] = Math.min(255, src[i + k] + 55);
        else if (dim && !lit) for (let k = 0; k < 3; k++) a[i + k] = src[i + k] * .72;
      }
      q.putImageData(d, 0, 0); rims.set(p.avatar, c); return c;
    }
    const dims = new Map();
    function dimmed(p) {
      const c = rimmed(p); if (!c) return null; let d = dims.get(p.avatar); if (d) return d;
      d = document.createElement('canvas'); d.width = d.height = 16; const q = d.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(20,4,40,.55)'; q.fillRect(0, 0, 16, 16); dims.set(p.avatar, d); return d;
    }
    function avatar(p, x, y, size = 16) {
      const c = rimmed(p); G.imageSmoothingEnabled = false;
      if (c) G.drawImage(c, Math.round(x), Math.round(y), size, size);
      else { rect(x + 2, y + 2, size - 4, size - 2, tint(p?.name)); rect(x + 5, y + 6, 2, 2, '#1b1030'); rect(x + 9, y + 6, 2, 2, '#1b1030'); }
    }
    // Soft pixel shadow under a figure: on the low picture at once, on the character layer in light().
    function shade(x, y, w) {
      if (G === low) { const c = 'rgba(10,4,24,.4)'; x = Math.round(x); y = Math.round(y); rect(x - w / 2 + 1, y - 1, w - 2, 1, c); rect(x - w / 2, y, w, 1, c); rect(x - w / 2 + 1, y + 1, w - 2, 1, c); }
      else shades.push({ x: Math.round(x), y: Math.round(y), w: Math.round(w) });
    }
    // Standing or walking person; (x, y) is between the feet.
    function body(p, x, y, { step = 0, stride = 0, lift = 0, rot = 0, scale = 1, sx = 1, sy = 1 } = {}) {
      shade(x, y + 1, (14 - Math.min(8, lift / 5)) * scale);
      G.save(); G.translate(Math.round(x), Math.round(y - lift)); G.scale(scale * sx, scale * sy);
      if (rot) { G.translate(0, -10); G.rotate(rot); G.translate(0, 10); }
      for (const side of [0, 1]) { const a = step + side * Math.PI, dx = Math.round(Math.sin(a) * stride), up = stride ? Math.max(0, Math.round(Math.cos(a) * 2)) : 0; rect(-4 + side * 5 + dx * .5, -4, 2, 3 - up, tint(p.name)); rect(-4 + side * 5 + dx, -1 - up, 4, 1, '#ffffff'); }
      avatar(p, -8, -20);
      G.restore();
    }
    // ----- particles, shake, hit pause -----
    function burst(x, y, n, colours, { speed = .06, up = .02, g = .0006, life = 600, size = 1 } = {}) {
      n = calm ? Math.ceil(n / 2) : n;
      for (let i = 0; i < n && parts.length < 220; i++) { const a = Math.random() * 6.283, v = speed * (.35 + Math.random() * .75); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, g, life: life * (.6 + Math.random() * .6), age: 0, c: colours[i % colours.length], s: size }); }
    }
    const dust = (x, y, n = 5) => burst(x, y, n, ['#d7d3e6', '#b8a888', '#8c7c60'], { speed: .035, up: .015, g: .0001, life: 420 });
    function stepParts(dt) { for (const p of parts) { p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } for (let i = parts.length - 1; i >= 0; i--) if (parts[i].age > parts[i].life) parts.splice(i, 1); }
    function drawParts() { for (const p of parts) rect(p.x, p.y, p.s, p.s, p.c); }
    const jolt = (ms, amp) => { if (calm) return; shakeAt = performance.now(); shakeFor = ms; shakeAmp = amp; };
    const freeze = ms => { if (!calm) stopUntil = performance.now() + ms; };
    // Dark foreground layer (arcade/mini-<name>-vorn.png) with a stronger parallax; missing file: nothing.
    function front() {
      const img = picture('/arcade/mini-' + name() + '-vorn.png'); if (!ready(img) || img.naturalWidth < W) return;
      const w = img.naturalWidth, c = (w - W) / 2, drift = calm ? 0 : Math.sin(performance.now() / 3800) * Math.min(8, c);
      low.imageSmoothingEnabled = false;
      const sx = Math.round(clamp(c + (sceneLeft() - c) * 1.35 + drift, 0, w - W)), sy = Math.max(0, Math.min(img.naturalHeight - H, up())), h = Math.min(H, img.naturalHeight);
      // On the phone only the outer edges get the foreground: what you play with stays free.
      const y0 = 16; // never under the bar
      if (plays && name() === 'buehne') return;
      if (plays) { const e = Math.round(W * .16); low.drawImage(img, sx, sy + y0, e, h - y0, 0, y0, e, h - y0); low.drawImage(img, sx + W - e, sy + y0, e, h - y0, W - e, y0, e, h - y0); }
      else low.drawImage(img, sx, sy + y0, W, h - y0, 0, y0, W, h - y0);
    }
    const cr = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    function disc(cx, cy, r, c, to = rect) { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + .5)); to(cx - w, cy + y, w * 2 + 1, 1, c); } }
    function ring(cx, cy, r, c) { const n = Math.max(16, Math.round(r * 8)); for (let i = 0; i < n; i++) { const a = i / n * 6.283; rect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1, c); } }
    // Round sign with a tick or a cross: the same picture says "yes, tap" or "no, leave it".
    const MARKOLD = { ok5: ['....#', '...##', '#.##.', '.##..', '..#..'], no5: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], ok7: ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'], no7: ['##...##', '.##.##.', '..###..', '..###..', '.##.##.', '##...##'] };
    const MARK = { ok5: ['....#', '#..##', '##.#.', '.###.', '..#..'], no5: ['##.##', '.###.', '..#..', '.###.', '##.##'], ok7: ['.......##', '......###', '##...###.', '###.###..', '.#####...', '..###....', '...#.....'], no7: ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'] };
    function badge(kind, cx, cy, r = 6, to = rect) {
      const good = kind === 'ok'; cx = Math.round(cx); cy = Math.round(cy);
      disc(cx, cy, r + 1, '#ffffff', to); disc(cx, cy, r, good ? '#2fbf6a' : '#e0344c', to);
      const rows = MARK[(good ? 'ok' : 'no') + (r >= 6 ? 7 : 5)], z = r >= 11 ? 2 : 1, w = rows[0].length * z, h = rows.length * z;
      rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') to(cx - Math.floor(w / 2) + i * z, cy - Math.floor(h / 2) + j * z, z, z, '#ffffff'); });
    }
    function tag(value, x, y, size, col) { ctx.font = size + 'px PressStart,monospace'; const w = Math.ceil(ctx.measureText(value).width) + 4; cr(x - w / 2 - 1, y - size - 2, w + 2, size + 4, '#b07d16'); cr(x - w / 2, y - size - 1, w, size + 2, '#120024'); text(value, x, y, size, col, { align: 'center', font: 'PressStart', back: null }); }
    function text(value, x, y, size, colour, { align = 'left', font = 'VT323', back = '#120024' } = {}) {
      ctx.font = size + 'px ' + font + ',monospace'; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
      if (back) { ctx.fillStyle = back; ctx.fillText(value, x + .5, y + .5); }
      ctx.fillStyle = colour; ctx.fillText(value, x, y);
    }
    const wide = (value, size) => { ctx.font = size + 'px VT323,monospace'; return ctx.measureText(value).width; };
    function fit(value, size, max) { if (wide(value, size) <= max) return value; const c = [...value]; while (c.length > 1 && wide(c.join('') + '…', size) > max) c.pop(); return c.join('') + '…'; }
    function lines(value, size, max) { const out = ['']; for (const word of value.split(' ')) { const next = (out.at(-1) + ' ' + word).trim(); if (wide(next, size) <= max || !out.at(-1)) out[out.length - 1] = next; else out.push(word); } return out; }
    function plate(x, y, w, h, colour = '#120024', alpha = .82, edge = '#66508a') { ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, w - 1, h - 1); } }
    function bubble(value, x, y, size = 8) {
      const w = Math.ceil(wide(value, size)) + 6, bx = clamp(Math.round(x - w / 2), 1, Math.max(1, W - w - 1)), by = Math.max(13, Math.round(y - size - 4));
      ctx.fillStyle = '#1b1030'; ctx.fillRect(bx - 1, by - 1, w + 2, size + 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by, w, size + 2); ctx.fillRect(clamp(x, bx + 2, bx + w - 4), by + size + 2, 2, 2);
      text(value, bx + 3, by + size - 1, size, '#1b1030', { back: null });
    }

    function measure() {
      const ratio = Math.min(3, window.devicePixelRatio || 1), w = Math.round(box.clientWidth * ratio), h = Math.round(box.clientHeight * ratio);
      if (!w || !h) return false;
      if (w !== canvas.width || h !== canvas.height || !bg) {
        canvas.width = w; canvas.height = h;
        bg = scene(name());
        const sceneWidth = bg?.w || (name() === 'bude' ? 192 : WIDE);
        unit = Math.max(1, Math.ceil(h / FULL), Math.ceil(w / sceneWidth));
        W = Math.ceil(w / unit); H = Math.ceil(h / unit);
        lo.width = cast.width = W; lo.height = cast.height = H;
        buffer = new Float32Array(W * H * 3); flat = new Float32Array(W * H * 3);
      }
      return true;
    }
    const sceneLeft = () => Math.round(clamp(cam, 0, (bg?.w || WIDE) - W));
    const up = () => FULL - H; // scene rows that are cut off at the top

    // Lights every pixel: picture * ambient + plain colour * lamps. Characters
    // (drawn on `cast`) get the same lamps, but never vanish completely.
    function light(lamps, ambient, tintOf = [1, 1, 1], floor = .34) {
      const left = sceneLeft(), top = up(), src = bg.px, sw = bg.w, A = sw * FULL * 4, N = A * 2;
      buffer.fill(0); flat.fill(0);
      for (const L of lamps) {
        const x0 = Math.max(0, Math.floor(L.x - L.r)), x1 = Math.min(W - 1, Math.ceil(L.x + L.r)), ry = L.ry || L.r, y0 = Math.max(0, Math.floor(L.y - ry)), y1 = Math.min(H - 1, Math.ceil(L.y + ry)), h = L.h || 26, squash = L.r / ry;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const dx = L.x - x, dy = L.y - y, sy = dy * squash, d = Math.sqrt(dx * dx + sy * sy) / L.r;
          if (d >= 1) continue;
          const q = ((y + top) * sw + x + left) * 4 + N, nx = (src[q] - 128) / 127, ny = (src[q + 1] - 128) / 127, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          // Held steps with an ordered dither: pixel-art light, no smooth gradient.
          let fall = (1 - d) * (L.hard || 1.5); fall = fall > 1 ? 1 : fall;
          fall = clamp(Math.round(fall * 6 + BAYER[(x & 3) + (y & 3) * 4]) / 6) * L.power;
          const len = Math.sqrt(dx * dx + dy * dy + h * h), facing = Math.max(.12, (nx * dx + ny * dy + nz * h) / len), i = (y * W + x) * 3;
          for (let c = 0; c < 3; c++) { buffer[i + c] += fall * facing * L.colour[c]; flat[i + c] += fall * .85 * L.colour[c]; }
        }
      }
      if (!frameData || frameData.width !== W || frameData.height !== H) frameData = low.createImageData(W, H);
      const out = frameData.data, people = act.getImageData(0, 0, W, H).data;
      for (let y = 0, i = 0, o = 0; y < H; y++) {
        let q = ((y + top) * sw + left) * 4;
        for (let x = 0; x < W; x++, i += 3, o += 4, q += 4) {
          const person = people[o + 3] > 127;
          for (let c = 0; c < 3; c++) out[o + c] = person ? people[o + c] * Math.min(1.15, Math.max(floor, ambient) * tintOf[c] + flat[i + c]) : src[q + c] * ambient * tintOf[c] + src[q + A + c] * buffer[i + c];
          out[o + 3] = 255;
        }
      }
      for (const sh of shades) for (let dy = -1; dy <= 1; dy++) { const yy = sh.y + dy, half = dy ? sh.w / 2 - 1 : sh.w / 2; if (yy < 0 || yy >= H) continue; for (let xx = Math.round(sh.x - half); xx < sh.x + half; xx++) { if (xx < 0 || xx >= W) continue; const o = (yy * W + xx) * 4; if (people[o + 3] <= 127) { out[o] *= .55; out[o + 1] *= .55; out[o + 2] *= .6; } } }
      low.putImageData(frameData, 0, 0);
      G = low;
    }
    function backdrop() { low.imageSmoothingEnabled = false; if (bg) low.drawImage(bg.img, sceneLeft(), up(), W, H, 0, 0, W, H); else { G = low; rect(0, 0, W, H, '#1d1145'); } }
    const people = () => { act.clearRect(0, 0, W, H); G = act; };
    const present = (noFront) => {
      G = low; drawParts(); if (!noFront) front();
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
      const age = performance.now() - shakeAt; let dx = 0, dy = 0;
      if (age < shakeFor) { const f = 1 - age / shakeFor; dx = Math.round((Math.random() - .5) * 2 * shakeAmp * f) * unit; dy = Math.round((Math.random() - .5) * 2 * shakeAmp * f) * unit; ctx.fillStyle = '#120024'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      ctx.drawImage(lo, dx, dy, W * unit, H * unit); ctx.setTransform(unit, 0, 0, unit, 0, 0);
    };
    // Backdrop for scenes that are not lit live: picture, shadows, then the characters.
    const compose = () => { backdrop(); G = low; for (const sh of shades) shade(sh.x, sh.y, sh.w); low.drawImage(cast, 0, 0); };

    // Values of the others arrive about twice a second: glide towards them.
    function smooth(p, dt) {
      if (p.name === me && id !== 'bombe') return { ...p, v: mine.v, n: mine.n, x: mine.x, y: mine.y, done: mine.done };
      const o = shown.get(p.name) || { v: p.v, x: p.x, y: p.y, n: p.n, hit: -9999 }, k = clamp(dt / 260);
      const moving = p.v - o.v;
      if (p.n > o.n) { o.hit = time(); o.n = p.n; if (!plays) { sfx('slip'); } }
      o.v += (p.v - o.v) * k; o.x += (p.x - o.x) * k; o.y += (p.y - o.y) * k;
      shown.set(p.name, o);
      return { ...p, v: o.v, x: o.x, y: o.y, hit: o.hit, moving };
    }

    // ---------- 1 Pixel schaut! ----------
    function drawSneak(t, dt) {
      const look = watching(mini.plan.looks, t), list = mini.players.map(p => smooth(p, dt)), n = list.length;
      // On the phone you walk in the front row.
      if (plays) list.sort((a, b) => (a.name === me) - (b.name === me));
      if (plays && t >= 0 && t < mini.ms) {
        const was = mine.v, caught = mine.n; sneak(mine, mini.plan.looks, t, dt, pointer.down);
        if (mine.n > caught) { sfx('slip'); buzz(180); jolt(300, 2); freeze(70); say(['Erwischt!', 'Pixel sieht alles!', 'Das war laut!'][mine.n % 3], t); }
        if (mine.done && was < 100) { sfx('coin'); buzz([30, 40, 30, 40, 80]); say('POKAL!', t); report(true); }
      }
      const world = plays ? WIDE : W, goal = world - (plays ? 66 : 82), from = 14 + (plays ? 14 : Math.ceil(n / 3) * 10), at = v => from + (goal - from) * v / 100;
      if (plays) cam = clamp(at(mine.v) - W * .42, 0, WIDE - W); else cam = (WIDE - W) / 2;
      const off = plays ? sceneLeft() : 0, size = n <= 6 ? 2 : 1, ground = H - FULL + (size === 2 ? 166 : 160), deep = H - ground - (plays ? 24 : 10);
      // The phone shows only a part of the stage, so Pixel sits on a balcony there.
      const rx = plays ? W - 25 : world - 34 - off, ry = plays ? 70 : ground + 8, cupY = ground + 8, rs = plays ? 2 : 1;
      people();
      sprite(S.cup, goal + 4 - off, cupY - 24, { scale: 2 }); rect(goal + 2 - off, cupY - 6, 26, 5, '#b07d16'); rect(goal + 4 - off, cupY - 1, 22, 7, '#8a5a34');
      const facing = look === 0 || (look < 1 && look < .35);
      rect(rx - 14 * rs, ry, 28 * rs, 5, '#b07d16'); rect(rx - 12 * rs, ry + 5, 24 * rs, 7, '#8a5a34');
      const blink = !calm && ((t % 3200) + 3200) % 3200 < 140;
      shade(rx, ry + 12 * rs, 26 * rs);
      sprite(facing ? BACK : ROBOT, rx - 10 * rs + (look > 0 && look < 1 && !calm ? Math.round(Math.sin(t / 30)) : 0), ry - 20 * rs, { scale: rs, swap: look === 2 ? { g: '#ff3b4e', m: '#ff3b4e' } : blink ? { g: '#1b1030' } : undefined });
      const rows = Math.min(3, n), xoOf = new Map(), bodies = list.map((p, i) => { const own = plays && p.name === me; xoOf.set(p.name, own ? 0 : -Math.floor(i / 3) * 10 - (i % 3) * 3 + (plays ? 34 : 0)); return { p, i, y: ground + (own ? 1 : rows > 1 ? (i % 3) / (rows - 1) : .5) * deep }; }).sort((a, b) => a.y - b.y);
      for (const { p, y } of bodies) {
        const self = p.name === me, since = self ? t - mine.caught : t - (p.hit ?? -9999), walking = self ? pointer.down && !mine.done && t > mine.stun && t >= 0 : p.moving > .6;
        let x = at(p.v) - off + (xoOf.get(p.name) || 0), lift = 0, rot = 0;
        if (since < SNEAK.stun) { const f = since / SNEAK.stun; x += (1 - f) * 22 * (goal - from) / 100; lift = Math.sin(f * Math.PI) * 34; rot = -f * Math.PI * 4; }
        else if (p.v >= 100) lift = Math.abs(Math.sin(t / 130 + y)) * 5;
        const key = p.name + ':' + (self ? mine.caught : p.hit), mem = local.mem || (local.mem = {});
        if (since >= 0 && since < 150 && mem[p.name] !== key) { mem[p.name] = key; burst(x, y - 10, 12, ['#ffd35a', '#ffffff', '#ff5d7a'], { speed: .08, size: 2 }); if (!self) jolt(180, 1); }
        if (walking && !calm && Math.floor(t / 130) !== mem['d' + p.name]) { mem['d' + p.name] = Math.floor(t / 130); dust(x - 3, y, 2); }
        body(p, x, y, { step: t / 70, stride: walking ? 3 : 0, lift: lift + (walking ? Math.abs(Math.sin(t / 70)) : 0), rot: rot || (walking ? .1 : 0), scale: plays && self ? 2 : size, sy: walking || calm ? 1 : 1 + Math.sin(t / 420 + y) * .04 });
      }
      if (!bg?.dark) compose(); else {
        const lamps = [{ x: rx, y: ry - 12, r: 46, h: 20, power: .5, colour: look === 2 ? [1, .35, .35] : [.5, .9, 1] }];
        const sweep = look === 2 && !calm ? Math.sin(t / 380) : 0, px = plays ? W * .42 : W * .42 + sweep * W * .3;
        if (look === 2) lamps.push({ x: px, y: ground + 24, r: plays ? 78 : 92, ry: 46, h: 46, power: 1.5, hard: 2.6, colour: [1, .94, .72] });
        else lamps.push({ x: W * .3, y: ground - 60, r: 190, h: 70, power: .3, colour: [.6, .68, 1] });
        light(lamps, look === 2 ? .42 : .82, [.88, .9, 1.06], look === 2 ? .5 : .95);
        if (look === 2) {
          low.globalAlpha = .13; const sx = rx - 4, sy = ry - 13 * rs, end = v => v < .8 ? 1 : Math.sqrt(Math.max(0, 1 - ((v - .8) / .2) ** 2));
          if (plays) { const reach = ground + 46 - sy; for (let i = 0; i < reach; i++) { const f = i / reach, w = Math.round((4 + f * 108) * end(f)); rect(sx + (px - sx) * f - w / 2, sy + i, w, 1, '#fff3c0'); } }
          else { const reach = Math.abs(Math.round(px) - Math.round(sx)) + 40, dir = px < sx ? -1 : 1; for (let i = 0; i < reach; i++) { const f = i / reach, h = Math.round((3 + f * 46) * end(f)); rect(Math.round(sx) + dir * i, sy + (ground + 20 - sy) * f - h / 2, 1, h, '#fff3c0'); } }
          low.globalAlpha = 1; }
      }
      present();
      { const placed = []; for (const { p, y } of [...bodies].reverse()) { const x = at(p.v) - off + (xoOf.get(p.name) || 0); if (p.name === me || plays || x < -8 || x > W + 8 || placed.some(q => Math.abs(q.x - x) < 34 && Math.abs(q.y - y) < 8)) continue; placed.push({ x, y }); text(fit(p.name, 7, 44), x, y + 6, 7, tint(p.name), { align: 'center' }); } }
      if (look > 0 && look < 1) bubble('Hm?', plays ? rx - 34 : rx - 4, plays ? ry - 20 : ry - 22, 9);
      if (look === 2) bubble(plays ? 'STOPP!' : 'ICH SEHE EUCH!', plays ? rx - 38 : Math.min(rx, W - 30), plays ? ry - 20 : ry - 22, plays ? 10 : 8);
      if (plays) {
        const y = ground + deep, x = at(mine.v) - off;
        if (t - local.sayAt < 1300) bubble(local.say, x, y - 46, 10);
        else text('DU', x, y - 42, 8, '#ffffff', { align: 'center' });
        bar(16, mine.v / 100);
        hint(mine.done ? 'Geschafft! Jetzt die anderen auslachen.' : t >= 0 && t < mine.stun ? 'Autsch!' : look === 2 ? 'LOSLASSEN!' : mini.doing, look === 2 && !mine.done ? '#ff5d7a' : '#ffd35a');
      }
    }

    // ---------- 2 Avatar-Turm ----------
    const STEP = 14;
    const others = () => { const list = mini.players.filter(p => p.name !== me); return list.length ? list : mini.players; };
    const blockOf = (i, list) => list[Math.floor(noise(mini.seed % 997, i) * list.length)];
    function drawTower(t, dt) {
      cam = (WIDE - W) / 2; backdrop(); G = low;
      const floor = H - 32;
      if (plays) {
        const list = others(), height = local.blocks.length, rise = Math.max(0, height - 5) * STEP;
        local.rise = (local.rise || 0) + (rise - (local.rise || 0)) * clamp(dt / 200);
        const r = calm ? 0 : local.rise, mid = W / 2, hookY = 44, sway = calm ? 0 : Math.sin(t / 500) * Math.min(3, height * .25);
        if (local.falling) {
          const f = local.falling, goalY = floor + r - height * STEP; f.vy += dt * .0011; f.y += f.vy * dt;
          if (f.y >= goalY) {
            const result = drop(local.blocks, f.x); local.falling = null; mine.v = local.blocks.length; local.hideFrom = t;
            const gx = mid + f.x, gy = goalY;
            if (result === 'miss') { jolt(320, 3); freeze(80); dust(gx, gy + 8, 10); local.debris.push({ p: f.p, x: f.x, y: goalY, vx: f.x > (local.blocks.at(-1) || 0) ? .05 : -.05, vy: -.12, a: 0 }, { p: blockOf(height - 1, list), x: f.x * .6, y: goalY + STEP, vx: f.x > 0 ? -.05 : .05, vy: -.08, a: 0 }); sfx('slip'); buzz(160); say(['Aaaah!', 'Mein Rücken!', 'Wer hat DICH angestellt?'][mine.v % 3], t); }
            else { dust(gx, gy + 8, 5); if (result === 'perfect') burst(gx, gy - 8, 14, ['#ffd35a', '#ffffff', '#fff3c0'], { speed: .09, size: 2 }); else jolt(120, 1); sfx(result === 'perfect' ? 'coin' : 'lock'); buzz(result === 'perfect' ? [20, 30, 20] : 20); if (result === 'perfect') say(['Perfekt!', 'Wie angeklebt!', 'Statiker?'][mine.v % 3], t); else if (mine.v % 4 === 0) say(['Du stehst auf meiner Nase!', 'Nicht wackeln!', 'Ich seh mein Haus!'][mine.v % 3], t); }
            report(true);
          }
        }
        shade(mid + (local.blocks[0] || 0), floor + r + 2, 26); G = low;
        local.blocks.forEach((x, i) => { const y = floor + r - i * STEP; if (y > -20 && y < H + 30) { const lean = sway * i / Math.max(1, height); rect(mid + x + lean - 8, y - 1, 16, 1, '#1b1030'); avatar(blockOf(i, list), mid + x + lean - 8, y - 16); } });
        for (const d of local.debris) { d.vy += dt * .0009; d.x += d.vx * dt; d.y += d.vy * dt; d.a += dt * .012; G.save(); G.translate(mid + d.x, d.y - 8); G.rotate(d.a); avatar(d.p, -8, -8); G.restore(); }
        local.debris = local.debris.filter(d => d.y < H + 40);
        const hx = t < 0 ? 0 : swing(t, height), running = t >= 0 && t < mini.ms;
        rect(0, 25, W, 3, '#ffd35a'); for (let x = 0; x < W; x += 8) rect(x, 25, 4, 3, '#1b1030');
        rect(mid + hx - 5, 28, 10, 3, '#7d7d98'); rect(mid + hx, 31, 1, hookY - 31, '#1b1030');
        const next = blockOf(height, list);
        if (!local.falling && t - local.hideFrom > 130) { rect(mid + hx - 9, hookY - 1, 18, 2, '#7d7d98'); avatar(next, mid + hx - 8, hookY); if (pointer.hit && running) local.falling = { p: next, x: hx, y: hookY + 16, vy: .05 }; }
        present();
        const topY = floor + r - height * STEP;
        if (t - local.sayAt < 1100) bubble(local.say, mid + (local.blocks.at(-1) || 0), topY - 2, 9);
        hint('Tippen: fallen lassen');
      } else {
        const list = mini.players.map(p => smooth(p, dt)), n = list.length, best = Math.max(1, ...list.map(p => p.v)), step = Math.min(13, (H - 92) / best);
        const spots = list.map((p, i) => ({ p, x: W / (n + 1) * (i + 1) }));
        for (const { p, x } of spots) {
          const height = Math.round(p.v), crew = mini.players.filter(o => o.name !== p.name);
          for (let i = 0; i < height; i++) avatar(blockOf(i, crew.length ? crew : list), x - 8 + (noise(i, x) - .5) * 5 + (calm ? 0 : Math.sin(t / 500 + x) * i * .18), floor - 4 - i * step - 16);
          if (p.v >= best && height) sprite(S.krone, x - 4, floor - 4 - height * step - 10 - Math.abs(Math.sin(t / 220)) * 3);
        }
        present();
        for (const { p, x } of spots) { text(fit(p.name, 8, W / (n + 1) - 2), x, floor + 8, 8, tint(p.name), { align: 'center' }); text(String(p.v > 0 ? Math.round(p.v) : 0), x, floor + 22, 14, '#ffffff', { align: 'center' }); }
      }
    }

    // ---------- 3 Tomatenschlacht ----------
    function holeFrame(x, y, w, hh) {
      const cw = w > 50 ? 8 : w > 30 ? 5 : 3;
      for (let i = 0; i < cw; i++) { const c = ['#c23a56', '#a3243f', '#8a1c36'][i % 3], len = hh - Math.round((i / cw) ** 2 * 8); rect(x + i, y, 1, len, c); rect(x + w - 1 - i, y, 1, len, c); }
      for (let i = 0; i < w; i++) rect(x + i, y, 1, 4 + (i % 8 < 4 ? 1 : 0), i % 8 < 4 ? '#c23a56' : '#a3243f');
    }
    const GLOW = { pixel: '#50e7ff', gold: '#ffd35a', katze: '#ff3b4e' };
    const VALUE = { pixel: ['+1', '#5fe08f'], gold: ['+3', '#ffd35a'], katze: ['−2', '#ff5d7a'] };
    const GOLD = { c: '#ffd35a', v: '#e0a21a', V: '#a8740f', N: '#b07d16', g: '#1b1030', m: '#fff3c0', y: '#ffffff', k: '#2a1a05' };
    // Gold Pixel: the same robot in gold with a crown and a shine.
    function goldBot(x, y, scale, t) {
      sprite(ROBOT, x, y, { scale, swap: GOLD }); sprite(S.krone, x + 6 * scale, y - scale, { scale });
      const k = Math.floor(t / 130) % 4; rect(x + (3 + k * 4) * scale, y + (3 + (k % 2) * 6) * scale, scale, scale, '#ffffff'); rect(x + 4 * scale, y + 9 * scale, scale, 3 * scale, '#fff3c0');
    }
    const COMMENT = { pixel: ['Platsch!', 'Mein Gesicht!', 'Frische Pasta!', 'Ich sehe nichts!'], gold: ['GOLD!', 'Mein Schatz!', 'Klingelt!'], katze: ['MIAU!', 'Das gibt Kratzer!', 'Autsch!'] };
    // A tomato with an edge in the thrower's colour, so everybody sees whose it is.
    function tomatoAt(x, y, size, col) {
      if (col) { const sw = { G: col, r: col, w: col, R: col }; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) sprite(S.tomato, x + dx, y + dy, { scale: size, swap: sw }); }
      sprite(S.tomato, x, y, { scale: size });
    }
    function drawTomato(t, dt) {
      const sceneName = name(), holes = HOLES[sceneName]; cam = ((bg?.w || WIDE) - W) / 2; backdrop(); G = low;
      const left = sceneLeft(), top = up(), spot = h => { const [x, y, w, hh] = holes[h]; return [x - left, y - top, w, hh]; };
      const list = mini.players.map(p => smooth(p, dt)), n = list.length, running = t >= 0 && t < mini.ms, slot = i => W / (n + 1) * (i + 1);
      const visible = (mini.plan.pops || []).map((p, i) => ({ ...p, i })).filter(p => t >= p.at - 60 && t <= p.until + 160);
      // A tomato has arrived: score, splash, reaction.
      const land = (a) => {
        const r = a.res;
        if (!r) { local.pops.push({ t, x: a.x, y: a.y - 4, text: 'Daneben', col: '#d7d3e6', size: 8 }); dust(a.x, a.y, 4); local.wall.push({ x: a.x, y: a.y, s: 1 }); return; }
        const val = a.val ?? worth[r.kind], kind = r.kind, good = val > 0;
        if (r.i >= 0) local.hits.set(r.i, { t });
        if (a.mine) { mine.v = Math.max(0, mine.v + val); sfx(good ? 'coin' : 'slip'); buzz(good ? 25 : 160); report(false); }
        else if (a.who && !plays) sfx(good ? 'lock' : 'slip');
        if (a.who) local.glad.set(a.who, { t, val });
        burst(a.x, a.y, kind === 'gold' ? 16 : 14, kind === 'gold' ? ['#ffd35a', '#fff3c0', '#ffffff'] : ['#ff5d7a', '#c8404f', '#8e2436', '#ffffff'], { speed: .1, up: .03, g: .0008, size: 2 });
        const [txt, col] = [(good ? '+' : '−') + Math.abs(val), kind === 'gold' ? '#ffd35a' : good ? '#5fe08f' : '#ff5d7a'];
        local.pops.push({ t, x: a.x, y: a.y - 4, text: txt, col, size: plays ? 16 : 14, font: 'PressStart' });
        local.pops.push({ t, x: a.x, y: a.y - 26, say: COMMENT[kind][Math.floor(Math.abs(r.i * 7 + a.t)) % COMMENT[kind].length], bub: true });
        if (kind === 'katze') { jolt(240, 2); freeze(70); } else if (plays || kind === 'gold') jolt(110, 1);
        if (a.hole >= 0) { const [x, y, w, h] = spot(a.hole), side = noise(a.t, 1) < .5; local.wall.push({ x: side ? x - 6 - noise(a.t, 2) * 22 : x + w + 6 + noise(a.t, 2) * 22, y: y + noise(a.t, 3) * h, s: noise(a.t, 4) < .3 ? 2 : 1 }); } else local.wall.push({ x: a.x, y: a.y, s: 1 });
        if (local.wall.length > 120) local.wall.shift();
      };
      for (const a of local.wall) sprite(S.splat, a.x - 5, a.y - 4, { scale: a.s, swap: { r: '#c8404f', R: '#8e2436' } });
      // Targets. Pixel: cyan scope frame. Gold: shining. Cat: red frame and a red cross sign in front of it.
      for (const p of visible) {
        const hit = local.hits.get(p.i), age = hit ? t - hit.t : -1; if (hit && age > 560) continue;
        const [x, y, w, h] = spot(p.hole), sink = hit ? clamp((age - 260) / 280) : 0, inOut = clamp((t - p.at) / 130) * clamp((p.until + 130 - t) / 130) * (1 - sink);
        const big = w > 50 ? 3 : 2, cx = x + w / 2, base = y + h - ease(inOut) * (h - 3), wob = hit ? Math.round(Math.sin(age / 45) * 3 * clamp(1 - age / 420)) : calm ? 0 : Math.round(Math.sin(t / 120 + p.i) * 2);
        G.save(); G.beginPath(); G.rect(x, y, w, h); G.clip();
        if (p.kind === 'katze') { sprite(S.cat, cx - 6 * big + wob, base + 4, { scale: big }); if (!hit) badge('no', cx, base + 4 + big * 8, big * 2 + 1); }
        else if (p.kind === 'gold') goldBot(cx - 20 + wob, base + 3, 2, t);
        else sprite(ROBOT, cx - 20 + wob, base + 2, { scale: 2, swap: hit ? { g: '#ff5d7a' } : !calm && ((t + p.i * 700) % 2600) < 120 ? { g: '#1b1030' } : undefined });
        if (hit && p.kind !== 'gold') { sprite(S.splat, cx - 11 + wob, base + 10, { scale: 2 }); rect(cx - 6 + wob, base + 28, 2, Math.min(10, 3 + age / 50), '#c8404f'); rect(cx + 4 + wob, base + 28, 2, Math.min(7, 2 + age / 60), '#c8404f'); }
        if (!hit && inOut > .5) {
          const pulse = calm || Math.floor(t / 240) % 2, col = GLOW[p.kind]; G.globalAlpha = pulse ? 1 : .5;
          rect(x, y, w, 2, col); rect(x, y + h - 2, w, 2, col); rect(x, y, 2, h, col); rect(x + w - 2, y, 2, h, col); G.globalAlpha = 1;
          if (p.kind === 'pixel') for (const [ax, ay, dx, dy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]]) { rect(ax, ay, 6 * dx || -6, 1, '#fff'); rect(ax, ay, 1, 6 * dy || -6, '#fff'); }
        }
        G.restore();
      }
      holes.forEach((_, h) => { const [x, y, w, hh] = spot(h); holeFrame(x, y, w, hh); });
      // Your own throw: the tomato goes exactly where you tap.
      const handX = Math.round(clamp(W / 2 + (pointer.x - W / 2) * .2, 16, W - 16));
      if (plays && pointer.hit && running) {
        const hole = holes.findIndex((_, h) => { const [x, y, w, hh] = spot(h); return pointer.x >= x - 4 && pointer.x <= x + w + 4 && pointer.y >= y - 4 && pointer.y <= y + hh + 10; });
        const i = hole >= 0 ? popAt(mini.plan.pops, t, hole) : -1, fresh = i >= 0 && !local.taken.has(i);
        if (fresh) local.taken.add(i);
        local.flying.push({ t, x0: handX, y0: H - 34, x: pointer.x, y: pointer.y, hole, res: fresh ? { i, kind: mini.plan.pops[i].kind } : null, mine: true });
        local.toss = t; sfx('whoosh');
      }
      // On the big screen everybody's hits become flying tomatoes from their own avatar.
      if (!plays) for (const [pi, p] of mini.players.entries()) {
        let d = p.v - (local['v' + p.name] ?? p.v), k = 0; local['v' + p.name] = p.v;
        while (d !== 0 && k < 4) {
          const free = visible.filter(q => !local.taken.has(q.i) && t >= q.at && t <= q.until);
          const target = d < 0 ? free.find(q => q.kind === 'katze') : d >= 3 ? free.find(q => q.kind === 'gold') || free.find(q => q.kind === 'pixel') : free.find(q => q.kind === 'pixel') || free.find(q => q.kind === 'gold');
          const val = d < 0 ? -2 : target?.kind === 'gold' ? 3 : 1, h = target ? target.hole : Math.floor(noise(t, k) * holes.length), [x, y, w, hh] = spot(h);
          if (target) local.taken.add(target.i);
          local.flying.push({ t: t + k * 130, x0: slot(pi), y0: H - 28, x: x + w * (.35 + noise(t, k) * .3), y: y + hh * (.45 + noise(k, t) * .25), hole: h, res: { i: target ? target.i : -1, kind: target ? target.kind : val < 0 ? 'katze' : 'pixel' }, val, who: p.name, col: tint(p.name) });
          local.thrown.set(p.name, t + k * 130); d = d < 0 ? Math.min(0, d + 2) : Math.max(0, d - Math.max(1, val)); k++;
        }
      }
      for (const a of local.flying) {
        const f = (t - a.t) / (a.mine ? 240 : 300); if (f < 0) continue;
        if (f >= 1) { land(a); a.gone = true; continue; }
        const size = f < .3 ? 3 : f < .65 ? 2 : 1, px = a.x0 + (a.x - a.x0) * f, py = a.y0 + (a.y - a.y0) * f - Math.sin(f * Math.PI) * (a.mine ? 30 : 24);
        shade(px, a.y0 + 8 + (a.y + 8 - a.y0 - 8) * f, size * 5 + 2); tomatoAt(px - 4 * size, py - 3 * size, size, a.col);
      }
      local.flying = local.flying.filter(a => !a.gone);
      if (plays) {
        const since = t - (local.toss ?? -9999), rec = since < 260 ? Math.sin(since / 260 * Math.PI) * 9 : 0, hy = Math.round(H - 36 - rec);
        const fy = H - 29 - Math.round(rec * .6);
        rect(handX - 9, fy + 11, 18, H - fy, '#a3243f'); rect(handX - 9, fy + 11, 18, 3, '#4fb8ff'); rect(handX - 9, fy + 14, 2, H - fy, '#6b1830');
        if (since < 0 || since > 300) sprite(S.tomato, handX - 8, fy - 8 + Math.round((1 - clamp((since - 300) / 160)) * 6 * (since > 0 && since < 460)), { scale: 2 });
        sprite(S.fist, handX - 11, fy);
      } else list.forEach((p, i) => {
        const x = slot(i), since = t - (local.thrown.get(p.name) ?? -9999), glad = local.glad.get(p.name), gs = glad ? t - glad.t : 9999;
        const lift = since >= 0 && since < 300 ? Math.sin(since / 300 * Math.PI) * 5 : gs < 500 && glad.val > 0 ? Math.sin(gs / 500 * Math.PI) * 7 : 0;
        body(p, x + (gs < 400 && glad.val < 0 ? Math.round(Math.sin(gs / 40) * 2) : 0), H - 12, { lift, rot: since >= 0 && since < 300 ? -Math.sin(since / 300 * Math.PI) * .3 : 0, sy: since < 0 || since > 300 ? 1 + (calm ? 0 : Math.sin(t / 400 + i) * .04) : 1 });
      });
      present();
      if (plays) hint(mini.doing);
      for (const p of visible) {
        const hit = local.hits.get(p.i); if (hit) continue;
        const [x, y, w] = spot(p.hole), inOut = clamp((t - p.at) / 130) * clamp((p.until + 130 - t) / 130); if (inOut < .6) continue;
        tag(VALUE[p.kind][0], x + w / 2, y - 3, plays ? 9 : 8, VALUE[p.kind][1]);
      }
      ctx.save();
      for (const o of local.pops) {
        const age = t - o.t, life = o.bub ? 1000 : 1100; if (age < 0 || age > life) continue;
        ctx.globalAlpha = clamp((life - age) / 300);
        if (o.bub) bubble(o.say, clamp(o.x, 24, W - 24), o.y - age / life * 6, plays ? 9 : 8);
        else text(o.text, clamp(o.x, 14, W - 14), o.y - age / life * 22, o.size, o.col, { align: 'center', font: o.font || 'VT323' });
      }
      ctx.restore(); local.pops = local.pops.filter(o => t - o.t < 1100);
      if (!plays) list.forEach((p, i) => { const x = slot(i), w = Math.max(14, W / (n + 1) - 2); text(String(Math.round(p.v)), x + 9, H - 12, 9, '#ffffff');  text(fit(p.name, 7, w), x, H - 2, 7, tint(p.name), { align: 'center' }); });
    }

    // ---------- 4 Nachts im Museum ----------
    function drawMuseum(t, dt) {
      const list = mini.players.map(p => smooth(p, dt)), items = mini.plan.items || [], found = Math.round(mine.v), want = mini.plan.finds?.[found];
      const running = t >= 0 && t < mini.ms;
      if (plays) {
        // The torch near the edge walks you along the hall.
        if (pointer.down && running) { const edge = W * .24; cam = clamp((cam || 0) + (pointer.x < edge ? -(1 - pointer.x / edge) : pointer.x > W - edge ? 1 - (W - pointer.x) / edge : 0) * dt * .16, 0, WIDE - W); }
        if (t < 0 && !local.set) { cam = (WIDE - W) / 2; local.set = true; pointer.x = W / 2; pointer.y = H * .55; }
        mine.x = Math.round((pointer.x + sceneLeft()) / WIDE * 1000); mine.y = Math.round((pointer.y + up()) / FULL * 1000);
      } else cam = (WIDE - W) / 2;
      const left = sceneLeft(), top = up();
      people();
      const where = item => { const [x, y] = SLOTS[item.slot]; return [x - left, y - top]; };
      for (const item of items) {
        const [x, y] = where(item), rows = S[item.thing], scale = 1, w = rows[0].length * scale;
        rect(x - 8, y, 16, 3, '#b8a888'); rect(x - 6, y + 3, 12, 7, '#8c7c60');
        if (plays && mini.plan.finds.slice(0, found).some(f => f.thing === item.thing)) continue;
        sprite(rows, x - w / 2, y - rows.length * scale, { scale });
      }
      if (plays && pointer.tap && running && !mine.done) {
        const hit = items.find(item => { const [x, y] = where(item); return Math.abs(pointer.x - x) < 11 && pointer.y > y - 18 && pointer.y < y + 11 && !mini.plan.finds.slice(0, found).some(f => f.thing === item.thing); });
        if (hit && want && t > local.dark) {
          if (hit.thing === want.thing) { mine.v = found + 1; burst(pointer.x, pointer.y - 8, 18, ['#ffd35a', '#fff3c0', '#ffffff'], { speed: .09, size: 2 }); sfx('coin'); buzz([25, 30, 25]); say(NAMES[hit.thing] + '! Gefunden!', t); if (mine.v >= mini.plan.finds.length) { mine.done = true; } report(true); }
          else { local.dark = t + 1300; mine.n++; jolt(260, 2); freeze(70); sfx('slip'); buzz(160); say(NAMES[hit.thing] + '? Falsch!', t); }
        }
      }
      const flicker = calm ? 1 : .94 + noise(Math.floor(t / 90)) * .12, lamps = [];
      if (plays) { if (t > local.dark) lamps.push({ x: pointer.x, y: pointer.y - 12, r: 44, h: 24, power: 1.55 * flicker, hard: 1.9, colour: [1, .9, .64] }); }
      else list.forEach((p, i) => { const c = tint(p.name), rgb = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255 * .7 + .45), start = p.x === 0 && p.y === 0; lamps.push({ x: start ? W / (list.length + 1) * (i + 1) : p.x / 1000 * WIDE - left, y: start ? H * .6 : p.y / 1000 * FULL - top, r: 40, h: 24, power: 1.3 * flicker, hard: 1.8, colour: rgb }); });
      if (bg?.dark) light(lamps, t < 0 ? .4 : .1, [.7, .78, 1.2], t < 0 ? .4 : .13); else compose();
      present();
      if (plays) {
        const clue = mine.done ? 'Alles gefunden!' : want ? want.clue : '', rows = lines(clue, 10, W - 12), y = 16;
        plate(3, y, W - 6, rows.length * 10 + 5, '#120024', .88, '#ffd35a'); rows.forEach((l, i) => text(l, W / 2, y + 10 + i * 10, 10, '#ffffff', { align: 'center' }));
        for (let i = 0; i < (mini.plan.finds?.length || 5); i++) { ctx.fillStyle = i < Math.round(mine.v) ? '#ffd35a' : '#3a2d5c'; ctx.fillRect(W / 2 - 22 + i * 9, H - 23, 7, 5); }
        if (t - local.sayAt < 1200) bubble(local.say, clamp(pointer.x, 20, W - 20), pointer.y - 16, 9);
        hint(t < local.dark ? 'Lampe flackert …' : mine.done ? 'Profi-Dieb!' : 'Leuchten und antippen'); if (running && !calm && t % 900 < 600) { if (sceneLeft() > 2) text('◀', 3, H * .6, 10, '#ffd35a'); if (sceneLeft() < WIDE - W - 2) text('▶', W - 3, H * .6, 10, '#ffd35a', { align: 'right' }); }
      } else list.forEach((p, i) => { const x = W / (list.length + 1) * (i + 1); if (!i) plate(0, H - 20, W, 20, '#120024', .8, null); text(fit(p.name, 8, W / (list.length + 1) - 3), x, H - 12, 8, tint(p.name), { align: 'center' }); for (let k = 0; k < 5; k++) { ctx.fillStyle = k < Math.round(p.v) ? '#ffd35a' : '#3a2d5c'; ctx.fillRect(x - 14 + k * 6, H - 9, 5, 4); } });
    }

    // ---------- 5 Heisse Bombe ----------
    let bombSeen = null;
    function tiles() {
      const b = mini.bomb, n = mini.players.length, list = mini.players.filter(p => p.name !== me && !(n > 2 && p.name === b?.from)), cols = W > 150 ? Math.min(5, list.length) : list.length > 4 ? 3 : Math.min(2, list.length), rows = Math.ceil(list.length / cols), area = H - 112, w = Math.min(58, Math.floor((W - 4) / cols) - 2), h = Math.min(56, Math.floor(area / rows) - 2), x0 = (W - cols * (w + 2)) / 2;
      return list.map((p, i) => ({ p, x: x0 + (i % cols) * (w + 2) + 1, y: 92 + Math.floor(i / cols) * (h + 2), w, h }));
    }
    function drawBomb(t, dt) {
      const b = mini.bomb || {}, list = mini.players, n = list.length, now = options.now(), has = plays && b.holder === me && t >= 0 && t < mini.ms, hold = now - b.since;
      const stamp = [b.holder, b.since, b.booms?.length].join('|');
      if (bombSeen !== stamp) {
        const boom = bombSeen !== null && (b.booms?.length || 0) > (local.booms || 0);
        if (bombSeen !== null) { if (boom) { const who = b.booms.at(-1).name; local.boom = { t, who }; jolt(520, 4); freeze(90); sfx('drum'); sfx('slip'); if (who === me) buzz([200, 60, 200]); if (!calm && (who === me || !plays)) window.PixelShow?.flash?.('gold'); } else { local.flight = { t, from: b.from }; sfx('whoosh'); if (b.holder === me) buzz(90); } }
        local.booms = b.booms?.length || 0; bombSeen = stamp;
      }
      cam = (WIDE - W) / 2;
      const ground = H - FULL + 186, narrow = W < 150, size = !narrow && n <= 6 ? 2 : 1, head = 20 * size + 10, place = who => { const i = Math.max(0, list.findIndex(p => p.name === who)); if (!narrow) return [W / (n + 1) * (i + 1), ground - (i % 2) * 12]; const rowsN = n > 6 ? 3 : n > 3 ? 2 : 1, per = Math.ceil(n / rowsN), r = Math.floor(i / per), c = i % per; return [clamp((c + .5 + (r % 2) * .3 - .15) * (W / per), 10, W - 10), ground - 2 - (rowsN - 1 - r) * 17]; };
      const boomed = local.boom && t - local.boom.t < 1500 ? local.boom : null, waiting = hold < 0;
      let [bx, by] = place(b.holder); by -= head;
      const f = local.flight ? clamp((t - local.flight.t) / 330) : 1;
      if (f < 1 && local.flight.from) { const [fx, fy] = place(local.flight.from); bx = fx + (bx - fx) * f; by = fy - head + (by - fy + head) * f - Math.sin(f * Math.PI) * 40; }
      const panic = Math.max(0, now - b.since), jump = Math.abs(Math.sin(t / 90)) * Math.min(6, 2 + panic / 900);
      people();
      const order = [...list].sort((a, c) => place(a.name)[1] - place(c.name)[1]);
      for (const p of order) {
        const [x, y] = place(p.name), holder = p.name === b.holder && !waiting;
        if (boomed?.who === p.name) { const q = (t - boomed.t) / 1500; body(p, x, y, { lift: Math.sin(Math.min(1, q * 1.4) * Math.PI) * 70, rot: q * 14, scale: size }); }
        else body(p, x + (holder && !calm ? Math.round(Math.sin(t / 25)) : 0), y, { lift: holder ? jump : 0, scale: size });
      }
      const spark = calm ? 1 : .8 + noise(Math.floor(t / 60)) * .4, lamps = [];
      if (boomed && t - boomed.t < 500) { const [x, y] = place(boomed.who); lamps.push({ x, y: y - 14, r: 170, h: 40, power: 2.2 * (1 - (t - boomed.t) / 500), hard: 2, colour: [1, .75, .4] }); }
      if (!waiting) lamps.push({ x: bx + 3, y: by - 8, r: 88 + noise(Math.floor(t / 60), 3) * 8, h: 26, power: 1.25 * spark, colour: [1, .68, .34] });
      if (bg?.dark) light(lamps, .42, [.8, .95, 1.05]); else compose();
      G = low;
      const grid = has && !waiting ? tiles() : [];
      if (grid.length && hold > 150) { bx = W / 2; by = 84; }
      if (!waiting) {
        G.save(); G.translate(Math.round(bx), Math.round(by)); if (f < 1) G.rotate(f * 9); sprite(S.bomb, -6 * size, -8 * size, { scale: size, swap: { k: Math.floor(t / Math.max(90, 420 - panic / 14)) % 2 ? '#6b1830' : '#2a2140' } }); G.restore();
        for (let i = 0; i < 6; i++) { const a = noise(i, Math.floor(t / 70)) * 6.28, r = 2 + noise(i, Math.floor(t / 70) + 9) * 6; rect(bx + 3 * size + Math.cos(a) * r, by - 9 * size + Math.sin(a) * r, 1, 1, i % 2 ? '#ffffff' : '#ffd35a'); }
      }
      if (boomed) { const [x, y] = place(boomed.who), q = (t - boomed.t) / 900; if (q < 1) for (let i = 0; i < 46; i++) { const a = noise(i) * 6.28, r = Math.sqrt(q) * (16 + noise(i, 2) * 44) * (size * .5 + .5), px = Math.ceil((1 - q) * 6 * noise(i, 5)) + 1; rect(x + Math.cos(a) * r, y - 14 + Math.sin(a) * r * .8, px, px, ['#ffffff', '#ffd35a', '#ff9a3c', '#d9541e', '#5a4a5a'][Math.min(4, Math.floor(q * 4 + noise(i, 7) * 1.6))]); } }
      if (grid.length && hold > 150) for (const c of grid) { rect(c.x, c.y, c.w, c.h, '#120024'); rect(c.x + 1, c.y + 1, c.w - 2, c.h - 2, tint(c.p.name)); rect(c.x + 3, c.y + 3, c.w - 6, c.h - 6, '#2a1f45'); const size = c.h >= 50 && c.w >= 40 ? 32 : 16; avatar(c.p, c.x + c.w / 2 - size / 2, c.y + (c.h - 9 - size) / 2, size); }
      present();
      for (const p of list) { const [x, y] = place(p.name), hits = (b.booms || []).filter(q => q.name === p.name).length; if ((!grid.length || y < 80) && (!narrow || p.name === b.holder || p.name === me)) text(fit(p.name, 7, Math.max(22, W / (n + 1) - 2)) + (hits ? ' ' + '✹'.repeat(hits) : ''), x, y + 8 + (narrow ? 0 : 0), 7, tint(p.name), { align: 'center' }); }
      if (boomed && t - boomed.t < 1100) text('BUMM!', W / 2, H * .36, Math.min(26, W / 5.6), '#ffd35a', { align: 'center', font: 'PressStart' });
      if (grid.length && hold > 150) {
        for (const c of grid) text(fit(c.p.name, 8, c.w - 4), c.x + c.w / 2, c.y + c.h - 4, 8, '#ffffff', { align: 'center' });
        text('DU HAST SIE!', W / 2, 36, Math.min(12, (W - 6) / 12.2), Math.floor(t / 160) % 2 ? '#ff5d7a' : '#ffffff', { align: 'center', font: 'PressStart' });
        lines('Wem wirfst du sie zu?', 10, W - 8).forEach((l, i) => text(l, W / 2, 50 + i * 10, 10, '#ffd35a', { align: 'center' }));
        if (pointer.hit && now - local.throwAt > 500) { const c = grid.find(q => pointer.x >= q.x && pointer.x < q.x + q.w && pointer.y >= q.y && pointer.y < q.y + q.h); if (c) { local.throwAt = now; sfx('lock'); buzz(25); options.send({ to: c.p.name }); } }
      } else if (plays && t >= 0) hint(waiting || boomed ? 'Neue Bombe kommt …' : b.holder === me ? 'Gleich …' : b.holder + ' hat die Bombe. Puh!');
      else if (!plays && !boomed && !waiting && panic > 1500) { const [x, y] = place(b.holder); bubble(['Nimm du sie!', 'Heiss, heiss, heiss!', 'Wer will?'][Math.floor(b.since / 7) % 3], x, y - head - 16, 8); }
    }

    // ---------- Frame around every game ----------
    function bar(y, value) { plate(4, y, W - 8, 6, '#120024', .85); ctx.fillStyle = '#5fe08f'; ctx.fillRect(5, y + 1, (W - 10) * clamp(value), 4); }
    function hint(value, colour = '#ffd35a') { const rows = lines(value, 10, W - 8), h = rows.length * 10 + 4; plate(2, H - h - 2, W - 4, h, '#120024', .88, '#b07d16'); rows.forEach((l, i) => text(l, W / 2, H - h + 7 + i * 10, 10, colour, { align: 'center' })); }
    // ---------- Explanation: a small film of the game, a hand shows what to do ----------
    const LOOP = { schaut: 5000, turm: 4000, tomaten: 4400, museum: 4000, bombe: 4600 }, STILL = { schaut: 1900, turm: 1100, tomaten: 1000, museum: 2800, bombe: 2900 };
    const player = i => mini.players[i % mini.players.length];
    function hand(x, y, press, a) {
      if (press) ring(x, y, 3 + Math.floor((a % 500) / 90), '#ffffff');
      sprite(press ? S.handDown : S.hand, x - 3, y + (press ? 2 : 0));
    }
    function crop(sx, sy) { if (bg) low.drawImage(bg.img, sx, sy, DW, DH, 0, 0, DW, DH); else rect(0, 0, DW, DH, '#1d1145'); }
    const label = (v, x, y, size, col, font) => labels.push({ v, x, y, size, col, font });
    function demoSneak(a) {
      crop(120, 118); const gy = 46, press = a < 1400 || (a >= 2600 && a < 3750);
      const look = a < 1200 ? 0 : a < 1500 ? 1 : a < 2400 ? 2 : a < 3400 ? 0 : a < 3600 ? 1 : a < 4600 ? 2 : 0;
      sprite(S.cup, 62, gy - 17, { scale: 2 }); rect(60, gy - 2, 26, 4, '#b07d16');
      rect(58, 23, 26, 3, '#b07d16'); rect(60, 26, 22, 4, '#8a5a34'); shade(71, 27, 26);
      sprite(look === 0 ? BACK : ROBOT, 62, 3, { swap: look === 2 ? { g: '#ff3b4e', m: '#ff3b4e' } : undefined });
      if (look === 1) { rect(55, 6, 2, 6, '#fff'); rect(55, 14, 2, 2, '#fff'); }
      const walk1 = clamp(a / 1400), walk2 = clamp((a - 2600) / 1100), fly = clamp((a - 3700) / 900); let x = a < 2600 ? 28 + walk1 * 16 : 44 + walk2 * 12, lift = 0, rot = 0;
      if (a >= 3700) { x += fly * 14; lift = Math.sin(fly * Math.PI) * 28; rot = -fly * 10; }
      const walking = press && a < 3700;
      if (!(a > 4550)) body(player(0), x, gy, { step: a / 70, stride: walking ? 3 : 0, lift: lift + (walking ? Math.abs(Math.sin(a / 70)) : 0), rot: rot || (walking ? .1 : 0) });
      if (a >= 1500 && a < 2400) badge('ok', 44, gy - 30, 6);
      if (a >= 3750 && a < 4550) badge('no', x, gy - 36 - lift / 2, 6);
      rect(3, 36, 22, 7, '#1b1030'); rect(4, 37, 20, 5, '#7a5410'); const cap = press ? 35 : 32;
      rect(6, cap + 1, 16, 5, '#1e7a47'); rect(6, cap, 16, 4, press ? '#5ff0a0' : '#2fbf6a'); rect(7, cap, 14, 1, '#bfffd8');
      hand(14, press ? 40 : 44, press, a);
    }
    function demoTower(a) {
      crop(150, 128); const gy = 52, mid = 40, step = 12, drop = (a0, hx) => { const f = clamp((a - a0) / 360); return { f, y: 20 + (gy - 4 - (3 + (a0 > 2000 ? 1 : 0)) * step - 20 + 8) * f * f, x: hx }; };
      const n = 3 + (a >= 1680 ? 1 : 0) + (a >= 3580 ? 1 : 0), press = (a >= 1320 && a < 1520) || (a >= 3220 && a < 3420);
      shade(mid, gy + 1, 26);
      for (let i = 0; i < n; i++) { rect(mid - 8, gy - i * step - 5, 16, 1, '#1b1030'); avatar(player(i + 1), mid - 8, gy - i * step - 20); }
      rect(0, 5, DW, 3, '#ffd35a'); for (let x = 0; x < DW; x += 8) rect(x, 5, 4, 3, '#1b1030');
      let hx = null, fall = null;
      if (a < 1320) hx = mid + Math.sin(a / 420) * 20; else if (a < 1680) fall = a - 1320; else if (a >= 1900 && a < 3220) hx = mid + Math.sin((a - 1900) / 420) * 20; else if (a >= 3220 && a < 3580) fall = a - 3220;
      if (hx !== null) { rect(hx, 8, 1, 8, '#1b1030'); avatar(player(n + 1), hx - 8, 16); }
      if (fall !== null) { const f = clamp(fall / 360), top = gy - (a < 2000 ? 3 : 4) * step - 20; avatar(player(n + 1), mid - 8, 16 + (top - 16) * f * f); }
      for (const l of [1680, 3580]) if (a >= l && a < l + 420) { const q = (a - l) / 420; for (let i = 0; i < 8; i++) { const ang = i / 8 * 6.283; rect(mid + Math.cos(ang) * (6 + q * 18), gy - (l > 2000 ? 4 : 3) * step + 8 + Math.sin(ang) * q * 5 - q * 4, 2, 2, i % 2 ? '#ffd35a' : '#fff'); } }
      if (a >= 1700 && a < 2300) badge('ok', mid + 22, gy - 3.5 * step, 6);
      hand(76, press ? 50 : 46, press, a);
    }
    function demoTomato(a) {
      rect(0, 0, DW, DH, '#2d6b66'); for (let y = 8; y < DH; y += 8) rect(0, y, DW, 1, '#245752');
      const xs = [4, 32, 60], kinds = ['pixel', 'gold', 'katze'], T = [[600, 840, 0], [2200, 2440, 1]];
      kinds.forEach((kind, h) => {
        const x = xs[h], y = 10, cx = x + 12, hitAt = kind === 'pixel' ? 840 : kind === 'gold' ? 2440 : -1, age = hitAt > 0 ? a - hitAt : -1;
        rect(x, y, 24, 26, '#1d1145'); G.save(); G.beginPath(); G.rect(x, y, 24, 26); G.clip();
        const sink = age > 450 && age < 900 ? clamp((age - 450) / 300) : age >= 900 && age < 1300 ? 1 - clamp((age - 900) / 250) : 0, base = y + 26 - ease(1 - sink) * 23, wob = age >= 0 && age < 450 ? Math.round(Math.sin(age / 45) * 2) : 0;
        if (kind === 'pixel') { sprite(ROBOT, cx - 10 + wob, base + 3, { swap: age >= 0 && age < 1300 ? { g: '#ff5d7a' } : undefined }); if (age >= 0 && age < 1300) sprite(S.splat, cx - 5 + wob, base + 8); }
        else if (kind === 'gold') goldBot(cx - 10 + wob, base + 4, 1, a);
        else { sprite(S.cat, cx - 12, base + 2, { scale: 2 }); badge('no', cx, base + 14, 6); }
        const pulse = Math.floor(a / 240) % 2, col = GLOW[kind]; G.globalAlpha = pulse ? 1 : .55; rect(x, y, 24, 2, col); rect(x, y + 24, 24, 2, col); rect(x, y, 2, 26, col); rect(x + 22, y, 2, 26, col); G.globalAlpha = 1; G.restore();
        holeFrame(x, y, 24, 26);
        badge(kind === 'katze' ? 'no' : 'ok', x + 5, 41, 4); label(VALUE[kind][0], x + 16, 45, 7, VALUE[kind][1], 'PressStart');
      });
      for (const [a0, a1, h] of T) if (a >= a0 && a < a1) { const q = (a - a0) / (a1 - a0), sz = q < .5 ? 2 : 1; tomatoAt(Math.round(xs[h] + 12 - 4 * sz), Math.round(50 + (24 - 50) * q - Math.sin(q * Math.PI) * 10 - 3 * sz), sz); }
      for (const [a1, h, txt, col] of [[840, 0, '+1', '#5fe08f'], [2440, 1, '+3', '#ffd35a']]) if (a >= a1 && a < a1 + 900) label(txt, xs[h] + 12, 22 - (a - a1) / 900 * 12, 8, col, 'PressStart');
      if (a >= 3200 && a < 4200) label('−2', 72, 10, 8, '#ff5d7a', 'PressStart');
      let hx = 16, press = false;
      if (a >= 1700 && a < 2900) { hx = 16 + (44 - 16) * ease(clamp((a - 1700) / 400)); press = a >= 2200 && a < 2400; }
      else if (a >= 2900) hx = 44 + (72 - 44) * ease(clamp((a - 2900) / 400)) + (a > 3300 ? Math.round(Math.sin(a / 90) * 2) : 0);
      else press = a >= 600 && a < 800;
      hand(Math.round(hx), 49, press, a);
    }
    function demoMuseum(a) {
      crop(36, 104);
      const items = [[18, 'krone'], [40, 'uhr'], [62, 'apfel']], gy = 50;
      for (const [x, thing] of items) { rect(x - 8, gy, 16, 3, '#b8a888'); rect(x - 6, gy + 3, 12, 7, '#8c7c60'); const rows = S[thing]; sprite(rows, x - rows[0].length / 2, gy - rows.length); }
      const f = ease(clamp(a / 2200)), tx = a < 2200 ? 10 + (62 - 10) * f : 62, ty = 40, R = 17, tap = a >= 2500 && a < 2700, found = a >= 2600 && a < 3900;
      for (let y = 0; y < DH; y++) { const dy = y - ty, half = Math.abs(dy) <= R ? Math.floor(Math.sqrt(R * R - dy * dy)) : -1; G.fillStyle = 'rgba(8,4,22,.88)'; if (half < 0) G.fillRect(0, y, DW, 1); else { G.fillRect(0, y, Math.max(0, tx - half), 1); G.fillRect(tx + half, y, DW, 1); } }
      if (found) burst2(62, 36, a - 2600);
      plate(4, 3, 80, 11, '#120024', .9, '#ffd35a'); label('Fiel Newton auf den Kopf', 44, 11.5, 8, '#ffffff');
      if (found) badge('ok', 62, 22, 6);
      hand(Math.round(tx), ty + 8, tap, a);
      if (found) label('Gefunden!', 44, 58, 9, '#ffd35a');
    }
    function burst2(x, y, age) { for (let i = 0; i < 12; i++) { const ang = i / 12 * 6.283, r = 4 + age / 40; rect(x + Math.cos(ang) * r, y + Math.sin(ang) * r * .8, 2, 2, i % 2 ? '#ffd35a' : '#fff'); } }
    function demoBomb(a) {
      crop(100, 130); const gy = 52, xs = [12, 34, 56, 78], at = i => xs[i];
      const stage = a < 1050 ? [0] : a < 1400 ? [0, 1] : a < 2350 ? [1] : a < 2700 ? [1, 2] : [2], boom = a >= 3700, q = clamp((a - 3700) / 900);
      xs.forEach((x, i) => { if (boom && i === 2) body(player(i), x, gy, { lift: Math.sin(Math.min(1, q * 1.4) * Math.PI) * 36, rot: q * 10 }); else body(player(i), x, gy, { lift: !boom && stage.at(-1) === i ? Math.abs(Math.sin(a / 90)) * 3 : 0 }); });
      if (!boom) {
        let bx = xs[stage.at(-1)], by = gy - 28;
        if (stage.length === 2) { const f = clamp((a - (a < 2000 ? 1050 : 2350)) / 350), from = xs[stage[0]], to = xs[stage[1]]; bx = from + (to - from) * f; by = gy - 28 - Math.sin(f * Math.PI) * 18; }
        const fast = a > 2700 ? 90 : 300; sprite(S.bomb, Math.round(bx) - 6, Math.round(by) - 6, { swap: Math.floor(a / fast) % 2 ? { k: '#6b1830' } : undefined });
        for (let i = 0; i < 3; i++) rect(bx + 2 + noise(i, Math.floor(a / 70)) * 5, by - 9 - noise(i, 9 + Math.floor(a / 70)) * 4, 1, 1, i % 2 ? '#fff' : '#ffd35a');
      } else if (q < 1) {
        for (let i = 0; i < 30; i++) { const ang = noise(i) * 6.283, r = Math.sqrt(q) * (10 + noise(i, 2) * 26), sz = Math.ceil((1 - q) * 4 * noise(i, 5)) + 1; rect(xs[2] + Math.cos(ang) * r, gy - 12 + Math.sin(ang) * r * .8, sz, sz, ['#ffffff', '#ffd35a', '#ff9a3c', '#d9541e', '#5a4a5a'][Math.min(4, Math.floor(q * 4 + noise(i, 7) * 1.6))]); }
        if (q < .15) { G.globalAlpha = .6 * (1 - q / .15); rect(0, 0, DW, DH, '#ffffff'); G.globalAlpha = 1; }
        label('BUMM!', 44, 18, 9, '#ffd35a', 'PressStart');
      }
      const target = a < 1000 ? 0 : a < 2300 ? 1 : 2, hx = a < 700 ? xs[0] + (xs[1] - xs[0]) * ease(clamp(a / 700)) : a < 2000 ? xs[1] : xs[1] + (xs[2] - xs[1]) * ease(clamp((a - 2000) / 300));
      if (a < 3500) hand(Math.round(hx), 46, (a >= 1000 && a < 1200) || (a >= 2300 && a < 2500), a);
    }
    const demoOf = { schaut: demoSneak, turm: demoTower, tomaten: demoTomato, museum: demoMuseum, bombe: demoBomb };
    // Velvet curtain with folds and warm light from the middle, wooden stage floor at the bottom.
    function velvet() {
      G = low; const reds = ['#3a0c1c', '#561327', '#7a1a34', '#9a2444', '#b8365a'];
      for (let x = 0; x < W; x++) { const v = Math.sin(x * .42) * .5 + Math.sin(x * .11 + 1) * .35 + .5, lit = 1 - Math.abs(x - W / 2) / (W / 2) * .55; rect(x, 14, 1, H - 14, reds[clamp(Math.floor(v * lit * 4.2 + .3), 0, 4)]); }
      for (let y = 14; y < H; y += 2) rect(0, y, W, 1, 'rgba(255,190,110,' + (.07 * (1 - Math.abs(y - H * .45) / H)).toFixed(3) + ')');
      rect(0, H - 22, W, 22, '#3a2418'); for (let y = H - 22; y < H; y += 5) rect(0, y, W, 1, '#2a1810'); rect(0, H - 22, W, 1, '#7a5410');
    }
    function chrome() {
      cr(0, 0, W, 14, '#4a1428'); cr(0, 2, W, 9, '#8a1c36');
      for (let x = 0; x < W; x += 5) cr(x, 2, 1, 9, x % 10 ? '#a3243f' : '#6b1830');
      cr(0, 0, W, 1, '#b07d16'); cr(0, 1, W, 1, '#ffd35a'); cr(0, 11, W, 1, '#ffd35a'); cr(0, 12, W, 1, '#b07d16'); cr(0, 13, W, 1, '#2a1030');
      for (let d = 36; d < W / 2 - 3; d += 18) { cr(W / 2 - d, 5, 2, 2, '#fff3c0'); cr(W / 2 + d - 2, 5, 2, 2, '#fff3c0'); }
    }
    function clock(f, secs, urgent, own) {
      const cx = 9, cy = 7, ang = (1 - f) * 6.283; ctx.save();
      for (const [r, c] of [[6, '#7a5410'], [5, '#ffd35a'], [4, '#fff3c0']]) disc(cx, cy, r, c, cr);
      for (let i = 0; i <= 3; i++) cr(cx + Math.sin(ang) * i, cy - Math.cos(ang) * i, 1, 1, urgent ? '#d9102c' : '#1b1030');
      ctx.restore();
      text(secs + 's', 17, 10, 9, urgent ? '#ffb0b8' : '#fff3c0');
      const x = 29, w = W - x - (own ? 31 : 5);
      if (w > 8) { cr(x - 1, 4, w + 2, 6, '#1b1030'); cr(x, 5, w, 4, '#3a1238'); cr(x, 5, w * f, 4, urgent ? '#ff5d7a' : '#ffd35a'); cr(x, 5, w * f, 1, urgent ? '#ffc0c8' : '#fff3c0'); }
    }
    function plaque(value) { cr(W - 29, 2, 27, 9, '#ffd35a'); cr(W - 28, 3, 25, 7, '#1b1030'); text(String(value), W - 15.5, 10, 8, '#5fe08f', { align: 'center' }); }
    function legend(x, y, w, size, row) {
      const out = mini.lines || [], icons = ICONS[id] || [];
      out.forEach((value, i) => {
        const ic = icons[i], rows = lines(value, size, w - (ic ? 12 : 0));
        if (ic) badge(ic, x + 5, y + row / 2 - 2, 5, cr);
        rows.forEach((l, j) => text(l, x + (ic ? 12 : 0), y + size - 2 + j * row, size, ic === 'no' ? '#ff9aa8' : ic === 'ok' ? '#9ff0b8' : '#ffffff'));
        y += rows.length * row + 3;
      });
      return y;
    }
    function drawExplain(dt) {
      anim += calm ? 0 : dt;
      const a = calm ? STILL[id] : anim % LOOP[id], wideLayout = W >= 240, k = wideLayout ? 2 : 1, sw = DW * k, sh = DH * k, ln = mini.lines || [];
      parts.length = 0; velvet();
      const sx = wideLayout ? 16 : Math.round((W - sw) / 2), sy = wideLayout ? Math.max(20, Math.round((H + 14 - sh) / 2)) : 31;
      rect(sx - 3, sy - 3, sw + 6, sh + 6, '#1b1030'); rect(sx - 2, sy - 2, sw + 4, sh + 4, '#ffd35a'); rect(sx - 1, sy - 1, sw + 2, sh + 2, '#7a5410');
      G.save(); G.translate(sx, sy); G.scale(k, k); G.beginPath(); G.rect(0, 0, DW, DH); G.clip(); G.imageSmoothingEnabled = false; demoOf[id](a); G.restore();
      // players that are ready (on the phone: only mine decides, the others wait)
      const readyList = mini.players.filter(p => p.ready || (p.name === me && local.ready));
      present(true);
      chrome(); text('MINISPIEL', W / 2, 9, 6, '#ffd35a', { align: 'center', font: 'PressStart', back: '#4a1428' });
      const left = Math.max(0, -time() - VIEW), f = clamp(left / 16700); cr(0, 14, W, 2, '#1b1030'); cr(0, 14, W * f, 1, '#ffd35a');
      for (const l of labels) { if (l.font) tag(l.v, sx + l.x * k, sy + l.y * k, l.size * k, l.col); else text(l.v, sx + l.x * k, sy + l.y * k, l.size * k, l.col, { align: 'center' }); }
      labels.length = 0;
      if (wideLayout) {
        const x = sx + sw + 18, w = W - x - 10, tsize = Math.min(9, w / (s.question.text.length * 1.02));
        text(s.question.text, x, 28, tsize, '#ffd35a', { font: 'PressStart' });
        const y = legend(x, 40, w, 13, 13), n = mini.players.length, size = n > 8 ? 18 : 30, gap = size + 6, cols = Math.max(1, Math.floor(w / gap)), top = y + 24, now = performance.now();
        text('Tippt auf BEREIT!', x, y + 10, 12, '#ffd35a');
        for (let r = 0; r * cols < n; r++) { const k = Math.min(cols, n - r * cols), by = top + r * (size + 20); cr(x - 2, by + size, k * gap, 4, '#8a5a34'); cr(x - 2, by + size, k * gap, 1, '#d19a64'); cr(x + 2, by + size + 4, 3, 5, '#5a3a22'); cr(x + k * gap - 7, by + size + 4, 3, 5, '#5a3a22'); }
        mini.players.forEach((p, i) => {
          const cx = x + (i % cols) * gap + 1, by = top + Math.floor(i / cols) * (size + 20), ok = p.ready || (p.name === me && local.ready);
          if (ok && !local.rt) local.rt = {}; if (ok && !local.rt[p.name]) local.rt[p.name] = now;
          const hop = ok && !calm ? Math.max(0, Math.sin(clamp((now - local.rt[p.name]) / 450) * Math.PI)) * 6 : 0, img = ok ? rimmed(p) : dimmed(p);
          ctx.imageSmoothingEnabled = false; if (img) ctx.drawImage(img, cx, Math.round(by - hop), size, size); else cr(cx + 2, by + 2, size - 4, size - 2, tint(p.name));
          if (ok) badge('ok', cx + size - 3, by - hop + 3, 5, cr);
          text(fit(p.name, 7, gap), cx + size / 2, by + size + 13, 7, ok ? tint(p.name) : '#a08ab8', { align: 'center' });
        });
        return;
      }
      // phone: text under the picture, big button below
      text(s.question.text, W / 2, 27, Math.min(8, (W - 8) / (s.question.text.length * 1.02)), '#ffd35a', { align: 'center', font: 'PressStart' });
      legend(4, sy + sh + 10, W - 8, 9, 9);
      const btn = { x: 4, y: H - 44, w: W - 8, h: 38 }; local.btn = btn;
      if (plays && !local.ready) {
        const pulse = calm ? 0 : Math.floor(performance.now() / 450) % 2;
        cr(btn.x - 1, btn.y - 1, btn.w + 2, btn.h + 2, '#1b1030'); cr(btn.x, btn.y, btn.w, btn.h, '#ffd35a'); cr(btn.x + 2, btn.y + 2, btn.w - 4, btn.h - 4, pulse ? '#38d27e' : '#2fbf6a'); cr(btn.x + 2, btn.y + 2, btn.w - 4, 3, '#8ff5b4'); cr(btn.x + 2, btn.y + btn.h - 7, btn.w - 4, 5, '#1e7a47');
        text('BEREIT!', W / 2, btn.y + btn.h / 2 + 4, Math.min(11, (W - 14) / 7.4), '#ffffff', { align: 'center', font: 'PressStart', back: '#1e6b43' });
      } else {
        text(plays ? 'Warte auf die anderen' : 'Gleich geht es los', W / 2, H - 34, 9, '#ffd35a', { align: 'center' });
        const size = readyList.length > 5 ? 12 : 16, gap = size + 3, per = Math.max(1, Math.floor((W - 6) / gap)), rows = Math.ceil(readyList.length / per);
        readyList.forEach((p, i) => { const cols = Math.min(per, readyList.length - Math.floor(i / per) * per), cx = (W - cols * gap + 3) / 2 + (i % per) * gap, cy = H - 30 + Math.floor(i / per) * (size + 1) - (rows > 1 ? 6 : 0); const img = rimmed(p); ctx.imageSmoothingEnabled = false; if (img) ctx.drawImage(img, cx, cy, size, size); badge('ok', cx + size - 1, cy + size - 1, 3, cr); });
      }
    }

    function pill(value) { const w = Math.ceil(wide(value, 9)) + 10; plate(Math.round(W / 2 - w / 2), 17, w, 11, '#120024', .82, '#b07d16'); text(value, W / 2, 25, 9, '#ffd35a', { align: 'center' }); }
    function frameText(t) {
      if (t >= 0) {
        const leftMs = Math.max(0, mini.ms - t), f = leftMs / mini.ms, urgent = leftMs < 5000, own = plays && (id === 'turm' || id === 'tomaten');
        chrome(); clock(f, Math.ceil(leftMs / 1000), urgent, own); if (own) plaque(mine.v);
        const second = Math.ceil(leftMs / 1000); if (urgent && second > 0 && second !== local.second) { local.second = second; sfx('tick'); }
        if (t < 700) text('LOS!', W / 2, H * .5, Math.min(30, W / 4.5), '#ffffff', { align: 'center', font: 'PressStart' });
        else if (!plays && leftMs > 0) pill(mini.doing || '');
        if (leftMs <= 0) text('AUS!', W / 2, H * .5, Math.min(30, W / 4.5), '#ffffff', { align: 'center', font: 'PressStart' });
        return;
      }
      // Countdown 3 - 2 - 1 over the real game picture.
      const left = -t, count = Math.min(3, Math.ceil(left / 1000)), pop = 1 - (left % 1000 || 1000) / 1000, size = Math.min(64, W / 3) * (1.3 - .3 * ease(pop));
      ctx.globalAlpha = .5; cr(0, 14, W, H, '#120024'); ctx.globalAlpha = 1; chrome(); text('MINISPIEL', W / 2, 9, 6, '#ffd35a', { align: 'center', font: 'PressStart', back: '#4a1428' });
      text(s.question.text, W / 2, H * .5 - size * .85, Math.min(10, (W - 8) / (s.question.text.length * 1.02)), '#ffd35a', { align: 'center', font: 'PressStart' });
      text(String(count), W / 2, H * .5 + size * .35, size, '#ffffff', { align: 'center', font: 'PressStart' });
      if (count !== local.count) { local.count = count; sfx('tick'); }
      if (local.count && !local.went && t > -60) { local.went = true; sfx('go'); }
    }

    // Report progress: at once for big moments, else about twice a second.
    function report(urgent) {
      if (!plays || id === 'bombe') return;
      const t = time(), now = performance.now();
      if (t < 0 || (!urgent && now - reported < 450)) return;
      const body = { v: Math.round(mine.v * 10) / 10, n: mine.n, x: mine.x, y: mine.y, done: mine.done }, text = JSON.stringify(body);
      if (!urgent && text === lastBody) return;
      reported = now; lastBody = text; options.send(body);
    }

    const draw = { schaut: drawSneak, turm: drawTower, tomaten: drawTomato, museum: drawMuseum, bombe: drawBomb }[id];
    function frame(now) {
      if (stopped) return;
      requestAnimationFrame(frame);
      if (performance.now() < stopUntil) return; // hit pause: the last picture stays for a moment
      const dt = Math.min(60, now - (last || now)); last = now;
      if (!measure()) return;
      const t = time(), began = performance.now();
      shades.length = 0; stepParts(dt);
      if (t < -VIEW) {
        // Explanation: nothing of it reaches the game. Say READY once; say it again if the server did not hear.
        wasExplain = true;
        if (plays && local.ready && !mini.players.find(p => p.name === me)?.ready && performance.now() - local.readySent > 1500) { local.readySent = performance.now(); options.send({ ready: true }); }
        try { drawExplain(dt); } catch (e) { fails++; lastFail = e; if (fails < 4) console.error('minispiel:', e); G = low; ctx.setTransform(unit, 0, 0, unit, 0, 0); ctx.globalAlpha = 1; }
        pointer.hit = pointer.tap = false; pointer.down = false;
        cost += (performance.now() - began - cost) * .1;
        return;
      }
      if (wasExplain) { wasExplain = false; pointer.down = pointer.hit = pointer.tap = false; parts.length = 0; }
      // After the end the picture stands still until the result arrives.
      try { draw(Math.min(t, mini.ms), dt); frameText(t); } catch (e) { fails++; lastFail = e; if (fails < 4) console.error('minispiel:', e); G = low; ctx.setTransform(unit, 0, 0, unit, 0, 0); ctx.globalAlpha = 1; try { ctx.restore(); } catch { /* nothing to restore */ } }
      cost += (performance.now() - began - cost) * .1;
      pointer.hit = pointer.tap = false;
      if (t >= 0 && t < mini.ms + 900) report(false);
    }
    const point = e => { const r = canvas.getBoundingClientRect(); pointer.x = (e.clientX - r.left) / r.width * canvas.width / unit; pointer.y = (e.clientY - r.top) / r.height * canvas.height / unit; };
    const markReady = () => { if (local.ready) return; local.ready = true; sfx('lock'); buzz(30); };
    const down = e => {
      if (!plays) return; e.preventDefault?.();
      if (explaining()) { if (e.clientX === undefined) markReady(); else { point(e); const b = local.btn; if (b && pointer.x >= b.x && pointer.x <= b.x + b.w && pointer.y >= b.y - 4 && pointer.y <= b.y + b.h + 4) markReady(); } return; }
      if (e.clientX !== undefined) { point(e); try { box.setPointerCapture?.(e.pointerId); } catch { /* pointer already gone */ } } pointer.down = true; pointer.hit = true; pointer.since = performance.now(); pointer.x0 = pointer.x; pointer.y0 = pointer.y; };
    const move = e => { if (plays && pointer.down) point(e); };
    // A tap is short and stays in place; shining the torch over a thing takes nothing.
    const release = e => { if (pointer.down && e?.type === 'pointerup' && performance.now() - pointer.since < 350 && Math.hypot(pointer.x - pointer.x0, pointer.y - pointer.y0) < 6) pointer.tap = true; pointer.down = false; };
    const keydown = e => { if (plays && !e.repeat && (e.key === ' ' || e.key === 'Enter')) down(e); };
    box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(type, release);
    box.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('keydown', keydown); window.addEventListener('keyup', release); window.addEventListener('blur', release);
    requestAnimationFrame(frame);
    if (plays) box.focus?.({ preventScroll: true });
    return {
      key, cost: () => cost, failures: () => fails, lastFailure: () => lastFail,
      receive(next) { options = next; s = next.s; mini = s.question.mini; me = next.me; },
      end() { stopped = true; window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', release); window.removeEventListener('blur', release); document.body.classList.remove('mini-on'); box.classList.add('leaving'); setTimeout(() => box.remove(), 240); }
    };
  }

  window.PixelMini = Object.freeze({ update, stop, running: () => !!game, cost: () => game?.cost() || 0, failures: () => game?.failures() || 0, lastFailure: () => game?.lastFailure(), watching, sneak, drop, swing, popAt, SNEAK, things: Object.keys(NAMES), drawn: name => !!S[name] });
})();
