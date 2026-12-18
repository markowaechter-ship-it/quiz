(() => {
  'use strict';

  // Pixel-Quiz sprite engine: tiny pixel-art scenes drawn in code on <canvas>.
  // Every sprite is a list of strings; each character is one pixel and picks a
  // colour from PAL ('.' is transparent). Scenes draw one frame for a time t.

  const PAL = {
    k: '#1b1030', w: '#ffffff', y: '#ffd35a', Y: '#b07d16', r: '#ff5d7a', R: '#a3243f',
    b: '#4fb8ff', B: '#1c4f8e', g: '#5fe08f', G: '#1e6b43', s: '#f2c09b', h: '#5a3a22',
    p: '#3a3f8f', o: '#2a1f45', e: '#1b1030', c: '#50e7ff', m: '#ff8fc0', M: '#c94f86',
    v: '#a98bff', n: '#d7d3e6', N: '#5d5d78', f: '#ff9a3c', F: '#8a4a1c', q: '#ffd35a'
  };
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const hash = (a, b = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };

  function draw(ctx, rows, x, y, { swap = {}, flipX = false, flipY = false, rot = 0 } = {}) {
    const h = rows.length, w = rows[0].length;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const ch = rows[j][i];
      if (ch === '.') continue;
      const colour = swap[ch] || PAL[ch];
      if (!colour) continue;
      const u = flipX ? w - 1 - i : i, v = flipY ? h - 1 - j : j;
      let X = u, Y = v;
      if (rot === 1) { X = h - 1 - v; Y = u; } else if (rot === 2) { X = w - 1 - u; Y = h - 1 - v; } else if (rot === 3) { X = v; Y = w - 1 - u; }
      ctx.fillStyle = colour;
      ctx.fillRect(Math.round(x) + X, Math.round(y) + Y, 1, 1);
    }
  }
  const dot = (ctx, x, y, colour, w = 1, h = 1) => { ctx.fillStyle = PAL[colour] || colour; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  function line(ctx, x0, y0, x1, y1, colour) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) { dot(ctx, x0, y0, colour); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  }

  // ---------- Sprites ----------
  const S = {
    head: ['..hhhh..', '.hhhhhh.', '.hssssh.', '.sesses.', '.ssssss.', '..ssss..'],
    body: ['.bbbbbb.', 'sbbbbbbs'],
    armsUp: ['s.bbbb.s', '.bbbbbb.'],
    legsA: ['..pppp..', '..p..p..', '.oo..oo.'],
    legsB: ['..pppp..', '.pp..pp.', 'oo....oo'],
    legsJ: ['..pppp..', '.p....p.', 'o......o'],
    banana: ['.......Y', '......yy', 'y....yy.', 'yy..yyy.', '.yyyyy..'],
    star: ['.y.', 'yyy', '.y.'],
    bigStar: ['...w...', '...y...', '..yyy..', 'wyyyyyw', '..yyy..', '...y...', '...w...'],
    qmark: ['.www.', 'ww.ww', '...ww', '..ww.', '..w..', '.....', '..w..'],
    bang: ['ww', 'ww', 'ww', 'ww', '..', 'ww'],
    cloud: ['.....nnnn.......', '...nnnnnnnn.....', '..nnnnnnnnnnn...', '.nnnennnnennnnn.', 'nnnnnnnnnnnnnnnn', 'nnnnnneeennnnnnn', '.nnnnennnennnnn.', '..NNNNNNNNNNNN..'],
    bomb: ['.....kk.....', '....NNNN....', '..NNNNNNNN..', '.NNnnNNNNNN.', '.NnnNNNNNNN.', 'NNnNNNNNNNNN', 'NNNNNNNNNNNN', 'NNNNNNNNNNNN', 'NNNNNNNNNNNN', '.NNNNNNNNNN.', '..NNNNNNNN..', '....NNNN....'],
    brain: ['...mmmmmm.....', '.mmmMmmmMmm...', 'mmMmmmMmmmMmm.', 'mmmmMmmmmMmmmm', 'mMmmmmMmmmmmMm', 'mmmMmmmmMmmmmm', '.mmmmMmmmmmMm.', '..mmmmmmmmmm..', '......mm......', '......mm......'],
    bolt: ['.y', 'yy', 'y.', 'yy', '.y'],
    cheese: ['....yy', '..yyYy', 'yyYyyy', 'yyyyYy'],
    qwalkA: ['..qqq..', '.qq.qq.', '.....qq', '....qq.', '...qq..', '...qq..', '.......', '...qq..', '..o..o.'],
    qwalkB: ['..qqq..', '.qq.qq.', '.....qq', '....qq.', '...qq..', '...qq..', '.......', '...qq..', '.o...o.']
  };
  const dudeRows = (frame) => frame === 'jump' ? [...S.head, ...S.armsUp, ...S.legsJ] : [...S.head, ...S.body, ...(frame ? S.legsB : S.legsA)];
  const dude = (ctx, x, y, frame, shirt, extra = {}) => draw(ctx, dudeRows(frame), x, y, { swap: { b: PAL[shirt] || shirt }, ...extra });
  const ground = (ctx, w, y) => { for (let x = 0; x < w; x++) dot(ctx, x, y, x % 4 === 0 ? 'v' : 'N'); };

  // ---------- Scenes ----------
  const scenes = {
    // Someone slips on a banana peel and sees stars.
    banana: { w: 96, h: 30, dur: 3800, render(ctx, t) {
      ground(ctx, 96, 27);
      if (t < 1500) {
        dude(ctx, -8 + t * 0.045, 16, Math.floor(t / 110) % 2, 'b');
        draw(ctx, S.banana, 62, 22);
      } else if (t < 2400) {
        const k = (t - 1500) / 900;
        dude(ctx, 60 + k * 14, 16 - Math.sin(k * Math.PI) * 13, 'jump', 'b', { flipY: k > .25 });
        draw(ctx, S.banana, 62 + k * 34, 22 - Math.sin(k * Math.PI) * 12, { rot: Math.floor(k * 10) % 4 });
        if (k < .3) { draw(ctx, S.star, 66, 18); draw(ctx, S.star, 58, 20); }
      } else {
        dude(ctx, 72, 19, 0, 'b', { rot: 1 });
        for (let i = 0; i < 3; i++) {
          const a = t / 180 + i * 2.1;
          draw(ctx, S.star, 82 + Math.cos(a) * 6, 13 + Math.sin(a) * 2.5);
        }
      }
    } },

    // Two players high-five (pact kept) or bonk heads (pact failed).
    pact: { w: 80, h: 28, dur: 3200, render(ctx, t, o) {
      ground(ctx, 80, 26);
      const walk = Math.min(1, t / 1200), ax = -8 + walk * 37, bx = 80 - walk * 37;
      if (t < 1200) {
        dude(ctx, ax, 15, Math.floor(t / 120) % 2, 'b');
        dude(ctx, bx, 15, Math.floor(t / 120) % 2, 'r', { flipX: true });
      } else if (o.success) {
        const hop = Math.abs(Math.sin((t - 1200) / 160)) * 5;
        dude(ctx, ax, 15 - hop, 'jump', 'b');
        dude(ctx, bx, 15 - hop, 'jump', 'r', { flipX: true });
        if (t > 1300) {
          const r = Math.min(14, (t - 1300) / 40);
          draw(ctx, S.bigStar, 37, 2);
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; dot(ctx, 40 + Math.cos(a) * r, 5 + Math.sin(a) * r * .6, ['y', 'c', 'm', 'g'][i % 4]); }
        }
      } else {
        const fall = t > 1450;
        if (!fall) { dude(ctx, ax + 2, 15, 0, 'b'); dude(ctx, bx - 2, 15, 0, 'r', { flipX: true }); draw(ctx, S.star, 39, 12); }
        else {
          dude(ctx, ax - 6, 18, 0, 'b', { rot: 3 });
          dude(ctx, bx + 2, 18, 0, 'r', { rot: 1 });
          draw(ctx, S.qmark, 37, 4 + Math.round(Math.sin(t / 150)));
        }
      }
    } },

    // A sad rain cloud for a wrong answer.
    rain: { w: 24, h: 24, dur: 2600, render(ctx, t) {
      const bob = Math.round(Math.sin(t / 220));
      draw(ctx, S.cloud, 4, 1 + bob);
      for (let i = 0; i < 9; i++) {
        const y = 10 + ((t / 9 + i * 37) % 14);
        dot(ctx, 5 + i * 1.7, y, 'c', 1, 2);
      }
    } },

    // The timer as a burning fuse. The bomb shakes in the last five seconds.
    fuse: { w: 120, h: 14, live: true, render(ctx, t, o) {
      const left = o.left?.() ?? 0, total = Math.max(1, o.total?.() ?? 1), frac = Math.max(0, Math.min(1, left / total));
      const end = 13 + (118 - 13) * frac;
      if (left > 0) {
        const shake = left < 5000 && !reduced() ? (Math.floor(t / 50) % 2 ? 1 : -1) : 0;
        draw(ctx, S.bomb, shake, 1);
        for (let x = 12; x < end; x++) dot(ctx, x, 6 + Math.round(Math.sin(x / 5) * .6), x % 2 ? 'F' : 'f');
        for (let i = 0; i < 6; i++) dot(ctx, end + (hash(i, Math.floor(t / 60)) - .5) * 5, 6 + (hash(i + 9, Math.floor(t / 60)) - .5) * 6, ['y', 'w', 'f'][i % 3]);
      } else {
        const te = -left;
        if (te < 900) {
          const r = te / 60;
          for (let i = 0; i < 40; i++) { const a = hash(i) * 6.28, d = r * (.4 + hash(i, 2) * .6); dot(ctx, 6 + Math.cos(a) * d * 2.2, 7 + Math.sin(a) * d, ['w', 'y', 'f', 'r'][i % 4], 2, 2); }
        } else {
          for (let i = 0; i < 4; i++) dot(ctx, 3 + i * 3, 9 - ((te / 120 + i * 3) % 9), 'N', 3, 2);
        }
      }
    } },

    // Intro: a brain thinking very hard.
    brain: { w: 20, h: 16, loop: 1200, render(ctx, t) {
      const pulse = Math.floor(t / 300) % 2;
      draw(ctx, S.brain, 3, 3 - pulse);
      if (Math.floor(t / 150) % 2) { draw(ctx, S.bolt, 0, 1); draw(ctx, S.bolt, 18, 3); } else { draw(ctx, S.bolt, 1, 8); draw(ctx, S.bolt, 17, 0); }
    } },

    // Intro: a mouse trap snaps shut on the cheese.
    trap: { w: 28, h: 16, loop: 2200, render(ctx, t) {
      const snap = t > 1200, shake = t > 1200 && t < 1350 ? 1 : 0;
      for (let x = 2; x < 26; x++) { dot(ctx, x, 13 + shake, 'f'); dot(ctx, x, 14 + shake, 'F'); }
      draw(ctx, S.cheese, 13, snap ? 10 + shake : 9, snap ? { swap: { Y: PAL.f } } : {});
      if (!snap) { line(ctx, 4, 12, 4, 2, 'n'); line(ctx, 4, 2, 8, 2, 'n'); dot(ctx, 4, 12, 'N', 2, 1); }
      else { line(ctx, 4, 12 + shake, 23, 12 + shake, 'n'); draw(ctx, S.star, 10, 4); draw(ctx, S.star, 20, 6); draw(ctx, S.bang, 26, 2); }
    } },

    // Intro: a ruler with a marker that searches for the right spot.
    ruler: { w: 30, h: 14, loop: 2600, render(ctx, t) {
      for (let x = 2; x < 28; x++) { dot(ctx, x, 8, 'y'); dot(ctx, x, 9, 'y'); dot(ctx, x, 10, 'y'); dot(ctx, x, 11, 'Y'); if (x % 2 === 0) dot(ctx, x, 8, 'k', 1, x % 6 === 2 ? 2 : 1); }
      const k = Math.min(1, t / 1800), pos = 2 + 25 * (.65 + Math.sin(k * 9) * .35 * (1 - k));
      draw(ctx, ['rrr', '.r.'], pos - 1, 4);
      if (t > 1800) draw(ctx, S.star, pos - 1, 0);
    } },

    // Intro: the crowd bobs along, one of them has an idea.
    crowd: { w: 30, h: 16, loop: 900, render(ctx, t) {
      ['b', 'r', 'g'].forEach((shirt, i) => {
        const bob = Math.round(Math.abs(Math.sin(t / 140 + i * 1.3)) * 2);
        draw(ctx, [...S.head, ...S.body], 1 + i * 10, 7 - bob, { swap: { b: PAL[shirt] } });
      });
      if (Math.floor(t / 225) % 2) draw(ctx, S.bang, 14, 0);
    } },

    // Intro for the tiebreak: two players stare each other down, sparks fly.
    duel: { w: 40, h: 22, loop: 1600, render(ctx, t) {
      ground(ctx, 40, 20);
      const lean = Math.floor(t / 200) % 2;
      dude(ctx, 4 + lean, 9, 0, 'b');
      dude(ctx, 28 - lean, 9, 0, 'r', { flipX: true });
      const k = Math.floor(t / 90);
      for (let i = 0; i < 7; i++) dot(ctx, 17 + hash(i, k) * 6, 9 + hash(i + 5, k) * 7, ['y', 'w', 'c'][i % 3]);
      if (k % 4 < 2) draw(ctx, S.bolt, 19, 2);
    } },

    // Intro: the final is on fire.
    fire: { w: 20, h: 20, loop: 2400, render(ctx, t) {
      const step = Math.floor(t / 70);
      for (let x = 2; x < 18; x++) {
        const centre = 1 - Math.abs(x - 9.5) / 8;
        const height = Math.max(2, Math.round(centre * 15 + Math.sin(x * .9 + t / 110) * 2 + (hash(x, step) - .5) * 4));
        for (let k = 0; k < height; k++) {
          const rel = k / height;
          dot(ctx, x, 19 - k, rel < .35 ? (Math.abs(x - 9.5) < 3 ? 'w' : 'y') : rel < .7 ? 'f' : 'r');
        }
      }
    } },

    // Intro: someone climbs the solo ladder.
    ladder: { w: 18, h: 24, loop: 1800, render(ctx, t) {
      for (let y = 0; y < 24; y++) { dot(ctx, 3, y, 'v'); dot(ctx, 14, y, 'v'); if (y % 4 === 2) for (let x = 4; x < 14; x++) dot(ctx, x, y, 'v'); }
      const y = 13 - (t / 1800) * 16;
      dude(ctx, 5, y, Math.floor(t / 200) % 2 ? 'jump' : 0, 'g');
    } },

    // Intro for the second chance: a clock spinning backwards.
    clock: { w: 18, h: 18, loop: 4000, render(ctx, t) {
      for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) {
        const d = Math.hypot(x - 8.5, y - 8.5);
        if (d < 8.5) dot(ctx, x, y, d > 7.3 ? 'c' : 'w');
      }
      const a = -t / 90, b = -t / 1080;
      line(ctx, 9, 9, 9 + Math.sin(a) * 6, 9 - Math.cos(a) * 6, 'k');
      line(ctx, 9, 9, 9 + Math.sin(b) * 4, 9 - Math.cos(b) * 4, 'r');
    } },

    // Lobby: a parade of little question marks marching while people join.
    qmarch: { w: 120, h: 14, live: true, render(ctx, t) {
      const colours = ['#ffd35a', '#50e7ff', '#ff8fc0', '#5fe08f', '#a98bff', '#ff9a3c'];
      const drift = ((t / 40) % 160) - 20;
      for (let i = 0; i < 6; i++) {
        const x = ((drift + i * 22) % 140) - 12, hop = (Math.floor(t / 180) + i) % 2;
        draw(ctx, hop ? S.qwalkB : S.qwalkA, x, 3 - hop, { swap: { q: colours[i] } });
      }
      for (let x = 0; x < 120; x += 2) dot(ctx, x, 13, 'N');
    } },

    // End screen: fireworks.
    fireworks: { w: 120, h: 44, live: true, render(ctx, t) {
      const colours = ['y', 'c', 'm', 'g', 'v', 'f'];
      for (let i = 0; i < 5; i++) {
        const period = 1700, local = t + i * 340, cycle = Math.floor(local / period), tt = local % period;
        const x = 10 + hash(i, cycle) * 100, top = 8 + hash(i + 3, cycle) * 12;
        if (tt < 600) { const y = 44 - (44 - top) * (tt / 600); dot(ctx, x, y, 'w'); dot(ctx, x, y + 2, 'f'); }
        else if (tt < 1500) {
          const r = (tt - 600) / 28, fall = ((tt - 600) / 300) ** 2;
          for (let k = 0; k < 14; k++) {
            if (tt > 1150 && hash(k, tt >> 5) > .55) continue;
            const a = k * Math.PI * 2 / 14;
            dot(ctx, x + Math.cos(a) * r, top + Math.sin(a) * r * .8 + fall, colours[(i + cycle) % colours.length]);
          }
        }
      }
    } }
  };

  // ---------- Runner ----------
  function run(canvas, name, opts = {}) {
    const scene = scenes[name];
    const ctx = canvas?.getContext?.('2d');
    if (!scene || !ctx) return false;
    canvas.width = scene.w; canvas.height = scene.h;
    canvas.dataset.live = '1';
    ctx.imageSmoothingEnabled = false;
    const started = performance.now();
    const still = reduced() && !scene.live;
    const frame = now => {
      if (!canvas.isConnected) return;
      let t = scene.live ? now : now - started;
      if (scene.loop) t %= scene.loop;
      if (still) t = scene.dur ? scene.dur - 1 : (scene.loop || 0) * .75;
      ctx.clearRect(0, 0, scene.w, scene.h);
      scene.render(ctx, t, opts);
      if (still) return;
      if (scene.dur && now - started > scene.dur) { opts.done?.(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return true;
  }

  // Start every <canvas data-scene> inside root that is not running yet.
  function hydrate(root, opts = {}) {
    root?.querySelectorAll?.('canvas[data-scene]:not([data-live])').forEach(c => run(c, c.dataset.scene, opts));
  }

  // One-off scene in a floating layer; queued so scenes never overlap.
  let queue = Promise.resolve();
  function overlay(name, { anchor, scale = 4, ...opts } = {}) {
    if (!scenes[name] || !document.body) return;
    queue = queue.then(() => new Promise(resolve => {
      const scene = scenes[name];
      const box = document.createElement('div');
      box.className = 'sprite-overlay' + (anchor ? ' anchored' : '');
      box.setAttribute('aria-hidden', 'true');
      const canvas = document.createElement('canvas');
      const width = Math.min(scene.w * scale, innerWidth * .92);
      canvas.style.width = width + 'px';
      box.append(canvas);
      const r = anchor?.getBoundingClientRect?.();
      if (r && r.width) { box.style.left = (r.left + r.width / 2) + 'px'; box.style.top = (r.top - width * scene.h / scene.w * .55) + 'px'; }
      document.body.append(box);
      const finish = () => { box.classList.add('leaving'); setTimeout(() => { box.remove(); resolve(); }, 250); };
      if (!run(canvas, name, { ...opts, done: finish })) { box.remove(); resolve(); return; }
      if (reduced()) setTimeout(finish, 1800);
    }));
  }

  // ---------- Reaction icons (players send these to the big screen) ----------
  const ICONS = {
    tomate: ['....GG....', '...GGGG...', '..rrGGrr..', '.rrrrrrrr.', 'rrwrrrrrrr', 'rrwrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrR.', '..rrrrrR..', '...RRRR...'],
    splat:  ['r...r...r..', '.r..rr.r...', '..rrrrrr..r', 'rrrrrrrrrr.', '.rrrRrrrrr.', 'r.rrrrrrrrr', '..rrrrRrr..', '.rrrrrrr.r.', 'r..rr.rr...', '....r...r..'],
    party:  ['.......y.m', '.....c..y.', '..m.yy.c..', '......yy..', '....FFF...', '...FfF....', '..FfF.....', '.FfF......', 'FfF.......', 'FF........'],
    schock: ['..yyyyyy..', '.yyyyyyyy.', 'yykyyyykyy', 'ywkyyywkyy', 'yyyyyyyyyy', 'yyyykkyyyy', 'yyykRRkyyy', 'yyykRRkyyy', '.yyykkyyy.', '..yyyyyy..'],
    kacke:  ['....hh....', '...hhhh...', '....hhhh..', '..hhhhhh..', '.hwkhhwkh.', '.hhhhhhhh.', 'hhhkkkkhhh', 'hhhhhhhhhh', '.hhhhhhhh.'],
    herz:   ['.rr...rr.', 'rrrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....']
  };
  const iconCache = new Map();
  // A crisp data URL for an icon, scaled up with whole pixels.
  function icon(name, scale = 6) {
    const rows = ICONS[name];
    if (!rows || typeof document === 'undefined') return '';
    const keyName = name + ':' + scale;
    if (iconCache.has(keyName)) return iconCache.get(keyName);
    const canvas = document.createElement('canvas');
    const w = Math.max(...rows.map(r => r.length)), h = rows.length;
    canvas.width = w * scale; canvas.height = h * scale;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return '';
    ctx.scale(scale, scale);
    draw(ctx, rows.map(r => r.padEnd(w, '.')), 0, 0);
    const url = canvas.toDataURL();
    iconCache.set(keyName, url);
    return url;
  }


  // ---------- Interface symbols (buttons, medals, ranks) ----------
  // Same pixel style as the reaction icons, kept apart so the reaction bar
  // does not pick them up. ui(name, scale) gives a crisp data URL.
  const UI = {
    play:  ['kk.......', 'kkkk.....', 'kkkkkk...', 'kkkkkkkk.', 'kkkkkkkkk', 'kkkkkkkkk', 'kkkkkkkk.', 'kkkkkk...', 'kkkk.....', 'kk.......'],
    key:   ['.kkkk.......', 'kyyyyk......', 'kywwykkkkkkk', 'kywkykyyyyyk', 'kyyyykkkYkYk', '.kkkk..kkkkk'],
    joy:   ['...kk....', '..kmmk...', '..kmmk...', '...kk....', '...kk....', '...kk....', '.kkkkkk..', 'kbbbbbbk.', 'kbwbbbbk.', 'kbbbbbbk.', '.kkkkkk..'],
    tv:    ['.k.....k.', '..k...k..', '.kkkkkkk.', 'kccccccck', 'kcvvvvvck', 'kcvvvvvck', 'kcvvvvvck', 'kccccccck', '.kkkkkkk.'],
    phone: ['.kkkkkk.', 'kcccccck', 'kcwwwwck', 'kcwwwwck', 'kcwwwwck', 'kcwwwwck', 'kcwwwwck', 'kcccccck', 'kccckcck', '.kkkkkk.'],
    snd:   ['....k....', '...kw..k.', 'kkkkw...k', 'kwwkw.k.k', 'kwwkw.k.k', 'kkkkw...k', '...kw..k.', '....k....'],
    mute:  ['....k....', '...kw....', 'kkkkw.k.k', 'kwwkw..k.', 'kwwkw..k.', 'kkkkw.k.k', '...kw....', '....k....'],
    banana:['.......kk', '......kyyk', '.....kyyyk', 'kk..kyyyk.', 'kyk.kyyk..', '.kyykyyk..', '..kyyyyk..', '...kkkk...'],
    pact:  ['.kk.kk.', 'kmmkmmk', 'kmwmmmk', 'kmmmmmk', '.kmmmk.', '..kmk..', '...k...'],
    eyes:  ['.kkk..kkk.', 'kwwwk.kwwwk', 'kwkwk.kwkwk', 'kwwwk.kwwwk', '.kkk..kkk.'],
    swords:['k.......k', 'nk.....kn', '.nk...kn.', '..nk.kn..', '...nkn...', '..kykyk..', '.ky.k.yk.', 'kh.....hk'],
    crown: ['..k..k..k..', '.kyk.kyk.ky', 'kyyykyykyyyk', 'kyyyyyyyyyk', 'kyrykyyyrykk', 'kYYYYYYYYYk', '.kkkkkkkkk.'],
    medal: ['rrrrrrrrrrr', 'krrrbbbrrrk', '.krrbbbrrk.', '..krbbbrk..', '..kkyyykk..', '.kyyyyyyyk.', 'kyywwyyyyYk', 'kyywyyyyyYk', 'kyyyyyyyyYk', 'kyyyyyyyYYk', '.kyyyyYYYk.', '..kkkkkkk..'],
    trophy:['kkkkkkkkkkk', 'kyyyyyyyyyk', 'kywyyyyyyYk', 'kywyyyyyyYk', '.kyyyyyyYk.', '..kyyyyYk..', '...kyyYk...', '....kyk....', '....kyk....', '...kkkkk...', '..kYYYYYk..'],
    check: ['.......kk', '......kggk', 'kk...kggk.', 'kggkkggk..', '.kggggk...', '..kggk....', '...kk.....'],
    cross: ['kk....kk', 'krk..krk', '.krkkrk.', '..krrk..', '..krrk..', '.krkkrk.', 'krk..krk', 'kk....kk'],
    star:  ['....k....', '...kyk...', '...kyk...', 'kkkkykkkk', 'kyyyyyyyk', '.kyyyyyk.', '..kyyyk..', '.kyykyyk.', '.kkk.kkk.'],
    bolt:  ['....kk.', '...kyk.', '..kyyk.', '.kyyyk.', 'kyyyyyk', '.kkkyk.', '...kyk.', '...kk..'],
    cloud: ['...kkk.....', '.kknnnkk...', 'knnnnnnnnk.', 'knnnnnnnnnk', '.kkkkkkkkk.', '.b..b..b...', '..b..b..b..'],
    target:['..kkkkk..', '.krrrrrk.', 'krwwwwwrk', 'krwrrrwrk', 'krwrkrwrk', 'krwrrrwrk', 'krwwwwwrk', '.krrrrrk.', '..kkkkk..'],
    sheep: ['.kkkkkk....', 'kwwwwwwkkk.', 'kwwwwwwksnk', 'kwwwwwwkknk', '.kwwwwwk...', '.kk.kk.kk..'],
    turtle:['...kkkk....', '..kgggGk.kk', '.kgGgGgGkgk', 'kkkkkkkkkkk', '.kk.kk.kk..'],
    unicorn:['......y..', '.....kyk.', '..kkkwwk.', '.kwwwwkwk', 'kwwwwwwwk.', 'kwkkwkkwk.', '.k.k.k.k..'],
    swirl: ['nnnnnnn.', '.nnnnnnn', '..nnnnn.', '.nnnnnnn', '..nnnnn.', '...nnn..'],
    face:  ['..kkkkk..', '.kyyyyyk.', 'kykyyykyk', 'kyyyyyyyk', 'kykkkkkyk', '.kyyyyyk.', '..kkkkk..'],
    coin:  ['.kkkkk.', 'kyyyyyk', 'kyYYYyk', 'kyYyyYk', 'kyYYYyk', 'kyyyyyk', '.kkkkk.'],
    house: ['....kk....', '...kyyk...', '..kyyyyk..', '.kyyyyyyk.', 'kyyyyyyyyk', '.kYYwwYYk.', '.kYYwwYYk.', '.kkkkkkkk.']
  };
  const UI_SWAP = { medal2: ['medal', { y: PAL.n, Y: PAL.N }], medal3: ['medal', { y: '#d9843f', Y: '#8a4a1c' }] };
  const uiCache = new Map();
  function ui(name, scale = 1) {
    const alias = UI_SWAP[name], rows = UI[alias ? alias[0] : name];
    if (!rows || typeof document === 'undefined') return '';
    const keyName = name + ':' + scale;
    if (uiCache.has(keyName)) return uiCache.get(keyName);
    const canvas = document.createElement('canvas');
    const w = Math.max(...rows.map(r => r.length)), h = rows.length;
    canvas.width = w * scale; canvas.height = h * scale;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return '';
    ctx.scale(scale, scale);
    draw(ctx, rows.map(r => r.padEnd(w, '.')), 0, 0, { swap: alias ? alias[1] : {} });
    const url = canvas.toDataURL();
    uiCache.set(keyName, url);
    return url;
  }
  const uiSize = name => { const rows = UI[UI_SWAP[name] ? UI_SWAP[name][0] : name]; return rows ? [Math.max(...rows.map(r => r.length)), rows.length] : null; };

  window.PixelSprites = Object.freeze({ has: name => Object.prototype.hasOwnProperty.call(scenes, name), run, hydrate, overlay, icon, ui, uiSize, icons: Object.keys(ICONS).filter(k => k !== 'splat') });
})();
