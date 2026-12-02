/* Rätsel, Spiele und Kreativ-Aufgaben. */
window.WIDGETS = (() => {
  const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const buzz = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  /* ---------- Töne ---------- */
  let AC = null;
  const tone = (f, ms = 180, type = "sine", vol = .18) => {
    try {
      AC ||= new (window.AudioContext || window.webkitAudioContext)();
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.value = f; o.connect(g); g.connect(AC.destination);
      g.gain.setValueAtTime(vol, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + ms / 1000);
      o.start(); o.stop(AC.currentTime + ms / 1000);
    } catch (e) {}
  };

  /* =================================================================== Quiz (mehrteilig) */
  function multi(el, ctx) {
    const p = ctx.payload;
    const vals = p.parts.map(() => "");
    const inputs = [];
    const root = h(`<div class="q-${esc(p.style || "std")}"></div>`);
    el.appendChild(root);

    if (p.style === "mathe") root.appendChild(h(`<div class="box mathe">${p.lines.map(esc).join("<br>")}</div>`));
    if (p.style === "verhoer") root.appendChild(h(`<div class="verhoer" style="margin-bottom:14px">${p.cards.map(([n, e, s]) =>
      `<div><div class="e">${e}</div><b>${esc(n)}</b><q>${esc(s)}</q></div>`).join("")}</div>`));

    const api = {
      set(i, v) { vals[i] = v; if (inputs[i] && inputs[i].tagName === "INPUT") inputs[i].value = v; refresh(); },
      get: (i) => vals[i],
    };
    if (p.tool) { const box = h(`<div class="box"></div>`); root.appendChild(box); TOOLS[p.tool](box, p, api, ctx); }

    p.parts.forEach((pt, i) => {
      const w = h(`<div class="part"></div>`);
      if (pt.kind === "grid") { inputs[i] = null; return; }
      const lbl = pt.label && !/^[A-F0-9]$/.test(pt.label) || p.parts.length > 1 ? `<div class="lb">${esc(pt.label)}</div>` : "";
      w.innerHTML = lbl + (pt.prompt ? `<div class="pr">${esc(pt.prompt)}</div>` : "");
      if (pt.kind === "text") {
        const inp = h(`<input class="inp" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Deine Antwort …">`);
        if (pt.inputmode) inp.inputMode = pt.inputmode;
        inp.addEventListener("input", () => { vals[i] = inp.value; inp.classList.remove("bad", "ok"); refresh(); });
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") send(); });
        w.appendChild(inp); inputs[i] = inp;
      } else {
        const opts = h(`<div class="opts ${pt.kind === "pick" ? "inline" : ""}"></div>`);
        (pt.options || []).forEach((o, j) => {
          const b = h(`<button type="button">${esc(o)}</button>`);
          b.onclick = () => { opts.querySelectorAll("button").forEach(x => x.classList.remove("on")); b.classList.add("on"); vals[i] = pt.kind === "pick" ? o.toLowerCase() : String(j); buzz(); refresh(); };
          opts.appendChild(b);
        });
        w.appendChild(opts); inputs[i] = opts;
      }
      root.appendChild(w);
    });

    const msg = h(`<div class="err"></div>`);
    const btn = h(`<button class="btn gold wide">Lösung prüfen</button>`);
    root.append(msg, btn);
    function refresh() { btn.disabled = vals.some(v => !String(v).trim()); }
    refresh();
    btn.onclick = send;
    let busy = false;
    async function send() {
      if (busy || btn.disabled) return;
      busy = true; btn.textContent = "Prüfe …"; msg.textContent = "";
      try {
        const r = await ctx.submit(vals);
        if (r.ok) { tone(660, 120); setTimeout(() => tone(880, 200), 110); ctx.onSolved(r); return; }
        tone(180, 250, "square", .08); buzz([40, 40, 40]);
        (r.parts || []).forEach((ok, i) => {
          const x = inputs[i]; if (!x || ok === null) return;
          x.classList.remove("ok", "bad"); void x.offsetWidth;
          x.classList.add(ok ? "ok" : "bad");
        });
        msg.textContent = r.total > 1 ? `${r.right} von ${r.total} richtig. Weiter so! (−5 Punkte pro Fehlversuch)` : "Leider falsch. Probier's nochmal! (−5 Punkte)";
      } catch (e) { msg.textContent = e.message; }
      busy = false; btn.textContent = "Lösung prüfen";
    }
  }

  /* =================================================================== Werkzeuge */
  const TOOLS = {};

  TOOLS.caesar = (box, p) => {
    box.innerHTML = `<div class="kicker" style="text-align:center">Geheimbotschaft</div><div class="secret">${esc(p.secret)}</div>`;
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let shift = 0, svg;
    const draw = () => {
      const ring = (r, rot, cls, fill) => [...A].map((c, i) => {
        const a = (i * 360 / 26 + rot - 90) * Math.PI / 180;
        return `<text x="${160 + r * Math.cos(a)}" y="${160 + r * Math.sin(a)}" text-anchor="middle" dominant-baseline="central" class="${cls}" fill="${fill}" font-family="Unbounded" font-weight="700" font-size="${r > 120 ? 15 : 13}">${c}</text>`;
      }).join("");
      svg.innerHTML = `<circle cx="160" cy="160" r="155" fill="rgba(255,207,77,.12)" stroke="rgba(255,207,77,.5)"/>
        <circle cx="160" cy="160" r="122" fill="#172056" stroke="rgba(143,211,255,.5)"/>
        <circle cx="160" cy="160" r="86" fill="#0b1030"/>
        <g>${ring(139, 0, "o", "#ffe7a6")}</g>
        <g>${ring(104, shift * 360 / 26, "i", "#bfe6ff")}</g>
        <path d="M160 6 l-7 -2 l7 14 l7 -14z" fill="#fff"/>
        <text x="160" y="148" text-anchor="middle" fill="#9aa3c7" font-size="11" font-weight="700">VERSCHIEBUNG</text>
        <text x="160" y="178" text-anchor="middle" fill="#fff" font-family="Unbounded" font-weight="900" font-size="30">${shift}</text>`;
    };
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 320 320"); svg.classList.add("wheel");
    box.appendChild(svg);
    box.appendChild(h(`<p class="sub" style="text-align:center;margin:8px 0">Außen: Geheimschrift · Innen: Klartext. Dreh die Scheibe!</p>`));
    const row = h(`<div class="row" style="justify-content:center"><button class="btn ghost small">◀</button><button class="btn ghost small">▶</button></div>`);
    row.children[0].onclick = () => { shift = (shift + 25) % 26; draw(); buzz(); };
    row.children[1].onclick = () => { shift = (shift + 1) % 26; draw(); buzz(); };
    box.appendChild(row);
    let start = null;
    const ang = (e) => { const r = svg.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    svg.addEventListener("pointerdown", e => { start = { a: ang(e), s: shift }; svg.setPointerCapture(e.pointerId); });
    svg.addEventListener("pointermove", e => {
      if (!start) return;
      const d = ang(e) - start.a, ns = ((start.s + Math.round(d / (360 / 26))) % 26 + 26) % 26;
      if (ns !== shift) { shift = ns; draw(); buzz(5); }
    });
    svg.addEventListener("pointerup", () => start = null);
    draw();
  };

  TOOLS.wordsearch = (box, p) => {
    const n = p.grid.length;
    const g = h(`<div class="ws" style="grid-template-columns:repeat(${n},1fr)"></div>`);
    const cells = [];
    p.grid.forEach((row, y) => [...row].forEach((c, x) => { const i = h(`<i data-y="${y}" data-x="${x}">${c}</i>`); g.appendChild(i); cells.push(i); }));
    const chips = h(`<div class="chips">${p.words.map(w => `<span data-w="${w}">${w}</span>`).join("")}</div>`);
    const info = h(`<p class="sub" style="text-align:center;margin:10px 0 0"></p>`);
    box.append(g, chips, info);
    const found = new Set(), used = new Set();
    let a = null, sel = [];
    const at = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.parentNode === g ? t : null; };
    const line = (s, t) => {
      const y0 = +s.dataset.y, x0 = +s.dataset.x, y1 = +t.dataset.y, x1 = +t.dataset.x;
      const dy = Math.sign(y1 - y0), dx = Math.sign(x1 - x0), len = Math.max(Math.abs(y1 - y0), Math.abs(x1 - x0));
      if (!(y1 - y0 === 0 || x1 - x0 === 0 || Math.abs(y1 - y0) === Math.abs(x1 - x0))) return null;
      return Array.from({ length: len + 1 }, (_, k) => cells[(y0 + k * dy) * n + x0 + k * dx]);
    };
    const paint = () => cells.forEach(c => c.classList.toggle("sel", sel.includes(c)));
    g.addEventListener("pointerdown", e => { const c = at(e); if (!c) return; a = c; sel = [c]; paint(); g.setPointerCapture(e.pointerId); e.preventDefault(); });
    g.addEventListener("pointermove", e => { if (!a) return; const c = at(e); if (!c) return; const l = line(a, c); if (l) { sel = l; paint(); } });
    const end = () => {
      if (!a) return;
      const w = sel.map(c => c.textContent).join(""), r = [...w].reverse().join("");
      const hit = p.words.find(x => !found.has(x) && (x === w || x === r));
      if (hit) {
        found.add(hit); sel.forEach(c => { c.classList.add("f"); used.add(c); });
        chips.querySelector(`[data-w="${hit}"]`).classList.add("f"); tone(520 + found.size * 40, 140); buzz(20);
        if (found.size === p.words.length) {
          cells.forEach(c => { if (!used.has(c)) c.classList.add("rest"); });
          info.innerHTML = "Alle gefunden! Lies jetzt die <b>goldenen</b> Buchstaben von oben links nach unten rechts.";
        } else info.textContent = `${found.size} von ${p.words.length} gefunden`;
      }
      a = null; sel = []; paint();
    };
    g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
    info.textContent = `0 von ${p.words.length} gefunden · Wisch über die Buchstaben`;
  };

  TOOLS.morse = (box, p) => {
    box.innerHTML = `<div class="lamp"></div>
      <div class="row" style="justify-content:center;margin-bottom:10px"><button class="btn small">▶ Abspielen</button><button class="btn ghost small">🐢 Langsam</button></div>
      <div class="row" style="justify-content:center;gap:5px;margin-bottom:12px">${p.code.map(() => `<span class="ltr" style="width:26px;height:4px;border-radius:2px;background:rgba(255,255,255,.15)"></span>`).join("")}</div>
      <div class="kicker" style="margin-bottom:6px">Notizblock</div>
      <div class="notes"></div>
      <div class="pad"><button class="btn ghost small">·</button><button class="btn ghost small">–</button><button class="btn ghost small">/ nächster</button><button class="btn ghost small">⌫</button></div>
      <details><summary class="link" style="cursor:pointer;margin:6px 0 10px">Morsetabelle</summary>
      <div class="morse-t">${Object.entries(p.table).map(([k, v]) => `<span><b>${k}</b>${v.replace(/\./g, "·").replace(/-/g, "–")}</span>`).join("")}</div></details>`;
    const lamp = box.querySelector(".lamp"), [play, slow] = box.querySelectorAll(".row .btn"), bars = box.querySelectorAll(".ltr");
    const notes = box.querySelector(".notes"); let txt = "";
    const [dot, dash, sp, bs] = box.querySelectorAll(".pad button");
    dot.onclick = () => { txt += "·"; notes.textContent = txt; };
    dash.onclick = () => { txt += "–"; notes.textContent = txt; };
    sp.onclick = () => { txt += " / "; notes.textContent = txt; };
    bs.onclick = () => { txt = txt.replace(/( \/ |.)$/, ""); notes.textContent = txt; };
    let playing = false, unit = 260;
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const run = async () => {
      if (playing) return; playing = true; play.disabled = slow.disabled = true;
      await sleep(400);
      for (let i = 0; i < p.code.length; i++) {
        bars.forEach((b, j) => b.style.background = j === i ? "var(--gold)" : j < i ? "rgba(255,207,77,.35)" : "rgba(255,255,255,.15)");
        for (const s of p.code[i]) {
          lamp.classList.add("on"); tone(620, s === "." ? unit : unit * 3, "sine", .08);
          await sleep(s === "." ? unit : unit * 3);
          lamp.classList.remove("on"); await sleep(unit);
        }
        await sleep(unit * 3);
      }
      bars.forEach(b => b.style.background = "rgba(255,255,255,.15)");
      playing = false; play.disabled = slow.disabled = false;
    };
    play.onclick = () => { unit = 260; run(); };
    slow.onclick = () => { unit = 520; run(); };
  };

  TOOLS.logical = (box, p) => {
    const items = p.groups.flat();
    box.innerHTML = `<ol class="clues">${p.clues.map(c => `<li>${esc(c)}</li>`).join("")}</ol>
      <div class="scrollx"><table class="lg"><tr><th></th>${items.map(x => `<th>${esc(x)}</th>`).join("")}</tr>
      ${p.names.map(n => `<tr><th class="n">${esc(n)}</th>${items.map(() => `<td></td>`).join("")}</tr>`).join("")}</table></div>
      <p class="sub" style="margin:8px 0 0">Tippe in die Felder: einmal ✗, zweimal ✓.</p>`;
    box.querySelectorAll("td").forEach(td => td.onclick = () => {
      const s = td.classList.contains("x") ? "y" : td.classList.contains("y") ? "" : "x";
      td.className = s; td.textContent = s === "x" ? "✗" : s === "y" ? "✓" : ""; buzz();
    });
  };

  TOOLS.sudoku = (box, p, api) => {
    const g = p.givens.slice(), S = p.symbols;
    const grid = h(`<div class="sdk"></div>`);
    const cells = g.map((v, i) => { const b = h(`<button class="${v ? "g" : ""}">${v ? S[v - 1] : ""}</button>`); grid.appendChild(b); return b; });
    const pad = h(`<div class="sympad">${S.map((s, i) => `<button data-v="${i + 1}">${s}</button>`).join("")}<button data-v="0">⌫</button></div>`);
    box.append(grid, pad);
    let cur = -1;
    cells.forEach((b, i) => { if (!p.givens[i]) b.onclick = () => { cur = i; cells.forEach(c => c.classList.remove("sel")); b.classList.add("sel"); buzz(); }; });
    const bad = (i) => {
      const v = g[i]; if (!v) return false;
      const r = Math.floor(i / 6), c = i % 6, br = Math.floor(r / 2) * 2, bc = Math.floor(c / 3) * 3;
      for (let k = 0; k < 6; k++) { if (k !== c && g[r * 6 + k] === v) return true; if (k !== r && g[k * 6 + c] === v) return true; }
      for (let y = br; y < br + 2; y++) for (let x = bc; x < bc + 3; x++) if (y * 6 + x !== i && g[y * 6 + x] === v) return true;
      return false;
    };
    pad.querySelectorAll("button").forEach(b => b.onclick = () => {
      if (cur < 0) return;
      g[cur] = +b.dataset.v; cells[cur].textContent = g[cur] ? S[g[cur] - 1] : ""; buzz();
      cells.forEach((c, i) => c.classList.toggle("bad", !p.givens[i] && bad(i)));
      api.set(0, g.every(Boolean) ? g.join("") : "");
    });
  };

  TOOLS.final = (box, p, api, ctx) => {
    const letters = ctx.letters; // [{day, letter|null}]
    const total = p.lengths.reduce((a, b) => a + b, 0);
    let filled = [];
    box.innerHTML = `<div class="slots"></div><div class="kicker" style="text-align:center;margin-bottom:8px">Deine goldenen Buchstaben (${letters.filter(l => l.letter).length} von 23)</div><div class="tiles"></div>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn ghost small">🔀 Mischen</button><button class="btn ghost small">Leeren</button></div>`;
    const slots = box.querySelector(".slots"), tiles = box.querySelector(".tiles");
    let order = shuffle(letters);
    const draw = () => {
      let k = 0;
      slots.innerHTML = p.lengths.map(n => `<div>${Array.from({ length: n }, () => { const f = filled[k++]; return `<button class="${f ? "f" : ""}" data-s="${k - 1}">${f ? f.letter : ""}</button>`; }).join("")}</div>`).join("");
      tiles.innerHTML = order.map(l => `<button class="${!l.letter ? "miss" : filled.includes(l) ? "used" : ""}" data-d="${l.day}" title="Tür ${l.day}">${l.letter || "?"}</button>`).join("");
      slots.querySelectorAll("button").forEach(b => b.onclick = () => { filled[+b.dataset.s] = null; sync(); });
      tiles.querySelectorAll("button").forEach(b => b.onclick = () => {
        const l = letters.find(x => x.day === +b.dataset.d);
        if (!l.letter) { ctx.toast(`Tür ${l.day} ist noch nicht gelöst. Die kannst du nachholen!`); return; }
        if (filled.includes(l)) return;
        let i = 0; while (filled[i] && i < total) i++;
        if (i < total) { filled[i] = l; buzz(); sync(); }
      });
    };
    const sync = () => {
      draw();
      let k = 0;
      const s = p.lengths.map(n => Array.from({ length: n }, () => (filled[k++]?.letter || "_")).join("")).join(" ");
      api.set(0, filled.filter(Boolean).length === total ? s : "");
    };
    const [mix, clr] = box.querySelectorAll(".row button");
    mix.onclick = () => { order = shuffle(letters); draw(); };
    clr.onclick = () => { filled = []; sync(); };
    draw();
    box.appendChild(h(`<p class="sub" style="text-align:center;margin:12px 0 0">Fehlen dir Buchstaben? Tipp den Satz unten einfach direkt ein.</p>`));
  };

  /* =================================================================== Spiele */
  function gameDone(ctx, stats, retry) {
    return ctx.submitGame(stats).then(r => ctx.onSolved(r)).catch(e => { ctx.toast(e.message); retry && retry(); });
  }

  function memory(el, ctx) {
    const p = ctx.payload;
    const deck = shuffle([...p.cards, ...p.cards]);
    const g = h(`<div class="memory"></div>`);
    const st = h(`<div class="stats"><span>Züge <b>0</b></span><span>Paare <b>0/${p.cards.length}</b></span></div>`);
    el.append(g, st);
    let open = [], moves = 0, pairs = 0, lock = false;
    deck.forEach((c, i) => {
      const b = h(`<button aria-label="Karte"><i class="b">★</i><i class="f">${c}</i></button>`);
      b.onclick = () => {
        if (lock || b.classList.contains("up") || b.classList.contains("done")) return;
        b.classList.add("up"); open.push([b, c]); tone(500 + open.length * 120, 80); buzz();
        if (open.length === 2) {
          moves++; st.children[0].lastChild.textContent = moves;
          const [[b1, c1], [b2, c2]] = open; open = [];
          if (c1 === c2) {
            setTimeout(() => { b1.classList.add("done"); b2.classList.add("done"); tone(880, 160); }, 300);
            pairs++; st.children[1].lastChild.textContent = `${pairs}/${p.cards.length}`;
            if (pairs === p.cards.length) setTimeout(() => gameDone(ctx, { moves }), 700);
          } else { lock = true; setTimeout(() => { b1.classList.remove("up"); b2.classList.remove("up"); lock = false; }, 850); }
        }
      };
      g.appendChild(b);
    });
  }

  function slide(el, ctx) {
    const n = ctx.payload.size, N = n * n;
    const url = ctx.payload.img || "data:image/svg+xml;charset=utf-8," + encodeURIComponent(ART[ctx.payload.art]());
    const box = h(`<div class="slide"></div>`);
    const st = h(`<div class="stats"><span>Züge <b>0</b></span><button class="link">Vorschau zeigen</button></div>`);
    el.append(box, st);
    let pos = [...Array(N).keys()]; // pos[tile] = Feld; Kachel N-1 = Lücke
    const blank = N - 1;
    const nb = (f) => { const y = Math.floor(f / n), x = f % n, r = []; if (y) r.push(f - n); if (y < n - 1) r.push(f + n); if (x) r.push(f - 1); if (x < n - 1) r.push(f + 1); return r; };
    let prev = -1;
    for (let k = 0; k < 160 || pos.every((f, t) => f === t); k++) {
      const opts = nb(pos[blank]).filter(f => f !== prev);
      const f = opts[Math.floor(Math.random() * opts.length)];
      const t = pos.indexOf(f); prev = pos[blank]; pos[t] = pos[blank]; pos[blank] = f;
    }
    let moves = 0, done = false;
    const gap = 3;
    const tiles = [];
    for (let t = 0; t < N - 1; t++) {
      const b = h(`<button><small>${t + 1}</small></button>`);
      b.style.backgroundImage = `url("${url}")`;
      b.style.backgroundPosition = `${(t % n) * 100 / (n - 1)}% ${Math.floor(t / n) * 100 / (n - 1)}%`;
      b.style.backgroundSize = `${n * 100}% ${n * 100}%`;
      b.style.width = b.style.height = `calc(${100 / n}% - ${gap}px)`;
      b.onclick = () => {
        if (done || !nb(pos[blank]).includes(pos[t])) return;
        [pos[t], pos[blank]] = [pos[blank], pos[t]]; moves++; st.children[0].lastChild.textContent = moves; tone(300 + Math.random() * 60, 50, "triangle", .1); place();
        if (pos.every((f, i) => f === i)) { done = true; tone(880, 300); setTimeout(() => gameDone(ctx, { moves }, () => done = false), 400); }
      };
      box.appendChild(b); tiles.push(b);
    }
    const place = () => tiles.forEach((b, t) => { b.style.left = `calc(${(pos[t] % n) * 100 / n}% + ${gap / 2}px)`; b.style.top = `calc(${Math.floor(pos[t] / n) * 100 / n}% + ${gap / 2}px)`; });
    place();
    let prevImg = null;
    st.children[1].onclick = () => {
      if (prevImg) { prevImg.remove(); prevImg = null; st.children[1].textContent = "Vorschau zeigen"; return; }
      prevImg = h(`<img src="${url}" style="display:block;width:200px;margin:10px auto 0;border-radius:10px">`); st.after(prevImg); st.children[1].textContent = "Vorschau ausblenden";
    };
  }

  function diff(el, ctx) {
    const D = ART.DORF_DIFFS;
    const w = h(`<div class="diffwrap"><div><div class="lbl">ORIGINAL</div>${ART.dorf(false)}</div><div><div class="lbl">FÄLSCHUNG · HIER TIPPEN</div>${ART.dorf(true)}</div></div>`);
    const st = h(`<div class="stats"><span>Gefunden <b>0/${D.length}</b></span></div>`);
    el.append(w, st);
    const svgs = w.querySelectorAll("svg");
    const found = new Set();
    svgs.forEach(svg => svg.addEventListener("click", e => {
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const q = pt.matrixTransform(svg.getScreenCTM().inverse());
      const i = D.findIndex(([x, y, r]) => (q.x - x) ** 2 + (q.y - y) ** 2 <= (r + 6) ** 2);
      if (i >= 0 && !found.has(i)) {
        found.add(i); tone(700 + found.size * 50, 150); buzz(25);
        svgs.forEach(s => s.insertAdjacentHTML("beforeend", `<circle cx="${D[i][0]}" cy="${D[i][1]}" r="${D[i][2]}" fill="none" stroke="#4ff0c0" stroke-width="4"/>`));
        st.firstChild.lastChild.textContent = `${found.size}/${D.length}`;
        if (found.size === D.length) setTimeout(() => gameDone(ctx, { found: found.size }), 500);
      } else if (i < 0) {
        svg.insertAdjacentHTML("beforeend", `<text x="${q.x}" y="${q.y}" text-anchor="middle" dominant-baseline="central" fill="#ff4d6d" font-size="22" font-weight="900" class="miss">✗</text>`);
        const m = svg.querySelector(".miss:last-of-type"); setTimeout(() => m && m.remove(), 600); buzz([30, 30]);
      }
    }));
  }

  function catchGame(el, ctx) {
    const p = ctx.payload;
    const wrap = h(`<div class="catch"><canvas width="360" height="480"></canvas><div class="ov"><div><div style="font-size:54px">🛷</div><p class="sub" style="max-width:260px;margin:8px auto 16px">Fang <b>${p.target}</b> Geschenke 🎁 in ${p.secs} Sekunden. Kohle ⚫ kostet 3!</p><button class="btn gold">Los geht's</button></div></div></div>`);
    el.appendChild(wrap);
    const cv = wrap.querySelector("canvas"), c = cv.getContext("2d"), ov = wrap.querySelector(".ov");
    const W = 360, H = 480;
    let sx = W / 2, items = [], score = 0, t0 = 0, running = false, last = 0, spawn = 0, keys = {};
    const GOOD = ["🎁", "🎁", "🎁", "⭐", "🍪"];
    const move = (e) => { const r = cv.getBoundingClientRect(); sx = Math.max(30, Math.min(W - 30, (e.clientX - r.left) / r.width * W)); };
    cv.addEventListener("pointerdown", move); cv.addEventListener("pointermove", move);
    const kd = (e) => { if (["ArrowLeft", "ArrowRight"].includes(e.key)) { keys[e.key] = e.type === "keydown"; e.preventDefault(); } };
    addEventListener("keydown", kd); addEventListener("keyup", kd);
    const start = () => {
      score = 0; items = []; t0 = performance.now(); last = t0; spawn = 0; running = true; ov.style.display = "none"; requestAnimationFrame(loop);
    };
    ov.querySelector("button").onclick = start;
    function loop(t) {
      if (!running) return;
      const dt = Math.min(50, t - last) / 1000; last = t;
      const el2 = (t - t0) / 1000, left = Math.max(0, p.secs - el2);
      if (keys.ArrowLeft) sx = Math.max(30, sx - 380 * dt);
      if (keys.ArrowRight) sx = Math.min(W - 30, sx + 380 * dt);
      spawn -= dt;
      if (spawn <= 0) {
        const bad = Math.random() < .22;
        items.push({ x: 20 + Math.random() * (W - 40), y: -20, v: 140 + Math.random() * 90 + el2 * 4, e: bad ? "⚫" : GOOD[Math.floor(Math.random() * GOOD.length)], bad });
        spawn = Math.max(.32, .7 - el2 * .01);
      }
      c.clearRect(0, 0, W, H);
      c.fillStyle = "rgba(255,255,255,.6)";
      for (let i = 0; i < 40; i++) { const yy = (i * 97 + el2 * 30) % H, xx = (i * 53) % W; c.fillRect(xx, yy, 2, 2); }
      c.font = "30px system-ui"; c.textAlign = "center"; c.textBaseline = "middle";
      items.forEach(it => { it.y += it.v * dt; c.fillText(it.e, it.x, it.y); });
      items = items.filter(it => {
        if (it.y > H - 60 && it.y < H - 20 && Math.abs(it.x - sx) < 40) {
          if (it.bad) { score = Math.max(0, score - 3); tone(120, 200, "square", .08); buzz(60); } else { score++; tone(600 + score * 15, 70); }
          return false;
        }
        return it.y < H + 30;
      });
      c.font = "46px system-ui"; c.fillText("🛷", sx, H - 38);
      c.font = "800 18px Figtree, system-ui"; c.fillStyle = "#fff"; c.textAlign = "left"; c.fillText(`🎁 ${score} / ${p.target}`, 14, 24);
      c.textAlign = "right"; c.fillText(`⏱ ${Math.ceil(left)} s`, W - 14, 24);
      if (score >= p.target) { running = false; tone(880, 300); ov.style.display = "grid"; ov.innerHTML = `<div><div style="font-size:54px">🎉</div><b>Geschafft!</b></div>`; gameDone(ctx, { score }, again); return; }
      if (left <= 0) { running = false; again(`Nur ${score} Geschenke. Noch ein Versuch!`); return; }
      requestAnimationFrame(loop);
    }
    function again(msg) {
      ov.style.display = "grid";
      ov.innerHTML = `<div><div style="font-size:54px">⏱</div><p class="sub" style="margin:8px 0 16px">${msg || "Nochmal?"}</p><button class="btn gold">Nochmal</button></div>`;
      ov.querySelector("button").onclick = start;
    }
    ctx.cleanup.push(() => { running = false; removeEventListener("keydown", kd); removeEventListener("keyup", kd); });
  }

  function simon(el, ctx) {
    const p = ctx.payload, F = [392, 523, 659, 784];
    const st = h(`<div class="stats"><span>Runde <b>0</b> / ${p.target}</span></div>`);
    const wire = h(`<div class="wire"></div>`);
    const g = h(`<div class="simon">${[0, 1, 2, 3].map(() => `<button aria-label="Licht"></button>`).join("")}</div>`);
    const go = h(`<div style="text-align:center;margin-top:6px"><button class="btn gold">Start</button></div>`);
    el.append(st, wire, g, go);
    const btns = [...g.children];
    let seq = [], inp = 0, accept = false;
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));
    const flash = async (i, ms) => { btns[i].classList.add("lit"); tone(F[i], ms); await sleep(ms); btns[i].classList.remove("lit"); };
    const round = async () => {
      accept = false; st.firstChild.children[0].textContent = seq.length + 1;
      seq.push(Math.floor(Math.random() * 4)); inp = 0;
      await sleep(600);
      const ms = Math.max(260, 520 - seq.length * 25);
      for (const i of seq) { await flash(i, ms); await sleep(140); }
      accept = true;
    };
    btns.forEach((b, i) => b.onclick = async () => {
      if (!accept) return;
      flash(i, 180); buzz();
      if (seq[inp] !== i) {
        accept = false; tone(140, 400, "square", .08); buzz([60, 40, 60]);
        go.innerHTML = `<p class="sub">Falsch! Du hast Runde ${seq.length - 1} geschafft.</p><button class="btn gold">Nochmal</button>`;
        go.querySelector("button").onclick = start; go.style.display = "";
        return;
      }
      inp++;
      if (inp === seq.length) {
        accept = false;
        if (seq.length >= p.target) { await sleep(300); tone(1046, 300); gameDone(ctx, { level: seq.length }, () => { go.style.display = ""; }); return; }
        await sleep(350); round();
      }
    });
    const start = () => { seq = []; go.style.display = "none"; round(); };
    go.querySelector("button").onclick = start;
  }

  /* =================================================================== Kreativ */
  async function toJpeg(src, max, q = .85) {
    const img = new Image(); img.decoding = "async";
    await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = src; });
    const s = Math.min(1, max / Math.max(img.naturalWidth || max, img.naturalHeight || max));
    const w = Math.round((img.naturalWidth || max) * s), hh = Math.round((img.naturalHeight || max) * s);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = hh;
    const c = cv.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, w, hh); c.drawImage(img, 0, 0, w, hh);
    return new Promise(r => cv.toBlob(r, "image/jpeg", q));
  }

  function gallery(el, ctx) {
    const box = h(`<div><div class="sect" style="margin-top:22px"><h2>Familien-Galerie</h2><span class="sub">❤️ = 10 Punkte</span></div><div class="gal"></div></div>`);
    el.appendChild(box);
    const gal = box.querySelector(".gal");
    const load = async () => {
      const list = await ctx.api.gallery(ctx.door.day);
      if (!list.length) { gal.innerHTML = `<p class="sub">Noch keine Werke. Sei die/der Erste!</p>`; return; }
      gal.innerHTML = "";
      list.forEach(w => {
        const f = h(`<figure><img loading="lazy" alt="Werk von ${esc(w.name)}" src="${esc(ctx.api.imgUrl(w.path))}"><figcaption><span>${w.avatar}</span>${esc(w.name)}<button class="heart ${w.liked ? "on" : ""}" ${w.mine ? "disabled title='Eigenes Werk'" : ""}>${w.liked ? "❤️" : "🤍"} ${w.hearts}</button></figcaption></figure>`);
        const hb = f.querySelector(".heart");
        hb.onclick = async () => { if (w.mine) return; try { await ctx.api.heart(w.id, !w.liked); tone(w.liked ? 300 : 900, 120); buzz(); load(); } catch (e) { ctx.toast(e.message); } };
        gal.appendChild(f);
      });
    };
    load();
    return load;
  }

  /* Ausmalen einer Strichzeichnung (PNG/JPG) mit Farbeimer */
  async function colorImg(el, ctx) {
    const PAL = ["#e5383b", "#ff8a1f", "#ffd23f", "#8ac926", "#1f7a4d", "#38b6ff", "#1d3fa3", "#0b1450", "#9b5de5", "#ff70a6", "#8d5524", "#d4a373", "#c0c0c0", "#ffffff", "#fff3c4", "#ffc8dd"];
    const KEY = "atelier2-" + ctx.door.day;
    const w = h(`<div class="colorwrap"><canvas style="width:100%;max-width:440px;display:block;margin:0 auto;border-radius:14px;background:#fff;touch-action:manipulation"></canvas></div>`);
    const pal = h(`<div class="pal">${PAL.map((c, i) => `<button style="background:${c}" data-c="${c}" class="${i === 0 ? "on" : ""}" aria-label="Farbe"></button>`).join("")}</div>`);
    const prog = h(`<div class="prog"><i style="width:0"></i></div>`);
    const act = h(`<div class="actions" style="justify-content:center"><button class="btn ghost small">↶ Zurück</button><button class="btn gold">Fertig – ab in die Galerie</button></div>`);
    el.append(w, pal, prog, act);
    const cv = w.firstChild, c = cv.getContext("2d", { willReadFrequently: true });
    const img = new Image();
    await new Promise((r, j) => { img.onload = r; img.onerror = j; img.src = ctx.payload.img; });
    const W = cv.width = Math.min(900, img.naturalWidth), H = cv.height = Math.round(img.naturalHeight * W / img.naturalWidth);
    c.drawImage(img, 0, 0, W, H);
    const src = c.getImageData(0, 0, W, H).data;
    // Flächen finden (alles Helle, durch dunkle Linien getrennt)
    const lab = new Int32Array(W * H).fill(-1), sizes = [];
    const light = (i) => { const k = i * 4; return src[k] * .3 + src[k + 1] * .59 + src[k + 2] * .11 >= 170; };
    const stack = new Int32Array(W * H);
    for (let s = 0; s < W * H; s++) {
      if (lab[s] !== -1 || !light(s)) continue;
      const id = sizes.length; let n = 0, sp = 0; stack[sp++] = s; lab[s] = id;
      while (sp) {
        const p = stack[--sp]; n++;
        const x = p % W;
        if (x > 0 && lab[p - 1] === -1 && light(p - 1)) { lab[p - 1] = id; stack[sp++] = p - 1; }
        if (x < W - 1 && lab[p + 1] === -1 && light(p + 1)) { lab[p + 1] = id; stack[sp++] = p + 1; }
        if (p >= W && lab[p - W] === -1 && light(p - W)) { lab[p - W] = id; stack[sp++] = p - W; }
        if (p < W * (H - 1) && lab[p + W] === -1 && light(p + W)) { lab[p + W] = id; stack[sp++] = p + W; }
      }
      sizes.push(n);
    }
    const big = sizes.map((n, i) => n >= 150 ? i : -1).filter(i => i >= 0);
    let fills = JSON.parse(localStorage.getItem(KEY) || "{}"), hist = [];
    const out = c.createImageData(W, H);
    const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const render = () => {
      const d = out.data, col = {};
      for (const k in fills) col[k] = hex(fills[k]);
      for (let i = 0; i < W * H; i++) {
        const k = i * 4, f = col[lab[i]];
        if (f) { d[k] = f[0] * src[k] / 255; d[k + 1] = f[1] * src[k + 1] / 255; d[k + 2] = f[2] * src[k + 2] / 255; }
        else { d[k] = src[k]; d[k + 1] = src[k + 1]; d[k + 2] = src[k + 2]; }
        d[k + 3] = 255;
      }
      c.putImageData(out, 0, 0);
      const done = big.filter(i => fills[i]).length;
      prog.firstChild.style.width = (done / big.length * 100) + "%";
      act.lastChild.disabled = done / big.length < .3;
      localStorage.setItem(KEY, JSON.stringify(fills));
    };
    let cur = PAL[0];
    cv.addEventListener("click", (e) => {
      const r = cv.getBoundingClientRect();
      const x = Math.round((e.clientX - r.left) / r.width * W), y = Math.round((e.clientY - r.top) / r.height * H);
      let id = -1;
      for (let rad = 0; rad <= 8 && id < 0; rad += 2)
        for (let dy = -rad; dy <= rad && id < 0; dy += 2) for (let dx = -rad; dx <= rad && id < 0; dx += 2) {
          const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H) { const l = lab[yy * W + xx]; if (l >= 0 && sizes[l] >= 20) id = l; }
        }
      if (id < 0) return;
      hist.push([id, fills[id]]); fills[id] = cur; render(); tone(400 + Math.random() * 300, 60, "sine", .08); buzz();
    });
    pal.querySelectorAll("button").forEach(b => b.onclick = () => { pal.querySelectorAll("button").forEach(x => x.classList.remove("on")); b.classList.add("on"); cur = b.dataset.c; });
    act.firstChild.onclick = () => { const z = hist.pop(); if (!z) return; if (z[1]) fills[z[0]] = z[1]; else delete fills[z[0]]; render(); };
    render();
    let reload;
    const send = act.lastChild;
    if (ctx.door.solved) send.textContent = "Bild aktualisieren";
    send.onclick = async () => {
      send.disabled = true; send.textContent = "Lade hoch …";
      try {
        const blob = await new Promise(r => cv.toBlob(r, "image/jpeg", .88));
        const res = await ctx.api.submitWork(ctx.door.day, blob);
        if (res.updated) { ctx.toast("Bild aktualisiert ✓"); reload && reload(); } else ctx.onSolved(res);
      } catch (er) { ctx.toast(er.message); }
      send.disabled = false; send.textContent = "Bild aktualisieren";
    };
    reload = gallery(el, ctx);
  }

  function color(el, ctx) {
    if (ctx.payload.img) return colorImg(el, ctx);
    const PAL = ["#e5383b", "#ff8a1f", "#ffd23f", "#8ac926", "#1f7a4d", "#38b6ff", "#1d3fa3", "#0b1450", "#9b5de5", "#ff70a6", "#8d5524", "#c0c0c0", "#ffffff", "#fff3c4"];
    const KEY = "atelier-" + ctx.door.day;
    const w = h(`<div class="colorwrap">${ART[ctx.payload.art]()}</div>`);
    const pal = h(`<div class="pal">${PAL.map((c, i) => `<button style="background:${c}" data-c="${c}" class="${i === 0 ? "on" : ""}" aria-label="Farbe"></button>`).join("")}</div>`);
    const prog = h(`<div class="prog"><i style="width:0"></i></div>`);
    const act = h(`<div class="actions" style="justify-content:center"><button class="btn gold">Fertig – ab in die Galerie</button></div>`);
    el.append(w, pal, prog, act);
    const regs = [...w.querySelectorAll(".rg")];
    let cur = PAL[0];
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    regs.forEach((r, i) => { if (saved[i]) r.setAttribute("fill", saved[i]); });
    const upd = () => {
      const n = regs.filter(r => r.getAttribute("fill") !== "#fff").length;
      prog.firstChild.style.width = (n / regs.length * 100) + "%";
      act.firstChild.disabled = n / regs.length < .6;
      localStorage.setItem(KEY, JSON.stringify(regs.map(r => r.getAttribute("fill"))));
    };
    regs.forEach(r => r.addEventListener("click", () => { r.setAttribute("fill", cur); tone(400 + Math.random() * 300, 60, "sine", .08); buzz(); upd(); }));
    pal.querySelectorAll("button").forEach(b => b.onclick = () => { pal.querySelectorAll("button").forEach(x => x.classList.remove("on")); b.classList.add("on"); cur = b.dataset.c; });
    upd();
    let reload;
    act.firstChild.onclick = async () => {
      const btn = act.firstChild; btn.disabled = true; btn.textContent = "Lade hoch …";
      try {
        const svg = w.querySelector("svg").outerHTML.replace("<svg ", '<svg width="800" height="960" ');
        const blob = await toJpeg("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg), 800, .9);
        const r = await ctx.api.submitWork(ctx.door.day, blob);
        if (r.updated) { ctx.toast("Bild aktualisiert ✓"); reload && reload(); } else ctx.onSolved(r);
      } catch (e) { ctx.toast(e.message); }
      btn.disabled = false; btn.textContent = "Bild aktualisieren";
    };
    if (ctx.door.solved) act.firstChild.textContent = "Bild aktualisieren";
    reload = gallery(el, ctx);
  }

  function photo(el, ctx) {
    const box = h(`<label class="upl"><input type="file" accept="image/*" hidden><div style="font-size:44px">📸</div><b>Foto auswählen oder aufnehmen</b><span class="sub">Wird automatisch verkleinert.</span></label>`);
    const act = h(`<div class="actions" style="justify-content:center"><button class="btn gold" disabled>${ctx.door.solved ? "Foto ersetzen" : "Hochladen"}</button></div>`);
    el.append(box, act);
    let blob = null;
    box.querySelector("input").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const url = URL.createObjectURL(f);
      try {
        blob = await toJpeg(url, 1400, .82);
        box.innerHTML = ""; box.appendChild(h(`<img src="${URL.createObjectURL(blob)}" alt="Vorschau">`));
        box.appendChild(h(`<span class="sub">Anderes Foto? Seite neu öffnen.</span>`));
        act.firstChild.disabled = false;
      } catch (er) { ctx.toast("Dieses Bild konnte ich nicht lesen. Bitte ein JPG oder PNG nehmen."); }
    };
    let reload;
    act.firstChild.onclick = async () => {
      const b = act.firstChild; b.disabled = true; b.textContent = "Lade hoch …";
      try { const r = await ctx.api.submitWork(ctx.door.day, blob); if (r.updated) { ctx.toast("Foto ersetzt ✓"); reload(); } else ctx.onSolved(r); }
      catch (e) { ctx.toast(e.message); b.disabled = false; }
      b.textContent = "Foto ersetzen";
    };
    reload = gallery(el, ctx);
  }

  const R = { multi, memory, slide, diff, catch: catchGame, simon, color, photo };
  return {
    render(el, ctx) { (R[ctx.payload.type] || multi)(el, ctx); },
    gallery, tone, buzz, h, esc,
  };
})();
