/* Rakshith portfolio v3 — home interactions. No dependencies. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const sysReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const motionOK = () => root.dataset.motion !== 'off' && !sysReduce.matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const wait = (ms) => new Promise(r => setTimeout(r, ms));

  /* ---------- toast ---------- */
  const toast = $('.toast');
  let toastT;
  const say = (msg) => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('show'), 2200); };

  /* ---------- accessibility panel ---------- */
  const store = () => { try { return JSON.parse(localStorage.getItem('rk-a11y') || '{}'); } catch { return {}; } };
  const save = (o) => { try { localStorage.setItem('rk-a11y', JSON.stringify({ ...store(), ...o })); } catch {} };
  const a11yBtn = $('.a11y-btn'), a11yPanel = $('#a11y-panel');
  const syncA11y = () => {
    $('[data-set="motion"]').setAttribute('aria-checked', String(root.dataset.motion !== 'off'));
    $('[data-set="contrast"]').setAttribute('aria-checked', String(root.dataset.contrast === 'high'));
    $$('.seg button').forEach(b => b.setAttribute('aria-pressed', String((root.dataset.text || '') === b.dataset.text)));
  };
  syncA11y();
  const closeA11y = () => { a11yPanel.hidden = true; a11yBtn.setAttribute('aria-expanded', 'false'); };
  a11yBtn.addEventListener('click', () => {
    const open = a11yPanel.hidden;
    a11yPanel.hidden = !open; a11yBtn.setAttribute('aria-expanded', String(open));
    if (open) { setMenu(false); $('.switch', a11yPanel).focus(); }
  });
  $('[data-set="motion"]').addEventListener('click', () => {
    const off = root.dataset.motion !== 'off';
    if (off) root.dataset.motion = 'off'; else delete root.dataset.motion;
    save({ motion: !off }); syncA11y(); say(off ? 'Motion off. Calm mode.' : 'Motion back on.');
  });
  $('[data-set="contrast"]').addEventListener('click', () => {
    const on = root.dataset.contrast !== 'high';
    if (on) root.dataset.contrast = 'high'; else delete root.dataset.contrast;
    save({ contrast: on }); syncA11y();
  });
  $$('.seg button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.text) root.dataset.text = b.dataset.text; else delete root.dataset.text;
    save({ text: b.dataset.text }); syncA11y(); fitSel(); moveBlob();
  }));
  document.addEventListener('click', (e) => { if (!a11yPanel.hidden && !a11yPanel.contains(e.target) && !a11yBtn.contains(e.target)) closeA11y(); });

  /* ---------- floating header ---------- */
  const hdr = $('#hdr'), nav = $('#hdr-nav'), blob = $('.hdr__blob'), menuBtn = $('.hdr__menu');
  const navLinks = $$('a', nav);
  function setMenu(open) { hdr.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); }
  menuBtn.addEventListener('click', () => setMenu(!hdr.classList.contains('open')));
  navLinks.forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', (e) => { if (!hdr.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (hdr.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    if (!a11yPanel.hidden) { closeA11y(); a11yBtn.focus(); }
  });

  // the dark pill slides to the active section, and previews where you hover
  let activeLink = null;
  function blobTo(a) {
    if (!a) { nav.classList.remove('has-blob'); return; }
    blob.style.width = a.offsetWidth + 'px';
    blob.style.transform = `translateX(${a.offsetLeft}px)`;
    nav.classList.add('has-blob');
  }
  function moveBlob() { blobTo(activeLink); navLinks.forEach(l => l.classList.toggle('on', l === activeLink)); }
  navLinks.forEach(a => {
    a.addEventListener('pointerenter', () => { blobTo(a); navLinks.forEach(l => l.classList.toggle('on', l === a)); });
  });
  nav.addEventListener('pointerleave', moveBlob);
  addEventListener('resize', moveBlob);

  const label = $('.now__label');
  const secObs = new IntersectionObserver((ents) => {
    ents.forEach(en => {
      if (!en.isIntersecting) return;
      label.textContent = en.target.dataset.section;
      activeLink = navLinks.find(a => a.getAttribute('href') === '#' + en.target.id) || null;
      moveBlob();
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('[data-section]').forEach(s => secObs.observe(s));

  // the header holds still; only the thin progress line moves as you read
  const bar = $('.hdr__bar');
  let maxScroll = 1, queued = false, isScrolled = null;
  const drawScroll = () => {
    queued = false;
    const y = scrollY, on = y > 40;
    if (on !== isScrolled) hdr.classList.toggle('scrolled', isScrolled = on);
    bar.style.transform = `scaleX(${Math.min(1, y / maxScroll).toFixed(4)})`;
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(drawScroll); } };
  // the page height is only read when it changes, never while scrolling
  new ResizeObserver(() => { maxScroll = Math.max(1, root.scrollHeight - innerHeight); onScroll(); }).observe(document.body);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- hero: the selected word keeps changing, the box resizes to fit ---------- */
  const sel = $('.sel'), selDim = $('.sel__dim');
  const word = document.createElement('span'); word.className = 'sel__word';
  word.textContent = sel.firstChild.textContent; sel.firstChild.replaceWith(word);
  function fitSel() { const r = sel.getBoundingClientRect(); selDim.textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`; }
  document.fonts?.ready.then(fitSel); addEventListener('resize', fitSel); fitSel();
  const words = ['products', 'apps', 'websites', 'dashboards', 'systems'];
  // the hero only plays while it is on screen
  let heroOn = true;
  new IntersectionObserver((ents) => { heroOn = ents[ents.length - 1].isIntersecting; }).observe($('.hero'));
  let wi = 0;
  setInterval(async () => {
    if (!motionOK() || document.hidden || !heroOn) return;
    word.classList.add('out'); await wait(350);
    word.textContent = words[++wi % words.length]; fitSel();
    word.classList.remove('out');
  }, 2800);

  /* prompt bar: a brief comes in, the human decides */
  const prompts = [
    { q: 'Make onboarding feel less like paperwork', out: ['12 layouts', 'Kept 1', 'Tested with 5 users', '✓ 7 steps → 3'] },
    { q: 'Write an empty state that doesn\u2019t feel empty', out: ['20 variants', 'Deleted 19', '✓ Shipped the human one'] },
    { q: 'Make sense of 38 interview notes', out: ['6 themes', 'Challenged 2', '✓ The real problem: theme 4'] },
  ];
  const pText = $('.prompt__text'), pOut = $('.prompt__out');
  let pi = 0;
  const chip = (o) => { const s = document.createElement('span'); s.textContent = o; if (o.startsWith('✓')) s.className = 'ok'; pOut.append(s); };

  // hold room for the longest word and the longest prompt, so the hero never pushes the page up and down
  const title = $('.hero__title'), promptBox = $('.prompt');
  let roomFor = 0;
  const holdRoom = () => {
    if (innerWidth === roomFor) return;
    roomFor = innerWidth;
    const wasWord = word.textContent, wasText = pText.textContent, wasOut = [...pOut.childNodes];
    title.style.minHeight = promptBox.style.minHeight = '';
    let th = 0, ph = 0;
    for (const w of words) { word.textContent = w; th = Math.max(th, title.offsetHeight); }
    for (const p of prompts) { pText.textContent = p.q; pOut.replaceChildren(); p.out.forEach(chip); ph = Math.max(ph, promptBox.offsetHeight); }
    word.textContent = wasWord; pText.textContent = wasText; pOut.replaceChildren(...wasOut);
    title.style.minHeight = th + 'px'; promptBox.style.minHeight = ph + 'px';
  };
  const holdAgain = () => { roomFor = 0; holdRoom(); };
  holdRoom(); addEventListener('resize', holdRoom);
  document.fonts?.ready.then(holdAgain);
  $$('.seg button').forEach(b => b.addEventListener('click', () => requestAnimationFrame(holdAgain)));

  async function runPrompt() {
    while (!heroOn || document.hidden) await wait(400);
    const p = prompts[pi++ % prompts.length];
    pOut.innerHTML = '';
    if (!motionOK()) { pText.textContent = p.q; p.out.forEach(chip); await wait(6000); return runPrompt(); }
    pText.textContent = '';
    for (const ch of p.q) { pText.textContent += ch; await wait(28 + Math.random() * 40); }
    await wait(500);
    for (const o of p.out) { chip(o); await wait(650); }
    await wait(2600);
    runPrompt();
  }
  runPrompt();

  /* hero glow + gentle parallax follow the pointer */
  const hero = $('.hero'), glow = $('.hero__glow');
  const desk = $('#desk'), objs = $$('.obj', desk);
  if (finePointer) hero.addEventListener('pointermove', (e) => {
    if (!motionOK()) return;
    const r = hero.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    glow.style.setProperty('--gx', x + 'px'); glow.style.setProperty('--gy', y + 'px');
    const nx = x / r.width - .5, ny = y / r.height - .5;
    objs.forEach((o, i) => {
      if (o.classList.contains('dragging')) return;
      const depth = 6 + (i % 4) * 5;
      o.style.setProperty('--px', (nx * -depth).toFixed(1) + 'px');
      o.style.setProperty('--py', (ny * -depth).toFixed(1) + 'px');
    });
  });

  /* ---------- the desk: drag, arrow keys, tidy / scatter ---------- */
  let mode = 'mess';
  const place = (o, x, y, r) => { o.style.setProperty('--x', x); o.style.setProperty('--y', y); o.style.setProperty('--r', r); o.dataset.cx = x; o.dataset.cy = y; };
  const layout = () => objs.forEach(o => mode === 'mess' ? place(o, o.dataset.x, o.dataset.y, o.dataset.r) : place(o, o.dataset.tx, o.dataset.ty, o.dataset.tr));
  // on narrow screens the desk is its own block, so re-map the x range to use the full width
  const narrow = matchMedia('(max-width: 900px)');
  const remap = () => objs.forEach(o => {
    if (!o.dataset.ox) { o.dataset.ox = o.dataset.x; o.dataset.otx = o.dataset.tx; }
    const m = (v) => narrow.matches ? String(Math.round(14 + (v - 58) * 1.85)) : v;
    o.dataset.x = m(+o.dataset.ox); o.dataset.tx = m(+o.dataset.otx);
  });
  remap(); layout();
  narrow.addEventListener('change', () => { remap(); layout(); });
  let z = 10;
  objs.forEach(o => {
    let sx, sy, ox, oy;
    o.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      o.setPointerCapture(e.pointerId); o.classList.add('dragging'); o.style.zIndex = ++z;
      sx = e.clientX; sy = e.clientY; ox = +o.dataset.cx; oy = +o.dataset.cy;
    });
    o.addEventListener('pointermove', (e) => {
      if (!o.classList.contains('dragging')) return;
      const r = desk.getBoundingClientRect();
      const nx = Math.max(2, Math.min(98, ox + (e.clientX - sx) / r.width * 100));
      const ny = Math.max(0, Math.min(92, oy + (e.clientY - sy) / r.height * 100));
      place(o, nx.toFixed(2), ny.toFixed(2), o.style.getPropertyValue('--r'));
    });
    const end = () => o.classList.remove('dragging');
    o.addEventListener('pointerup', end); o.addEventListener('pointercancel', end);
    o.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 6 : 2; let x = +o.dataset.cx, y = +o.dataset.cy;
      if (e.key === 'ArrowLeft') x -= step; else if (e.key === 'ArrowRight') x += step;
      else if (e.key === 'ArrowUp') y -= step; else if (e.key === 'ArrowDown') y += step; else return;
      e.preventDefault(); o.style.zIndex = ++z;
      place(o, Math.max(2, Math.min(98, x)), Math.max(0, Math.min(92, y)), o.style.getPropertyValue('--r'));
    });
  });
  $$('.tool').forEach(t => t.addEventListener('click', () => {
    mode = t.dataset.mode;
    $$('.tool').forEach(b => b.setAttribute('aria-pressed', String(b === t)));
    layout(); say(mode === 'tidy' ? 'Tidied. Feels good, right?' : 'Back to creative chaos.');
  }));

  /* ---------- magnetic buttons ---------- */
  if (finePointer) $$('.mag').forEach(b => {
    b.addEventListener('pointermove', (e) => {
      if (!motionOK()) return;
      const r = b.getBoundingClientRect();
      b.style.translate = `${((e.clientX - r.left) / r.width - .5) * 10}px ${((e.clientY - r.top) / r.height - .5) * 8}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });

  /* ---------- headline words rise in ---------- */
  $$('.sec-head h2, .contact__card h2').forEach(h => {
    let d = 0;
    const wrapText = (node) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'sw';
            const i = document.createElement('span'); i.textContent = part; i.style.setProperty('--d', d++);
            w.append(i); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') wrapText(n);
      });
    };
    wrapText(h);
  });

  /* ---------- case data (used by the deck and the story modal) ---------- */
  const cases = {
    pos: { brand: 'OneHubPOS', kicker: 'OneHubPOS · White-label POS · 2024–25', href: 'work/pos.html', img: 'assets/img/pos-1.jpg', alt: 'POS checkout screens', steps: [
      ['The brief', 'A POS that works for a café and a clothing store, under anyone\u2019s logo.', 'OneHubPOS sells point-of-sale systems to retailers and restaurants, and partners resell it under their own brand. The old interface slowed staff at the counter, let stock drift out of sync, and was painful to rebrand.'],
      ['What was underneath', 'Every extra tap is a longer queue.', 'Watching real cashiers made it obvious: checkout speed is everything, stock has to update itself, and white-label isn\u2019t a nice-to-have. Partners won\u2019t sell a POS that doesn\u2019t carry their brand.'],
      ['What I did', 'One modular system, two modes, any brand.', 'A component system that flexes between retail and restaurant. Category navigation, quick actions and split payments on a single screen. Themeable tokens, so a partner\u2019s brand applies itself.'],
      ['What changed', '30% faster checkouts in usability testing.', 'Tested with retail and restaurant staff on real devices, then tuned hit areas, button placement and feedback. New staff picked it up faster thanks to consistent patterns.'],
      ['My role', 'UI/UX designer, from counter-side research to the final pixel.', 'Interviews, observation, surveys, flows, the design system, prototypes and usability tests.'],
    ] },
    hrms: { brand: 'Sagous Software', kicker: 'Sagous · HRMS · Web + Android · 2023', href: 'work/hrms.html', img: 'assets/img/hrms-1.jpg', alt: 'HRMS mobile screens', steps: [
      ['The brief', 'An HR system every company can make its own.', 'Sagous wanted an HRMS it could sell to many businesses. Off-the-shelf tools were rigid and hard to bend to each company\u2019s workflows, branding and policies.'],
      ['What was underneath', 'Month-end shouldn\u2019t mean chasing approvals.', 'HR managers lost days to manual approvals and cluttered competitor tools. What they needed was adaptable workflows, clear navigation and a self-service portal employees would actually open.'],
      ['What I did', 'Simplify first, then make it flexible.', 'Configurable interfaces each company can tailor to its policies and brand. Clear paths for leave, payroll and records, and mobile-first self-service for check-in, leave and payslips.'],
      ['What changed', '30% faster HR workflows, with less manual effort.', 'White-label flexibility drove adoption across client companies, and remote employees finally got a mobile experience worth using.'],
      ['My role', 'The only designer, end to end.', 'Research, competitor teardown, flows, wireframes, prototypes and final UI for web and mobile, in agile sprints.'],
    ] },
    merchant: { brand: 'OneHubPOS', kicker: 'OneHubPOS · Merchant app · iOS + Android · 2024', href: 'work/merchant.html', img: 'assets/img/merchant-1.jpg', alt: 'Merchant app screens', steps: [
      ['The brief', 'Take the back office off the desk.', 'Merchants were tied to a desktop back office for small jobs: changing a price, checking stock, seeing how the day went.'],
      ['What was underneath', 'Managers are always on their feet.', 'They wanted instant access to the few numbers that matter (sales, voids, refunds, stock) and charts instead of tables to spot a bad day early.'],
      ['What I did', 'A tile-based store hub in their pocket.', 'Employee profiles and a time clock, in-app menu and inventory editing, and multi-store switching with date-range reports.'],
      ['What changed', '4-in-1: menu, stock, staff and sales in one app.', 'Menu and product edits no longer need the back office, and owners track performance across every location from one screen.'],
      ['My role', 'UI/UX designer.', 'User interviews and surveys, reporting needs, flows, dashboards and data visualisation, then test-and-iterate rounds.'],
    ] },
    delivery: { brand: 'Mylapore Express', kicker: 'Mylapore Express · Driver app · 2024', href: 'work/delivery.html', img: 'assets/img/delivery-1.jpg', alt: 'Driver app screens', steps: [
      ['The brief', 'The driver app is where promises are kept or broken.', 'Drivers lost time to unclear order details, shaky navigation and awkward customer contact. Every wasted minute meant fewer deliveries and lower earnings.'],
      ['What was underneath', '\u201CLeave it at the door, don\u2019t call\u201D is a requirement.', 'Riding along with drivers showed three priorities: efficiency, earnings and zero hassle. Hidden instructions and difficult handovers caused most of the pain.'],
      ['What I did', 'Instructions first, next stop automatic.', 'A day view of numbered stops with a map toggle, order details that put instructions and contact first, photo proof of delivery, and auto-redirect to the next order.'],
      ['What changed', '0 taps from \u201Cdelivered\u201D to the next order.', 'Photo and note proof built trust, and instructions surfaced up front meant fewer calls and fewer mistakes.'],
      ['My role', 'UX designer, from the passenger seat.', 'Driver interviews, ride-alongs, usage-data review, flows and UI, then iteration on post-launch feedback.'],
    ] },
    ledger: { brand: 'Ledger', kicker: 'Ledger · Web app · Self-initiated concept · 4 weeks', href: 'work/ledger.html', img: 'assets/img/ledger/10-hifi-annotated.jpg', alt: 'Ledger dashboard, annotated', steps: [
      ['The brief', 'Splitting rent shouldn\u2019t end friendships.', 'Flatmates and couples split rent, groceries and bills all the time. Their tools hide behind paywalls, force everyone to sign up, or show balances nobody trusts, so they fall back on spreadsheets.'],
      ['What was underneath', 'People don\u2019t dispute amounts. They dispute balances they can\u2019t trace.', 'Desk research across app reviews and published surveys: 83% of UK house-sharers have disagreed with housemates, and one reviewer simply said \u201CI don\u2019t believe the reconciliations.\u201D'],
      ['What I did', 'Show the maths, everywhere.', 'A dashboard with one number and its working shown, an add-expense sheet with equal, share, percentage or exact splits, guest members who never need an account, and no daily limits.'],
      ['What changed', '8 IOUs become 2 payments.', 'Smart settle-up simplifies the debts and links straight to UPI. It\u2019s a concept, so next comes testing with 5 flat groups: can they explain their balance without help?'],
      ['My role', 'Solo designer, end to end.', 'Desk research, competitive audit, proto-personas, journey map, user flow and IA, wireframes, hi-fi screens and a visual language.'],
    ] },
    verify: { brand: 'Verify or Accept?', kicker: 'UX research · Self-initiated study · 3 weeks', href: 'work/verify.html', img: 'assets/img/verify/05-say-do-gap.jpg', alt: 'Chart comparing how many people say they verify AI answers with how many actually do', steps: [
      ['The brief', 'When does Gen Z check an AI answer, and when do they just accept it?', 'AI answers now sit inside search, homework and social feeds. Product teams lack a clear model of what makes someone stop and verify.'],
      ['What was underneath', 'They say they check. They mostly don\u2019t.', '62% of Gen Z say they verify AI answers, yet only 7.7% always follow the links. Citations raised trust even when they were fake.'],
      ['What I did', 'Turned 13 statistics into one framework.', 'A literature review across Pew, Reuters Institute, Common Sense Media and academic papers, then an affinity map, a stakes \u00D7 uncertainty trust framework and four behavioural archetypes.'],
      ['What changed', 'Six design principles for AI products.', 'Show uncertainty, make checking cheap, earn citations. Plus an interview guide, so the next phase can test the framework with real people.'],
      ['My role', 'Solo UX researcher.', 'Research questions, source selection, synthesis and the framework, with weaker evidence clearly labelled as weaker.'],
    ] },
    clinic: { brand: 'Clinic Copilot', kicker: 'AI & conversational UX · Self-initiated concept · 4 weeks', href: 'work/clinic.html', img: 'assets/img/clinic/08-hifi-patient.jpg', alt: 'Patient booking screens, including the red-flag screen', steps: [
      ['The brief', 'Take the 8 am phone queue off a small clinic.', 'Patients queue on the phone to book, and receptionists who aren\u2019t clinically trained end up judging urgency under pressure.'],
      ['What was underneath', 'Chatbots can sound confident and still be wrong.', 'Only half of patients find it easy to reach their practice by phone, many older patients refuse online-only access, and an AI health tool under-triaged half of emergencies in one study.'],
      ['What I did', 'Decided where the AI must not decide.', 'A rule-based red-flag layer above the AI, confidence tiers that hand over to a person, \u201CPerson\u201D pinned on every screen, voice parity for the phone line, and a reception console that shows context.'],
      ['What changed', 'Handoff became the product, not an error.', 'The receptionist sees the transcript, the reason and the promise the AI made, with slots held until a human confirms. Next: clinician sign-off and tests with patients and staff.'],
      ['My role', 'Solo product designer.', 'Desk research, risk review, conversation rules and flows, patient screens, the staff console, and voice and accessibility guidelines.'],
    ] },
    civic: { brand: 'Civic Pay', kicker: 'Redesign & accessibility · Self-initiated concept · 3 weeks', href: 'work/civic.html', img: 'assets/img/civic/07-hifi-screens.jpg', alt: 'Four redesigned screens: find, check, pay, confirm', steps: [
      ['The brief', 'Paying a fine shouldn\u2019t need perfect eyesight, a laptop, or luck.', 'A typical city \u201Cpay a parking ticket\u201D flow, redesigned for older adults, screen-reader users and people paying on their phone at 3 am.'],
      ['What was underneath', 'Every step had a trap.', 'A WCAG 2.2 and heuristic audit found a CAPTCHA, placeholder-only labels, a hidden fee, a vendor redirect, timeouts and PDF-only receipts.'],
      ['What I did', 'Nine steps down to four screens.', 'Find your ticket, check it with the full total up front, pay without leaving the site, and get an SMS receipt. One question per page, 44px targets, clear errors.'],
      ['What changed', 'Removing things beat adding them.', 'No CAPTCHA, no redirect, no surprise fees, a calmer default for everyone. Next: moderated sessions with screen-reader users and adults over 65.'],
      ['My role', 'Solo UX designer.', 'Audit, proto-personas, task flows, wireframes, hi-fi screens and an annotated accessibility spec for developers.'],
    ] },
  };

  /* ---------- work deck: deals itself out, cards tilt toward the pointer ---------- */
  const decks = $$('.deck'), dcards = $$('.dcard');
  let dealT;
  const deal = (d) => {
    clearTimeout(dealT);
    d.classList.remove('fan', 'settled'); void d.offsetWidth;
    d.classList.add('fan');
    dealT = setTimeout(() => d.classList.add('settled'), 1300);
  };
  const deckObs = new IntersectionObserver((ents) => {
    if (!ents[0].isIntersecting) return;
    deckObs.disconnect(); deal(decks[0]);
  }, { threshold: .35 });
  deckObs.observe(decks[0]);
  // client / self-initiated switch: the pill slides, the new deck deals itself out
  const sw = $('.deck-switch'), swPill = $('.deck-switch__pill');
  const movePill = () => { const on = $('[aria-selected="true"]', sw); swPill.style.width = on.offsetWidth + 'px'; swPill.style.transform = `translateX(${on.offsetLeft}px)`; };
  document.fonts?.ready.then(movePill); addEventListener('resize', movePill); movePill();
  dcards.forEach(c => {
    const btn = $('.dcard__btn', c);
    btn.addEventListener('click', () => openStory(c.dataset.case, btn));
    if (!finePointer) return;
    c.addEventListener('pointermove', (e) => {
      if (!motionOK() || !c.closest('.deck').classList.contains('settled')) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--ty', (((e.clientX - r.left) / r.width - .5) * 6).toFixed(1) + 'deg');
      c.style.setProperty('--tx', (((e.clientY - r.top) / r.height - .5) * -10).toFixed(1) + 'deg');
    });
    c.addEventListener('pointerleave', () => { c.style.removeProperty('--tx'); c.style.removeProperty('--ty'); });
  });

  /* numbers count up when they come into view */
  const countObs = new IntersectionObserver((ents) => ents.forEach(en => {
    if (!en.isIntersecting) return;
    countObs.unobserve(en.target);
    const b = en.target, to = +b.dataset.count, suf = b.dataset.suffix || '';
    if (!motionOK()) { b.textContent = to + suf; return; }
    const t0 = performance.now(), dur = 1400;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(to * e) + suf; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  $$('[data-count]').forEach(b => countObs.observe(b));

  /* ---------- story modal ---------- */
  const story = $('#story'), sCard = $('.story__card');
  let sKey, sIdx = 0, lastFocus;
  const renderStory = () => {
    const d = cases[sKey], st = d.steps[sIdx];
    $('.story__brand').textContent = d.brand;
    const shot = $('.story__shot img'); if (shot.getAttribute('src') !== d.img) shot.src = d.img; shot.alt = d.alt;
    $('.story__kicker').textContent = d.kicker;
    $('.story__big').textContent = String(sIdx + 1).padStart(2, '0');
    $('.story__step').textContent = st[0];
    $('.story__label').textContent = st[0];
    $('.story__h').textContent = st[1];
    $('.story__p').textContent = st[2];
    $('.story__count').textContent = `${sIdx + 1} / ${d.steps.length}`;
    $('.story__full').href = d.href;
    $('.story__bars').innerHTML = d.steps.map((_, i) => `<i class="${i <= sIdx ? 'on' : ''}"></i>`).join('');
    $('.story__prev').disabled = sIdx === 0;
    $('.story__next').disabled = sIdx === d.steps.length - 1;
  };
  const go = (dir) => {
    const n = sIdx + dir; if (n < 0 || n >= cases[sKey].steps.length) return;
    if (!motionOK()) { sIdx = n; renderStory(); return; }
    story.classList.add('swap'); setTimeout(() => { sIdx = n; renderStory(); story.classList.remove('swap'); }, 200);
  };
  function openStory(key, from) {
    sKey = key; sIdx = 0; lastFocus = from || document.activeElement; renderStory();
    story.hidden = false; document.body.style.overflow = 'hidden';
    $('.story__x').focus();
  }
  const closeStory = () => { story.hidden = true; document.body.style.overflow = ''; lastFocus?.focus(); };
  $('.story__prev').addEventListener('click', () => go(-1));
  $('.story__next').addEventListener('click', () => go(1));
  $$('[data-close]', story).forEach(el => el.addEventListener('click', closeStory));
  story.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeStory(); }
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'Tab') {
      const f = $$('button:not(:disabled), a[href]', sCard); const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  let tx0 = null;
  sCard.addEventListener('touchstart', (e) => { tx0 = e.touches[0].clientX; }, { passive: true });
  sCard.addEventListener('touchend', (e) => { if (tx0 == null) return; const dx = e.changedTouches[0].clientX - tx0; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); tx0 = null; });

  /* ---------- tab groups (roving tabindex) ---------- */
  function tabGroup(list, onPick) {
    const tabs = $$('[role=tab]', list);
    const pick = (t, focus) => {
      tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
      if (focus) t.focus();
      onPick?.(tabs.indexOf(t));
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', (e) => {
        const k = e.key; let n = null;
        if (k === 'ArrowRight') n = (i + 1) % tabs.length; else if (k === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        else if (k === 'Home') n = 0; else if (k === 'End') n = tabs.length - 1;
        if (n != null) { e.preventDefault(); pick(tabs[n], true); }
      });
    });
    return { tabs, pick };
  }

  /* process steps: each step has its own segment; the active one fills like a story timer,
     then the next step plays. Hover or offscreen pauses it; any click or key hands control to the visitor. */
  const stepsEl = $('.steps');
  let inView = false;
  const steps = tabGroup(stepsEl, (i) => {
    const all = $$('[role=tab]', stepsEl);
    all.forEach((t, j) => t.classList.toggle('done', j < i));
    if (stepsEl.scrollWidth > stepsEl.clientWidth + 2) stepsEl.scrollTo({ left: all[i].offsetLeft - all[0].offsetLeft, behavior: motionOK() ? 'smooth' : 'auto' });
  });
  // every step takes the height of the tallest one, so auto-play never moves the page under your thumb
  let evenW = 0;
  const evenSteps = () => {
    if (innerWidth === evenW) return; evenW = innerWidth;
    const ps = steps.tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
    const was = ps.map(p => p.hidden);
    ps.forEach(p => { p.style.minHeight = ''; p.hidden = false; });
    const h = Math.max(...ps.map(p => p.offsetHeight));
    ps.forEach((p, i) => { p.hidden = was[i]; p.style.minHeight = h + 'px'; });
  };
  evenSteps(); addEventListener('resize', evenSteps);
  document.fonts?.ready.then(() => { evenW = 0; evenSteps(); });
  $$('[data-text]').forEach(b => b.addEventListener('click', () => { evenW = 0; requestAnimationFrame(evenSteps); }));
  const stopPlay = () => stepsEl.classList.remove('playing');
  if (motionOK()) stepsEl.classList.add('playing', 'paused');
  stepsEl.addEventListener('pointerdown', stopPlay);
  stepsEl.addEventListener('keydown', stopPlay);
  stepsEl.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') stepsEl.classList.add('paused'); });
  stepsEl.addEventListener('pointerleave', () => { if (inView && !document.hidden) stepsEl.classList.remove('paused'); });
  new IntersectionObserver((ents) => { inView = ents[0].isIntersecting; stepsEl.classList.toggle('paused', !inView); }, { threshold: .35 }).observe($('#process'));
  document.addEventListener('visibilitychange', () => stepsEl.classList.toggle('paused', document.hidden || !inView));
  stepsEl.addEventListener('animationend', (e) => {
    if (e.animationName !== 'segfill' || !stepsEl.classList.contains('playing')) return;
    const cur = steps.tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    steps.pick(steps.tabs[(cur + 1) % steps.tabs.length]);
  });

  tabGroup($('.tabs'));
  tabGroup(sw, (i) => { movePill(); deal(decks[i]); });

  /* rule 01 · lens */
  const lens = $('#lens');
  const setLens = (pct) => { pct = Math.max(8, Math.min(92, pct)); lens.style.setProperty('--lx', pct + '%'); lens.setAttribute('aria-valuenow', Math.round(pct)); };
  let lensDrag = false;
  const lensAt = (e) => { const r = lens.getBoundingClientRect(); setLens((e.clientX - r.left) / r.width * 100); };
  lens.addEventListener('pointerdown', (e) => { lensDrag = true; lens.setPointerCapture(e.pointerId); lensAt(e); });
  lens.addEventListener('pointermove', (e) => { if (lensDrag || e.pointerType === 'mouse') lensAt(e); });
  lens.addEventListener('pointerup', () => { lensDrag = false; });
  lens.addEventListener('keydown', (e) => {
    const cur = +lens.getAttribute('aria-valuenow');
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setLens(cur + 6); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setLens(cur - 6); }
  });
  setLens(12);

  /* rule 02 · stakes scale */
  const stakes = [
    ['Renaming 200 Figma layers', 'Automate it. You can undo it.'],
    ['Writing 20 microcopy variants', 'Let the machine draft. You pick.'],
    ['Summarising user interviews', 'Machine suggests. You check the quotes.'],
    ['Changing a sign-up flow', 'Machine advises. People test it.'],
    ['Deleting a customer’s account', 'The human decides. Full stop.'],
  ];
  const stake = $('#stake'), beam = $('.scale__beam'), panL = $('.pan.l'), panR = $('.pan.r');
  const setStake = () => {
    const v = +stake.value, a = -14 + v * 7;
    beam.setAttribute('transform', `rotate(${a} 160 44)`);
    panL.setAttribute('transform', `rotate(${-a} 40 44)`);
    panR.setAttribute('transform', `rotate(${-a} 280 44)`);
    $('.scale__task').textContent = stakes[v][0];
    $('.scale__verdict').textContent = stakes[v][1];
    stake.setAttribute('aria-valuetext', stakes[v][0]);
  };
  stake.addEventListener('input', setStake); setStake();

  /* rule 03 · live WCAG contrast */
  const cx = $('#cx');
  const lum = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  const setCx = () => {
    const g = Math.round(+cx.value / 100 * 235);
    $('#cx-preview').style.setProperty('--cx', `rgb(${g},${g},${g})`);
    const ratio = 1.05 / (lum(g) + .05);
    $('#cx-ratio').textContent = ratio.toFixed(1) + ' : 1';
    const pass = ratio >= 4.5, b = $('#cx-badge');
    b.textContent = pass ? 'Passes AA' : (ratio >= 3 ? 'Large text only' : 'Fails AA');
    b.className = pass ? 'pass' : 'fail';
    cx.setAttribute('aria-valuetext', `Contrast ${ratio.toFixed(1)} to 1, ${b.textContent}`);
  };
  cx.addEventListener('input', setCx); setCx();

  /* rule 04 · versions */
  const vers = $$('.ver__card'); let vTop = 0;
  const setVers = () => vers.forEach((c, i) => c.dataset.pos = String((i - vTop + vers.length) % vers.length));
  setVers();
  $('#ver-next').addEventListener('click', () => { vTop = (vTop + 1) % vers.length; setVers(); $('#ver-live').textContent = vers[vTop].textContent; });

  /* ---------- contact: a soft spotlight follows you ---------- */
  const cCard = $('#contact-card'), spot = $('.contact__spot');
  if (finePointer) cCard.addEventListener('pointermove', (e) => {
    const r = cCard.getBoundingClientRect();
    spot.style.setProperty('--sx', (e.clientX - r.left) + 'px');
    spot.style.setProperty('--sy', (e.clientY - r.top) + 'px');
  });

  /* ---------- copy email, clock, year ---------- */
  $$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); say('Email copied. Talk soon?'); }
    catch { say(b.dataset.copy); }
  }));
  const clock = $('#clock');
  const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date()) + ' in Chennai (IST)'; };
  tick(); setInterval(tick, 30000);
  $('#year').textContent = new Date().getFullYear();

  /* ---------- reveal on scroll ---------- */
  const rv = $$('.sec-head, .tally, .route li, .contact__card, .panel, .tabs, .steps, .step, .deck__hint');
  rv.forEach(el => el.classList.add('rv'));
  const rvObs = new IntersectionObserver((ents) => ents.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); rvObs.unobserve(en.target); } }), { rootMargin: '0px 0px -10% 0px' });
  rv.forEach(el => rvObs.observe(el));

  /* ---------- cursor (fine pointers only) ---------- */
  if (finePointer) {
    const cur = $('.cursor'); let cxp = 0, cyp = 0, x = 0, y = 0;
    addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; cur.classList.add('ready'); }, { passive: true });
    const loop = () => { cxp += (x - cxp) * .22; cyp += (y - cyp) * .22; cur.style.transform = `translate(${cxp}px,${cyp}px)`; requestAnimationFrame(loop); };
    loop();
    document.addEventListener('pointerover', (e) => {
      const big = e.target.closest('.dcard');
      cur.classList.toggle('big', !!big);
      cur.classList.toggle('hov', !big && !!e.target.closest('a, button, .obj, input, .lens'));
    });
    document.addEventListener('pointerleave', () => cur.classList.remove('ready'));
  }
})();

