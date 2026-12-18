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
  const NAMES = { apfel: 'Apfel', krone: 'Krone', schluessel: 'Schlüssel', knochen: 'Knochen', helm: 'Helm', uhr: 'Uhr', globus: 'Globus', buch: 'Buch', pilz: 'Pilz', fisch: 'Fisch', schwert: 'Schwert', ei: 'Ei' };
  // Where things can stand in the museum (feet, in scene pixels).
  const SLOTS = [[44, 158], [72, 158], [100, 158], [158, 158], [190, 158], [218, 158], [270, 158], [304, 158], [336, 158], [60, 184], [196, 186], [318, 183]];
  const HOLES = { jahrmarkt: [[46, 65, 65, 54], [159, 65, 65, 54], [273, 65, 65, 54], [46, 138, 65, 54], [159, 138, 65, 54], [273, 138, 65, 54]], bude: [[53, 48, 40, 38], [99, 48, 40, 38], [53, 104, 40, 38], [99, 104, 40, 38], [53, 160, 40, 38], [99, 160, 40, 38]] };
  const SCENE = { schaut: 'buehne', turm: 'turm', tomaten: 'jahrmarkt', museum: 'museum', bombe: 'keller' };
  const FULL = 216, WIDE = 384;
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
    if (!pictures.has(url)) { const img = new Image(); img.src = url; pictures.set(url, img); }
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

  // ---------- One running game ----------
  let game = null;

  // options: {s (server state), me (name or null), send(body), now()}
  function update(options) {
    const { s } = options, m = s.question?.mini;
    if (!m || s.phase !== 'question') { stop(); return false; }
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
    const local = { blocks: Array.from({ length: id === 'turm' ? mine.v : 0 }, () => 0), falling: null, debris: [], say: '', sayAt: -9999, taken: new Set(), splats: [], wall: [], flying: [], dark: -9999, throwAt: 0, hideFrom: 0 };
    const name = () => id === 'tomaten' && canvas.width < canvas.height ? 'bude' : SCENE[id];
    const time = () => options.now() - s.startsAt;
    const tint = n => TINT[Math.max(0, mini.players.findIndex(p => p.name === n)) % TINT.length];
    const face = p => p?.avatar ? picture('/avatar/' + encodeURIComponent(p.avatar) + '.svg') : null;
    mini.players.forEach(face); picture('/arcade/mini-' + SCENE[id] + '.png'); if (id === 'tomaten') picture('/arcade/mini-bude.png');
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
    function avatar(p, x, y, size = 16) {
      const img = face(p); G.imageSmoothingEnabled = false;
      if (ready(img)) G.drawImage(img, Math.round(x), Math.round(y), size, size);
      else { rect(x + 2, y + 2, size - 4, size - 2, tint(p?.name)); rect(x + 5, y + 6, 2, 2, '#1b1030'); rect(x + 9, y + 6, 2, 2, '#1b1030'); }
    }
    // Standing or walking person; (x, y) is between the feet.
    function body(p, x, y, { step = 0, stride = 0, lift = 0, rot = 0, scale = 1 } = {}) {
      G.save(); G.translate(Math.round(x), Math.round(y - lift)); G.scale(scale, scale);
      if (rot) { G.translate(0, -10); G.rotate(rot); G.translate(0, 10); }
      for (const side of [0, 1]) { const a = step + side * Math.PI, dx = Math.round(Math.sin(a) * stride), up = stride ? Math.max(0, Math.round(Math.cos(a) * 2)) : 0; rect(-4 + side * 5 + dx * .5, -4, 2, 3 - up, tint(p.name)); rect(-4 + side * 5 + dx, -1 - up, 4, 1, '#ffffff'); }
      avatar(p, -8, -20);
      G.restore();
    }
    function text(value, x, y, size, colour, { align = 'left', font = 'VT323', back = '#120024' } = {}) {
      ctx.font = size + 'px ' + font + ',monospace'; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
      if (back) { ctx.fillStyle = back; ctx.fillText(value, x + .7, y + .7); }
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
      low.putImageData(frameData, 0, 0);
      G = low;
    }
    function backdrop() { low.imageSmoothingEnabled = false; if (bg) low.drawImage(bg.img, sceneLeft(), up(), W, H, 0, 0, W, H); else { G = low; rect(0, 0, W, H, '#1d1145'); } }
    const people = () => { act.clearRect(0, 0, W, H); G = act; };
    const present = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(lo, 0, 0, W * unit, H * unit); ctx.setTransform(unit, 0, 0, unit, 0, 0); };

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
        if (mine.n > caught) { sfx('slip'); buzz(180); say(['Erwischt!', 'Pixel sieht alles!', 'Das war laut!'][mine.n % 3], t); }
        if (mine.done && was < 100) { sfx('coin'); buzz([30, 40, 30, 40, 80]); say('POKAL!', t); report(true); }
      }
      const world = plays ? WIDE : W, goal = world - (plays ? 66 : 82), from = 26, at = v => from + (goal - from) * v / 100;
      if (plays) cam = clamp(at(mine.v) - W * .42, 0, WIDE - W); else cam = (WIDE - W) / 2;
      const off = plays ? sceneLeft() : 0, size = n <= 6 ? 2 : 1, ground = H - FULL + (size === 2 ? 166 : 160), deep = H - ground - (plays ? 24 : 10);
      // The phone shows only a part of the stage, so Pixel sits on a balcony there.
      const rx = plays ? W - 25 : world - 34 - off, ry = plays ? 70 : ground + 8, cupY = ground + 8, rs = plays ? 2 : 1;
      people();
      sprite(S.cup, goal + 4 - off, cupY - 24, { scale: 2 }); rect(goal + 2 - off, cupY - 6, 26, 5, '#b07d16'); rect(goal + 4 - off, cupY - 1, 22, 7, '#8a5a34');
      const facing = look === 0 || (look < 1 && look < .35);
      rect(rx - 14 * rs, ry, 28 * rs, 5, '#b07d16'); rect(rx - 12 * rs, ry + 5, 24 * rs, 7, '#8a5a34');
      sprite(facing ? BACK : ROBOT, rx - 10 * rs + (look > 0 && look < 1 && !calm ? Math.round(Math.sin(t / 30)) : 0), ry - 20 * rs, { scale: rs, swap: look === 2 ? { g: '#ff3b4e', m: '#ff3b4e' } : undefined });
      const bodies = list.map((p, i) => ({ p, i, y: ground + (n > 1 ? i / (n - 1) : .5) * deep })).sort((a, b) => a.y - b.y);
      for (const { p, y } of bodies) {
        const self = p.name === me, since = self ? t - mine.caught : t - (p.hit ?? -9999), walking = self ? pointer.down && !mine.done && t > mine.stun && t >= 0 : p.moving > .6;
        let x = at(p.v) - off, lift = 0, rot = 0;
        if (since < SNEAK.stun) { const f = since / SNEAK.stun; x += (1 - f) * 22 * (goal - from) / 100; lift = Math.sin(f * Math.PI) * 34; rot = -f * Math.PI * 4; }
        else if (p.v >= 100) lift = Math.abs(Math.sin(t / 130 + y)) * 5;
        body(p, x, y, { step: t / 70, stride: walking ? 3 : 0, lift: lift + (walking ? Math.abs(Math.sin(t / 70)) : 0), rot: rot || (walking ? .1 : 0), scale: plays && self ? 2 : size });
      }
      if (!bg?.dark) { backdrop(); G = low; low.drawImage(cast, 0, 0); } else {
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
      for (const { p, y } of bodies) { const x = at(p.v) - off; if (p.name !== me && (!plays || n <= 6) && x > -8 && x < W + 8) text(fit(p.name, 7, 44), x, y + 6, 7, tint(p.name), { align: 'center' }); }
      if (look > 0 && look < 1) bubble('Hm?', plays ? rx - 34 : rx - 4, plays ? ry - 20 : ry - 22, 9);
      if (look === 2) bubble(plays ? 'STOPP!' : 'ICH SEHE EUCH!', plays ? rx - 38 : Math.min(rx, W - 30), plays ? ry - 20 : ry - 22, plays ? 10 : 8);
      if (plays) {
        const y = ground + (n > 1 ? list.findIndex(p => p.name === me) / (n - 1) : .5) * deep, x = at(mine.v) - off;
        if (t - local.sayAt < 1300) bubble(local.say, x, y - 46, 10);
        else text('DU', x, y - 42, 8, '#ffffff', { align: 'center' });
        bar(16, mine.v / 100);
        hint(mine.done ? 'Geschafft! Jetzt die anderen auslachen.' : t >= 0 && t < mine.stun ? 'Autsch!' : look === 2 ? 'NICHT BEWEGEN!' : pointer.down ? 'Schleich, schleich …' : 'Halten zum Schleichen', look === 2 && !mine.done ? '#ff5d7a' : '#ffd35a');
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
            if (result === 'miss') { local.debris.push({ p: f.p, x: f.x, y: goalY, vx: f.x > (local.blocks.at(-1) || 0) ? .05 : -.05, vy: -.12, a: 0 }, { p: blockOf(height - 1, list), x: f.x * .6, y: goalY + STEP, vx: f.x > 0 ? -.05 : .05, vy: -.08, a: 0 }); sfx('slip'); buzz(160); say(['Aaaah!', 'Mein Rücken!', 'Wer hat DICH angestellt?'][mine.v % 3], t); }
            else { sfx(result === 'perfect' ? 'coin' : 'lock'); buzz(result === 'perfect' ? [20, 30, 20] : 20); if (result === 'perfect') say(['Perfekt!', 'Wie angeklebt!', 'Statiker?'][mine.v % 3], t); else if (mine.v % 4 === 0) say(['Du stehst auf meiner Nase!', 'Nicht wackeln!', 'Ich seh mein Haus!'][mine.v % 3], t); }
            report(true);
          }
        }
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
    function drawTomato(t, dt) {
      const sceneName = name(), holes = HOLES[sceneName]; cam = ((bg?.w || WIDE) - W) / 2; backdrop(); G = low;
      const left = sceneLeft(), top = up(), spot = h => { const [x, y, w, hh] = holes[h]; return [x - left, y - top, w, hh]; };
      const list = mini.players.map(p => smooth(p, dt));
      const visible = (mini.plan.pops || []).map((p, i) => ({ ...p, i })).filter(p => t >= p.at - 60 && t <= p.until + 160);
      // Stains stay on the wall until the end.
      for (const a of local.wall) sprite(S.splat, a.x - 5, a.y - 4, { scale: a.s, swap: { r: '#c8404f', R: '#8e2436' } });
      for (const p of visible) {
        const [x, y, w, h] = spot(p.hole), inOut = clamp((t - p.at) / 130) * clamp((p.until + 130 - t) / 130), hit = local.taken.has(p.i);
        G.save(); G.beginPath(); G.rect(x, y, w, h); G.clip();
        const big = w > 50 ? 3 : 2, cx = x + w / 2, base = y + h - ease(inOut) * (h - 3), sway = calm ? 0 : Math.round(Math.sin(t / 120 + p.i) * 2);
        if (p.kind === 'katze') sprite(S.cat, cx - 6 * big + sway, base + 4, { scale: big });
        else if (p.kind === 'gold') sprite(S.gold, cx - 5 * big + sway, base + 6, { scale: big });
        else sprite(ROBOT, cx - 20 + sway, base + 2, { scale: 2, swap: hit ? { g: '#ff5d7a' } : undefined });
        if (hit) sprite(S.splat, cx - 11 + sway, base + 10, { scale: 2 });
        G.restore();
      }
      holes.forEach((_, h) => { const [x, y, w, hh] = spot(h), cw = w > 50 ? 8 : 5; for (let i = 0; i < cw; i++) { const c = ['#c23a56', '#a3243f', '#8a1c36'][i % 3], len = hh - Math.round((i / cw) ** 2 * 8); rect(x + i, y, 1, len, c); rect(x + w - 1 - i, y, 1, len, c); } for (let i = 0; i < w; i++) rect(x + i, y, 1, 4 + (i % 8 < 4 ? 1 : 0), i % 8 < 4 ? '#c23a56' : '#a3243f'); });
      for (const a of local.splats) if (t - a.t < 2600) { low.globalAlpha = clamp((2600 - (t - a.t)) / 700); sprite(S.splat, a.x - 5, a.y - 4 + Math.max(0, t - a.t - 500) / 260); low.globalAlpha = 1; }
      local.splats = local.splats.filter(a => t - a.t < 2600);
      if (plays && pointer.hit && t >= 0 && t < mini.ms) {
        const hole = holes.findIndex((_, h) => { const [x, y, w, hh] = spot(h); return pointer.x >= x - 4 && pointer.x <= x + w + 4 && pointer.y >= y - 4 && pointer.y <= y + hh + 10; });
        local.flying.push({ t, x0: W / 2 + (noise(t) - .5) * 30, x: pointer.x, y: pointer.y, hole }); sfx('whoosh');
        const i = popAt(mini.plan.pops, t, hole);
        if (i >= 0 && !local.taken.has(i)) {
          local.taken.add(i); const kind = mini.plan.pops[i].kind; mine.v = Math.max(0, mine.v + worth[kind]);
          say(kind === 'katze' ? ['MIAU?!', 'Die arme Katze!', 'Das gibt Kratzer!'][i % 3] : kind === 'gold' ? 'GOLD! +3' : ['Platsch!', 'Autsch!', 'Frische Pasta!'][i % 3], t); local.sayX = pointer.x; local.sayY = pointer.y;
          sfx(kind === 'katze' ? 'slip' : 'coin'); buzz(kind === 'katze' ? 160 : 25); report(false);
        }
      }
      // On the big screen everybody's hits become flying tomatoes.
      if (!plays) for (const p of mini.players) { const was = local['v' + p.name] ?? p.v; if (p.v > was) { const target = visible.find(q => q.kind !== 'katze') || visible[0], h = target ? target.hole : Math.floor(noise(t) * 6), [x, y, w, hh] = spot(h); for (let k = 0; k < Math.min(3, p.v - was); k++) local.flying.push({ t: t + k * 90, x0: W / (mini.players.length + 1) * (mini.players.indexOf(p) + 1), x: x + w * (.25 + noise(t, k) * .5), y: y + hh * (.3 + noise(k, t) * .4), hole: h }); } local['v' + p.name] = p.v; }
      for (const a of local.flying) { const f = (t - a.t) / 190; if (f < 0) continue; if (f >= 1) { local.splats.push({ t, x: a.x, y: a.y }); a.gone = true; if (a.hole >= 0) { const [x, y, w, h] = spot(a.hole), side = noise(a.t, 1) < .5; local.wall.push({ x: side ? x - 6 - noise(a.t, 2) * 22 : x + w + 6 + noise(a.t, 2) * 22, y: y + noise(a.t, 3) * h, s: noise(a.t, 4) < .3 ? 2 : 1 }); } else local.wall.push({ x: a.x, y: a.y, s: 1 }); if (local.wall.length > 120) local.wall.shift(); continue; } const size = f < .5 ? 2 : 1; sprite(S.tomato, a.x0 + (a.x - a.x0) * f - 4 * size, H - 12 + (a.y - H + 12) * f - Math.sin(f * Math.PI) * 26, { scale: size }); }
      local.flying = local.flying.filter(a => !a.gone);
      if (!plays) list.forEach((p, i) => body(p, W / (list.length + 1) * (i + 1), H - 19, { lift: Math.abs(Math.sin(t / 140 + i)) * 2 }));
      present();
      if (plays) { if (t - local.sayAt < 700) bubble(local.say, local.sayX, local.sayY - 12, 10); }
      else list.forEach((p, i) => { const x = W / (list.length + 1) * (i + 1); if (!i) plate(0, H - 19, W, 19, '#120024', .85, null); text(fit(p.name, 7, W / (list.length + 1) - 3), x, H - 12, 7, tint(p.name), { align: 'center' }); text(String(Math.round(p.v)), x, H - 3, 10, '#ffffff', { align: 'center' }); });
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
          if (hit.thing === want.thing) { mine.v = found + 1; sfx('coin'); buzz([25, 30, 25]); say(NAMES[hit.thing] + '! Gefunden!', t); if (mine.v >= mini.plan.finds.length) { mine.done = true; } report(true); }
          else { local.dark = t + 1300; mine.n++; sfx('slip'); buzz(160); say(NAMES[hit.thing] + '? Falsch!', t); }
        }
      }
      const flicker = calm ? 1 : .94 + noise(Math.floor(t / 90)) * .12, lamps = [];
      if (plays) { if (t > local.dark) lamps.push({ x: pointer.x, y: pointer.y - 12, r: 44, h: 24, power: 1.55 * flicker, hard: 1.9, colour: [1, .9, .64] }); }
      else list.forEach((p, i) => { const c = tint(p.name), rgb = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255 * .7 + .45), start = p.x === 0 && p.y === 0; lamps.push({ x: start ? W / (list.length + 1) * (i + 1) : p.x / 1000 * WIDE - left, y: start ? H * .6 : p.y / 1000 * FULL - top, r: 40, h: 24, power: 1.3 * flicker, hard: 1.8, colour: rgb }); });
      if (bg?.dark) light(lamps, t < 0 ? .4 : .1, [.7, .78, 1.2], t < 0 ? .4 : .13); else { backdrop(); low.drawImage(cast, 0, 0); }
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
        if (bombSeen !== null) { if (boom) { const who = b.booms.at(-1).name; local.boom = { t, who }; sfx('drum'); sfx('slip'); if (who === me) buzz([200, 60, 200]); if (!calm && (who === me || !plays)) window.PixelShow?.flash?.('gold'); } else { local.flight = { t, from: b.from }; sfx('whoosh'); if (b.holder === me) buzz(90); } }
        local.booms = b.booms?.length || 0; bombSeen = stamp;
      }
      cam = (WIDE - W) / 2;
      const ground = H - FULL + 186, narrow = W < 150, size = !narrow && n <= 6 ? 2 : 1, head = 20 * size + 10, place = who => { const i = Math.max(0, list.findIndex(p => p.name === who)); if (!narrow) return [W / (n + 1) * (i + 1), ground - (i % 2) * 12]; const a = (i + .5) / n; return [12 + a * (W - 24), ground - 4 - Math.sin(a * Math.PI) * 18 - (i % 2) * 10]; };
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
      if (bg?.dark) light(lamps, .42, [.8, .95, 1.05]); else { backdrop(); low.drawImage(cast, 0, 0); }
      G = low;
      const grid = has && !waiting ? tiles() : [];
      if (grid.length && hold > 150) { bx = W / 2; by = 84; }
      if (!waiting) {
        G.save(); G.translate(Math.round(bx), Math.round(by)); if (f < 1) G.rotate(f * 9); sprite(S.bomb, -6 * size, -8 * size, { scale: size, swap: { k: Math.floor(t / Math.max(90, 420 - panic / 14)) % 2 ? '#6b1830' : '#2a2140' } }); G.restore();
        for (let i = 0; i < 6; i++) { const a = noise(i, Math.floor(t / 70)) * 6.28, r = 2 + noise(i, Math.floor(t / 70) + 9) * 6; rect(bx + 3 * size + Math.cos(a) * r, by - 9 * size + Math.sin(a) * r, 1, 1, i % 2 ? '#ffffff' : '#ffd35a'); }
      }
      if (boomed) { const [x, y] = place(boomed.who), q = (t - boomed.t) / 900; if (q < 1) for (let i = 0; i < 46; i++) { const a = noise(i) * 6.28, r = Math.sqrt(q) * (16 + noise(i, 2) * 44) * (size * .5 + .5), size = Math.ceil((1 - q) * 6 * noise(i, 5)) + 1; rect(x + Math.cos(a) * r, y - 14 + Math.sin(a) * r * .8, size, size, ['#ffffff', '#ffd35a', '#ff9a3c', '#d9541e', '#5a4a5a'][Math.min(4, Math.floor(q * 4 + noise(i, 7) * 1.6))]); } }
      if (grid.length && hold > 150) for (const c of grid) { rect(c.x, c.y, c.w, c.h, '#120024'); rect(c.x + 1, c.y + 1, c.w - 2, c.h - 2, tint(c.p.name)); rect(c.x + 3, c.y + 3, c.w - 6, c.h - 6, '#2a1f45'); const size = c.h >= 50 && c.w >= 40 ? 32 : 16; avatar(c.p, c.x + c.w / 2 - size / 2, c.y + (c.h - 9 - size) / 2, size); }
      present();
      for (const p of list) { const [x, y] = place(p.name), hits = (b.booms || []).filter(q => q.name === p.name).length; if (!grid.length || y < 80) text(fit(p.name, 7, Math.max(22, W / (n + 1) - 2)) + (hits ? ' ' + '✹'.repeat(hits) : ''), x, y + 8 + (narrow ? 0 : 0), 7, tint(p.name), { align: 'center' }); }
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
    function hint(value, colour = '#ffd35a') { const rows = lines(value, 10, W - 8), h = rows.length * 10 + 4; plate(2, H - h - 2, W - 4, h, '#120024', .84, null); rows.forEach((l, i) => text(l, W / 2, H - h + 7 + i * 10, 10, colour, { align: 'center' })); }
    function frameText(t) {
      if (t >= 0) {
        const leftMs = Math.max(0, mini.ms - t), f = leftMs / mini.ms, urgent = leftMs < 5000;
        plate(0, 0, W, 13, '#120024', .85, null); ctx.fillStyle = urgent ? '#ff5d7a' : '#ffd35a'; const own = plays && (id === 'turm' || id === 'tomaten'), room = own ? 20 : 0; ctx.fillRect(20, 5, (W - 24 - room) * f, 4); if (own) text(String(mine.v), W - 3, 11, 13, '#5fe08f', { align: 'right' }); text(Math.ceil(leftMs / 1000) + 's', 3, 10, 9, urgent ? '#ff5d7a' : '#ffffff');
        const second = Math.ceil(leftMs / 1000); if (urgent && second > 0 && second !== local.second) { local.second = second; sfx('tick'); }
        if (t < 700) text('LOS!', W / 2, H * .5, Math.min(30, W / 4.5), '#ffffff', { align: 'center', font: 'PressStart' });
        if (leftMs <= 0) text('AUS!', W / 2, H * .5, Math.min(30, W / 4.5), '#ffffff', { align: 'center', font: 'PressStart' });
        return;
      }
      const big = Math.min(14, (W - 16) / (s.question.text.length * 1.02)), w = Math.min(W - 8, 210), rows = lines(mini.rule, 10, w - 14), h = rows.length * 11 + big + 32, x = (W - w) / 2, y = Math.max(4, (H - h) / 2);
      plate(x, y, w, h, '#120024', .93, '#ffd35a');
      text(mini.icon + ' Minispiel', W / 2, y + 13, 9, '#a2efff', { align: 'center' });
      text(s.question.text, W / 2, y + 17 + big, big, '#ffd35a', { align: 'center', font: 'PressStart' });
      rows.forEach((l, i) => text(l, W / 2, y + big + 31 + i * 11, 10, '#ffffff', { align: 'center' }));
      const count = Math.ceil(-t / 1000);
      if (count <= 3) { text(String(count), W / 2, Math.min(H - 6, y + h + 26), 24, '#ffffff', { align: 'center', font: 'PressStart' }); if (count !== local.count) { local.count = count; sfx('tick'); } }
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
      const dt = Math.min(60, now - (last || now)); last = now;
      if (!measure()) return;
      const t = time();
      // After the end the picture stands still until the result arrives.
      const began = performance.now();
      draw(Math.min(t, mini.ms), dt); frameText(t);
      cost += (performance.now() - began - cost) * .1;
      pointer.hit = pointer.tap = false;
      if (t >= 0 && t < mini.ms + 900) report(false);
    }
    const point = e => { const r = canvas.getBoundingClientRect(); pointer.x = (e.clientX - r.left) / r.width * canvas.width / unit; pointer.y = (e.clientY - r.top) / r.height * canvas.height / unit; };
    const down = e => { if (!plays) return; e.preventDefault?.(); if (e.clientX !== undefined) { point(e); box.setPointerCapture?.(e.pointerId); } pointer.down = true; pointer.hit = true; pointer.since = performance.now(); pointer.x0 = pointer.x; pointer.y0 = pointer.y; };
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
      key, cost: () => cost,
      receive(next) { options = next; s = next.s; mini = s.question.mini; me = next.me; },
      end() { stopped = true; window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', release); window.removeEventListener('blur', release); document.body.classList.remove('mini-on'); box.classList.add('leaving'); setTimeout(() => box.remove(), 240); }
    };
  }

  window.PixelMini = Object.freeze({ update, stop, running: () => !!game, cost: () => game?.cost() || 0, watching, sneak, drop, swing, popAt, SNEAK, things: Object.keys(NAMES), drawn: name => !!S[name] });
})();
