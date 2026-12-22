/* Pip: a silent pet. It perches on the top edges of cards and panels, watches the
   cursor, hops closer when you pause, startles, naps, and can be petted or carried.
   It points at things worth trying (once per section, no words), and if you shoo or throw it
   off the page it sneaks back later. The switch in the accessibility panel is a real off.
   House rules: never stand on text or controls. */
(() => {
  const root = document.documentElement;
  const calm = () => root.dataset.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = () => { try { return JSON.parse(localStorage.getItem('rk-a11y') || '{}'); } catch { return {}; } };
  const save = (o) => { try { localStorage.setItem('rk-a11y', JSON.stringify({ ...store(), ...o })); } catch {} };
  const now = () => performance.now();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  const el = document.createElement('div');
  el.className = 'buddy';
  el.innerHTML = `
    <button class="buddy__btn" aria-label="Pip, the site’s pet. Press to pet.">
      <svg class="pip" viewBox="0 0 96 100" aria-hidden="true">
        <ellipse class="shade" cx="48" cy="97" rx="25" ry="2.8" fill="#15130f" opacity=".14"/>
        <g class="lean"><g class="bod">
          <rect class="foot foot-l" x="31" y="85" width="14" height="11" rx="5.5" fill="#1b2fcc"/>
          <rect class="foot foot-r" x="51" y="85" width="14" height="11" rx="5.5" fill="#1b2fcc"/>
          <g class="antenna"><path d="M48 30c0-7 2-11 5-14" fill="none" stroke="#1b2fcc" stroke-width="3" stroke-linecap="round"/><path d="M55 3c1 5 3 7 8 8-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-8z" fill="#ffe14a" stroke="#15130f" stroke-width="1.3" stroke-linejoin="round"/></g>
          <rect class="arm arm-l" x="6" y="61" width="10" height="17" rx="5" fill="#1b2fcc"/>
          <rect class="arm arm-r" x="80" y="61" width="10" height="17" rx="5" fill="#1b2fcc"/>
          <path d="M48 28c25 0 38 14 38 34 0 19-13 28-38 28S10 81 10 62c0-20 13-34 38-34z" fill="#2944ff" stroke="#fffdf8" stroke-width="2.5" paint-order="stroke"/>
          <ellipse class="cheek" cx="22" cy="71" rx="5.5" ry="3.6" fill="#a9b4ff"/><ellipse class="cheek" cx="74" cy="71" rx="5.5" ry="3.6" fill="#a9b4ff"/>
          <g class="eye"><circle cx="34" cy="57" r="11.5" fill="#fff"/><g class="pupil"><circle cx="34" cy="57" r="7.2" fill="#15130f"/><circle cx="36.6" cy="54.2" r="2.5" fill="#fff"/><circle cx="31.8" cy="60" r="1.2" fill="#fff"/></g></g>
          <g class="eye"><circle cx="62" cy="57" r="11.5" fill="#fff"/><g class="pupil"><circle cx="62" cy="57" r="7.2" fill="#15130f"/><circle cx="64.6" cy="54.2" r="2.5" fill="#fff"/><circle cx="59.8" cy="60" r="1.2" fill="#fff"/></g></g>
          <path class="joy" d="M26 60q8-11 16 0M54 60q8-11 16 0" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>
          <path class="smile" d="M44.5 72q3.5 3.5 7 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
          <ellipse class="oh" cx="48" cy="74.5" rx="3" ry="3.8" fill="#fff"/>
          <circle class="dream" cx="60" cy="69" r="7" fill="#dfe4ff" stroke="#fffdf8" stroke-width="1.2"/>
        </g></g>
      </svg>
    </button>`;
  document.body.append(el);
  const btn = el.querySelector('.buddy__btn');
  let bw = 0, bh = 0;
  const measure = () => { bw = el.offsetWidth; bh = el.offsetHeight; };
  const W = () => bw, H = () => bh;
  measure(); addEventListener('resize', measure);
  const touch = matchMedia('(hover: none), (pointer: coarse)').matches;

  /* ---------- where Pip may stand ---------- */
  const PERCHES = '.obj--note,.obj--comp,.hero__foot,.prompt,.deck-switch,.deck:not([hidden]) .dcard,.tally,.steps,.stage,.panel .demo,.route,.route li,.edu__card,.kb,.contact__card,.foot__row,.tabs [role=tab]'
    + ',.cs-facts,.cs-cover,.pull,.persona,.outcome,.learn > div,.step,.cboard,.next,.footer__in,main > .wrap > .btn'; // case studies and 404
  const obstacles = () => {
    const out = [], vh = innerHeight, vw = root.clientWidth;
    const add = (r, n) => { r.n = n; if (r.width > 3 && r.height > 3 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw) out.push(r); };
    // walk only what is on screen: a branch that is out of view is skipped whole
    const rg = document.createRange(), solid = 'a,button,input,img,.obj';
    const walk = (n) => {
      for (let c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { if (c.data.trim()) { rg.selectNodeContents(c); for (const r of rg.getClientRects()) add(r); } continue; }
        if (c.nodeType !== 1 || c.tagName === 'svg') continue;
        const r = c.getBoundingClientRect();
        if (c.tagName !== 'BR' && r.height && (r.bottom < -60 || r.top > vh + 60)) continue;
        if (c.matches(solid)) add(r, c);
        walk(c);
      }
    };
    document.querySelectorAll('.hdr,.nav__bar').forEach(n => add(n.getBoundingClientRect(), n));
    document.querySelectorAll('main,.foot,.footer').forEach(walk);
    return out;
  };
  const clear = (x, y, obs, node) => {
    const a = x + 3, b = x + W() - 3, c = y + 4, d = y + H() - 7;
    return !obs.some(r => (!node || r.n !== node) && r.left < b && r.right > a && r.top < d && r.bottom > c);
  };
  const FOOT = 3; // feet sink a touch into the edge so Pip looks seated
  const shown = () => root.clientWidth < 1100 ? 22 : 40; // how much of Pip shows when it peeks in from the side
  const place = (p) => {
    if (p.off) return p.off;
    if (p.peek) return { x: p.peek === 'left' ? shown() - W() : root.clientWidth - shown(), y: p.y ??= innerHeight * p.at };
    if (!p.node) return { x: p.f * (root.clientWidth - W()), y: innerHeight - H() - 2 };
    const r = p.node.getBoundingClientRect();
    const tilt = p.node.classList.contains("obj") ? Math.abs(Math.sin((parseFloat(p.node.style.getPropertyValue("--r")) || 0) * Math.PI / 180)) * r.width / 2 : 0; // sit on the slope, not above it
    return { x: r.left + p.f * r.width - W() / 2, y: r.top + tilt - H() + FOOT, gone: !r.width };
  };
  const inView = ({ x, y, gone }) => !gone && y > 78 && y < innerHeight - H() + 4 && x > 2 && x < root.clientWidth - W() - 2;
  const spots = () => {
    const obs = obstacles(), list = [];
    const test = (p) => { const s = place(p); if (inView(s) && clear(s.x, s.y, obs, p.node)) list.push({ ...p, x: s.x, y: s.y }); };
    document.querySelectorAll(PERCHES).forEach(node => {
      const r = node.getBoundingClientRect(); if (!r.width || r.top < 78 || r.top > innerHeight) return;
      const edge = Math.min(.5, (W() / 2 + 14) / r.width), n = node.classList.contains("obj") ? 1 : r.width > 500 ? 9 : r.width > 200 ? 3 : 1;
      for (let i = 0; i < n; i++) test({ node, f: n === 1 ? .5 : edge + (1 - 2 * edge) * i / (n - 1) });
    });
    if (list.length < 2) [.99, .01, .9, .1, .75, .25, .5].forEach(f => test({ node: null, f }));
    return list;
  };

  /* ---------- body ---------- */
  let on = false, perch = null, pos = { x: 0, y: 0 }, hop = null, held = null;
  let lastScroll = -1e4, lastHop = 0, lastUser = 0, nextWander = 0, awayAt = 0, checked = 0;
  let shoos = 0, shooAt = 0, goneUntil = 0, hint = null, arrivedAt = 0, vel = { x: 0, y: 0, t: 0 };
  const guided = new Set();
  const mouse = { x: 0, y: 0, t: -1e5, still: 0, seen: false };
  const flash = (c, ms) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), ms); };
  /* Sitting on the page, Pip is part of the page: it is positioned in the document, so scrolling
     carries it along natively. Only when peeking, flying off or being held is it fixed to the screen. */
  let pinned = false, last = '', docAt = { x: 0, y: 0 };
  const pin = (v) => { if (pinned === v) return; pinned = v; last = ''; el.classList.toggle('pinned', v); };
  const paint = () => {
    docAt = { x: pos.x + scrollX, y: pos.y + scrollY };
    const p = pinned ? docAt : pos, s = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`;
    if (s !== last) el.style.transform = last = s;
  };
  const sync = () => { if (pinned) pos = { x: docAt.x - scrollX, y: docAt.y - scrollY }; };
  const later = (a = 8000, b = 14000) => { nextWander = now() + a + Math.random() * (b - a); };
  const wake = () => { lastUser = now(); el.classList.remove('nap'); };

  const hopTo = (p, from) => {
    if (!p) return;
    sync(); perch = p; lastHop = now(); later(); awayAt = 0; el.classList.remove('nap', 'point-l', 'point-r');
    el.classList.toggle('peek-l', p.peek === 'left'); el.classList.toggle('peek-r', p.peek === 'right');
    if (calm()) { pin(!!p.node); pos = place(p); paint(); el.classList.add('here'); kick(); return; }
    if (from) pos = from;
    pin(!!p.node);
    const to = place(p), d = Math.hypot(to.x - pos.x, to.y - pos.y);
    const ox = pinned ? scrollX : 0, oy = pinned ? scrollY : 0;
    hop = { t0: now(), from: { x: pos.x + ox, y: pos.y + oy }, to: { x: to.x + ox, y: to.y + oy }, dur: p.peek || p.off ? 520 : clamp(420 + d * .75, 480, 1050), lift: p.peek ? 24 : clamp(d * .28, 46, 150) };
    el.classList.add('here', 'air'); kick();
  };
  // tuck in at the side of the screen, half hidden, so Pip is around even when there is no room
  const peek = (side = pos.x > root.clientWidth / 2 ? 'right' : 'left') => {
    const p = { peek: side, at: .62 }, to = place(p);
    hopTo(p, el.classList.contains('here') && pos.y > -H() && pos.y < innerHeight ? undefined : { x: side === 'left' ? -W() : root.clientWidth, y: to.y });
  };
  // off the page for a while, then back on the other side
  const leave = (to, ms) => { goneUntil = now() + ms; shoos = 0; hint = null; hopTo({ off: to }); if (calm()) { perch = null; el.classList.remove('here'); } };
  // hop in from just below the screen, or off to the side
  const arrive = (list = spots()) => {
    if (!list.length) { peek(); return; }
    const p = near(list, mouse.seen ? mouse : { x: root.clientWidth, y: innerHeight * .6 });
    hopTo(p, { x: clamp(p.x + (p.x > root.clientWidth / 2 ? 90 : -90), 0, root.clientWidth - W()), y: innerHeight + 10 });
  };
  const mid = (s) => ({ x: s.x + W() / 2, y: s.y + H() / 2 });
  // closest to a point, but never right under the cursor
  const near = (list, pt) => {
    const d = (s) => { const m = mid(s), k = Math.hypot(m.x - pt.x, m.y - pt.y); return k < 110 ? k + 1e4 : k; };
    return list.reduce((a, b) => d(b) < d(a) ? b : a);
  };
  const away = (list, pt) => list.filter(s => { const m = mid(s); return Math.hypot(m.x - pt.x, m.y - pt.y) > 220; });

  const love = () => {
    wake(); later(); flash('happy', 1300);
    if (calm()) return;
    for (let i = 0; i < 4; i++) setTimeout(() => {
      const h = document.createElement('span'); h.className = 'buddy__heart'; h.style.setProperty('--hx', (Math.random() * 56 - 28).toFixed(0) + 'px');
      h.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 21S3 14.5 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 14.5 12 21 12 21z"/></svg>';
      el.append(h); setTimeout(() => h.remove(), 1150);
    }, i * 140);
  };

  /* tricks: each tap gets a different one; too many too fast and Pip gets dizzy */
  let taps = 0, tapAt = 0, trick = 0, ducked = -1e5;
  const play = () => {
    const t = now(); taps = t - tapAt < 700 ? taps + 1 : 1; tapAt = t;
    if (calm() || hop) return love();
    wake(); later();
    if (taps >= 5) { taps = 0; flash('dizzy', 2200); return; }
    if (/spin|dance|dizzy/.test(el.className)) return;
    [love, () => flash('spin', 800), () => flash('dance', 1500)][trick++ % 3]();
  };

  const busy = () => document.body.style.overflow === 'hidden' || document.querySelector('.hdr.open') || document.querySelector('#a11y-panel:not([hidden])');

  /* ---------- a guide without words: once per section, point at something to try ---------- */
  const TRY = { work: '.deck:not([hidden]) .dcard', process: '.steps [role=tab]:not([aria-selected=true])', rules: '#lens', path: '.route summary', tools: '.key--space', contact: '[data-copy]', main: '.cboard a, .next' };
  const point = () => {
    const r = hint.getBoundingClientRect(), node = hint; hint = null;
    if (r.bottom < 80 || r.top > innerHeight) return;
    const m = mid(pos), dx = clamp(m.x, r.left + 12, r.right - 12) - m.x || r.left + r.width / 2 - m.x, dy = r.top + r.height / 2 - m.y, c = dx < 0 ? 'point-l' : 'point-r';
    el.style.setProperty('--aim', Math.sign(-dx || -1) * clamp(Math.abs(Math.atan2(dx, dy) * 180 / Math.PI), 40, 125) + 'deg');
    el.classList.add(c); node.classList.add('pip-hint');
    setTimeout(() => { el.classList.remove(c); node.classList.remove('pip-hint'); }, 2600);
  };
  const guide = (t, quiet) => {
    if (quiet < 2200 || t - lastHop < 1500) return false;
    for (const id in TRY) {
      if (guided.has(id)) continue;
      const node = [...document.querySelectorAll('#' + id + ' ' + TRY[id])].find(n => { const r = n.getBoundingClientRect(); return r.width && r.top > 90 && r.top + Math.min(r.height, 120) < innerHeight; });
      if (!node) continue;
      const r = node.getBoundingClientRect(), l = spots();
      guided.add(id); hint = node;
      if (!l.length) { point(); return true; } // no room to stand: point from the side
      hopTo(near(l, { x: r.left + r.width / 2, y: r.top })); return true;
    }
    return false;
  };

  /* ---------- the loop: every frame only while Pip is moving, a slow heartbeat otherwise ---------- */
  let raf = 0, beat = 0, follow = 0, finger = false;
  const kick = () => { if (!on) return; clearTimeout(beat); beat = 0; if (!raf) raf = requestAnimationFrame(tick); };
  const tick = () => {
    raf = 0; if (!on) return;
    step();
    if (hop || held || follow > now()) raf = requestAnimationFrame(tick); else { clearTimeout(beat); beat = setTimeout(tick, touch ? 200 : 120); }
  };
  const step = () => {
    const t = now();
    if (held) { paint(); return; }
    if (hop && perch) {
      const k = clamp((t - hop.t0) / hop.dur, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const x = hop.from.x + (hop.to.x - hop.from.x) * e, y = hop.from.y + (hop.to.y - hop.from.y) * e - Math.sin(Math.PI * k) * hop.lift;
      pos = pinned ? { x: x - scrollX, y: y - scrollY } : { x, y };
      paint();
      if (k === 1) {
        hop = null; arrivedAt = t; el.classList.remove('air');
        if (perch.off) { perch = null; el.classList.remove('here'); } else { flash('land', 420); if (hint) point(); }
      }
      return;
    }
    const quiet = t - lastScroll;
    if (!perch) {
      if (busy() || t < goneUntil) return;
      if (goneUntil) { goneUntil = 0; peek(pos.x > root.clientWidth / 2 ? 'left' : 'right'); return; }
      if (quiet > 300) arrive();
      return;
    }
    // while the page is moving the browser carries Pip; just notice when it has left the screen
    if (pinned && quiet < 250 && follow < t) { sync(); if (pos.y > 78 && pos.y < innerHeight - H()) { awayAt = 0; return; } }
    pos = place(perch); paint();
    if (finger) return; // no thinking while a finger is on the screen
    if (perch.peek) {
      if (!busy() && !calm() && t - arrivedAt > 1500 && guide(t, quiet)) return;
      // had a look around; hop out as soon as there is somewhere to stand
      if (!busy() && quiet > 700 && t - arrivedAt > 1300 && t - checked > 700) { checked = t; const l = spots(); if (l.length) hopTo(near(l, mouse.t > 0 ? mouse : mid(pos))); }
      return;
    }
    if (inView(pos)) awayAt = 0; else awayAt ||= t;
    if (busy()) return;
    if (awayAt) { if (t - awayAt > 100) peek(); return; }
    if (quiet < 500) return;
    // things move and open: if something now sits behind Pip, step aside
    if (t - checked > (touch ? 3200 : 1400)) { checked = t; if (!clear(pos.x, pos.y, obstacles(), perch.node)) { const l = spots(); if (l.length) hopTo(near(l, mid(pos))); else peek(); return; } }
    if (calm()) return;
    // made it to the end of the page: a little dance, once
    if (!guided.has('end') && t - arrivedAt > 700 && scrollY > 400 && scrollY + innerHeight > root.scrollHeight - 60) { guided.add('end'); flash('dance', 1500); return; }
    if (guide(t, quiet)) return;
    // the cursor (or the last tap) has settled somewhere else: tag along
    const m = mid(pos), far = Math.hypot(mouse.x - m.x, mouse.y - m.y);
    if (mouse.t > 0 && !mouse.asked && t - mouse.t > 700 && far > 230 && t - lastHop > 3500) {
      mouse.asked = true;
      const l = spots(), p = l.length && near(l, mouse), q = p && mid(p);
      if (p && Math.hypot(q.x - mouse.x, q.y - mouse.y) < far - 90) { hopTo(p); return; }
    }
    if (t - lastUser > 45000) { el.classList.add('nap'); return; }
    if (t > nextWander) {
      later();
      const list = spots().filter(s => Math.hypot(s.x - pos.x, s.y - pos.y) > 90 && (!mouse.seen || Math.hypot(mid(s).x - mouse.x, mid(s).y - mouse.y) > 110));
      if (list.length) hopTo(pick(list));
    }
  };

  /* ---------- the cursor ---------- */
  let rub = 0;
  addEventListener('pointermove', (e) => {
    const t = now(), dt = Math.max(1, t - mouse.t), step = Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y), speed = step / dt;
    const fresh = !mouse.seen || dt > 120;
    Object.assign(mouse, { x: e.clientX, y: e.clientY, t, seen: e.pointerType === 'mouse', asked: false });
    if (!on || held) return;
    if (e.pointerType !== 'mouse' && finger) return; // a scrolling thumb is not a cursor
    sync(); const m = mid(pos), dx = mouse.x - m.x, dy = mouse.y - m.y, d = Math.hypot(dx, dy) || 1;
    el.style.setProperty('--ex', (dx / d * 3.6).toFixed(1) + 'px'); el.style.setProperty('--ey', (dy / d * 3.6).toFixed(1) + 'px');
    el.style.setProperty('--lean', (d < 300 && !calm() ? dx / d * 7 * (1 - d / 300) : 0).toFixed(1) + 'deg');
    if (el.classList.contains('nap')) { if (d < 130) wake(); return; }
    lastUser = t;
    if (hop || calm() || e.pointerType !== 'mouse') return;
    // rushing at Pip gives it a fright; a gentle approach is welcome
    if (!fresh && d < 95 && speed > 2.2 && t - lastHop > 1800) {
      flash('boo', 900);
      shoos = t - shooAt < 15000 ? shoos + 1 : 1; shooAt = t;
      // shooed three times: fine, Pip leaves. For now.
      if (shoos > 2) { leave({ x: pos.x > root.clientWidth / 2 ? root.clientWidth + 20 : -W() - 20, y: pos.y }, 14000 + Math.random() * 8000); return; }
      const list = away(spots(), mouse); if (list.length) hopTo(pick(list));
    }
  }, { passive: true });
  btn.addEventListener('pointermove', (e) => {
    if (held || e.pointerType !== 'mouse') return;
    rub += Math.abs(e.movementX) + Math.abs(e.movementY);
    if (rub > 260) { rub = 0; if (!el.classList.contains('happy')) love(); }
  });
  btn.addEventListener('pointerleave', () => { rub = 0; });

  /* pick up, carry, drop */
  let grab = null, dragged = false;
  btn.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    sync(); dragged = false; grab = { dx: e.clientX - pos.x, dy: e.clientY - pos.y, x: e.clientX, y: e.clientY };
    btn.setPointerCapture(e.pointerId); wake();
  });
  btn.addEventListener('pointermove', (e) => {
    if (!grab) return;
    // on touch, a vertical swipe that starts on Pip scrolls the page; a sideways one picks Pip up
    if (!held && e.pointerType !== 'mouse' && Math.abs(e.clientY - grab.y) >= Math.abs(e.clientX - grab.x)) return;
    if (!held && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 7) { held = true; pin(false); kick(); dragged = true; hop = null; el.classList.remove('air', 'nap'); el.classList.add('held'); }
    if (!held) return;
    pos = { x: e.clientX - grab.dx, y: e.clientY - grab.dy };
    const vt = now(), vd = Math.max(8, vt - vel.t); vel = { x: (e.clientX - (vel.px ?? e.clientX)) / vd, y: (e.clientY - (vel.py ?? e.clientY)) / vd, px: e.clientX, py: e.clientY, t: vt };
    el.style.setProperty('--lean', clamp(-e.movementX * 2.5, -28, 28) + 'deg');
  });
  const drop = () => {
    grab = null; if (!held) return;
    held = null; el.classList.remove('held', 'peek-l', 'peek-r'); el.style.setProperty('--lean', '0deg'); lastUser = now();
    const list = spots(), m = mid(pos), fast = now() - vel.t < 90 && Math.hypot(vel.x, vel.y) > 1.3, vw = root.clientWidth;
    const edge = m.x < 24 || m.x > vw - 24 || m.y > innerHeight - 12;
    // thrown, or dropped over the edge: off it goes, and back it comes
    if (fast || edge) { const f = fast ? 700 : 0; leave({ x: clamp(pos.x + vel.x * f, -W() - 40, vw + 40), y: edge && !fast ? innerHeight + 40 : Math.abs(vel.x) > Math.abs(vel.y) ? pos.y : vel.y < 0 ? -H() - 60 : innerHeight + 40 }, 9000 + Math.random() * 7000); vel = { x: 0, y: 0, t: 0 }; return; }
    vel = { x: 0, y: 0, t: 0 };
    if (list.length) hopTo(list.reduce((a, b) => Math.hypot(mid(b).x - m.x, mid(b).y - m.y) < Math.hypot(mid(a).x - m.x, mid(a).y - m.y) ? b : a)); else peek();
  };
  btn.addEventListener('pointerup', drop); btn.addEventListener('pointercancel', drop);
  btn.addEventListener('click', () => { if (dragged) { dragged = false; return; } play(); });
  btn.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || !on || held || hop || calm()) return;
    // peekaboo: reach for Pip while it peeks and it ducks, then pops up on the other side
    if (perch && perch.peek && now() - ducked > 9000) { ducked = now(); leave({ x: perch.peek === 'left' ? -W() - 10 : root.clientWidth + 10, y: pos.y }, 1100); return; }
    if (!/happy|boo|spin|dance|dizzy|point/.test(el.className)) flash('wave', 1100);
  });
  // double-click an empty bit of the page to call Pip over
  document.addEventListener('dblclick', (e) => {
    if (!on || calm() || held || busy() || el.contains(e.target) || e.target.closest('a,button,input,summary,.key,.obj,.lens,p,h1,h2,h3,li')) return;
    getSelection()?.removeAllRanges(); goneUntil = 0; wake();
    const l = spots(); if (l.length) { hint = null; hopTo(near(l, { x: e.clientX, y: e.clientY })); }
  });
  btn.addEventListener('focus', () => { if (on && perch && perch.peek) { const l = spots(); if (l.length) hopTo(near(l, mid(pos))); } });

  /* ---------- the page ---------- */
  let resting = 0;
  const rest = () => { resting = 0; if (now() - lastScroll < 180) { resting = setTimeout(rest, 180); return; } el.classList.remove('still'); };
  addEventListener('touchstart', () => { finger = true; }, { passive: true });
  const lift = (e) => { finger = e.touches.length > 0; };
  addEventListener('touchend', lift, { passive: true }); addEventListener('touchcancel', lift, { passive: true });
  // a card row being swiped, or a note being dragged, with Pip on top: stay with it
  const ride = () => { follow = now() + 260; kick(); };
  document.addEventListener('scroll', (e) => { if (e.target !== document && pinned && perch && perch.node && e.target.contains(perch.node)) ride(); }, { passive: true, capture: true });
  document.addEventListener('pointermove', (e) => { if (e.buttons && pinned && perch && perch.node && perch.node.classList.contains('dragging')) ride(); }, { passive: true });
  addEventListener('scroll', () => { lastScroll = now(); if (!resting) { wake(); el.classList.add('still'); resting = setTimeout(rest, 180); } if (on && perch && !perch.node && !perch.peek && !perch.off && !held && !hop) peek(); }, { passive: true });
  document.addEventListener('click', (e) => {
    if (!on || el.contains(e.target)) return;
    wake();
    for (const id in TRY) if (e.target.closest('#' + id)) guided.add(id); // they found it themselves
    if (e.target.closest('[data-copy]')) love(); else if (e.target.closest('.key') && !hop && !calm()) e.target.closest('.key--space') ? flash('spin', 800) : flash('bob', 300);
    checked = Math.min(checked, now() - (touch ? 2700 : 900)); follow = now() + 700; kick(); // rows and tabs may be sliding
  });
  setInterval(() => { if (!on || calm() || document.hidden || /nap|happy|boo|spin|dizzy/.test(el.className)) return; flash('blink', 130); }, 3700);

  /* ---------- on / off, remembered ---------- */
  const sw = document.getElementById('pip-switch');
  const start = () => { on = true; perch = null; hop = null; lastUser = now(); nextWander = 0; goneUntil = 0; measure(); kick(); };
  sw?.addEventListener('click', () => {
    const next = sw.getAttribute('aria-checked') !== 'true';
    save({ pip: next }); sw.setAttribute('aria-checked', String(next));
    if (next) start(); else { on = false; clearTimeout(beat); el.classList.remove('here'); }
  });
  if (store().pip === false) sw?.setAttribute('aria-checked', 'false'); else setTimeout(start, 1800);
})();