/* career path: rows glide open and closed, and only one stays open at a time */
(() => {
  const rows = [...document.querySelectorAll('.route details')];
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
  const EASE = 'cubic-bezier(.22,1,.36,1)';
  const anims = new WeakMap();

  const animate = (d, opening) => {
    const body = d.querySelector('p');
    anims.get(d)?.cancel();
    if (calm()) { d.open = opening; d.classList.toggle('is-open', opening); return; }
    if (opening) d.open = true;
    d.classList.toggle('is-open', opening);
    const full = body.scrollHeight, pb = getComputedStyle(body).paddingBottom;
    const shut = { height: '0px', paddingBottom: '0px', opacity: 0, transform: 'translateY(-6px)' };
    const shown = { height: (opening ? full : body.getBoundingClientRect().height) + 'px', paddingBottom: pb, opacity: 1, transform: 'none' };
    const a = body.animate(opening ? [shut, shown] : [shown, shut],
      { duration: opening ? 520 : 380, easing: EASE });
    body.style.overflow = 'hidden';
    anims.set(d, a);
    a.onfinish = () => { body.style.overflow = ''; if (!opening) d.open = false; anims.delete(d); };
    a.oncancel = () => { body.style.overflow = ''; };
  };

  rows.forEach(d => {
    d.removeAttribute('name'); // we handle "one at a time" ourselves so closing can animate too
    d.querySelector('summary').addEventListener('click', (e) => {
      e.preventDefault();
      const opening = !d.classList.contains('is-open');
      if (opening) rows.forEach(o => { if (o !== d && o.classList.contains('is-open')) animate(o, false); });
      animate(d, opening);
    });
  });
})();

