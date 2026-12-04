/* ADVENTURE 24 · Wichtel: animierte SVG-Figuren (Bewegung per CSS, siehe style.css „Wichtel“) */
window.WICHTEL = (() => {
  const C = {
    red: "#e0283f", blue: "#2f6fe0", lila: "#7c3aed", gelb: "#f59e0b",
    gruen: "#1f8a5b", rot: "#b8323f", petrol: "#0f766e", gold: "#ffcf4d",
  };

  // Ein Wichtel. hat = Mütze, coat = Jacke, mitt = Handschuhe, prop = "gift" | "lantern"
  function elf({ hat = C.red, coat = C.gruen, mitt = null, prop = null, cls = "" } = {}) {
    mitt = mitt || hat;
    const gift = prop === "gift" ? `<g class="prop">
      <rect x="64" y="100" width="30" height="24" rx="3" fill="#ffcf4d"/><rect x="76" y="100" width="6" height="24" fill="#e0283f"/>
      <rect x="64" y="108" width="30" height="6" fill="#e0283f"/>
      <path d="M79 100 q-10 -12 -14 -2 q6 4 14 2 q10 -12 14 -2 q-6 4 -14 2z" fill="#e0283f"/></g>` : "";
    const lantern = prop === "lantern" ? `<g class="prop">
      <line x1="30" y1="126" x2="30" y2="134" stroke="#5b4630" stroke-width="2"/>
      <circle class="glow" cx="30" cy="144" r="14" fill="rgba(255,190,80,.35)"/>
      <rect x="23" y="134" width="14" height="18" rx="3" fill="#2b2f45" stroke="#ffcf4d" stroke-width="1.5"/>
      <rect class="glow" x="26" y="137" width="8" height="12" rx="2" fill="#ffd36b"/></g>` : "";
    return `<svg class="wt ${cls}" viewBox="0 0 120 160" aria-hidden="true" focusable="false"><g class="whole">
    <ellipse cx="60" cy="155" rx="30" ry="4" fill="rgba(0,0,0,.25)"/>
    <g class="leg leg-l"><rect x="46" y="128" width="11" height="16" rx="4" fill="#3a2a1f"/><ellipse cx="49" cy="147" rx="10" ry="6" fill="#5b3a24"/></g>
    <g class="leg leg-r"><rect x="63" y="128" width="11" height="16" rx="4" fill="#3a2a1f"/><ellipse cx="71" cy="147" rx="10" ry="6" fill="#5b3a24"/></g>
    <g class="arm arm-l"><rect x="27" y="98" width="12" height="26" rx="6" fill="${coat}"/><circle cx="33" cy="126" r="6.5" fill="${mitt}"/></g>
    <path d="M34 130 Q33 96 60 92 Q87 96 86 130 Z" fill="${coat}"/>
    <rect x="35" y="116" width="50" height="6" fill="#2a1d14"/><rect x="55" y="115" width="10" height="8" rx="1.5" fill="none" stroke="#ffcf4d" stroke-width="2"/>
    <path d="M36 88 Q38 122 60 128 Q82 122 84 88 Q60 96 36 88Z" fill="#f4f1ea"/>
    <path d="M44 100 q4 10 2 18 M60 104 q0 10 0 18 M76 100 q-4 10 -2 18" stroke="#ddd6c8" stroke-width="2" fill="none"/>
    <g class="hat"><path d="M28 90 Q30 46 62 18 Q76 6 92 12 Q78 20 80 40 Q84 62 92 90 Z" fill="${hat}"/>
      <path d="M62 18 Q76 6 92 12 Q78 20 80 40" fill="rgba(0,0,0,.12)"/>
      <circle cx="93" cy="12" r="7.5" fill="#fff"/>
      <path d="M26 92 Q60 78 94 92 L94 98 Q60 86 26 98Z" fill="#fff"/></g>
    <ellipse cx="60" cy="96" rx="9.5" ry="8.5" fill="#f4a07a"/><circle cx="57" cy="93" r="2.5" fill="rgba(255,255,255,.6)"/>
    <g class="arm arm-r"><rect x="81" y="98" width="12" height="26" rx="6" fill="${coat}"/><circle cx="87" cy="126" r="6.5" fill="${mitt}"/></g>
    ${gift}${lantern}
  </g></svg>`;
  }

  // Zwei Wichtel spazieren über einen Schneestreifen
  const strip = () => `<div class="wt-strip" aria-hidden="true"><div class="wt-ground"></div>
    ${elf({ prop: "gift", cls: "wt-walk" })}${elf({ hat: C.blue, coat: C.rot, prop: "lantern", cls: "wt-walk b" })}</div>`;

  // Wichtel guckt hinter einem Türchen hervor und winkt
  const peek = () => `<div class="wt-peek" aria-hidden="true">${elf({ hat: C.lila, coat: C.gruen })}</div>`;

  // Wichtel sitzt oben auf einem Türchen und baumelt mit den Beinen
  const sitter = () => `<div class="wt-sit" aria-hidden="true">${elf({ hat: C.red, coat: C.gruen })}</div>`;

  // Wichtel schaukelt an einem Stern
  const swing = () => `<div class="wt-swingbox" aria-hidden="true">
    <svg class="wt-star" viewBox="0 0 24 24"><path fill="#ffcf4d" d="M12 1.5l3 6.7 7.3.7-5.5 4.9 1.6 7.2L12 17.3 5.6 21l1.6-7.2L1.7 8.9 9 8.2z"/></svg>
    <div class="wt-swinger"><svg class="wt-rope" viewBox="-40 0 80 100"><path d="M0 0 L-22 76 M0 0 L22 76" stroke="#ffcf4d" stroke-width="2" fill="none"/></svg>
    ${elf({ hat: C.red, coat: C.petrol, mitt: C.gold })}</div></div>`;

  // Jubel-Wichtel mit Funkeln
  const cheer = () => {
    const sp = ["✨", "⭐", "❄️", "✨", "⭐", "❄️", "✨", "⭐"];
    return `<div class="wt-cheer" aria-hidden="true">${elf({ hat: C.gelb, coat: C.rot })}${sp.map((s, i) => {
      const a = i / sp.length * Math.PI * 2;
      return `<span class="wt-spark" style="--x:${Math.round(Math.cos(a) * 70)}px;--y:${Math.round(Math.sin(a) * 50 - 30)}px">${s}</span>`;
    }).join("")}</div>`;
  };

  return { elf, strip, peek, sitter, swing, cheer };
})();
