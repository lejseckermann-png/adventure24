/* Eigene Grafiken als SVG (keine fremden Bilder). */
window.ART = (() => {
  const star = (cx, cy, R, r, n = 5) => {
    let p = [];
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : R;
      p.push((cx + rr * Math.cos(a)).toFixed(1) + "," + (cy + rr * Math.sin(a)).toFixed(1));
    }
    return p.join(" ");
  };

  /* ---------------- Ausmalbild (Tür 5) ---------------- */
  function baum() {
    const S = 'stroke="#1d1d33" stroke-width="3" stroke-linejoin="round" fill="#fff" class="rg"';
    const b = [[150, 330, 14], [252, 322, 14], [200, 262, 12], [158, 222, 11], [242, 216, 11], [200, 160, 10], [288, 356, 12], [112, 356, 12]];
    return `<svg viewBox="0 0 400 480" xmlns="http://www.w3.org/2000/svg">
<rect x="0" y="0" width="400" height="480" fill="#fff" class="rg"/>
<circle cx="330" cy="70" r="32" ${S}/>
<polygon points="${star(60, 62, 16, 7)}" ${S}/>
<polygon points="${star(140, 38, 11, 5)}" ${S}/>
<polygon points="${star(270, 110, 12, 5)}" ${S}/>
<polygon points="${star(372, 160, 10, 4)}" ${S}/>
<rect x="180" y="366" width="40" height="40" ${S}/>
<path d="M0 398 Q 100 366 200 392 T 400 382 L400 480 L0 480 Z" ${S}/>
<polygon points="200,168 332,372 68,372" ${S}/>
<polygon points="200,118 302,282 98,282" ${S}/>
<polygon points="200,70 272,192 128,192" ${S}/>
<path d="M114 250 Q200 292 290 240 L295 254 Q200 306 108 264 Z" ${S}/>
<path d="M140 178 Q200 205 262 172 L266 184 Q200 218 136 190 Z" ${S}/>
${b.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${S}/>`).join("")}
<polygon points="${star(200, 62, 28, 12)}" ${S}/>
<rect x="56" y="378" width="74" height="58" ${S}/>
<rect x="86" y="378" width="14" height="58" ${S}/>
<rect x="50" y="364" width="86" height="18" rx="3" ${S}/>
<rect x="276" y="392" width="64" height="44" ${S}/>
<rect x="301" y="392" width="12" height="44" ${S}/>
<rect x="271" y="380" width="74" height="15" rx="3" ${S}/>
<g fill="none" stroke="#1d1d33" stroke-width="2.4" stroke-linecap="round">
<path d="M30 180 l12 0 M36 174 l0 12 M32 176 l8 8 M40 176 l-8 8"/>
<path d="M350 250 l12 0 M356 244 l0 12 M352 246 l8 8 M360 246 l-8 8"/>
<path d="M90 120 l10 0 M95 115 l0 10"/>
</g>
</svg>`;
  }

  /* ---------------- Schiebepuzzle (Tür 8) ---------------- */
  function schneemann() {
    return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="nh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1450"/><stop offset=".7" stop-color="#3b3fa8"/><stop offset="1" stop-color="#8a6fd8"/></linearGradient>
<radialGradient id="mo" cx=".4" cy=".4"><stop offset="0" stop-color="#fffbe6"/><stop offset="1" stop-color="#ffd76a"/></radialGradient>
</defs>
<rect width="300" height="300" fill="url(#nh)"/>
<circle cx="240" cy="55" r="26" fill="url(#mo)"/>
<circle cx="250" cy="48" r="22" fill="#2a2f8a" opacity=".0"/>
${[[30, 30], [80, 60], [130, 25], [175, 70], [60, 110], [280, 120], [205, 20], [20, 150]].map(([x, y]) => `<polygon points="${star(x, y, 5, 2)}" fill="#fff"/>`).join("")}
<path d="M0 210 Q80 170 160 205 T300 190 L300 300 L0 300Z" fill="#dfe9ff"/>
<path d="M0 240 Q90 215 180 245 T300 235 L300 300 L0 300Z" fill="#fff"/>
<g transform="translate(40 120)"><polygon points="20,0 45,55 -5,55" fill="#1f7a4d"/><polygon points="20,25 52,90 -12,90" fill="#17663f"/><rect x="15" y="90" width="10" height="16" fill="#6b3d1e"/><polygon points="${star(20, -2, 8, 3.5)}" fill="#ffd34d"/></g>
<g transform="translate(250 150)"><polygon points="15,0 35,45 -5,45" fill="#1f7a4d"/><polygon points="15,20 40,70 -10,70" fill="#17663f"/><rect x="11" y="70" width="8" height="12" fill="#6b3d1e"/></g>
<circle cx="150" cy="238" r="46" fill="#fff" stroke="#b9c8f0" stroke-width="3"/>
<circle cx="150" cy="172" r="34" fill="#fff" stroke="#b9c8f0" stroke-width="3"/>
<circle cx="150" cy="122" r="26" fill="#fff" stroke="#b9c8f0" stroke-width="3"/>
<rect x="128" y="76" width="44" height="30" rx="3" fill="#222"/><rect x="118" y="102" width="64" height="8" rx="3" fill="#222"/><rect x="128" y="94" width="44" height="7" fill="#e23b4e"/>
<circle cx="141" cy="118" r="3.5" fill="#222"/><circle cx="159" cy="118" r="3.5" fill="#222"/>
<polygon points="150,124 178,130 150,132" fill="#ff8a1f"/>
<path d="M140 136 q10 6 20 0" stroke="#222" stroke-width="2.5" fill="none" stroke-linecap="round"/>
<path d="M122 146 Q150 160 178 146 L180 156 Q150 172 120 156Z" fill="#e23b4e"/><rect x="160" y="150" width="14" height="34" rx="4" fill="#e23b4e"/>
<circle cx="150" cy="170" r="4" fill="#222"/><circle cx="150" cy="186" r="4" fill="#222"/><circle cx="150" cy="226" r="4.5" fill="#222"/>
<path d="M118 170 L84 146 M90 150 l-6 -12 M90 150 l-12 -2" stroke="#6b3d1e" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M182 170 L216 144 M210 148 l6 -12 M210 148 l12 0" stroke="#6b3d1e" stroke-width="4" fill="none" stroke-linecap="round"/>
<rect x="190" y="252" width="34" height="26" rx="3" fill="#2a8cff"/><rect x="203" y="252" width="8" height="26" fill="#ffd34d"/>
<rect x="74" y="258" width="28" height="22" rx="3" fill="#ff4d8a"/><rect x="85" y="258" width="6" height="22" fill="#fff"/>
</svg>`;
  }

  /* ---------------- Unterschiede (Tür 10) ---------------- */
  const DORF_DIFFS = [[330, 45, 32], [100, 170, 20], [264, 192, 18], [195, 212, 22], [345, 98, 20], [372, 232, 22], [75, 88, 26]];
  function dorf(fake) {
    const win = (x, y, on) => `<rect x="${x}" y="${y}" width="20" height="20" rx="2" fill="${on ? "#ffd65a" : "#2b3466"}" stroke="#5b3a1e" stroke-width="2"/>`;
    return `<svg viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="ds${fake ? 1 : 0}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1450"/><stop offset="1" stop-color="#4a4fb8"/></linearGradient></defs>
<rect width="400" height="260" fill="url(#ds${fake ? 1 : 0})"/>
${[[20, 20], [60, 50], [120, 18], [170, 50], [220, 22], [270, 60], [385, 20], [150, 80]].map(([x, y]) => `<polygon points="${star(x, y, 4.5, 2)}" fill="#fff"/>`).join("")}
${fake ? "" : `<circle cx="330" cy="45" r="22" fill="#fff3c4"/><circle cx="339" cy="39" r="18" fill="#2a3290"/>`}
${fake ? "" : `<g fill="#c9d3f5" opacity=".85"><circle cx="72" cy="92" r="8"/><circle cx="80" cy="78" r="10"/><circle cx="72" cy="62" r="9"/></g>`}
<path d="M0 205 Q100 190 200 205 T400 200 L400 260 L0 260Z" fill="#f2f6ff"/>
<rect x="64" y="100" width="18" height="40" fill="#8a3b2a"/>
<rect x="45" y="140" width="110" height="80" fill="#c8553d"/>
<polygon points="35,145 100,100 165,145" fill="#fff"/>
${win(60, 160, true)}${win(90, 160, fake)}${win(120, 160, true)}
<rect x="95" y="190" width="18" height="30" fill="#5b3a1e"/>
<rect x="160" y="160" width="80" height="62" fill="#3d6fb8"/>
<polygon points="150,165 200,128 250,165" fill="#fff"/>
${win(170, 172, true)}${win(214, 172, true)}
<rect x="184" y="196" width="22" height="26" rx="10" fill="${fake ? "#2a62d8" : "#d6263c"}"/>
<circle cx="264" cy="215" r="16" fill="#fff" stroke="#c9d3f5" stroke-width="2"/>
<circle cx="264" cy="190" r="12" fill="#fff" stroke="#c9d3f5" stroke-width="2"/>
<rect x="255" y="170" width="18" height="10" fill="#222"/><rect x="251" y="178" width="26" height="4" fill="#222"/>
<circle cx="260" cy="188" r="1.8" fill="#222"/><circle cx="268" cy="188" r="1.8" fill="#222"/>
${fake ? "" : `<polygon points="264,192 276,195 264,197" fill="#ff8a1f"/>`}
<path d="M254 200 Q264 206 274 200 L275 205 Q264 212 253 205Z" fill="#2fb36b"/>
<polygon points="345,110 375,165 315,165" fill="#1f7a4d"/>
<polygon points="345,135 385,205 305,205" fill="#17663f"/>
<rect x="340" y="205" width="10" height="16" fill="#6b3d1e"/>
${fake ? "" : `<polygon points="${star(345, 104, 10, 4.5)}" fill="#ffd34d"/>`}
<circle cx="335" cy="160" r="4" fill="#ff4d6d"/><circle cx="355" cy="180" r="4" fill="#ffd34d"/><circle cx="330" cy="192" r="4" fill="#8fd3ff"/>
${fake ? `<rect x="360" y="220" width="24" height="18" rx="2" fill="#ff4d8a"/><rect x="369" y="220" width="6" height="18" fill="#fff"/>` : ""}
<rect x="20" y="226" width="40" height="8" rx="3" fill="#a0522d"/><path d="M18 234 h48 q6 0 6 -6" stroke="#5b3a1e" stroke-width="3" fill="none"/>
</svg>`;
  }

  /* ---------------- Icon für Startbildschirm ---------------- */
  return { baum, schneemann, dorf, DORF_DIFFS, star };
})();
