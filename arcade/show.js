(() => {
  'use strict';

  // Show effects for Pixel-Quiz: phase intros, flashes, confetti, coins,
  // callouts and haptics. Everything here is decoration: if a browser lacks a
  // feature, the quiz keeps working without it.
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const seenKey = 'pixel-quiz-seen-intros';
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } }
  };

  function layer(className) {
    const el = document.createElement('div');
    el.className = className;
    el.setAttribute('aria-hidden', 'true');
    document.body.append(el);
    return el;
  }

  let introEl, introTimer;
  function closeIntro() {
    window.clearTimeout(introTimer);
    if (!introEl) return;
    const el = introEl;
    introEl = undefined;
    el.classList.add('leaving');
    window.setTimeout(() => el.remove(), reduced() ? 0 : 260);
  }

  // A title card between phases. `rule` is shown only the first time this
  // device sees the card's key, so returning players are not slowed down.
  function intro({ key, icon = '', scene = '', kicker = '', title = '', rule = '', ms = 1900 }) {
    if (!document.body) return;
    closeIntro();
    let seen = [];
    try { seen = JSON.parse(store.get(seenKey) || '[]'); } catch { seen = []; }
    const firstTime = rule && key && !seen.includes(key);
    if (firstTime) store.set(seenKey, JSON.stringify([...seen, key].slice(-40)));
    const el = layer('show-intro');
    el.setAttribute('aria-hidden', 'false');
    el.setAttribute('role', 'status');
    el.innerHTML = '<div class="show-intro-card">'
      + (scene && window.PixelSprites?.has(scene) ? '<canvas class="show-intro-sprite"></canvas>' : icon ? '<div class="show-intro-icon">' + icon + '</div>' : '')
      + (kicker ? '<p class="show-intro-kicker"></p>' : '')
      + '<p class="show-intro-title"></p>'
      + (firstTime ? '<p class="show-intro-rule"></p>' : '')
      + '</div>';
    if (kicker) el.querySelector('.show-intro-kicker').textContent = kicker;
    el.querySelector('.show-intro-title').textContent = title;
    const stage = el.querySelector('.show-intro-sprite');
    if (stage) window.PixelSprites.run(stage, scene);
    if (firstTime) el.querySelector('.show-intro-rule').textContent = rule;
    el.addEventListener('click', closeIntro);
    introEl = el;
    introTimer = window.setTimeout(closeIntro, firstTime ? ms + 1400 : ms);
  }

  function flash(kind) {
    if (!document.body) return;
    const el = layer('show-flash show-flash--' + kind);
    window.setTimeout(() => el.remove(), 700);
  }

  function vibrate(pattern) {
    try { navigator.vibrate?.(pattern); } catch { /* not supported */ }
  }

  const palette = ['#ffdc76', '#50e7ff', '#ff58bc', '#7dff9b', '#ffffff', '#a98bff'];
  function confetti(count = 46) {
    if (!document.body || reduced()) return;
    const el = layer('show-confetti');
    for (let i = 0; i < count; i++) {
      const bit = document.createElement('i');
      const size = 6 + Math.round(Math.random() * 3) * 3;
      bit.style.cssText = 'left:' + (Math.random() * 100) + '%;width:' + size + 'px;height:' + size + 'px;background:'
        + palette[i % palette.length] + ';animation-delay:' + Math.round(Math.random() * 380) + 'ms;--drift:'
        + Math.round(Math.random() * 160 - 80) + 'px;--spin:' + Math.round(Math.random() * 4 - 2) * 90 + 'deg;animation-duration:'
        + (1300 + Math.round(Math.random() * 900)) + 'ms';
      el.append(bit);
    }
    window.setTimeout(() => el.remove(), 2800);
  }

  function center(node) {
    const r = node?.getBoundingClientRect?.();
    return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  }

  // Coins fly from one element to another, e.g. from the result to the score.
  function coins(from, to, count = 6) {
    if (!document.body || reduced()) return;
    const a = center(from) || { x: innerWidth / 2, y: innerHeight / 2 };
    const b = center(to);
    if (!b) return;
    for (let i = 0; i < count; i++) {
      const coin = document.createElement('img');
      coin.src = '/arcade/coin.png';
      coin.alt = '';
      coin.className = 'show-coin';
      coin.style.left = a.x + 'px';
      coin.style.top = a.y + 'px';
      document.body.append(coin);
      const spread = (i - (count - 1) / 2) * 18;
      coin.animate?.([
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
        { transform: 'translate(calc(-50% + ' + spread + 'px),calc(-50% - 60px)) scale(1.15)', opacity: 1, offset: .35 },
        { transform: 'translate(calc(-50% + ' + (b.x - a.x) + 'px),calc(-50% + ' + (b.y - a.y) + 'px)) scale(.55)', opacity: .9 }
      ], { duration: 820, delay: i * 70, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'both' });
      window.setTimeout(() => coin.remove(), 900 + i * 70);
    }
    window.setTimeout(() => to?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 260 }), 760);
  }

  let calloutEl;
  function callout(text, ms = 2600) {
    if (!document.body || !text) return;
    calloutEl?.remove();
    const el = layer('show-callout');
    el.setAttribute('aria-hidden', 'false');
    el.setAttribute('role', 'status');
    el.textContent = text;
    calloutEl = el;
    window.setTimeout(() => { el.classList.add('leaving'); window.setTimeout(() => el.remove(), 300); }, ms);
  }

  // FLIP: remember where list rows were, then animate them to where they are.
  function rows(root) {
    const map = new Map();
    root?.querySelectorAll?.('[data-rank-name]').forEach(row => map.set(row.dataset.rankName, row.getBoundingClientRect()));
    return map;
  }
  function settle(root, before) {
    if (!before?.size || reduced()) return;
    root?.querySelectorAll?.('[data-rank-name]').forEach(row => {
      const old = before.get(row.dataset.rankName);
      if (!old) return;
      const now = row.getBoundingClientRect();
      const dy = old.top - now.top;
      if (Math.abs(dy) < 2) return;
      row.animate?.([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.9,.25,1.15)' });
      if (dy > 0) row.animate?.([{ boxShadow: '0 0 0 3px #ffdc76' }, { boxShadow: '0 0 0 0 #ffdc7600' }], { duration: 1200 });
    });
  }

  // Tap feedback: every button squeezes in while pressed and springs back
  // on release. Pressing is a class, so it also works for keyboard presses.
  function tapFeedback() {
    const target = e => e.target?.closest?.('button,[role=button],.choice,.pad,summary');
    const release = el => {
      if (!el || !el.classList.contains('is-pressed')) return;
      el.classList.remove('is-pressed', 'is-sprung');
      void el.offsetWidth;
      el.classList.add('is-sprung');
      setTimeout(() => el.classList.remove('is-sprung'), 420);
    };
    let held = null;
    document.addEventListener('pointerdown', e => {
      const el = target(e); if (!el || el.disabled) return;
      held = el; el.classList.remove('is-sprung'); el.classList.add('is-pressed');
    }, { passive: true });
    const up = () => { release(held); held = null; };
    document.addEventListener('pointerup', up, { passive: true });
    document.addEventListener('pointercancel', up, { passive: true });
    document.addEventListener('keydown', e => {
      if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
      const el = target(e); if (el && !el.disabled) el.classList.add('is-pressed');
    });
    document.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') release(target(e)); });
  }
  if (typeof document !== 'undefined' && document.addEventListener) tapFeedback();

  // A reaction flies across the screen with the sender's name. A tomato
  // flies at the screen and splats. At most 14 are on screen at once.
  let flying = 0;
  function react({ kind, name }) {
    const sprites = window.PixelSprites;
    if (!sprites?.icon || !document.body || flying >= 14) return;
    const src = sprites.icon(kind, 6);
    if (!src) return;
    flying++;
    const el = document.createElement('div');
    el.className = 'reaction-fly';
    el.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.src = src; img.alt = '';
    const tag = document.createElement('span');
    tag.textContent = name || '';
    el.append(img, tag);
    const x = 8 + Math.random() * 84;
    el.style.left = x + 'vw';
    document.body.append(el);
    const done = () => { el.remove(); flying--; };
    if (reduced() || !el.animate) { el.classList.add('still'); setTimeout(done, 1800); return; }
    if (kind === 'tomate') {
      const tx = (50 - x) * .4 + (Math.random() * 20 - 10), ty = -(35 + Math.random() * 25);
      const fly = el.animate([
        { transform: 'translate(-50%,0) scale(.6) rotate(0deg)' },
        { transform: `translate(calc(-50% + ${tx}vw),${ty}vh) scale(1.6) rotate(720deg)` }
      ], { duration: 650, easing: 'cubic-bezier(.3,.6,.5,1)', fill: 'forwards' });
      fly.onfinish = () => {
        img.src = sprites.icon('splat', 7);
        el.classList.add('splatted');
        window.PixelAudio?.sfx?.('drum');
        el.animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 1500, fill: 'forwards' }).onfinish = done;
      };
      return;
    }
    const drift = Math.random() * 16 - 8;
    el.animate([
      { transform: 'translate(-50%,0) scale(.5)', opacity: 0 },
      { transform: `translate(calc(-50% + ${drift / 3}vw),-12vh) scale(1.15)`, opacity: 1, offset: .15 },
      { transform: `translate(calc(-50% - ${drift / 2}vw),-40vh) scale(1) rotate(${drift}deg)`, opacity: 1, offset: .6 },
      { transform: `translate(calc(-50% + ${drift}vw),-70vh) scale(.9) rotate(${-drift}deg)`, opacity: 0 }
    ], { duration: 2400, easing: 'ease-out', fill: 'forwards' }).onfinish = done;
  }

  window.PixelShow = Object.freeze({ intro, closeIntro, flash, vibrate, confetti, coins, callout, rows, settle, react });
})();