/* toolkit keyboard: hover, tap or arrow to a key and the screen explains it */
(() => {
  const kb = document.getElementById('kb');
  if (!kb) return;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
  const screen = kb.querySelector('.kb__screen');
  const [cat, name, note] = screen.children;
  const rows = [...kb.querySelectorAll('.kb__row')];
  const mods = [...kb.querySelectorAll('.key--mod')];
  const keys = [...kb.querySelectorAll('.key:not(.key--mod)')];

  const show = (c, n, t) => {
    if (name.textContent === n) return;
    cat.textContent = c; name.textContent = n; note.textContent = t;
    screen.classList.remove('tick'); void screen.offsetWidth; screen.classList.add('tick');
  };
  const press = (k) => {
    keys.forEach(o => { o.classList.toggle('on', o === k); o.tabIndex = o === k ? 0 : -1; });
    show(k.dataset.cat || k.closest('.kb__row').querySelector('.key--mod').textContent, k.textContent, k.dataset.note);
  };
  const light = (m) => {
    const on = m && m.getAttribute('aria-pressed') !== 'true';
    mods.forEach(o => o.setAttribute('aria-pressed', String(on && o === m)));
    kb.classList.toggle('lit', !!on);
    rows.forEach(r => r.classList.toggle('lit', !!on && r.contains(m)));
    if (!on) return;
    keys.forEach(o => o.classList.remove('on'));
    show(m.textContent, `${m.parentElement.querySelectorAll('.key').length - 1} tools`, m.dataset.note);
  };

  keys.forEach((k, i) => {
    k.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') press(k); });
    k.addEventListener('focus', () => press(k));
    k.addEventListener('click', () => press(k));
    k.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      const to = step ? (i + step + keys.length) % keys.length : e.key === 'Home' ? 0 : e.key === 'End' ? keys.length - 1 : null;
      if (to === null) return;
      e.preventDefault(); keys[to].focus(); press(keys[to]);
    });
  });
  mods.forEach(m => m.addEventListener('click', () => light(m)));

  // a quick ripple across the keys the first time the board comes into view
  const io = new IntersectionObserver((ents) => {
    if (!ents[0].isIntersecting) return;
    io.disconnect();
    if (calm()) return;
    keys.forEach((k, i) => setTimeout(() => { k.classList.add('wave'); setTimeout(() => k.classList.remove('wave'), 160); }, i * 28));
  }, { threshold: .3 });
  io.observe(kb);
})();
