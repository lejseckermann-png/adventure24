/* Datenzugriff: echte Datenbank (Supabase) oder Demo-Modus (nur dieses Gerät). */
window.API = (() => {
  const C = window.ADVENT_CONFIG;
  const DEMO = !C.SUPABASE_URL;

  const slug = (name) => name.trim().toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFKD").replace(/[^a-z0-9]/g, "") || "x";
  const mail = (name) => slug(name) + "@" + C.EMAIL_DOMAIN;

  const FEHLER = {
    FAMILIENCODE_FALSCH: "Der Familien-Code stimmt nicht.",
    NOCH_ZU: "Dieses Türchen ist noch verschlossen. Geduld! 🔒",
    SCHON_GELOEST: "Das hast du schon gelöst.",
    ZU_SCHNELL: "Hm, das ging verdächtig schnell. Versuch's nochmal in Ruhe.",
    FINALE_VORBEI: "Das Finale ist schon vorbei.",
    "Invalid login credentials": "Name oder Passwort stimmt nicht.",
    "User already registered": "Diesen Namen gibt es schon. Nimm einen anderen oder melde dich an.",
    "Database error saving new user": "Der Familien-Code stimmt nicht.",
  };
  const nice = (e) => {
    const m = (e && (e.message || e.error_description || e)) + "";
    for (const k in FEHLER) if (m.includes(k)) return FEHLER[k];
    if (/Password should be/i.test(m)) return "Das Passwort braucht mindestens 6 Zeichen.";
    if (/fetch|network/i.test(m)) return "Keine Verbindung. Bist du online?";
    return m;
  };
  const err = (e) => { const x = new Error(nice(e)); x.raw = e; return x; };

  /* =================================================================== Supabase */
  function supa() {
    let sb;
    const ready = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js";
      s.onload = () => { sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY); res(); };
      s.onerror = () => rej(new Error("Konnte die Datenbank nicht laden."));
      document.head.appendChild(s);
    });
    const rpc = async (fn, args) => {
      await ready;
      const { data, error } = await sb.rpc(fn, args || {});
      if (error) throw err(error);
      return data;
    };
    let uid = null;
    return {
      demo: false,
      async session() {
        await ready;
        const { data } = await sb.auth.getSession();
        if (!data.session) return null;
        uid = data.session.user.id;
        return this.profile();
      },
      async profile() {
        const { data, error } = await sb.from("profiles").select("id,name,avatar,is_admin,is_player").eq("id", uid).single();
        if (error) throw err(error);
        return data;
      },
      async checkCode(code) { return rpc("check_family_code", { p_code: code }); },
      async nameTaken(name) { return rpc("name_taken", { p_name: name }); },
      async register(name, pw, avatar, code) {
        await ready;
        const { data, error } = await sb.auth.signUp({ email: mail(name), password: pw, options: { data: { name: name.trim(), avatar, code } } });
        if (error) throw err(error);
        if (!data.session) throw new Error("Registriert, aber nicht angemeldet. In Supabase muss „Confirm email“ ausgeschaltet sein.");
        uid = data.user.id;
        return this.profile();
      },
      async login(name, pw) {
        await ready;
        const { data, error } = await sb.auth.signInWithPassword({ email: mail(name), password: pw });
        if (error) throw err(error);
        uid = data.user.id;
        return this.profile();
      },
      async logout() { await ready; await sb.auth.signOut(); uid = null; },
      async setAvatar(a) { const { error } = await sb.from("profiles").update({ avatar: a }).eq("id", uid); if (error) throw err(error); },
      myDoors: () => rpc("my_doors"),
      openDoor: (d) => rpc("open_door", { p_day: d }),
      hint: (d) => rpc("get_hint", { p_day: d }),
      submit: (d, parts) => rpc("submit_answer", { p_day: d, p_parts: parts }),
      submitGame: (d, stats) => rpc("submit_game", { p_day: d, p_stats: stats || {} }),
      async submitWork(d, blob) {
        await ready;
        const path = `${uid}/${d}-${Date.now()}.jpg`;
        const { error } = await sb.storage.from("werke").upload(path, blob, { contentType: "image/jpeg" });
        if (error) throw err(error);
        return rpc("submit_work", { p_day: d, p_path: path });
      },
      imgUrl: (path) => sb.storage.from("werke").getPublicUrl(path).data.publicUrl,
      leaderboard: () => rpc("leaderboard"),
      solvers: (d) => rpc("door_solvers", { p_day: d }),
      gallery: (d) => rpc("gallery", { p_day: d }),
      async heart(workId, on) {
        await ready;
        const q = on ? sb.from("hearts").insert({ work_id: workId, user_id: uid })
                     : sb.from("hearts").delete().eq("work_id", workId).eq("user_id", uid);
        const { error } = await q;
        if (error) throw err(error);
      },
      finalState: () => rpc("final_state"),
      admin: {
        overview: () => rpc("admin_overview"),
        bonus: (u, p, r) => rpc("admin_bonus", { p_user: u, p_points: p, p_reason: r }),
        set: (k, v) => rpc("admin_set", { p_key: k, p_value: v }),
        setPlayer: (u, b) => rpc("admin_set_player", { p_user: u, p_is_player: b }),
        reset: (u, d) => rpc("admin_reset", { p_user: u, p_day: d }),
      },
    };
  }

  /* =================================================================== Demo */
  function demo() {
    const KEY = "adventure24-demo";
    const params = new URLSearchParams(location.search);
    const zeit = params.get("zeit");
    const offset = zeit ? new Date(zeit + "T12:00:00+01:00") - Date.now() : 0;
    const now = () => new Date(Date.now() + offset);
    const allOpen = params.has("alle");
    let content = null;
    const ready = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "../lokal/demo-inhalte.js?v=" + Date.now();
      s.onload = () => { content = window.DEMO_INHALTE; res(); };
      s.onerror = () => rej(new Error("Demo-Inhalte fehlen (lokal/demo-inhalte.js)."));
      document.head.appendChild(s);
    });
    const load = () => JSON.parse(localStorage.getItem(KEY) || "null") || {
      users: [], opens: {}, solves: {}, works: [], hearts: [], bonus: [], settings: { family_code: "demo", voucher_text: "Gutschein über 30 € (Demo)", voucher_value: "30 €", voucher_text_2: "Gutschein über 20 € (Demo)", voucher_value_2: "20 €", voucher_text_3: "Gutschein über 10 € (Demo)", voucher_value_3: "10 €" }, me: null,
    };
    let db = load();
    const save = () => localStorage.setItem(KEY, JSON.stringify(db));
    const wait = (ms = 120) => new Promise(r => setTimeout(r, ms));
    const door = (d) => content.doors.find(x => x.day === d);
    const isOpen = (d) => allOpen || new Date(door(d).open_at) <= now() || me()?.is_admin;
    const me = () => db.users.find(u => u.id === db.me);
    const k = (u, d) => u + ":" + d;
    const norm = (t) => (t || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]/g, "");
    const lev = (a, b) => {
      const m = a.length, n = b.length, D = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
      for (let j = 1; j <= n; j++) D[0][j] = j;
      for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
        D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      return D[m][n];
    };
    const match = (g, acc, exact) => {
      g = norm(g); if (!g) return false;
      return acc.some(a => {
        a = norm(a); if (g === a) return true;
        if (exact || /^[0-9]+$/.test(g)) return false;
        const tol = a.length >= 9 ? 2 : a.length >= 5 ? 1 : 0;
        return tol > 0 && lev(g, a) <= tol;
      });
    };
    // Demo-Mitspieler, damit die Rangliste lebendig aussieht
    const BOTS = [["bot1", "Rudi (Demo)", "🦌", .8], ["bot2", "Flocke (Demo)", "⛄", .6], ["bot3", "Krümel (Demo)", "🍪", .45]];
    function bots() {
      for (const [id, name, avatar, skill] of BOTS) {
        if (!db.users.find(u => u.id === id)) db.users.push({ id, name, avatar, pw: "", is_admin: false, is_player: true, created: 0 });
        for (const t of content.doors) {
          if (t.day >= 24 || new Date(t.open_at) > now() || db.solves[k(id, t.day)]) continue;
          const r = Math.abs(Math.sin(t.day * 7 + id.length * 3 + skill * 10));
          if (r < skill) db.solves[k(id, t.day)] = { points: Math.round(70 + r * 80), at: new Date(new Date(t.open_at).getTime() + 3600e3 * (1 + r * 6)).toISOString(), detail: {} };
        }
      }
    }
    const award = (d, extra = {}) => {
      const t = door(d), o = db.opens[k(db.me, d)];
      const secs = Math.max(1, (now() - new Date(o.at)) / 1000);
      const inWin = now() < new Date(t.bonus_until);
      let speed = 0, rank = 0;
      if (t.kind !== "creative" && inWin) {
        speed = Math.round(50 * t.par / (t.par + secs));
        const n = db.users.filter(u => u.is_player && db.solves[k(u.id, d)]).length;
        rank = [15, 10, 5][n] || 0;
      }
      let pts = 100 + speed + rank - 20 * o.hints - Math.min(30, 5 * o.wrong);
      if (t.kind === "final") pts *= 2;
      pts = Math.max(10, pts);
      const detail = { base: 100, speed, rank, hints: o.hints, wrong: o.wrong, secs: Math.round(secs), late: !inWin, double: t.kind === "final", ...extra };
      db.solves[k(db.me, d)] = { points: pts, at: now().toISOString(), detail };
      save();
      return { ok: true, points: pts, letter: t.letter, detail };
    };
    const board = () => {
      bots(); save();
      const fin = new Date(content.final_at);
      return db.users.filter(u => u.is_player).map(u => {
        const sol = Object.entries(db.solves).filter(([key]) => key.startsWith(u.id + ":"));
        const hearts = db.hearts.filter(h => db.works.find(w => w.id === h.work && w.user === u.id)).length;
        const today = sol.some(([key]) => { const t = door(+key.split(":")[1]); return new Date(t.open_at) <= now() && new Date(t.bonus_until) > now(); });
        return {
          id: u.id, name: u.name, avatar: u.avatar, solved: sol.length, hearts, today,
          points: sol.filter(([, s]) => new Date(s.at) <= fin).reduce((a, [, s]) => a + s.points, 0) + 10 * hearts
            + db.bonus.filter(b => b.user === u.id).reduce((a, b) => a + b.points, 0),
        };
      }).sort((a, b) => b.points - a.points || b.solved - a.solved);
    };
    const prof = (u) => ({ id: u.id, name: u.name, avatar: u.avatar, is_admin: u.is_admin, is_player: u.is_player });

    return {
      demo: true,
      async session() { await ready; return me() ? prof(me()) : null; },
      async checkCode(c) { await wait(); return c.trim().toLowerCase() === db.settings.family_code; },
      async nameTaken(n) { return db.users.some(u => slug(u.name) === slug(n)); },
      async register(name, pw, avatar, code) {
        await ready; await wait(300);
        if (code.trim().toLowerCase() !== db.settings.family_code) throw err("FAMILIENCODE_FALSCH");
        if (pw.length < 6) throw err("Password should be at least 6 characters");
        if (db.users.some(u => slug(u.name) === slug(name))) throw err("User already registered");
        const u = { id: "u" + Date.now(), name: name.trim(), avatar, pw, is_admin: db.users.filter(x => !x.id.startsWith("bot")).length === 0, is_player: true, created: Date.now() };
        db.users.push(u); db.me = u.id; save();
        return prof(u);
      },
      async login(name, pw) {
        await ready; await wait(300);
        const u = db.users.find(x => slug(x.name) === slug(name) && x.pw === pw);
        if (!u) throw err("Invalid login credentials");
        db.me = u.id; save(); return prof(u);
      },
      async logout() { db.me = null; save(); },
      async setAvatar(a) { me().avatar = a; save(); },
      async myDoors() {
        await ready; bots(); save();
        return content.doors.map(t => {
          const s = db.solves[k(db.me, t.day)];
          return { day: t.day, open_at: t.open_at, kind: t.kind, title: t.title, icon: t.icon,
            opened: !!db.opens[k(db.me, t.day)], solved: !!s, points: s?.points, letter: s ? t.letter : null,
            solvers: db.users.filter(u => u.is_player && db.solves[k(u.id, t.day)]).length, _open: isOpen(t.day) };
        });
      },
      async openDoor(d) {
        await ready; await wait();
        if (!isOpen(d)) throw err("NOCH_ZU");
        const t = door(d);
        db.opens[k(db.me, d)] ||= { at: now().toISOString(), hints: 0, wrong: 0 }; save();
        const o = db.opens[k(db.me, d)], s = db.solves[k(db.me, d)];
        return { day: d, kind: t.kind, title: t.title, icon: t.icon, payload: t.payload, opened_at: o.at, bonus_until: t.bonus_until, now: now().toISOString(),
          hints: o.hints, wrong: o.wrong, has_hint: !!t.hint, hint: o.hints ? t.hint : null, solved: !!s, points: s?.points, detail: s?.detail, letter: s ? t.letter : null };
      },
      async hint(d) { await wait(); db.opens[k(db.me, d)].hints = 1; save(); return door(d).hint; },
      async submit(d, parts) {
        await wait(250);
        const t = door(d);
        if (db.solves[k(db.me, d)]) throw err("SCHON_GELOEST");
        const fb = t.answers.map((acc, i) => match(parts[i], acc, t.exact));
        if (fb.every(Boolean)) return award(d);
        db.opens[k(db.me, d)].wrong++; save();
        const hide = t.answers.length > 1;
        return { ok: false, right: fb.filter(Boolean).length, total: fb.length,
          parts: fb.map((v, i) => ["choice", "pick"].includes(t.payload.parts[i].kind) && hide ? null : v) };
      },
      async submitGame(d, stats) {
        await wait(250);
        const o = db.opens[k(db.me, d)];
        if ((now() - new Date(o.at)) / 1000 < door(d).min_secs) throw err("ZU_SCHNELL");
        return award(d, { stats });
      },
      async submitWork(d, blob) {
        const url = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
        db.works = db.works.filter(w => !(w.user === db.me && w.day === d));
        db.works.push({ id: Date.now(), user: db.me, day: d, path: url, at: now().toISOString() });
        try { save(); } catch (e) { throw new Error("Bild zu groß für den Demo-Speicher."); }
        if (db.solves[k(db.me, d)]) return { ok: true, updated: true };
        return award(d);
      },
      imgUrl: (p) => p,
      async leaderboard() { await ready; await wait(); return board(); },
      async solvers(d) {
        return db.users.filter(u => u.is_player && db.solves[k(u.id, d)])
          .map(u => ({ name: u.name, avatar: u.avatar, points: db.solves[k(u.id, d)].points, solved_at: db.solves[k(u.id, d)].at }))
          .sort((a, b) => a.solved_at.localeCompare(b.solved_at));
      },
      async gallery(d) {
        return db.works.filter(w => w.day === d).map(w => {
          const u = db.users.find(x => x.id === w.user);
          return { id: w.id, user_id: w.user, name: u.name, avatar: u.avatar, path: w.path,
            hearts: db.hearts.filter(h => h.work === w.id).length, mine: w.user === db.me,
            liked: db.hearts.some(h => h.work === w.id && h.user === db.me) };
        });
      },
      async heart(id, on) {
        db.hearts = db.hearts.filter(h => !(h.work === id && h.user === db.me));
        if (on) db.hearts.push({ work: id, user: db.me });
        save();
      },
      async finalState() {
        await ready;
        const fin = new Date(content.final_at), done = now() >= fin;
        const st = db.settings, sx = (n) => (n === 1 ? "" : "_" + n);
        const prizes = [1, 2, 3].map(n => ({ place: n, value: st["voucher_value" + sx(n)] })).filter(p => (p.value || "").trim());
        let podium = null, mine = null;
        if (done) {
          const b = board();
          podium = b.map(x => ({ ...x, place: b.filter(y => y.points > x.points).length + 1 }))
            .map(x => ({ ...x, value: prizes.find(p => p.place === x.place)?.value })).filter(x => x.value);
          mine = podium.find(x => x.id === db.me) || null;
        }
        return { final_at: content.final_at, done, prizes, podium, winners: podium && podium.filter(x => x.place === 1),
          me_place: mine?.place ?? null, me_winner: !!mine, my_value: mine?.value ?? null,
          voucher: mine ? st["voucher_text" + sx(mine.place)] : null, voucher_value: st.voucher_value };
      },
      admin: {
        async overview() {
          return { players: db.users.map(prof), settings: db.settings, bonus: db.bonus.map(b => ({ user_id: b.user, ...b })),
            solves: Object.entries(db.solves).map(([key, s]) => ({ user_id: key.split(":")[0], day: +key.split(":")[1], points: s.points, detail: s.detail })),
            opens: Object.entries(db.opens).map(([key, o]) => ({ user_id: key.split(":")[0], day: +key.split(":")[1], wrong: o.wrong, hints: o.hints })) };
        },
        async bonus(u, p, r) { db.bonus.push({ user: u, points: p, reason: r }); save(); },
        async set(key, v) { db.settings[key] = v; save(); },
        async setPlayer(u, b) { db.users.find(x => x.id === u).is_player = b; save(); },
        async reset(u, d) { delete db.solves[k(u, d)]; delete db.opens[k(u, d)]; save(); },
      },
      now,
    };
  }

  const api = DEMO ? demo() : supa();
  api.nice = nice;
  return api;
})();
