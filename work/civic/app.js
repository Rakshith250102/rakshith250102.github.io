/* Kestrel Bay City Council: concept prototype (vanilla JS, no dependencies) */
(() => {
  const main = document.getElementById("main");
  const live = document.getElementById("live");
  const root = document.documentElement;
  const SITE = "Kestrel Bay City Council";

  /* ---------------- Data ---------------- */
  const TASKS = [
    { id: "missed-bin", title: "Report a missed bin collection", desc: "Tell us if your bin wasn't emptied", ic: "🗑️", href: "#/missed-bin", kw: "bin bins rubbish trash garbage waste missed not collected recycling refuse dustbin wheelie" },
    { id: "bin-day", title: "Find your bin collection day", desc: "See when each bin is collected", ic: "📅", href: "#/bin-day", kw: "bin bins day when collection schedule calendar rubbish recycling garbage trash" },
    { id: "pay", title: "Pay a council bill", desc: "Council tax, rent and other charges", ic: "💳", href: "#/na/pay", kw: "pay payment tax council tax rates bill money" },
    { id: "parking", title: "Apply for a parking permit", desc: "Resident and visitor permits", ic: "🅿️", href: "#/na/parking", kw: "parking permit car vehicle resident visitor" },
    { id: "pothole", title: "Report a pothole or road problem", desc: "Potholes, pavements and signs", ic: "🚧", href: "#/na/pothole", kw: "pothole road street pavement footpath damage hole sign" },
    { id: "bulky", title: "Book a bulky waste collection", desc: "Furniture, fridges and large items", ic: "🛋️", href: "#/na/bulky", kw: "bulky sofa couch furniture fridge mattress large items appliance" },
    { id: "streetlight", title: "Report a broken streetlight", desc: "Lights that are out or flickering", ic: "💡", href: "#/na/streetlight", kw: "streetlight street light lamp dark broken flickering" },
    { id: "library", title: "Renew a library book", desc: "Extend your loans online", ic: "📚", href: "#/na/library", kw: "library book books renew loan borrow" },
    { id: "planning", title: "Comment on a planning application", desc: "Have your say on building plans", ic: "🏗️", href: "#/na/planning", kw: "planning application building extension neighbour objection construction" },
    { id: "housing", title: "Get help with housing", desc: "If you're homeless or at risk", ic: "🏠", href: "#/na/housing", kw: "housing homeless rent home eviction support shelter" },
    { id: "school", title: "Apply for a school place", desc: "Primary and secondary admissions", ic: "🎒", href: "#/na/school", kw: "school admission place child children education kids" },
    { id: "noise", title: "Report a noise problem", desc: "Loud music, parties, alarms", ic: "🔊", href: "#/na/noise", kw: "noise loud neighbour music party alarm barking" },
  ];
  const BINS = {
    general: { label: "General waste", sub: "Grey bin, for things that can't be recycled", color: "#4b5563", ic: "🗑️" },
    recycling: { label: "Recycling", sub: "Blue bin, for paper, cans and plastic bottles", color: "#1d4ed8", ic: "♻️" },
    garden: { label: "Garden waste", sub: "Green bin, for grass and leaves", color: "#15803d", ic: "🍂" },
    food: { label: "Food waste", sub: "Brown caddy", color: "#92400e", ic: "🍎" },
  };
  const WHEN = {
    today: { label: "Today" },
    yesterday: { label: "Yesterday" },
    older: { label: "2 or more days ago" },
  };
  const UPDATES = { email: "By email", sms: "By text message", none: "No updates, thanks" };

  /* ---------------- State ---------------- */
  const load = () => { try { return JSON.parse(sessionStorage.getItem("kb") || "{}"); } catch { return {}; } };
  let S = load();
  const save = () => { try { sessionStorage.setItem("kb", JSON.stringify(S)); } catch {} };

  /* ---------------- Helpers ---------------- */
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const say = msg => { live.textContent = ""; setTimeout(() => (live.textContent = msg), 50); };
  const POSTCODE = /^[A-Z]{1,2}[0-9][0-9A-Z]?\s?[0-9][A-Z]{2}$/;
  const normPC = v => { const s = String(v || "").toUpperCase().replace(/\s+/g, ""); return s.length > 3 ? s.slice(0, -3) + " " + s.slice(-3) : s; };
  const addresses = pc => ["1", "3", "5", "Flat 2, 7", "9", "11"].map(n => `${n} Harbour View, Kestrel Bay ${pc}`);
  const fmt = d => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(d);
  const nextDow = (dow, from = new Date()) => { const d = new Date(from); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + ((dow - d.getDay() + 7) % 7 || 7)); return d; };
  const holidayShift = d => {
    const m = d.getMonth(), day = d.getDate();
    if ((m === 11 && day >= 25) || (m === 0 && day <= 1)) { const n = new Date(d); n.setDate(n.getDate() + 1); return { date: n, moved: true }; }
    return { date: d, moved: false };
  };

  function search(q) {
    const terms = q.toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length > 1);
    if (!terms.length) return [];
    return TASKS.map(t => {
      const hay = (t.title + " " + t.kw).toLowerCase().split(/\s+/);
      let score = 0;
      terms.forEach(term => hay.forEach(w => { if (w === term) score += 3; else if (w.startsWith(term)) score += 2; else if (term.length > 3 && w.includes(term)) score += 1; }));
      if (t.title.toLowerCase().includes(q.toLowerCase())) score += 4;
      return { t, score };
    }).filter(r => r.score > 0).sort((a, b) => b.score - a.score).map(r => r.t);
  }

  const errorSummary = errs => errs.length ? `
    <div class="summary" role="alert" tabindex="-1" id="summary">
      <h2>There ${errs.length === 1 ? "is a problem" : `are ${errs.length} problems`}</h2>
      <ul>${errs.map(e => `<li><a href="#${e.id}" data-focus="${e.id}">${esc(e.msg)}</a></li>`).join("")}</ul>
    </div>` : "";
  const errFor = (errs, id) => errs.find(e => e.id === id);
  const errMsg = (errs, id) => { const e = errFor(errs, id); return e ? `<span class="err" id="${id}-error">${esc(e.msg)}</span>` : ""; };
  const describedBy = (errs, id, hint) => { const ids = [hint ? id + "-hint" : "", errFor(errs, id) ? id + "-error" : ""].filter(Boolean).join(" "); return ids ? ` aria-describedby="${ids}"` : ""; };

  const STEPS = ["address", "bin", "when", "contact"];
  const stepHead = (name, title) => {
    const n = STEPS.indexOf(name) + 1;
    return `<a class="back" href="${n === 1 ? "#/missed-bin" : "#/missed-bin/" + STEPS[n - 2]}">Back</a>
      <p class="step">Report a missed bin · Step ${n} of ${STEPS.length}</p>
      <div class="progress" aria-hidden="true"><i style="width:${(n - 1) / STEPS.length * 100 + 8}%"></i></div>`;
  };
  const radio = (name, value, label, sub, checked, extra = "") => `
    <label class="radio"><input type="radio" name="${name}" value="${value}" ${checked ? "checked" : ""}>${extra}
      <span class="radio__txt">${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ""}</span></label>`;

  /* ---------------- Views ---------------- */
  const V = {};

  V.home = () => ({
    title: SITE,
    html: `
      <section class="hero" aria-labelledby="h1">
        <h1 id="h1" tabindex="-1">What do you need to do?</h1>
        <form class="search" role="search" data-form="search" autocomplete="off">
          <label for="q">Search council services</label>
          <p class="hint" id="q-hint">Use everyday words, for example “bin not collected” or “parking”.</p>
          <div class="search__row">
            <input id="q" name="q" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="q-list" aria-describedby="q-hint">
            <button type="submit">Search</button>
          </div>
          <ul class="listbox" id="q-list" role="listbox" aria-label="Suggested services" hidden></ul>
        </form>
      </section>
      <h2>Most used services</h2>
      <ul class="tiles">${TASKS.slice(0, 6).map(t => `<li><a class="tile" href="${t.href}"><span class="tile__ic" aria-hidden="true">${t.ic}</span><span><strong>${esc(t.title)}</strong><span>${esc(t.desc)}</span></span></a></li>`).join("")}</ul>
      <h2>Help with life events</h2>
      <ul class="events">${["Moving home", "Having a baby", "When someone dies", "Starting a business"].map(e => `<li><a href="#/na/${e.toLowerCase().replace(/\s+/g, "-")}">${e}</a></li>`).join("")}</ul>`,
  });

  V.search = p => {
    const q = (p.get("q") || "").trim();
    const res = search(q);
    return {
      title: `Search: ${q} – ${SITE}`,
      html: `
        <a class="back" href="#/">Home</a>
        <h1 tabindex="-1">${res.length ? `${res.length} result${res.length > 1 ? "s" : ""} for “${esc(q)}”` : `No results for “${esc(q)}”`}</h1>
        ${res.length ? `<ul class="tiles">${res.map(t => `<li><a class="tile" href="${t.href}"><span class="tile__ic" aria-hidden="true">${t.ic}</span><span><strong>${esc(t.title)}</strong><span>${esc(t.desc)}</span></span></a></li>`).join("")}</ul>`
          : `<p>Try different words, like “bin”, “road” or “pay”, or browse the <a href="#/">most used services</a>.</p>
             <div class="inset"><p><strong>Still stuck?</strong> Call us on 0300 000 0000 (Mon–Fri, 8am–6pm) and we'll help you.</p></div>`}`,
    };
  };

  /* ---- Bin day finder ---- */
  V.binDay = (p, errs = []) => {
    const pc = S.bd_pc || "";
    const list = S.bd_pc && POSTCODE.test(S.bd_pc) ? addresses(S.bd_pc) : null;
    return {
      title: `${errs.length ? "Error: " : ""}Find your bin collection day – ${SITE}`,
      html: `
        <a class="back" href="#/">Home</a>
        ${errorSummary(errs)}
        <h1 tabindex="-1">Find your bin collection day</h1>
        <form class="form" data-form="binday" novalidate>
          <div class="field ${errFor(errs, "bd-pc") ? "field--error" : ""}">
            <label for="bd-pc">Postcode</label>
            <p class="hint" id="bd-pc-hint">For example, KB2 7RT</p>
            ${errMsg(errs, "bd-pc")}
            <input class="input input--short" id="bd-pc" name="pc" value="${esc(pc)}" autocomplete="postal-code"${describedBy(errs, "bd-pc", true)}>
          </div>
          ${list ? `
          <div class="field ${errFor(errs, "bd-addr") ? "field--error" : ""}">
            <label for="bd-addr">Select your address</label>
            ${errMsg(errs, "bd-addr")}
            <select class="input input--wide" id="bd-addr" name="addr"${describedBy(errs, "bd-addr")}>
              <option value="">${list.length} addresses found</option>
              ${list.map(a => `<option ${S.bd_addr === a ? "selected" : ""}>${esc(a)}</option>`).join("")}
            </select>
          </div>` : ""}
          <div class="actions"><button class="btn" type="submit" value="${list ? "show" : "find"}">${list ? "Show collection days" : "Find address"}</button></div>
        </form>`,
    };
  };

  V.binResult = () => {
    if (!S.bd_addr) return V.binDay(new URLSearchParams());
    const wed = nextDow(3);
    const recyc = new Date(wed); recyc.setDate(recyc.getDate() + 7);
    const rows = [
      ["food", holidayShift(wed), "Every week"],
      ["general", holidayShift(wed), "Every other week"],
      ["recycling", holidayShift(recyc), "Every other week"],
    ];
    return {
      title: `Your bin days – ${SITE}`,
      html: `
        <a class="back" href="#/bin-day">Change address</a>
        <h1 tabindex="-1">Your bin collection days</h1>
        <p class="lede">${esc(S.bd_addr)}</p>
        <div class="result"><h2>Next collections</h2><ul>
          ${rows.map(([k, r, freq]) => `<li><span class="swatch" style="background:${BINS[k].color}" aria-hidden="true">${BINS[k].ic}</span>
            <span><b>${BINS[k].label}</b>${fmt(r.date)}${r.moved ? `<span class="tag">Moved for the holiday</span>` : ""}<br><small>${freq}</small></span></li>`).join("")}
          <li><span class="swatch" style="background:${BINS.garden.color}" aria-hidden="true">${BINS.garden.ic}</span><span><b>Garden waste</b>Paused for winter, restarts Monday 1 March</span></li>
        </ul></div>
        <p>Put bins out by 7am on collection day, lids closed.</p>
        <div class="actions"><a class="btn btn--secondary" href="#/missed-bin">Report a missed collection</a></div>`,
    };
  };

  /* ---- Missed bin flow ---- */
  V.mbStart = () => ({
    title: `Report a missed bin collection – ${SITE}`,
    html: `
      <a class="back" href="#/">Home</a>
      <h1 tabindex="-1">Report a missed bin collection</h1>
      <p class="lede">Use this service if your bin was out on time but wasn't emptied.</p>
      <p>It takes about 2 minutes. You'll need:</p>
      <ul><li>your postcode</li><li>which bin was missed</li></ul>
      <div class="inset"><p>We'll return to collect within <strong>2 working days</strong> of your report.</p></div>
      <div class="actions"><a class="btn btn--start" href="#/missed-bin/address" role="button">Start now</a></div>
      <h2 style="margin-top:2.5rem">Before you start</h2>
      <p>If your bin day changed for the holidays, <a href="#/bin-day">check your bin day</a> first. Your bin may not be late.</p>`,
  });

  V.address = (p, errs = []) => {
    const list = S.pc && POSTCODE.test(S.pc) ? addresses(S.pc) : null;
    return {
      title: `${errs.length ? "Error: " : ""}What's the address? – Report a missed bin – ${SITE}`,
      html: `
        ${stepHead("address")}
        ${errorSummary(errs)}
        <h1 tabindex="-1">What's the address?</h1>
        <form class="form" data-form="address" data-change="${p.get("change") ? 1 : ""}" novalidate>
          <div class="field ${errFor(errs, "pc") ? "field--error" : ""}">
            <label for="pc">Postcode</label>
            <p class="hint" id="pc-hint">For example, KB2 7RT</p>
            ${errMsg(errs, "pc")}
            <input class="input input--short" id="pc" name="pc" value="${esc(S.pc || "")}" autocomplete="postal-code"${describedBy(errs, "pc", true)}>
          </div>
          ${list ? `
          <fieldset class="field ${errFor(errs, "addr") ? "field--error" : ""}" id="addr"${describedBy(errs, "addr")} tabindex="-1">
            <legend>Select the address</legend>
            ${errMsg(errs, "addr")}
            <div class="radios">${list.map((a, i) => radio("addr", a, a, "", S.addr === a)).join("")}</div>
          </fieldset>` : ""}
          <div class="actions"><button class="btn" type="submit" value="${list ? "next" : "find"}">${list ? "Continue" : "Find address"}</button>
          ${list ? `<button class="btn btn--secondary" type="submit" value="find">Search again</button>` : ""}</div>
        </form>`,
    };
  };

  V.bin = (p, errs = []) => ({
    title: `${errs.length ? "Error: " : ""}Which bin was missed? – ${SITE}`,
    html: `
      ${stepHead("bin")}
      ${errorSummary(errs)}
      <form class="form" data-form="bin" data-change="${p.get("change") ? 1 : ""}" novalidate>
        <fieldset class="${errFor(errs, "bin") ? "field--error" : ""}" id="bin" tabindex="-1"${describedBy(errs, "bin", true)}>
          <legend><h1 tabindex="-1" style="margin:0">Which bin was missed?</h1></legend>
          <p class="hint" id="bin-hint">If more than one was missed, report each separately.</p>
          ${errMsg(errs, "bin")}
          <div class="radios">${Object.entries(BINS).map(([k, b]) => radio("bin", k, b.label, b.sub, S.bin === k, `<span class="swatch" style="background:${b.color}" aria-hidden="true">${b.ic}</span>`)).join("")}</div>
        </fieldset>
        <div class="actions"><button class="btn" type="submit">Continue</button></div>
      </form>`,
  });

  V.when = (p, errs = []) => ({
    title: `${errs.length ? "Error: " : ""}When was it due? – ${SITE}`,
    html: `
      ${stepHead("when")}
      ${errorSummary(errs)}
      <form class="form" data-form="when" data-change="${p.get("change") ? 1 : ""}" novalidate>
        <fieldset class="${errFor(errs, "when") ? "field--error" : ""}" id="when" tabindex="-1"${describedBy(errs, "when")}>
          <legend><h1 tabindex="-1" style="margin:0">When was it due to be collected?</h1></legend>
          ${errMsg(errs, "when")}
          <div class="radios">${Object.entries(WHEN).map(([k, w]) => radio("when", k, w.label, "", S.when === k)).join("")}</div>
        </fieldset>
        <div class="inset" id="older-note" aria-live="polite" ${S.when === "older" ? "" : "hidden"}>
          <p><strong>We may not be able to return.</strong> Reports more than 2 working days old can't always get a return visit, but please still tell us. It helps us fix our rounds.</p>
        </div>
        <div class="actions"><button class="btn" type="submit">Continue</button></div>
      </form>`,
  });

  V.contact = (p, errs = []) => ({
    title: `${errs.length ? "Error: " : ""}How should we update you? – ${SITE}`,
    html: `
      ${stepHead("contact")}
      ${errorSummary(errs)}
      <form class="form" data-form="contact" novalidate>
        <fieldset class="${errFor(errs, "updates") ? "field--error" : ""}" id="updates" tabindex="-1"${describedBy(errs, "updates", true)}>
          <legend><h1 tabindex="-1" style="margin:0">How should we update you?</h1></legend>
          <p class="hint" id="updates-hint">We'll only contact you about this report.</p>
          ${errMsg(errs, "updates")}
          <div class="radios">
            ${radio("updates", "email", UPDATES.email, "", S.updates === "email")}
            <div class="reveal-box" data-reveal="email" ${S.updates === "email" ? "" : "hidden"}>
              <div class="field ${errFor(errs, "email") ? "field--error" : ""}" style="margin:0">
                <label for="email" style="font-size:1.05rem">Email address</label>
                ${errMsg(errs, "email")}
                <input class="input input--wide" id="email" name="email" type="email" spellcheck="false" autocomplete="email" value="${esc(S.email || "")}"${describedBy(errs, "email")}>
              </div>
            </div>
            ${radio("updates", "sms", UPDATES.sms, "", S.updates === "sms")}
            <div class="reveal-box" data-reveal="sms" ${S.updates === "sms" ? "" : "hidden"}>
              <div class="field ${errFor(errs, "phone") ? "field--error" : ""}" style="margin:0">
                <label for="phone" style="font-size:1.05rem">Mobile number</label>
                ${errMsg(errs, "phone")}
                <input class="input" id="phone" name="phone" type="tel" autocomplete="tel" value="${esc(S.phone || "")}"${describedBy(errs, "phone")}>
              </div>
            </div>
            ${radio("updates", "none", UPDATES.none, "", S.updates === "none")}
          </div>
        </fieldset>
        <div class="actions"><button class="btn" type="submit">Continue</button></div>
      </form>`,
  });

  V.check = () => {
    if (!S.addr || !S.bin || !S.when || !S.updates) return { redirect: "#/missed-bin/address" };
    const contact = S.updates === "email" ? `${UPDATES.email}<br>${esc(S.email)}` : S.updates === "sms" ? `${UPDATES.sms}<br>${esc(S.phone)}` : UPDATES.none;
    const row = (k, v, step, what) => `<tr><th scope="row">${k}</th><td>${v}</td><td><a href="#/missed-bin/${step}?change=1">Change<span class="visually-hidden"> ${what}</span></a></td></tr>`;
    return {
      title: `Check your answers – ${SITE}`,
      html: `
        <a class="back" href="#/missed-bin/contact">Back</a>
        <h1 tabindex="-1">Check your answers before sending</h1>
        <table class="check"><tbody>
          ${row("Address", esc(S.addr), "address", "address")}
          ${row("Bin", `${BINS[S.bin].label}<br><small>${esc(BINS[S.bin].sub)}</small>`, "bin", "bin")}
          ${row("Due", WHEN[S.when].label, "when", "collection day")}
          ${row("Updates", contact, "contact", "how we update you")}
        </tbody></table>
        <h2>Now send your report</h2>
        <p>By sending this report you confirm the bin was out by 7am, with the lid closed.</p>
        <form data-form="send"><div class="actions"><button class="btn" type="submit">Send report</button></div></form>`,
    };
  };

  V.done = () => {
    if (!S.ref) return { redirect: "#/" };
    return {
      title: `Report sent – ${SITE}`,
      html: `
        <div class="panel"><h1 tabindex="-1">Report sent</h1>Your reference number<strong>${esc(S.ref)}</strong></div>
        ${S.updates !== "none" ? `<p>We've sent a confirmation ${S.updates === "email" ? "email to <strong>" + esc(S.email) + "</strong>" : "text to <strong>" + esc(S.phone) + "</strong>"}.</p>` : ""}
        <h2>What happens next</h2>
        <ol><li>Our crew will return to collect your ${esc(BINS[S.doneBin]?.label.toLowerCase() || "bin")} within 2 working days.</li><li>Leave the bin out until it's emptied.</li><li>If it's still not collected, reply to your confirmation or call 0300 000 0000 quoting your reference.</li></ol>
        <p><a href="#/missed-bin">Report another missed bin</a></p>
        <section class="feedback" aria-labelledby="fb-h">
          <h2 id="fb-h">How easy was this to use?</h2>
          <div class="faces" id="faces">
            ${[["😣", "Very difficult"], ["🙁", "Difficult"], ["😐", "Neither easy nor difficult"], ["🙂", "Easy"], ["😄", "Very easy"]].map(([f, l]) => `<button type="button" data-fb="${l}" aria-label="${l}">${f}</button>`).join("")}
          </div>
        </section>`,
    };
  };

  V.na = (p, slug) => ({
    title: `Not part of this prototype – ${SITE}`,
    html: `
      <a class="back" href="#/">Home</a>
      <h1 tabindex="-1">This page isn't part of the prototype</h1>
      <p class="lede">This concept focuses on two journeys: <a href="#/missed-bin">reporting a missed bin</a> and <a href="#/bin-day">finding your bin day</a>.</p>
      <p>In a live service, “${esc(slug.replace(/-/g, " "))}” would follow the same patterns: one question per page, plain language and a clear check-your-answers step.</p>`,
  });

  /* ---------------- Router ---------------- */
  let first = true;
  function route(errs) {
    const h = location.hash;
    if (h && !h.startsWith("#/")) return; // in-page anchors (skip link etc.)
    const [path, qs] = (h.slice(1) || "/").split("?");
    const p = new URLSearchParams(qs || "");
    const seg = path.split("/").filter(Boolean);
    let view;
    if (!seg.length) view = V.home();
    else if (seg[0] === "search") view = V.search(p);
    else if (seg[0] === "bin-day") view = seg[1] === "result" ? V.binResult() : V.binDay(p, errs);
    else if (seg[0] === "missed-bin") {
      const s = seg[1];
      view = !s ? V.mbStart() : s === "address" ? V.address(p, errs) : s === "bin" ? V.bin(p, errs) : s === "when" ? V.when(p, errs) : s === "contact" ? V.contact(p, errs) : s === "check" ? V.check() : s === "done" ? V.done() : V.na(p, s);
    } else if (seg[0] === "na") view = V.na(p, seg[1] || "page");
    else view = V.na(p, seg.join("-"));

    if (view.redirect) { location.replace(view.redirect); return; }
    main.innerHTML = view.html;
    document.title = view.title;
    if (errs && errs.length) { const s = document.getElementById("summary"); s && s.focus(); }
    else if (!first) { window.scrollTo(0, 0); const h1 = main.querySelector("h1"); h1 && h1.focus({ preventScroll: true }); }
    first = false;
    if (seg[0] === undefined) initCombobox();
  }
  const go = hash => { if (location.hash === hash) route(); else location.hash = hash; };
  addEventListener("hashchange", () => route());

  /* ---------------- Forms ---------------- */
  const next = (form, step) => form.dataset.change ? "#/missed-bin/check" : step;
  main.addEventListener("submit", e => {
    const form = e.target;
    const type = form.dataset.form;
    if (!type) return;
    e.preventDefault();
    const fd = new FormData(form);
    const action = e.submitter?.value;
    const errs = [];

    if (type === "search") {
      const q = String(fd.get("q") || "").trim();
      if (!q) { form.querySelector("input").focus(); return; }
      return go("#/search?q=" + encodeURIComponent(q));
    }

    if (type === "binday" || type === "address") {
      const pre = type === "binday" ? "bd-" : "";
      const key = type === "binday" ? "bd_pc" : "pc";
      const raw = String(fd.get("pc") || "").trim();
      const pc = normPC(raw);
      if (!raw) errs.push({ id: pre + "pc", msg: "Enter your postcode" });
      else if (!POSTCODE.test(pc)) errs.push({ id: pre + "pc", msg: "Enter a real postcode, like KB2 7RT" });
      const changed = pc !== S[key];
      S[key] = errs.length ? raw : pc;
      if (errs.length) { save(); return route(errs); }
      if (action === "find" || changed) {
        if (type === "binday") S.bd_addr = ""; else S.addr = "";
        save(); route(); say(`${addresses(pc).length} addresses found. Select your address.`);
        const target = document.getElementById(type === "binday" ? "bd-addr" : "addr");
        target && target.focus();
        return;
      }
      const addr = String(fd.get("addr") || "");
      if (!addr) { errs.push({ id: pre + "addr", msg: "Select your address" }); return route(errs); }
      if (type === "binday") { S.bd_addr = addr; save(); return go("#/bin-day/result"); }
      S.addr = addr; save(); return go(next(form, "#/missed-bin/bin"));
    }

    if (type === "bin") {
      const v = fd.get("bin");
      if (!v) { errs.push({ id: "bin", msg: "Select which bin was missed" }); return route(errs); }
      S.bin = v; save(); return go(next(form, "#/missed-bin/when"));
    }
    if (type === "when") {
      const v = fd.get("when");
      if (!v) { errs.push({ id: "when", msg: "Select when the bin was due to be collected" }); return route(errs); }
      S.when = v; save(); return go(next(form, "#/missed-bin/contact"));
    }
    if (type === "contact") {
      const v = fd.get("updates");
      const email = String(fd.get("email") || "").trim();
      const phone = String(fd.get("phone") || "").trim();
      S.email = email; S.phone = phone;
      if (!v) errs.push({ id: "updates", msg: "Select how we should update you" });
      if (v === "email" && !email) errs.push({ id: "email", msg: "Enter your email address" });
      else if (v === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errs.push({ id: "email", msg: "Enter an email address in the correct format, like name@example.com" });
      if (v === "sms" && !phone) errs.push({ id: "phone", msg: "Enter your mobile number" });
      else if (v === "sms" && !/^\+?[\d\s()-]{10,16}$/.test(phone)) errs.push({ id: "phone", msg: "Enter a mobile number, like 07700 900 982" });
      S.updates = v || S.updates; save();
      if (errs.length) return route(errs);
      return go("#/missed-bin/check");
    }
    if (type === "send") {
      S.ref = "KB-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      S.doneBin = S.bin;
      ["addr", "bin", "when"].forEach(k => delete S[k]);
      save(); return go("#/missed-bin/done");
    }
  });

  /* conditional reveals + live notes */
  main.addEventListener("change", e => {
    const t = e.target;
    if (t.name === "updates") main.querySelectorAll("[data-reveal]").forEach(b => (b.hidden = b.dataset.reveal !== t.value));
    if (t.name === "when") { const n = document.getElementById("older-note"); if (n) n.hidden = t.value !== "older"; }
  });

  /* error summary links → focus field without changing route */
  main.addEventListener("click", e => {
    const a = e.target.closest("[data-focus]");
    if (a) {
      e.preventDefault();
      const el = document.getElementById(a.dataset.focus);
      if (!el) return;
      const target = el.matches("fieldset") ? el.querySelector("input") || el : el;
      target.scrollIntoView({ block: "center" }); target.focus();
      return;
    }
    const fb = e.target.closest("[data-fb]");
    if (fb) {
      document.getElementById("faces").outerHTML = `<p><strong>Thank you.</strong> You said: “${esc(fb.dataset.fb)}”. Your feedback helps us improve this service.</p>`;
      say("Thank you for your feedback");
    }
  });

  /* ---------------- Combobox (ARIA 1.2 pattern) ---------------- */
  function initCombobox() {
    const input = document.getElementById("q");
    const list = document.getElementById("q-list");
    if (!input) return;
    let items = [], active = -1;
    const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); active = -1; };
    const paint = () => {
      list.querySelectorAll("li").forEach((li, i) => li.setAttribute("aria-selected", String(i === active)));
      if (active >= 0) input.setAttribute("aria-activedescendant", "opt-" + active); else input.removeAttribute("aria-activedescendant");
    };
    input.addEventListener("input", () => {
      const q = input.value.trim();
      items = q.length > 1 ? search(q).slice(0, 5) : [];
      if (!items.length) { close(); if (q.length > 1) say("No suggestions"); return; }
      list.innerHTML = items.map((t, i) => `<li role="option" id="opt-${i}" aria-selected="false" data-href="${t.href}">${esc(t.title)}<small>${esc(t.desc)}</small></li>`).join("");
      list.hidden = false; input.setAttribute("aria-expanded", "true"); active = -1;
      say(`${items.length} suggestion${items.length > 1 ? "s" : ""} available. Use up and down arrows to choose.`);
    });
    input.addEventListener("keydown", e => {
      if (list.hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % items.length; paint(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + items.length) % items.length; paint(); }
      else if (e.key === "Enter" && active >= 0) { e.preventDefault(); const h = items[active].href; close(); go(h); }
      else if (e.key === "Escape") { close(); }
    });
    list.addEventListener("mousedown", e => { const li = e.target.closest("li"); if (li) { e.preventDefault(); close(); go(li.dataset.href); } });
    input.addEventListener("blur", () => setTimeout(close, 150));
  }

  /* ---------------- Preferences ---------------- */
  const pref = (k, v) => { try { v === undefined ? (v = localStorage.getItem("kb-" + k)) : localStorage.setItem("kb-" + k, v); } catch {} return v; };
  const setText = v => { root.dataset.text = v; document.querySelectorAll("[data-text]").forEach(b => b.matches("button") && b.setAttribute("aria-pressed", String(b.dataset.text === v))); pref("text", v); };
  const setContrast = on => { root.dataset.contrast = on ? "high" : ""; document.getElementById("contrast-btn").setAttribute("aria-pressed", String(on)); pref("contrast", on ? "1" : "0"); };
  document.querySelectorAll("button[data-text]").forEach(b => b.addEventListener("click", () => { setText(b.dataset.text); say(b.getAttribute("aria-label") + " selected"); }));
  document.getElementById("contrast-btn").addEventListener("click", e => { const on = e.currentTarget.getAttribute("aria-pressed") !== "true"; setContrast(on); say(on ? "High contrast on" : "High contrast off"); });
  setText(pref("text") || "normal");
  setContrast(pref("contrast") === "1");

  document.getElementById("lang").addEventListener("change", e => {
    if (e.target.value === "en") return;
    const label = e.target.selectedOptions[0].textContent;
    e.target.value = "en";
    main.insertAdjacentHTML("afterbegin", `<div class="inset" role="status"><p><strong>${esc(label)}:</strong> translations aren't included in this concept. In a live service, this would switch the whole site and remember your choice.</p></div>`);
  });

  route();
})();
