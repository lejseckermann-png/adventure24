/* ADVENTURE 24 – Oberfläche */
(() => {
  const { h, esc, tone, buzz } = WIDGETS;
  const app = document.getElementById("app");
  const S = { me: null, doors: [], board: [], final: null, timers: [] };
  const AVAS = ["🦌", "🎅", "🤶", "⛄", "🧝", "🐧", "🍪", "🌟", "🎁", "🦊", "🐻‍❄️", "🧑‍🎄"];
  const KIND = { quiz: "Rätsel", game: "Spiel", creative: "Kreativ", final: "Finale" };
  const now = () => (API.now ? API.now() : new Date());
  const fmtDay = (d) => new Date(d).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long", timeZone: "Europe/Berlin" });
  const fmtTime = (d) => new Date(d).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
  const isOpen = (d) => d._open ?? (new Date(d.open_at) <= now() || S.me?.is_admin);

  /* ---------------- Toast & Konfetti ---------------- */
  const toastEl = document.getElementById("toast");
  let tt;
  const toast = (m) => { toastEl.textContent = m; toastEl.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove("on"), 3200); };

  function confetti(n = 140) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = document.createElement("canvas"); cv.className = "confetti"; document.body.appendChild(cv);
    const c = cv.getContext("2d"), W = cv.width = innerWidth * devicePixelRatio, H = cv.height = innerHeight * devicePixelRatio;
    cv.style.width = "100%"; cv.style.height = "100%";
    const col = ["#ffcf4d", "#ff9b3d", "#4ff0c0", "#8fd3ff", "#ff4d6d", "#ffffff", "#a78bfa"];
    const P = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .45, vx: (Math.random() - .5) * 26, vy: -Math.random() * 30 - 10, s: (6 + Math.random() * 8) * devicePixelRatio, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: col[Math.floor(Math.random() * col.length)] }));
    let f = 0;
    (function loop() {
      c.clearRect(0, 0, W, H);
      P.forEach(p => { p.vy += .9; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); });
      if (++f < 150) requestAnimationFrame(loop); else cv.remove();
    })();
  }

  /* ---------------- Schnee ---------------- */
  (function snow() {
    const cv = document.getElementById("snow"), c = cv.getContext("2d");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let W, H, F;
    const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; F = Array.from({ length: Math.min(110, Math.floor(W / 9)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.2 + .4, v: Math.random() * .6 + .25, d: Math.random() * 6 })); };
    size(); addEventListener("resize", size);
    (function loop(t) {
      c.clearRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,.75)";
      F.forEach(f => { f.y += f.v; f.x += Math.sin((t || 0) / 1600 + f.d) * .3; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); });
      requestAnimationFrame(loop);
    })();
  })();

  const clearTimers = () => { S.timers.forEach(clearInterval); S.timers = []; };

  /* =================================================================== Start */
  async function boot() {
    try { S.me = await API.session(); } catch (e) { app.innerHTML = `<div class="auth"><div class="panel">${esc(e.message)}</div></div>`; return; }
    if (!S.me) return renderAuth();
    addEventListener("hashchange", route);
    route();
  }

  /* =================================================================== Anmeldung */
  function renderAuth(mode = "reg") {
    clearTimers();
    let ava = AVAS[Math.floor(Math.random() * AVAS.length)];
    app.innerHTML = "";
    const v = h(`<div class="auth">
      <div class="logo big"><b>ADVENT</b>URE<small>Familien-Edition ${ADVENT_CONFIG.YEAR}</small></div>
      <p class="sub" style="font-size:16px;margin:18px auto 0;max-width:360px">24 Türchen. Rätsel, Spiele, Kreatives. Eine Familie, eine Rangliste, <b style="color:var(--gold)">drei Gutscheine</b>.</p>
      <div class="panel">
        <div class="seg"><button data-m="reg">Neu dabei</button><button data-m="log">Anmelden</button></div>
        <form autocomplete="on"></form>
      </div>
      <div class="tag"><span>🧠 Rätsel</span><span>🎮 Spiele</span><span>🎨 Kreativ</span><span>🏆 Rangliste</span></div>
      ${API.demo ? `<p class="demo-hint">Demo-Modus: Alles bleibt auf diesem Gerät. Familien-Code: <b>demo</b></p>` : ""}
    </div>`);
    app.appendChild(v);
    const form = v.querySelector("form");
    const seg = v.querySelectorAll(".seg button");
    const draw = () => {
      seg.forEach(b => b.classList.toggle("on", b.dataset.m === mode));
      form.innerHTML = mode === "reg" ? `
        <label class="field"><span>Familien-Code</span><input class="inp" name="code" required autocapitalize="characters" placeholder="Steht in der WhatsApp"></label>
        <label class="field"><span>Dein Name</span><input class="inp" name="name" required maxlength="24" autocomplete="username" placeholder="z. B. Mia"></label>
        <label class="field"><span>Passwort (mind. 6 Zeichen)</span><input class="inp" name="pw" type="password" required minlength="6" autocomplete="new-password"></label>
        <div class="field"><span>Dein Avatar</span><div class="avas">${AVAS.map(a => `<button type="button" class="${a === ava ? "on" : ""}">${a}</button>`).join("")}</div></div>
        <div class="err"></div><button class="btn gold wide">Los geht's 🚀</button>` : `
        <label class="field"><span>Dein Name</span><input class="inp" name="name" required autocomplete="username"></label>
        <label class="field"><span>Passwort</span><input class="inp" name="pw" type="password" required autocomplete="current-password"></label>
        <div class="err"></div><button class="btn gold wide">Anmelden</button>
        <p class="sub" style="margin:14px 0 0;text-align:center">Passwort vergessen? Sag der Spielleitung Bescheid.</p>`;
      form.querySelectorAll(".avas button").forEach(b => b.onclick = () => { ava = b.textContent; form.querySelectorAll(".avas button").forEach(x => x.classList.toggle("on", x === b)); buzz(); });
    };
    seg.forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
    form.onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(form), er = form.querySelector(".err"), btn = form.querySelector(".btn");
      er.textContent = ""; btn.disabled = true;
      try {
        if (mode === "reg") {
          if (!(await API.checkCode(f.get("code")))) throw new Error("Der Familien-Code stimmt nicht.");
          if (await API.nameTaken(f.get("name"))) throw new Error("Diesen Namen gibt es schon. Melde dich an oder nimm einen anderen.");
          S.me = await API.register(f.get("name"), f.get("pw"), ava, f.get("code"));
          confetti(80);
        } else S.me = await API.login(f.get("name"), f.get("pw"));
        location.hash = "#/"; addEventListener("hashchange", route); route();
      } catch (x) { er.textContent = x.message; btn.disabled = false; }
    };
    draw();
  }

  /* =================================================================== Router */
  function route() {
    closeSheet();
    const r = location.hash.replace(/^#\/?/, "");
    if (r.startsWith("rang")) return renderBoard();
    if (r.startsWith("admin") && S.me.is_admin) return renderAdmin();
    renderHome().then(() => { const m = r.match(/^tuer\/(\d+)/); if (m) openDoor(+m[1], false); });
  }

  const shell = (active) => {
    clearTimers();
    app.innerHTML = "";
    const top = h(`<header class="top"><div class="logo"><b>ADVENT</b>URE<small>Familien-Edition ${ADVENT_CONFIG.YEAR}</small></div>
      <button class="me"><span class="pts">–<small>Pkt</small></span><span class="ava">${S.me.avatar}</span></button></header>`);
    top.querySelector(".me").onclick = profileSheet;
    const tabs = h(`<nav class="tabs"><a href="#/" class="${active === "home" ? "on" : ""}"><span>🗓️</span>Kalender</a><a href="#/rang" class="${active === "rang" ? "on" : ""}"><span>🏆</span>Rangliste</a>${S.me.is_admin ? `<a href="#/admin" class="${active === "admin" ? "on" : ""}"><span>🛠️</span></a>` : ""}</nav>`);
    app.append(top, tabs);
    return top;
  };
  const myPoints = (top) => {
    const me = S.board.find(b => b.id === S.me.id);
    top.querySelector(".pts").innerHTML = S.me.is_player ? `${me ? me.points : 0}<small>Pkt</small>` : `<small style="margin:0">Spielleitung</small>`;
  };

  /* =================================================================== Kalender */
  // Türchen wie in einem echten Kalender durcheinander, aber immer gleich
  const ORDER = [7, 15, 3, 24, 11, 1, 19, 9, 22, 5, 13, 17, 2, 20, 8, 14, 6, 23, 10, 4, 16, 12, 21, 18];
  const SIZE = { 24: "w2 h2", 1: "w2", 6: "h2", 12: "w2", 18: "h2", 13: "w2", 21: "h2" };

  async function renderHome() {
    const top = shell("home");
    const body = h(`<main></main>`); app.appendChild(body);
    try { [S.doors, S.board, S.final] = await Promise.all([API.myDoors(), API.leaderboard(), API.finalState()]); }
    catch (e) { body.innerHTML = `<div class="panel">${esc(e.message)}</div>`; return; }
    myPoints(top);
    const t = now();
    const next = S.doors.filter(d => new Date(d.open_at) > t).sort((a, b) => new Date(a.open_at) - new Date(b.open_at))[0];
    const rank = placeOf(S.me.id);
    const solved = S.doors.filter(d => d.solved).length;
    const letters = S.doors.filter(d => d.day < 24).map(d => d.letter);

    // Finale vorbei?
    if (S.final?.done) body.appendChild(ceremony());

    const hero = h(`<section class="hero">
      <div class="panel">
        <div class="kicker">${next ? `Türchen ${next.day} öffnet in` : S.final?.done ? "Adventure 2026" : "Siegerehrung in"}</div>
        <div class="count" id="cd">–</div>
        <div class="sub">${next ? `${fmtDay(next.open_at)}, ${fmtTime(next.open_at)} Uhr` : S.final?.done ? "Danke fürs Mitmachen! 🎄" : `${fmtDay(S.final.final_at)}, ${fmtTime(S.final.final_at)} Uhr`}</div>
        <div class="letters" title="Goldene Buchstaben fürs Finale">${letters.map(l => `<i class="${l ? "got" : ""}">${l || ""}</i>`).join("")}</div>
      </div>
      <div class="panel ${rank && rank <= 3 ? "prize" : ""}">
        ${S.me.is_player ? `<div class="rankbox"><div class="place ${rank === 1 ? "p1" : ""}">${rank ? rank + "." : "–"}</div>
          <div><div class="kicker">Dein Platz</div><div class="sub"><b style="color:#fff">${solved}</b> von 24 gelöst · ${S.board.length} in der Familie</div></div></div>`
        : `<div class="kicker">Spielleitung</div><div class="sub" style="margin-top:6px">Du spielst außer Konkurrenz und kannst jedes Türchen vorab testen.</div>`}
        <div style="margin-top:14px"><div class="kicker">Preise am 24.12.</div><div class="prizes">${prizeLine()}</div></div>
      </div></section>`);
    body.appendChild(hero);
    const cd = hero.querySelector("#cd");
    const target = next ? new Date(next.open_at) : new Date(S.final?.final_at);
    const tick = () => {
      let s = Math.max(0, Math.floor((target - now()) / 1000));
      if (S.final?.done && !next) { cd.textContent = "🏁 Vorbei"; return; }
      if (s === 0) { cd.textContent = "Jetzt!"; return; }
      const d = Math.floor(s / 86400); s %= 86400;
      const p = (n) => String(n).padStart(2, "0");
      cd.innerHTML = (d ? `${d}<span>T</span> ` : "") + `${p(Math.floor(s / 3600))}<span>:</span>${p(Math.floor(s / 60) % 60)}<span>:</span>${p(s % 60)}`;
      if (Math.floor((target - now()) / 1000) === 0) setTimeout(renderHome, 1500);
    };
    tick(); S.timers.push(setInterval(tick, 1000));

    body.appendChild(h(`<div class="sect"><h2>Deine 24 Türchen</h2><button class="link" id="rules">So gibt's Punkte</button></div>`));
    body.querySelector("#rules").onclick = rulesSheet;
    const cal = h(`<section class="cal"></section>`);
    const todayDay = S.doors.filter(d => new Date(d.open_at) <= t).map(d => d.day).pop();
    ORDER.forEach(day => {
      const d = S.doors.find(x => x.day === day);
      if (!d) return;
      const open = isOpen(d), preview = open && new Date(d.open_at) > t;
      const st = d.solved ? "solved" : !open || preview ? "locked" : d.opened ? "started" : "ready";
      const badge = preview ? "TEST" : { ready: "NEU", started: "LÄUFT" }[st];
      const b = h(`<button class="door ${SIZE[day] || ""} ${st} ${day === todayDay && !d.solved ? "today" : ""}" aria-label="Türchen ${day}">
        <div class="flap"></div>
        <div class="face">
          <div class="row spread" style="align-items:flex-start"><span class="num">${day}</span>${badge ? `<span class="badge">${badge}</span>` : ""}</div>
          ${d.solved && d.letter ? `<span class="gl">${d.letter}</span>` : ""}
          <div class="meta">${(open && !preview) || d.solved ? `<span class="ico">${d.icon || "✨"}</span><span>${d.solved ? `+${d.points}` : d.solvers ? `${d.solvers} ✓` : ""}</span>` : `<span>🔒 ${new Date(d.open_at).toLocaleDateString("de-DE", { day: "numeric", month: "numeric", timeZone: "Europe/Berlin" })}</span>`}</div>
        </div></button>`);
      b.onclick = () => {
        if (!open) { toast(`Türchen ${day} öffnet ${fmtDay(d.open_at)} um ${fmtTime(d.open_at)} Uhr 🔒`); buzz([20, 40, 20]); return; }
        if (!d.opened && !d.solved) { b.classList.add("opening"); tone(520, 120); setTimeout(() => tone(780, 160), 120); setTimeout(() => openDoor(day), 520); }
        else openDoor(day);
      };
      if (window.WICHTEL && day === todayDay && !preview) b.insertAdjacentHTML("beforeend", d.solved ? WICHTEL.sitter() : WICHTEL.peek());
      cal.appendChild(b);
    });
    body.appendChild(cal);
    if (window.WICHTEL) body.appendChild(h(WICHTEL.strip()));
    if (API.demo) body.appendChild(h(`<p class="demo-hint">Demo-Modus · <a href="?alle=1">alle Türchen öffnen</a> · <a href="?zeit=2026-12-24">Zeitreise zum 24.</a> · <a href="?zeit=2026-12-27">nach dem Finale</a> · <a href="#" id="dreset">Demo zurücksetzen</a></p>`));
    body.querySelector("#dreset")?.addEventListener("click", (e) => { e.preventDefault(); localStorage.clear(); location.href = location.pathname; });
    body.appendChild(h(`<p class="foot">Gemacht mit ❤️ für unsere Familie · ${ADVENT_CONFIG.YEAR}</p>`));
  }

  const MEDAL = { 1: "🥇", 2: "🥈", 3: "🥉" };
  const prizeList = () => (S.final?.prizes?.length ? S.final.prizes : [{ place: 1, value: S.final?.voucher_value || "30 €" }]);
  const prizeLine = () => prizeList().map(p => `${MEDAL[p.place]} ${esc(p.value)}`).join(" · ");
  const placeOf = (id) => { const me = S.board.find(b => b.id === id); return me ? S.board.filter(b => b.points > me.points).length + 1 : 0; };

  function ceremony() {
    const f = S.final, pod = f.podium || (f.winners || []).map(w => ({ ...w, place: 1, value: f.voucher_value }));
    const el = h(`<section class="panel prize" style="margin-bottom:18px;text-align:center">
      ${window.WICHTEL ? WICHTEL.cheer() : ""}
      <div class="kicker">Siegerehrung</div>
      <div class="ceremony">${pod.map(x => `<div class="cer-row p${x.place}"><span class="md">${MEDAL[x.place]}</span><span class="av">${x.avatar}</span>
        <div class="tx"><div class="nm">${esc(x.name)}</div><div class="sub">${x.points} Punkte</div></div><span class="val">${esc(x.value || "")}</span></div>`).join("")}</div>
      ${pod.length ? "" : `<div class="sub">Diesmal gab es keine Gewinner.</div>`}
      ${f.me_winner ? `<div class="voucher" style="margin-top:18px"><div class="kicker" style="color:#5a3300">Dein Gewinn · Platz ${f.me_place || 1}</div><div class="v">${esc(f.my_value || f.voucher_value || "")}</div><p style="font-weight:800;margin:10px 0 0;position:relative;z-index:1">${esc(f.voucher || "")}</p></div>` : ""}
    </section>`);
    if (f.me_winner && !sessionStorage.getItem("cel")) { sessionStorage.setItem("cel", 1); const big = (f.me_place || 1) === 1; setTimeout(() => { confetti(big ? 260 : 160); tone(523, 200); setTimeout(() => tone(659, 200), 200); setTimeout(() => tone(784, 400), 400); }, 400); }
    return el;
  }

  /* =================================================================== Tür-Ansicht */
  let sheetEl = null, sheetCleanup = [];
  function closeSheet() {
    sheetCleanup.forEach(f => { try { f(); } catch (e) {} }); sheetCleanup = [];
    if (sheetEl) { sheetEl.forEach(e => e.remove()); sheetEl = null; document.body.style.overflow = ""; }
  }
  function sheet(html, onClose) {
    closeSheet();
    const bg = h(`<div class="sheet-bg"></div>`), sh = h(`<div class="sheet" role="dialog" aria-modal="true">${html}</div>`);
    document.body.append(bg, sh); document.body.style.overflow = "hidden";
    sheetEl = [bg, sh];
    const close = () => { closeSheet(); onClose && onClose(); };
    bg.onclick = close; sh.querySelector(".x")?.addEventListener("click", close);
    return sh;
  }

  async function openDoor(day, push = true) {
    if (push && location.hash !== `#/tuer/${day}`) history.replaceState(null, "", `#/tuer/${day}`);
    const done = () => { history.replaceState(null, "", "#/"); renderHome(); };
    const sh = sheet(`<div class="sh-head"><div class="dn">${day}</div><div><div class="k">Lädt …</div><h3>&nbsp;</h3></div><button class="x" aria-label="Schließen">✕</button></div><div class="bd"><p class="sub">Einen Moment …</p></div>`, done);
    let r;
    try { r = await API.openDoor(day); } catch (e) { sh.querySelector(".bd").innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
    const p = r.payload;
    sh.querySelector(".k").textContent = `${r.icon || ""} ${KIND[r.kind]}${r.kind === "final" ? " · ×2" : ""}`;
    sh.querySelector("h3").textContent = r.title;
    const head = sh.querySelector(".sh-head");
    const off = new Date(r.now) - now();
    let watchIv = null;
    if (!r.solved && r.kind !== "creative") {
      const w = h(`<span class="watch">⏱ 0:00</span>`); head.insertBefore(w, head.querySelector(".x"));
      const t0 = new Date(r.opened_at);
      const tick = () => { const s = Math.max(0, Math.floor((now() - t0 + off) / 1000)); w.textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
      tick(); watchIv = setInterval(tick, 1000); sheetCleanup.push(() => clearInterval(watchIv));
    }
    const bd = sh.querySelector(".bd"); bd.innerHTML = "";
    if (!r.solved && new Date(r.bonus_until) < now() && r.kind !== "creative") bd.appendChild(h(`<div class="late">⏰ Nachholen: Du bekommst die Grundpunkte, aber keinen Tempo- und Platzbonus mehr.</div>`));
    if (!S.me.is_player) bd.appendChild(h(`<div class="late">🛠️ Du bist Spielleitung: Deine Lösungen zählen nicht in der Rangliste.</div>`));

    const showWin = async (res, fresh) => {
      bd.innerHTML = "";
      if (fresh) { clearInterval(watchIv); head.querySelector(".watch")?.remove(); }
      const d = res.detail || {};
      const rows = [["Grundpunkte", d.base - (d.adult || 0)], d.speed ? ["Tempo-Bonus ⚡", "+" + d.speed] : null, d.rank ? ["Unter den Ersten 🥇", "+" + d.rank] : null,
        d.hints ? ["Tipp benutzt", "−" + 20 * d.hints, 1] : null, d.wrong ? [`${d.wrong} Fehlversuch${d.wrong > 1 ? "e" : ""}`, "−" + Math.min(30, 5 * d.wrong), 1] : null,
        d.double ? ["Finale ×2", "×2"] : null].filter(Boolean);
      const w = h(`<div class="win">
        ${fresh && window.WICHTEL ? WICHTEL.cheer() : ""}
        <div class="kicker">${fresh ? "Geschafft!" : "Schon gelöst"}</div>
        <div class="pts">+${res.points}</div>
        ${d.base && (d.speed || d.rank || d.secs) ? `<div class="breakdown">${d.speed ? `<span>Tempo-Bonus ⚡</span><b>+${d.speed}</b>` : ""}${d.rank ? `<span>Unter den Ersten 🥇</span><b>+${d.rank}</b>` : ""}${d.secs ? `<span>Zeit</span><b>${Math.floor(d.secs / 60)}:${String(d.secs % 60).padStart(2, "0")} min</b>` : ""}</div>` : ""}
        ${res.letter ? `<div class="goldletter">${res.letter}</div><p class="sub">Dein goldener Buchstabe für das Finale an Tür 24.</p>` : ""}
      </div>`);
      bd.appendChild(w);
      const sv = h(`<div class="box" style="margin-top:16px"><div class="kicker">Wer hat's schon?</div><div class="solvers"></div></div>`);
      bd.appendChild(sv);
      try {
        const L = await API.solvers(day);
        sv.querySelector(".solvers").innerHTML = L.length ? L.map((x, i) => `<div><span>${["🥇", "🥈", "🥉"][i] || "✓"}</span><span class="ava" style="width:28px;height:28px;font-size:15px">${x.avatar}</span>${esc(x.name)}<span>+${x.points}</span></div>`).join("") : `<p class="sub">Noch niemand.</p>`;
      } catch (e) {}
      if (fresh) { confetti(); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 160), i * 110)); buzz([30, 50, 30]); }
      if (r.kind === "creative") WIDGETS.gallery(bd, { api: API, door: r, toast });
      const btn = h(`<div class="actions"><button class="btn wide">Zurück zum Kalender</button></div>`); btn.firstChild.onclick = () => { closeSheet(); done(); };
      bd.appendChild(btn);
    };

    if (r.solved && r.kind !== "creative") { bd.prepend(h(`<p class="intro">${p.intro}</p>`)); return showWin(r, false); }

    bd.appendChild(h(`<p class="intro">${p.intro}</p>`));
    const area = h(`<div></div>`); bd.appendChild(area);
    if (r.kind === "creative" && r.solved) area.appendChild(h(`<div class="late" style="color:var(--mint)">✓ Erledigt: +${r.points} Punkte. Du kannst dein Bild noch austauschen.</div>`));
    const ctx = {
      api: API, door: r, payload: p, toast, cleanup: sheetCleanup,
      letters: S.doors.filter(d => d.day < 24).map(d => ({ day: d.day, letter: d.letter })),
      submit: (parts) => API.submit(day, parts),
      submitGame: (stats) => API.submitGame(day, stats),
      onSolved: (res) => showWin(res, true),
    };
    WIDGETS.render(area, ctx);

    if (r.has_hint && !r.solved) {
      const hb = h(`<div class="actions"><button class="btn ghost small">💡 Tipp anzeigen (−20 Punkte)</button></div>`);
      const showHint = (t) => { hb.innerHTML = ""; hb.appendChild(h(`<div class="hintbox" style="width:100%">💡 ${esc(t)}</div>`)); };
      if (r.hint) showHint(r.hint);
      else hb.firstChild.onclick = async () => {
        if (!confirm("Tipp ansehen? Das kostet 20 Punkte.")) return;
        try { showHint(await API.hint(day)); } catch (e) { toast(e.message); }
      };
      bd.appendChild(hb);
    }
  }

  /* =================================================================== Regeln & Profil */
  function rulesSheet() {
    sheet(`<div class="sh-head"><div><div class="k">Spielregeln</div><h3>So gibt's Punkte</h3></div><button class="x">✕</button></div>
      <div class="rules">
        <div><span>🔓</span><div>Jeden Morgen um <b>6 Uhr</b> öffnet ein neues Türchen.</div></div>
        <div><span>✅</span><div><b>100 Punkte</b> für jede gelöste Aufgabe.</div></div>
        <div><span>⚡</span><div><b>Bis zu 50 Punkte Tempo-Bonus.</b> Die Stoppuhr startet erst, wenn <i>du</i> das Türchen öffnest. Schule oder Arbeit sind also kein Nachteil.</div></div>
        <div><span>🥇</span><div>Die ersten drei des Tages bekommen <b>+15 / +10 / +5</b>.</div></div>
        <div><span>💡</span><div>Ein Tipp kostet 20 Punkte, ein Fehlversuch 5 (höchstens 30).</div></div>
        <div><span>⏰</span><div>Verpasste Türchen kannst du <b>nachholen</b>, dann ohne Bonus.</div></div>
        <div><span>❤️</span><div>Bei Kreativ-Türchen gibt's <b>10 Punkte pro Herz</b> aus der Familie.</div></div>
        <div><span>🔤</span><div>Jedes gelöste Türchen verrät einen <b>goldenen Buchstaben</b>. Du brauchst sie für das Finale.</div></div>
        <div><span>🏆</span><div>Tür 24 zählt <b>doppelt</b>. Am <b>24.12. um 18 Uhr</b> gewinnen die besten drei: <b>${prizeLine()}</b>. Bei Gleichstand bekommen alle den höheren Preis.</div></div>
      </div><div class="actions"><button class="btn wide" onclick="this.closest('.sheet').previousSibling.click()">Alles klar!</button></div>`);
  }

  function profileSheet() {
    const sh = sheet(`<div class="sh-head"><span class="ava l">${S.me.avatar}</span><div><div class="k">Angemeldet als</div><h3>${esc(S.me.name)}</h3></div><button class="x">✕</button></div>
      <div class="field"><span>Avatar ändern</span><div class="avas">${AVAS.map(a => `<button type="button" class="${a === S.me.avatar ? "on" : ""}">${a}</button>`).join("")}</div></div>
      <div class="box sub">📱 <b>Tipp:</b> Leg dir die Seite auf den Startbildschirm. iPhone: Teilen → „Zum Home-Bildschirm“. Android: Menü ⋮ → „Zum Startbildschirm hinzufügen“.</div>
      <div class="actions"><button class="btn ghost wide">Abmelden</button></div>`);
    sh.querySelectorAll(".avas button").forEach(b => b.onclick = async () => {
      try { await API.setAvatar(b.textContent); S.me.avatar = b.textContent; sh.querySelector(".sh-head .ava").textContent = b.textContent; sh.querySelectorAll(".avas button").forEach(x => x.classList.toggle("on", x === b)); document.querySelector(".me .ava").textContent = b.textContent; buzz(); }
      catch (e) { toast(e.message); }
    });
    sh.querySelector(".actions .btn").onclick = async () => { await API.logout(); closeSheet(); S.me = null; location.hash = ""; renderAuth("log"); };
  }

  /* =================================================================== Rangliste */
  async function renderBoard() {
    const top = shell("rang");
    const body = h(`<main><div class="sect" style="margin-top:6px"><h2>Rangliste</h2><span class="sub" id="upd"></span></div><div id="bd"><p class="sub">Lädt …</p></div></main>`);
    app.appendChild(body);
    const load = async () => {
      try { [S.board, S.final] = await Promise.all([API.leaderboard(), API.finalState()]); } catch (e) { body.querySelector("#bd").innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
      myPoints(top);
      const B = S.board, el = body.querySelector("#bd");
      const pod = [B[1], B[0], B[2]];
      el.innerHTML = `${S.final?.done ? "" : `<div class="panel prize wt-host" style="margin-bottom:14px">${window.WICHTEL ? WICHTEL.swing() : ""}<div class="row spread"><div><div class="kicker">Es geht um</div><div class="sub">Stand ${fmtDay(S.final.final_at)}, ${fmtTime(S.final.final_at)} Uhr gewinnen</div></div></div><div class="prizes" style="margin-top:8px">${prizeLine()}</div></div>`}
        <div class="podium">${pod.map((x, i) => x ? `<div class="pod p${[2, 1, 3][i]}">${i === 1 ? `<span class="crown">👑</span>` : ""}<div class="ava ${i === 1 ? "xl" : "l"}">${x.avatar}</div><div class="nm">${esc(x.name)}</div><div class="pp">${x.points} Pkt</div><div class="blk">${placeOf(x.id)}</div></div>` : `<div></div>`).join("")}</div>
        <div class="list">${B.map((x, i) => `<div class="li ${x.id === S.me.id ? "me" : ""}"><span class="pl">${placeOf(x.id)}</span><span class="ava">${x.avatar}</span><div><div class="nm">${esc(x.name)}${x.today ? `<span class="dot" title="Heute schon gelöst"></span>` : ""}</div><div class="st">${x.solved} gelöst${x.hearts ? ` · ${x.hearts} ❤️` : ""}</div></div><span class="pp">${x.points}</span></div>`).join("")}</div>
        ${B.length ? "" : `<p class="sub">Noch niemand dabei.</p>`}
        <p class="sub" style="margin-top:12px">● grüner Punkt = hat das heutige Türchen schon gelöst</p>`;
      body.querySelector("#upd").textContent = "aktualisiert " + new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    };
    await load();
    S.timers.push(setInterval(load, 30000));
  }

  /* =================================================================== Spielleitung */
  async function renderAdmin() {
    shell("admin");
    const body = h(`<main class="admin"><div class="sect" style="margin-top:6px"><h2>Spielleitung</h2></div><div id="bd"><p class="sub">Lädt …</p></div></main>`);
    app.appendChild(body);
    const el = body.querySelector("#bd");
    const load = async () => {
      let o;
      try { o = await API.admin.overview(); } catch (e) { el.innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
      const pts = (u, d) => o.solves.find(s => s.user_id === u && s.day === d);
      const op = (u, d) => o.opens.find(s => s.user_id === u && s.day === d);
      el.innerHTML = `
        <div class="panel" style="margin-bottom:14px"><div class="kicker" style="margin-bottom:10px">Übersicht (Punkte je Türchen · 👀 = geöffnet, nicht gelöst)</div>
        <div class="scrollx"><table><tr><th>Name</th>${Array.from({ length: 24 }, (_, i) => `<th>${i + 1}</th>`).join("")}<th>Mit&shy;spieler</th></tr>
        ${o.players.map(u => `<tr><td>${u.avatar} ${esc(u.name)}${u.is_admin ? " 🛠️" : ""}</td>${Array.from({ length: 24 }, (_, i) => { const s = pts(u.id, i + 1), x = op(u.id, i + 1); return `<td title="${x ? `Fehler: ${x.wrong}, Tipps: ${x.hints}` : ""}" ${s || x ? `data-u="${u.id}" data-d="${i + 1}" style="cursor:pointer"` : ""}>${s ? s.points : x ? "👀" : ""}</td>`; }).join("")}<td><input type="checkbox" data-p="${u.id}" ${u.is_player ? "checked" : ""}></td></tr>`).join("")}
        </table></div><p class="sub" style="margin-top:8px">Tipp auf eine Zahl = Türchen für diese Person zurücksetzen.</p></div>

        <div class="panel" style="margin-bottom:14px"><div class="kicker" style="margin-bottom:10px">Bonus- oder Strafpunkte</div>
        <div class="row"><select class="inp" style="flex:1;min-width:140px" id="bu">${o.players.map(u => `<option value="${u.id}">${u.avatar} ${esc(u.name)}</option>`).join("")}</select>
        <input class="inp" id="bp" type="number" value="20" style="width:100px"><input class="inp" id="br" placeholder="Grund" style="flex:2;min-width:160px"><button class="btn small" id="bb">Vergeben</button></div>
        ${o.bonus.length ? `<p class="sub" style="margin-top:10px">${o.bonus.map(b => `${esc(o.players.find(p => p.id === b.user_id)?.name || "?")}: ${b.points > 0 ? "+" : ""}${b.points} (${esc(b.reason || "")})`).join(" · ")}</p>` : ""}</div>

        <div class="panel"><div class="kicker" style="margin-bottom:10px">Einstellungen</div>
        <label class="field"><span>Familien-Code</span><input class="inp" data-k="family_code" value="${esc(o.settings?.family_code || "")}"></label>
        ${[1, 2, 3].map(n => { const sx = n === 1 ? "" : "_" + n; return `
        <label class="field"><span>${MEDAL[n]} Preis Platz ${n} (sieht jeder)</span><input class="inp" data-k="voucher_value${sx}" value="${esc(o.settings?.["voucher_value" + sx] || "")}"></label>
        <label class="field"><span>${MEDAL[n]} Gutschein-Text / Code Platz ${n} (sieht nur, wer Platz ${n} holt)</span><input class="inp" data-k="voucher_text${sx}" value="${esc(o.settings?.["voucher_text" + sx] || "")}"></label>`; }).join("")}
        <label class="field"><span>Ende (Siegerehrung)</span><input class="inp" data-k="final_at" value="${esc(o.settings?.final_at || "")}"></label>
        <button class="btn small" id="sv">Speichern</button></div>`;
      el.querySelectorAll("[data-p]").forEach(c => c.onchange = async () => { await API.admin.setPlayer(c.dataset.p, c.checked); toast("Gespeichert"); });
      el.querySelectorAll("td[data-u]").forEach(td => td.onclick = async () => {
        if (!confirm(`Türchen ${td.dataset.d} für diese Person zurücksetzen? Punkte und Stoppuhr werden gelöscht.`)) return;
        await API.admin.reset(td.dataset.u, +td.dataset.d); toast("Zurückgesetzt"); load();
      });
      el.querySelector("#bb").onclick = async () => {
        const p = parseInt(el.querySelector("#bp").value, 10); if (!p) return;
        await API.admin.bonus(el.querySelector("#bu").value, p, el.querySelector("#br").value); toast("Vergeben ✓"); load();
      };
      el.querySelector("#sv").onclick = async () => {
        try { for (const i of el.querySelectorAll("[data-k]")) if (i.value.trim()) await API.admin.set(i.dataset.k, i.value.trim()); toast("Gespeichert ✓"); }
        catch (e) { toast(e.message); }
      };
    };
    load();
  }

  boot();
})();
