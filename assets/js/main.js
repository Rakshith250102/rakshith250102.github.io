/* Venkatarakshith — portfolio interactions (no dependencies) */
(() => {
  const doc = document.documentElement;
  doc.classList.add("js");
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;

  /* ---------- Nav: stays put, gains a shadow on scroll ---------- */
  const nav = $(".nav");
  let wasDown = false;
  addEventListener("scroll", () => {
    const y = scrollY;
    if ((y > 20) !== wasDown) nav?.classList.toggle("is-scrolled", wasDown = y > 20);
  }, { passive: true });

  const toggle = $(".nav__toggle");
  toggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  $$(".nav__links a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("is-open");
    toggle?.setAttribute("aria-expanded", "false");
  }));

  /* ---------- Figma-style cursor ---------- */
  if (fine && !reduce) {
    const c = document.createElement("div");
    c.className = "cursor";
    c.setAttribute("aria-hidden", "true");
    c.innerHTML = '<svg width="18" height="20" viewBox="0 0 18 20"><path d="M1 1l15 7.2-6.6 1.9L6.4 17z" fill="#2944ff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg><span class="cursor__label">You</span>';
    document.body.appendChild(c);
    doc.classList.add("has-cursor");
    const label = $(".cursor__label", c);
    let x = -100, y = -100, raf;
    addEventListener("pointermove", e => {
      x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(() => { c.style.transform = `translate(${x}px, ${y}px)`; raf = null; });
    }, { passive: true });
    document.addEventListener("pointerleave", () => (c.style.opacity = 0));
    document.addEventListener("pointerenter", () => (c.style.opacity = 1));
    document.addEventListener("pointerover", e => {
      const t = e.target.closest("[data-cursor]");
      if (t) { label.textContent = t.dataset.cursor; c.classList.add("is-view"); }
      else if (e.target.closest("a, button")) { label.textContent = "Click"; c.classList.remove("is-view"); }
      else { label.textContent = "You"; c.classList.remove("is-view"); }
    });
  }

  /* ---------- Hero word rotator ---------- */
  const rot = $(".hero__rotator");
  if (rot) {
    const words = $$(":scope > span", rot);
    let i = 0;
    const fit = () => (rot.style.width = words[i].scrollWidth + "px");
    words[0].classList.add("is-active");
    document.fonts?.ready.then(fit); fit();
    addEventListener("resize", fit);
    if (!reduce && words.length > 1) setInterval(() => {
      const cur = words[i];
      cur.classList.remove("is-active"); cur.classList.add("is-out");
      setTimeout(() => cur.classList.remove("is-out"), 800);
      i = (i + 1) % words.length;
      words[i].classList.add("is-active");
      fit();
    }, 2800);
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  $$(".reveal").forEach(el => io.observe(el));

  /* ---------- Stacked work cards: shrink cards as the next one covers them ---------- */
  const cards = $$(".stack .card");
  const wide = matchMedia("(min-width: 861px)");
  if (cards.length && !reduce) {
    const onScroll = () => {
      if (!wide.matches) { cards.forEach(c => (c.style.transform = "")); return; }
      cards.forEach((card, idx) => {
        const next = cards[idx + 1];
        if (!next) return;
        const top = card.getBoundingClientRect().top;
        const nTop = next.getBoundingClientRect().top;
        const dist = Math.max(0, Math.min(1, 1 - (nTop - top) / innerHeight));
        card.style.transform = `scale(${1 - dist * 0.06})`;
        card.style.filter = `brightness(${1 - dist * 0.12})`;
      });
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Process story: sync steps / stage / text ---------- */
  const texts = $$(".story__text");
  if (texts.length) {
    const steps = $$(".story__steps li");
    const scenes = $$(".board__scene");
    const tag = $(".board__tag");
    const setActive = n => {
      texts.forEach((t, k) => t.classList.toggle("is-active", k === n));
      steps.forEach((s, k) => s.classList.toggle("is-active", k === n));
      scenes.forEach((s, k) => s.classList.toggle("is-active", k === n));
      if (tag) tag.textContent = `${String(n + 1).padStart(2, "0")} / ${String(texts.length).padStart(2, "0")} — ${texts[n].dataset.label}`;
    };
    setActive(0);
    const sio = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) setActive(texts.indexOf(en.target));
    }), { rootMargin: "-45% 0px -45% 0px" });
    texts.forEach(t => sio.observe(t));
    steps.forEach((s, k) => {
      s.tabIndex = 0;
      const go = () => texts[k].scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      s.addEventListener("click", go);
      s.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
  }

  /* ---------- Copy email ---------- */
  const toast = $(".toast");
  const say = msg => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-on");
    clearTimeout(say.t);
    say.t = setTimeout(() => toast.classList.remove("is-on"), 2200);
  };
  $$("[data-copy]").forEach(b => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); say("Email copied — talk soon ✦"); b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 2000); }
    catch { location.href = "mailto:" + b.dataset.copy; }
  }));

  /* ---------- Local time in Chennai ---------- */
  const clock = $("[data-clock]");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
    const tick = () => (clock.textContent = fmt.format(new Date()) + " IST");
    tick(); setInterval(tick, 30000);
  }

  /* ---------- Case study: TOC highlight + reading progress ---------- */
  const tocLinks = $$(".toc a");
  if (tocLinks.length) {
    const sections = tocLinks.map(a => $(a.getAttribute("href")));
    const bar = $(".toc__bar i");
    const tio = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) {
        const k = sections.indexOf(en.target);
        tocLinks.forEach((a, j) => a.classList.toggle("is-active", j === k));
      }
    }), { rootMargin: "-30% 0px -60% 0px" });
    sections.forEach(s => s && tio.observe(s));
    const layout = $(".cs-layout");
    let queued = false;
    addEventListener("scroll", () => {
      if (!bar || !layout || queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const r = layout.getBoundingClientRect();
        bar.style.transform = `scaleX(${Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))).toFixed(4)})`;
      });
    }, { passive: true });
  }

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach(el => (el.textContent = new Date().getFullYear()));
})();
