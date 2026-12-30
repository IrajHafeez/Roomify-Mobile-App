/* Architectural SVG icon helper for furniture pieces & UI icons */
(function () {
  const dk = (h, f) => {
    if (!h || h[0] !== "#" || h.length !== 7) return "#555555";
    return "#" + [1, 3, 5].map(i => Math.min(255, Math.max(0, Math.round(parseInt(h.substr(i, 2), 16) * f))).toString(16).padStart(2, "0")).join("");
  };
  const R_ = (x, y, w, h, f, r, st) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r || 2}" fill="${f}"${st ? ` stroke="${st}" stroke-width="0.9"` : ""}/>`;
  const E_ = (x, y, a, b, f, st) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${st ? ` stroke="${st}" stroke-width="0.9"` : ""}/>`;
  const CR = "#F4EFE6";

  const IC = {
    bed: (c, d) => R_(14,12,92,28,d,4)+R_(10,36,100,26,CR,4,"rgba(0,0,0,.08)")+R_(10,44,100,18,c,4)+R_(18,27,36,12,"#FAF8F4",4,"rgba(0,0,0,.08)")+R_(66,27,36,12,"#FAF8F4",4,"rgba(0,0,0,.08)")+R_(12,62,6,10,d,1)+R_(102,62,6,10,d,1),
    sofa: (c, d) => R_(14,18,92,32,d,7)+R_(8,31,15,31,c,6,"rgba(0,0,0,.06)")+R_(97,31,15,31,c,6,"rgba(0,0,0,.06)")+R_(21,39,38,21,c,5,"rgba(0,0,0,.06)")+R_(61,39,38,21,c,5,"rgba(0,0,0,.06)")+R_(14,62,5,8,d,1)+R_(101,62,5,8,d,1),
    table: (c, d) => R_(10,29,100,8,c,2,"rgba(0,0,0,.08)")+R_(18,37,6,33,d,1)+R_(96,37,6,33,d,1)+R_(24,42,72,3,d,1),
    round: (c, d) => E_(60,31,41,8,c,"rgba(0,0,0,.08)")+R_(57,37,6,31,d,1)+E_(60,69,20,4,d),
    chair: (c, d) => R_(38,9,44,33,c,6,"rgba(0,0,0,.08)")+R_(32,42,56,9,d,4)+R_(36,51,5,21,d,1)+R_(79,51,5,21,d,1),
    stool: (c, d) => E_(60,32,27,8,c,"rgba(0,0,0,.08)")+R_(42,38,4,32,d,1)+R_(74,38,4,32,d,1)+R_(44,54,32,3,d,1),
    shelf: (c, d) => R_(26,6,68,68,c,2,"rgba(0,0,0,.1)")+R_(30,10,60,60,d,1)+R_(30,28,60,3,c)+R_(30,47,60,3,c)+R_(35,14,5,14,"#C9A656")+R_(42,16,5,12,"#5B7E96")+R_(49,14,5,14,"#A85B40")+R_(35,34,6,13,"#6E8B70")+R_(43,36,5,11,"#CFAEA3")+R_(68,35,14,12,"#EAE4D8",3),
    wardrobe: (c, d) => R_(22,6,76,68,c,3,"rgba(0,0,0,.1)")+R_(59,8,2,64,d)+R_(53,36,2,10,"#C2A168",1)+R_(65,36,2,10,"#C2A168",1),
    lamp: (c, d) => `<polygon points="44,10 76,10 86,33 34,33" fill="${c}" stroke="rgba(0,0,0,.08)" stroke-width="0.8"/>`+R_(58,33,4,35,d,1)+E_(60,69,16,4,d),
    plant: (c, d) => `<polygon points="45,51 75,51 70,72 50,72" fill="#9E6A4E"/>`+R_(44,49,32,5,"#8B5A40",2)+E_(46,36,8,16,c)+E_(60,26,8,20,dk(c,1.12))+E_(74,36,8,16,dk(c,0.9)),
    rug: (c, d) => R_(8,20,104,40,c,4,"rgba(0,0,0,.08)")+`<rect x="16" y="27" width="88" height="26" rx="2" fill="none" stroke="${d}" stroke-width="1.5" stroke-dasharray="4 2"/>`,
    tv: (c, d) => R_(14,47,92,22,c,2,"rgba(0,0,0,.1)")+R_(58,47,4,22,d)+R_(26,9,68,36,"#1E1E1E",3)+R_(30,13,60,28,"#323D4A",2),
    desk: (c, d) => R_(8,27,104,8,c,2,"rgba(0,0,0,.08)")+R_(76,35,28,31,d,2)+R_(81,43,18,2,CR)+R_(81,53,18,2,CR)+R_(12,35,5,35,d,1),
    dresser: (c, d) => R_(16,22,88,48,c,3,"rgba(0,0,0,.08)")+R_(20,37,80,2,d)+R_(20,53,80,2,d)+R_(52,29,16,2.5,"#C2A168",1)+R_(52,44,16,2.5,"#C2A168",1)+R_(52,60,16,2.5,"#C2A168",1),
    mirror: (c, d) => `<ellipse cx="60" cy="39" rx="21" ry="33" fill="#DFE7EB" stroke="${c}" stroke-width="5"/><path d="M48 22 L66 56" stroke="#fff" stroke-width="3" opacity=".45"/>`,
    art: (c, d) => R_(26,7,68,64,d,2)+R_(33,14,54,50,CR,1)+E_(60,39,14,14,c),
    fridge: (c, d) => R_(36,6,48,68,c,4,"rgba(0,0,0,.1)")+R_(36,28,48,2,"#8F969C")+R_(75,13,3,11,"#6E747A",1)+R_(75,36,3,18,"#6E747A",1),
    dset: (c, d) => R_(14,38,92,7,c,2,"rgba(0,0,0,.08)")+R_(22,45,6,26,d)+R_(92,45,6,26,d)+R_(22,12,22,26,d,4)+R_(76,12,22,26,d,4)+R_(24,44,18,8,d,2)+R_(78,44,18,8,d,2),
    study: (c, d) => R_(8,34,72,7,c,2)+R_(12,41,5,28,d)+R_(72,41,5,28,d)+R_(24,12,34,22,"#222426",2)+R_(88,22,22,26,d,4)+R_(86,48,26,8,d,2)+R_(90,56,4,14,d)+R_(104,56,4,14,d),
    vanity: (c, d) => R_(34,4,52,40,d,6)+R_(39,9,42,30,"#DFE7EB",4)+R_(18,46,84,8,c,2)+R_(22,54,6,18,d)+R_(92,54,6,18,d)+E_(60,66,14,5,d),
    tub: (c, d) => R_(10,30,100,30,c,10,"rgba(0,0,0,.1)")+R_(18,36,84,18,"#BFE0EE",8)+R_(14,60,6,8,d)+R_(100,60,6,8,d)+R_(96,18,5,14,"#8F969C"),
    toilet: (c, d) => R_(34,12,52,22,c,5,"rgba(0,0,0,.1)")+E_(60,48,22,14,c,"rgba(0,0,0,.1)")+E_(60,48,14,8,"#DCE9EE")+R_(50,62,20,8,d),
    basin: (c, d) => R_(16,36,88,34,d,3)+R_(12,28,96,10,c,4,"rgba(0,0,0,.1)")+E_(60,33,26,5,"#DCE9EE")+R_(58,14,4,14,"#8F969C"),
    shower: (c, d) => R_(24,6,72,66,"#C7DBE3",3,"rgba(0,0,0,.1)")+R_(28,10,64,58,"#EAF4F8",2)+R_(52,12,16,4,"#777777")+R_(30,70,60,4,d),
    washer: (c, d) => R_(26,6,68,68,c,5,"rgba(0,0,0,.1)")+E_(60,44,22,22,"#9CC1D4")+E_(60,44,15,15,"#DCE9EE")+R_(32,12,18,5,"#999999"),
    stove: (c, d) => R_(16,30,88,42,c,3,"rgba(0,0,0,.1)")+E_(38,42,9,3,"#222")+E_(82,42,9,3,"#222")+R_(24,52,72,16,"#3A3C40",3)+R_(16,24,88,8,d,2),
    sink: (c, d) => R_(12,32,96,38,c,3,"rgba(0,0,0,.1)")+R_(14,26,92,8,"#9A9B9E",2)+R_(38,28,44,6,"#DCE9EE",3)+R_(58,14,4,14,"#777"),
    counter: (c, d) => R_(12,30,96,40,c,3,"rgba(0,0,0,.1)")+R_(10,26,100,8,d,2)+R_(40,40,2,28,d)+R_(78,40,2,28,d),
    bench: (c, d) => R_(12,34,96,8,c,2)+R_(14,14,92,10,d,2)+R_(20,42,6,28,d)+R_(94,42,6,28,d)+R_(14,24,4,12,d)+R_(102,24,4,12,d),
    umbrella: (c, d) => `<polygon points="10,36 60,8 110,36" fill="${c}"/><polygon points="60,8 85,36 35,36" fill="${d}" opacity=".55"/>`+R_(58,36,4,36,"#8F9296")+E_(60,72,16,4,d),
    lounger: (c, d) => `<polygon points="14,56 70,56 100,30 108,38 76,64 14,64" fill="${c}"/>`+R_(18,64,6,8,d)+R_(86,60,6,12,d)+R_(10,50,30,8,"#F4EFE6",4),
    swing: (c, d) => R_(10,8,6,64,d)+R_(104,8,6,64,d)+R_(10,8,100,8,d)+R_(26,16,68,8,c,3)+R_(24,44,72,12,c,4)+R_(24,24,2,22,"#8F9296")+R_(94,24,2,22,"#8F9296"),
    firepit: (c, d) => E_(60,48,40,18,d)+E_(60,44,32,12,"#333")+`<polygon points="46,44 54,18 60,34 66,14 74,44" fill="#D98B38"/><polygon points="54,44 60,28 66,44" fill="#C45335"/>`,
    bbq: (c, d) => E_(60,32,34,14,c)+R_(26,28,68,12,d,6)+R_(40,40,3,32,d)+R_(77,40,3,32,d)+R_(34,52,52,3,d),
    planter: (c, d) => R_(14,44,92,26,c,3)+E_(34,36,14,14,"#4E6E47")+E_(60,32,16,18,"#5C7F52")+E_(86,36,14,14,"#476640"),
    tree: (c, d) => R_(54,44,12,28,"#7D5C43")+E_(60,30,34,26,c)+E_(40,38,20,16,d)+E_(80,38,20,16,d),
    hedge: (c, d) => R_(8,30,104,38,c,12)+E_(30,36,10,6,d)+E_(64,34,12,6,d)+E_(94,38,10,6,d),
    flowers: (c, d) => R_(10,50,100,20,"#6B4A2F",4)+[20,38,56,74,92].map((x,i)=>R_(x,36-i%2*6,3,16,"#5C7F52")+E_(x+1,34-i%2*6,7,7,i%2?c:"#E0BC68")).join(""),
    fountain: (c, d) => E_(60,60,46,12,c)+E_(60,58,38,8,"#8DBFD4")+R_(56,32,8,26,d)+E_(60,30,18,6,c)+E_(60,28,14,4,"#8DBFD4")+R_(58,12,4,16,"#8DBFD4")
  };

  window.RM_DK = dk;
  window.RM_IC = (k, c) => `<svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${(IC[k] || IC.table)(c, dk(c, 0.72))}</svg>`;
  window.RM_PV = d => {
    const [w, h] = d.room, k = 10, W = w * k + 16, H = h * k + 16;
    const dm = it => (it.r & 1) ? [F[it.f].h, F[it.f].w] : [F[it.f].w, F[it.f].h];
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;border-radius:10px;display:block;border:1px solid rgba(0,0,0,0.08)" aria-hidden="true">
      <rect width="${W}" height="${H}" fill="${d.wall}"/>
      <rect x="8" y="8" width="${w * k}" height="${h * k}" fill="${d.floor}"/>
      ${(d.items || []).slice().sort((a, b) => (F[b.f]?.s === "rug") - (F[a.f]?.s === "rug")).map(it => {
        const f = F[it.f]; if (!f) return "";
        const [a, b] = dm(it);
        return `<rect x="${8 + it.x / SC * k}" y="${8 + it.y / SC * k}" width="${a * k}" height="${b * k}" rx="2" fill="${it.c}" stroke="rgba(0,0,0,.22)" stroke-width=".6"/>`;
      }).join("")}
    </svg>`;
  };
  window.RM_ELEV = (wall, floor, sofaCol, accentCol, trimCol) => `<svg viewBox="0 0 360 175" style="width:100%;border-radius:10px;display:block" aria-hidden="true">
    <rect width="360" height="124" fill="${wall}"/>
    <rect y="120" width="360" height="6" fill="${trimCol || "#FFFFFF"}" opacity=".78"/>
    <rect y="126" width="360" height="49" fill="${floor}"/>
    <rect x="26" y="18" width="64" height="78" rx="2" fill="#E3EDF0" stroke="${trimCol || "#FAF9F6"}" stroke-width="4"/>
    <line x1="58" y1="18" x2="58" y2="96" stroke="${trimCol || "#FAF9F6"}" stroke-width="2.4"/>
    <line x1="26" y1="57" x2="90" y2="57" stroke="${trimCol || "#FAF9F6"}" stroke-width="2.4"/>
    <rect x="148" y="22" width="64" height="44" rx="1" fill="#FAF8F4" stroke="${accentCol}" stroke-width="2"/>
    <circle cx="180" cy="44" r="11" fill="${accentCol}" opacity=".85"/>
    <rect x="116" y="82" width="136" height="40" rx="6" fill="${dk(sofaCol, 0.88)}"/>
    <rect x="108" y="94" width="16" height="34" rx="5" fill="${sofaCol}"/>
    <rect x="244" y="94" width="16" height="34" rx="5" fill="${sofaCol}"/>
    <rect x="122" y="102" width="61" height="24" rx="4" fill="${sofaCol}"/>
    <rect x="185" y="102" width="61" height="24" rx="4" fill="${sofaCol}"/>
    <rect x="130" y="90" width="24" height="16" rx="4" fill="${accentCol}"/>
    <rect x="110" y="142" width="150" height="18" rx="3" fill="${trimCol || "#EFECE5"}" opacity=".75"/>
    <rect x="146" y="130" width="76" height="7" rx="2" fill="${dk(floor, 0.68)}"/>
    <rect x="292" y="102" width="28" height="26" rx="3" fill="#9E6A4E"/>
    <ellipse cx="298" cy="86" rx="9" ry="17" fill="#55704D"/>
    <ellipse cx="312" cy="84" rx="9" ry="19" fill="#465E40"/>
  </svg>`;
  window.UI_ICON = {
    home: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 001 1h12a1 1 0 001-1V9.5"/></svg>`,
    catalog: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
    planner: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="12" x2="14" y2="12"/><line x1="14" y1="3" x2="14" y2="21"/></svg>`,
    cube: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l9 5v10l-9 5-9-5V7l9-5z"/><path d="M12 22V12"/><path d="M21 7l-9 5-9-5"/></svg>`,
    menu: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>`,
    back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    bag: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>`,
    search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    filter: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="10" y1="18" x2="14" y2="18"/></svg>`,
    moon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>`,
    sun: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>`,
    plus: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`
  };
})();
