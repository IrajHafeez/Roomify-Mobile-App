/* Roomify Mobile App — React 18 Application (12 Connected Screens)
 * Built with React.createElement (no build step required; opens directly via index.html).
 * Features: bottom tab nav, action sheets, touch 2D drag & snap, Three.js 3D orbit/pinch,
 * haptics, dark mode, horizontal snap carousels, PWA manifest/SW, and localStorage sync.
 */
(function () {
  const { useState, useEffect, useRef, useMemo, useCallback } = React;
  const h = React.createElement;

  /* ---------------- Utilities ---------------- */
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const fmt = n => "$" + Math.round(n || 0).toLocaleString();
  const hv = (hex, i) => parseInt((hex || "#ffffff").substr(i, 2), 16) || 0;
  const lum = hex => {
    const c = [1, 3, 5].map(i => hv(hex, i) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const contrast = (a, b) => {
    const la = lum(a), lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  };
  const dm = it => (it.r & 1) ? [F[it.f].h, F[it.f].w] : [F[it.f].w, F[it.f].h];
  const fk = k => FX.find(a => a[0] === k) || FX[0];
  const nc = o => { const f = F[o.f]; return !f || f.s === "rug" || f.s === "art" || ["Table Lamp", "Flower Vase", "Chandelier", "Patio Umbrella"].includes(f.n); };
  const itemCost = d => (d.items || []).reduce((s, it) => s + (F[it.f] ? F[it.f].p : 0), 0);
  const nl = d => { const u = [...new Set((d.items || []).map(i => F[i.f]?.n).filter(Boolean))]; return u.slice(0, 3).join(", ") + (u.length > 3 ? ` +${u.length - 3}` : ""); };
  const cn = hex => {
    hex = hex || "#ffffff"; let best = PAL[0], bd = 1e9;
    PAL.forEach(p => { const d = (hv(p[1], 1) - hv(hex, 1)) ** 2 + (hv(p[1], 3) - hv(hex, 3)) ** 2 + (hv(p[1], 5) - hv(hex, 5)) ** 2; if (d < bd) { bd = d; best = p; } });
    return bd < 750 ? best[0] : "Near " + best[0];
  };
  const clone = obj => JSON.parse(JSON.stringify(obj));

  const blankRoom = () => ({
    name: "New Room", type: "Living Room", room: [14, 12], wall: "#F5F2EC", floor: "#C9AD88",
    walls: ["#F5F2EC", "#F5F2EC", "#F5F2EC", "#F5F2EC"], ceil: "#FAF9F6", H: 9, out: 0,
    items: [], fx: [{ k: "window", w: 0, t: 50, x: 50, z: 50, c: "#5A4636" }, { k: "door", w: 2, t: 84, x: 50, z: 50, c: "#8A6A4F" }, { k: "drum", w: 0, t: 50, x: 50, z: 50, c: "#EFE2C6" }]
  });
  const mkPreset = p => ({
    name: p[0], type: p[6] || "Room", room: p[1].slice(), wall: p[2], floor: p[3],
    walls: [p[2], p[2], p[2], p[2]], ceil: "#FAF9F6", H: 9, out: 0,
    fx: [{ k: "window", w: 0, t: 50, x: 50, z: 50, c: "#5A4636" }, { k: "door", w: 2, t: 84, x: 50, z: 50, c: "#8A6A4F" }, { k: "drum", w: 0, t: 50, x: 50, z: 50, c: "#EFE2C6" }],
    items: p[4].map(a => { const i = F.findIndex(f => f.n === a[0]); return i < 0 ? null : { f: i, x: a[1] * SC, y: a[2] * SC, r: a[3] || 0, c: F[i].col }; }).filter(Boolean)
  });
  const TEMPLATES = P.map((p, idx) => ({ n: p[0], style: p[5], roomType: p[6], desc: p[7], D: mkPreset(p), s: 1, idx }));

  const htmlBox = (markup, cls, style) => h("div", { className: cls, style, dangerouslySetInnerHTML: { __html: markup } });
  const ico = (name, cls) => h("span", { className: cls, style: { display: "inline-flex" }, dangerouslySetInnerHTML: { __html: UI_ICON[name] || "" } });

  async function hashPw(pw, salt) {
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + pw));
      return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, "0")).join("");
    } catch (e) {
      let x = 0; const s = salt + pw; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return "x" + x;
    }
  }

  /* ---------------- Horizontal Scroll Rail (Arrows + Drag + Touch) ---------------- */
  function HRail({ children, compact, label }) {
    const ref = useRef(null);
    const dragRef = useRef({ down: false, startX: 0, startLeft: 0, moved: false });
    const [canLeft, setCanLeft] = useState(false);
    const [canRight, setCanRight] = useState(false);
    const [dragging, setDragging] = useState(false);

    const updateArrows = useCallback(() => {
      const el = ref.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      setCanLeft(el.scrollLeft > 2);
      setCanRight(max > 2 && el.scrollLeft < max - 2);
    }, []);

    useEffect(() => {
      const el = ref.current;
      if (!el) return;
      updateArrows();
      const raf = requestAnimationFrame(updateArrows);
      el.addEventListener("scroll", updateArrows, { passive: true });
      window.addEventListener("resize", updateArrows);
      let ro = null;
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(updateArrows);
        ro.observe(el);
      }
      return () => {
        cancelAnimationFrame(raf);
        el.removeEventListener("scroll", updateArrows);
        window.removeEventListener("resize", updateArrows);
        if (ro) ro.disconnect();
      };
    }, [updateArrows, children]);

    const scrollStep = dir => {
      const el = ref.current;
      if (!el) return;
      const dist = Math.max(150, Math.round(el.clientWidth * 0.72));
      el.scrollBy({ left: dir * dist, behavior: "smooth" });
    };

    const onMouseDown = e => {
      if (e.button !== 0) return;
      const el = ref.current;
      if (!el) return;
      dragRef.current = { down: true, startX: e.clientX, startLeft: el.scrollLeft, moved: false };
    };

    useEffect(() => {
      const onMove = e => {
        const dg = dragRef.current;
        if (!dg.down || !ref.current) return;
        const dx = e.clientX - dg.startX;
        if (!dg.moved && Math.abs(dx) > 5) {
          dg.moved = true;
          setDragging(true);
        }
        if (dg.moved) {
          e.preventDefault();
          ref.current.scrollLeft = dg.startLeft - dx;
        }
      };
      const onUp = () => {
        const dg = dragRef.current;
        if (!dg.down) return;
        dg.down = false;
        setDragging(false);
        if (dg.moved) {
          setTimeout(() => { dg.moved = false; }, 0);
        }
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      return () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
    }, []);

    const onClickCapture = e => {
      if (dragRef.current.moved) {
        e.preventDefault();
        e.stopPropagation();
        dragRef.current.moved = false;
      }
    };

    const chevron = d => h("svg", {
      width: 14, height: 14, viewBox: "0 0 16 16", fill: "none",
      stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true"
    }, h("polyline", { points: d === "left" ? "10 3.5 5.5 8 10 12.5" : "6 3.5 10.5 8 6 12.5" }));

    if (compact) {
      return h("div", { className: "h-rail-wrap compact", role: "region", "aria-label": label || "Scrollable row" },
        h("button", {
          type: "button", className: "h-rail-nav left", "aria-label": "Scroll left",
          disabled: !canLeft, onClick: () => scrollStep(-1)
        }, chevron("left")),
        h("div", {
          ref, className: "h-rail" + (dragging ? " dragging" : ""),
          onMouseDown, onClickCapture
        }, children),
        h("button", {
          type: "button", className: "h-rail-nav right", "aria-label": "Scroll right",
          disabled: !canRight, onClick: () => scrollStep(1)
        }, chevron("right"))
      );
    }

    return h("div", { className: "h-rail-wrap", role: "region", "aria-label": label || "Scrollable row" },
      canLeft ? h("div", { className: "h-rail-fade left" }) : null,
      canRight ? h("div", { className: "h-rail-fade right" }) : null,
      canLeft ? h("button", {
        type: "button", className: "h-rail-nav left", "aria-label": "Scroll left",
        onClick: () => scrollStep(-1)
      }, chevron("left")) : null,
      h("div", {
        ref, className: "h-rail" + (dragging ? " dragging" : ""),
        onMouseDown, onClickCapture
      }, children),
      canRight ? h("button", {
        type: "button", className: "h-rail-nav right", "aria-label": "Scroll right",
        onClick: () => scrollStep(1)
      }, chevron("right")) : null
    );
  }

  /* ---------------- Three.js Viewport Component ---------------- */
  function ThreeViewport({ mode, room, houseRooms, wallGlass, isNight, lightsOn, fansSpin, camCmd }) {
    const hostRef = useRef(null);
    const engineRef = useRef(null);
    const stateRef = useRef({ th: 0.5, ph: 0.96, r: 28, tx: 7, ty: 3, tz: 6, spin: true });

    useEffect(() => { stateRef.current.spin = fansSpin; }, [fansSpin]);

    useEffect(() => {
      const host = hostRef.current;
      if (!host || typeof THREE === "undefined") return;
      const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:none";
      host.innerHTML = "";
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#DCE4E8");
      const camera = new THREE.PerspectiveCamera(48, (host.clientWidth || 360) / (host.clientHeight || 320), 0.1, 400);
      const root = new THREE.Group();
      scene.add(root);
      const amb = new THREE.AmbientLight(0xffffff, 0.44);
      const hem = new THREE.HemisphereLight(0xffffff, 0x887766, 0.22);
      const dir = new THREE.DirectionalLight(0xffffff, 0.30);
      dir.position.set(12, 30, 22);
      scene.add(amb, hem, dir);

      const ptr = new Map();
      const el = renderer.domElement;
      el.onpointerdown = e => { el.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); };
      el.onpointermove = e => {
        const p = ptr.get(e.pointerId); if (!p) return;
        const cs = stateRef.current;
        if (ptr.size === 1) {
          cs.th -= (e.clientX - p[0]) * 0.009;
          cs.ph = Math.min(Math.PI - 0.06, Math.max(0.08, cs.ph - (e.clientY - p[1]) * 0.009));
        } else if (ptr.size === 2) {
          const other = [...ptr.entries()].find(a => a[0] !== e.pointerId)[1];
          const d0 = Math.hypot(p[0] - other[0], p[1] - other[1]);
          const d1 = Math.hypot(e.clientX - other[0], e.clientY - other[1]);
          if (d1 > 2) cs.r = Math.min(110, Math.max(0.4, cs.r * d0 / d1));
        }
        ptr.set(e.pointerId, [e.clientX, e.clientY]);
      };
      el.onpointerup = el.onpointercancel = e => ptr.delete(e.pointerId);
      el.addEventListener("wheel", e => {
        e.preventDefault();
        stateRef.current.r = Math.min(110, Math.max(0.4, stateRef.current.r * (1 + e.deltaY * 0.001)));
      }, { passive: false });

      const resize = () => {
        const w = host.clientWidth || 360, hh = host.clientHeight || 320;
        renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener("resize", resize);

      let raf = 0;
      const engine = { renderer, scene, camera, root, amb, hem, dir, glow: [], pls: [], fans: [] };
      engineRef.current = engine;
      window.__RM_3D_SNAP = () => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL("image/png");
      };

      const loop = () => {
        raf = requestAnimationFrame(loop);
        const cs = stateRef.current;
        if (cs.spin) engine.fans.forEach(f => { f.o.rotation[f.ax] += 0.14; });
        camera.position.set(
          cs.tx + cs.r * Math.sin(cs.ph) * Math.sin(cs.th),
          cs.ty + cs.r * Math.cos(cs.ph),
          cs.tz + cs.r * Math.sin(cs.ph) * Math.cos(cs.th)
        );
        camera.lookAt(cs.tx, cs.ty, cs.tz);
        renderer.render(scene, camera);
      };
      loop();

      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        renderer.dispose();
        engineRef.current = null;
      };
    }, []);

    // Rebuild geometry when room/house/walls change
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      const { root } = eng;
      root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
      while (root.children.length) root.remove(root.children[0]);
      eng.glow = []; eng.pls = []; eng.fans = [];

      const dk = window.RM_DK;
      const MT = c => typeof c === "string" ? new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0.04 }) : c;
      const GM = c => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: lightsOn ? 1 : 0.05 }); eng.glow.push(m); return m; };
      const mesh = (g, geo, c, x, y, z) => { const m = new THREE.Mesh(geo, MT(c)); m.position.set(x, y, z); g.add(m); return m; };
      const bx = (g, w, hh, d, c, x, y, z) => mesh(g, new THREE.BoxGeometry(w, hh, d), c, x, y, z);
      const cy = (g, a, b, hh, c, x, y, z, n) => mesh(g, new THREE.CylinderGeometry(a, b, hh, n || 18), c, x, y, z);
      const sp = (g, r, c, x, y, z) => mesh(g, new THREE.SphereGeometry(r, 14, 10), c, x, y, z);
      const PL = (g, c, i, x, y, z, d) => { if (eng.pls.length >= 16) return; const l = new THREE.PointLight(c, lightsOn ? i : 0, d || 24); l.position.set(x, y, z); g.add(l); eng.pls.push({ l, i }); };
      const GLm = () => new THREE.MeshStandardMaterial({ color: "#BFE0EE", transparent: true, opacity: 0.55 });

      const buildRoom = r => {
        const g = new THREE.Group();
        const W = r.room[0], L = r.room[1], H0 = r.out ? 3.5 : (r.H || 9);
        const wl = r.walls && r.walls.length === 4 ? r.walls : [r.wall, r.wall, r.wall, r.wall];
        [[W / 2, H0 / 2, 0, 0, W], [W, H0 / 2, L / 2, -Math.PI / 2, L], [W / 2, H0 / 2, L, Math.PI, W], [0, H0 / 2, L / 2, Math.PI / 2, L]].forEach((p, idx) => {
          const mat = wallGlass ? new THREE.MeshStandardMaterial({ color: wl[idx], side: THREE.DoubleSide, transparent: true, opacity: 0.36 }) : MT(wl[idx]);
          const m = new THREE.Mesh(new THREE.PlaneGeometry(p[4], H0), mat);
          m.position.set(p[0], p[1], p[2]); m.rotation.y = p[3]; g.add(m);
        });
        const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, L), MT(r.floor));
        fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2, 0, L / 2); g.add(fl);
        if (!r.out) {
          bx(g, W, 0.32, 0.08, "#EFECE5", W / 2, 0.16, 0.04);
          bx(g, W, 0.32, 0.08, "#EFECE5", W / 2, 0.16, L - 0.04);
          bx(g, 0.08, 0.32, L, "#EFECE5", 0.04, 0.16, L / 2);
          bx(g, 0.08, 0.32, L, "#EFECE5", W - 0.04, 0.16, L / 2);
          const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, L), MT(r.ceil || "#FAF9F6"));
          ce.rotation.x = Math.PI / 2; ce.position.set(W / 2, H0, L / 2); g.add(ce);
        }
        (r.items || []).forEach(it => {
          const f = F[it.f]; if (!f) return;
          const [a, b] = dm(it), fg = new THREE.Group();
          const w = f.w, d = f.h, c = it.c, k = dk(c, 0.72), s = f.s;
          if (s === "bed") { bx(fg,w,0.8,d,k,0,0.4,0); bx(fg,w,2.4,0.3,k,0,1.2,-d/2+0.15); bx(fg,w-0.2,0.7,d-0.6,"#F4EFE6",0,1.15,0.15); bx(fg,w*0.38,0.3,1.1,"#FAF8F4",-w*0.22,1.6,-d/2+1.1); bx(fg,w*0.38,0.3,1.1,"#FAF8F4",w*0.22,1.6,-d/2+1.1); bx(fg,w-0.1,0.25,d*0.55,c,0,1.55,d*0.2); }
          else if (s === "sofa") { bx(fg,w,1.1,d,k,0,0.55,0); bx(fg,w-1.2,0.7,d-0.8,c,0,1.4,0.3); bx(fg,w,1.9,0.8,c,0,1.9,-d/2+0.4); bx(fg,0.6,1.6,d,c,-w/2+0.3,1.5,0); bx(fg,0.6,1.6,d,c,w/2-0.3,1.5,0); }
          else if (s === "rug") { f.n.includes("Round") ? cy(fg,w/2,w/2,0.06,c,0,0.03,0,28) : bx(fg,w,0.06,d,c,0,0.03,0); }
          else if (s === "table" || s === "desk" || s === "round") {
            const tb = f.n === "Coffee Table" ? 1.4 : f.n === "Kitchen Island" ? 3 : 2.5;
            if (s === "round") { cy(fg,w/2,w/2,0.2,c,0,tb,0,24); cy(fg,0.22,0.22,tb-0.2,k,0,(tb-0.2)/2,0); }
            else { bx(fg,w,0.2,d,c,0,tb,0); [[-1,-1],[1,1],[-1,1],[1,-1]].forEach(([i,j])=>bx(fg,0.2,tb-0.1,0.2,k,i*(w/2-0.2),(tb-0.1)/2,j*(d/2-0.2))); }
          }
          else if (s === "chair") { bx(fg,w,0.25,d,c,0,1.5,0); bx(fg,w,1.6,0.15,c,0,2.4,-d/2+0.1); [[-1,-1],[1,1],[-1,1],[1,-1]].forEach(([i,j])=>bx(fg,0.14,1.4,0.14,k,i*(w/2-0.1),0.7,j*(d/2-0.1))); }
          else if (s === "wardrobe") { bx(fg,w,6.5,d,c,0,3.25,0); bx(fg,0.05,6.1,0.06,k,0,3.25,d/2+0.02); }
          else if (s === "shelf") { bx(fg,w,5.8,d,c,0,2.9,0); bx(fg,w-0.2,0.1,d+0.04,k,0,1.8,0); bx(fg,w-0.2,0.1,d+0.04,k,0,3.6,0); }
          else if (s === "tv") { bx(fg,w,1.5,d,c,0,0.75,0); bx(fg,w*0.82,2.3,0.12,"#18181A",0,2.7,0); }
          else if (s === "plant" || s === "tree") { cy(fg,0.45,0.35,0.9,"#9E6A4E",0,0.45,0); sp(fg,s==="tree"?1.8:0.9,c,0,s==="tree"?3.8:1.6,0); }
          else if (s === "lamp") { cy(fg,0.35,0.4,0.1,k,0,0.05,0); cy(fg,0.05,0.05,4.8,k,0,2.4,0); mesh(fg,new THREE.CylinderGeometry(0.35,0.55,0.8,18),GM("#FFE6BD"),0,4.9,0); PL(fg,"#FFD9A0",0.45,0,4.9,0,14); }
          else if (s === "dset" && f.k) {
            const K = f.k, c2 = it.c2 || K.cc;
            if (K.t === "r") { bx(fg,K.tl,0.2,K.tw,c,0,2.4,0); [[-1,-1],[1,1],[-1,1],[1,-1]].forEach(([i,j])=>bx(fg,0.22,2.3,0.22,k,i*(K.tl/2-0.4),1.15,j*(K.tw/2-0.3))); for(const sd of[-1,1]) for(let i=0;i<K.n;i++){ const cx=(i-(K.n-1)/2)*K.tl/K.n,cz=sd*(K.tw/2+0.65); bx(fg,1.4,0.2,1.4,c2,cx,1.5,cz); } }
            else { cy(fg,K.tr,K.tr,0.2,c,0,2.4,0,28); cy(fg,0.3,0.3,2.3,k,0,1.15,0); }
          }
          else if (s === "study" || s === "vanity") { bx(fg,w,0.2,d*0.6,c,0,2.3,-d*0.18); bx(fg,w*0.2,2.2,d*0.58,k,w*0.38,1.1,-d*0.18); bx(fg,1.5,1.5,0.2,"#2B2824",0,0.8,d*0.22); }
          else if (s === "fridge") { bx(fg,w,6,d,c,0,3,0); }
          else if (s === "shower") { bx(fg,w,6.8,d,GLm(),0,3.4,0); }
          else if (s === "tub") { bx(fg,w,1.8,d,c,0,0.9,0); bx(fg,w-0.4,0.06,d-0.4,"#9CC9E3",0,1.82,0); }
          else if (s === "umbrella") { cy(fg,0.06,0.06,7,"#888",0,3.5,0); mesh(fg,new THREE.ConeGeometry(w/2,1.3,20),c,0,7.4,0); }
          else { bx(fg,w,f.s==="dresser"||f.s==="counter"||f.s==="sink"||f.s==="stove"||f.s==="washer"?2.8:1.8,d,c,0,1.2,0); }
          fg.position.set(it.x / SC + a / 2, f.n === "Table Lamp" ? 1.6 : 0, it.y / SC + b / 2);
          fg.rotation.y = (it.r & 3) * Math.PI / 2;
          g.add(fg);
        });
        (r.fx || []).forEach(f => {
          const K = fk(f.k), fg = new THREE.Group();
          if (K[2] === "w") {
            const len = f.w % 2 ? L : W, hw = HW[f.k] || 1.5, p = Math.min(len - hw - 0.2, Math.max(hw + 0.2, len * f.t / 100));
            fg.position.set(...[[p, 0, 0], [W, 0, p], [p, 0, L], [0, 0, p]][f.w]);
            fg.rotation.y = [0, -Math.PI / 2, Math.PI, Math.PI / 2][f.w];
            if (f.k.includes("door")) { bx(fg, f.k === "ddoor" ? 5.2 : 2.8, 6.6, 0.16, f.c, 0, 3.3, 0.08); }
            else if (f.k === "sac" || f.k === "wac") { bx(fg, 3.6, 1.0, 0.7, f.c, 0, 7.0, 0.35); }
            else if (f.k === "curtain" || f.k === "sheer") { bx(fg, 4.4, 7.2, 0.18, new THREE.MeshStandardMaterial({ color: f.c, transparent: f.k === "sheer", opacity: f.k === "sheer" ? 0.5 : 1 }), 0, 3.8, 0.25); }
            else { bx(fg, f.k === "bigwin" ? 5.6 : 3.4, 4.2, 0.14, f.c, 0, 4.8, 0.08); bx(fg, f.k === "bigwin" ? 5.2 : 3.0, 3.8, 0.06, GLm(), 0, 4.8, 0.11); }
          } else if (K[2] === "c") {
            fg.position.set(W * f.x / 100, H0, L * f.z / 100);
            if (f.k.startsWith("fan")) {
              cy(fg, 0.05, 0.05, 0.8, "#666", 0, -0.4, 0);
              const fb = new THREE.Group(); fb.position.y = -0.9;
              const cnt = f.k === "fan3" ? 3 : f.k === "fan5" ? 5 : 4;
              for (let i = 0; i < cnt; i++) { const p = new THREE.Group(); p.rotation.y = i * 2 * Math.PI / cnt; bx(p, 2.2, 0.05, 0.45, f.c, 1.3, 0, 0); fb.add(p); }
              fg.add(fb); eng.fans.push({ o: fb, ax: "y" });
            } else {
              cy(fg, 0.03, 0.03, 1.6, "#555", 0, -0.8, 0);
              cy(fg, 1.15, 1.15, 0.9, GM(f.c), 0, -1.9, 0, 24);
              PL(fg, "#FFE2B0", 0.85, 0, -2.0, 0, 26);
            }
          }
          g.add(fg);
        });
        return g;
      };

      if (mode === "house" && houseRooms && houseRooms.length) {
        const cols = houseRooms.length <= 3 ? houseRooms.length : 3;
        let x = 0, z = 0, rh = 0, mw = 0;
        houseRooms.forEach((r, i) => {
          if (i && i % cols === 0) { z += rh + 0.8; x = 0; rh = 0; }
          const g = buildRoom(r); g.position.set(x, 0, z); root.add(g);
          x += r.room[0] + 0.8; rh = Math.max(rh, r.room[1]); mw = Math.max(mw, x - 0.8);
        });
        const ml = z + rh;
        bx(root, mw + 1, 0.3, ml + 1, "#4E4943", mw / 2, -0.16, ml / 2);
        Object.assign(stateRef.current, { tx: mw / 2, ty: 2, tz: ml / 2, r: Math.max(mw, ml) * 1.55 + 8, ph: 0.92, th: 0.5 });
      } else if (room) {
        root.add(buildRoom(room));
        bx(root, room.room[0] + 1, 0.3, room.room[1] + 1, "#4E4943", room.room[0] / 2, -0.16, room.room[1] / 2);
        Object.assign(stateRef.current, { tx: room.room[0] / 2, ty: (room.H || 9) / 3, tz: room.room[1] / 2, r: Math.max(room.room[0], room.room[1]) * 1.65 + 7, ph: 0.96, th: 0.5 });
      }
    }, [mode, room, houseRooms, wallGlass]);

    // Lighting / Day-Night updates
    useEffect(() => {
      const eng = engineRef.current; if (!eng) return;
      eng.amb.intensity = isNight ? 0.14 : 0.44;
      eng.hem.intensity = isNight ? 0.08 : 0.22;
      eng.dir.intensity = isNight ? 0.06 : 0.30;
      eng.scene.background = new THREE.Color(isNight ? "#12151B" : "#DCE4E8");
      eng.glow.forEach(m => { m.emissiveIntensity = lightsOn ? 1 : 0.05; });
      eng.pls.forEach(o => { o.l.intensity = lightsOn ? o.i : 0; });
    }, [isNight, lightsOn]);

    // Camera preset commands
    useEffect(() => {
      if (!camCmd || !room) return;
      const W = room.room[0], L = room.room[1];
      if (camCmd.type === "top") Object.assign(stateRef.current, { tx: W / 2, ty: 0, tz: L / 2, r: Math.max(W, L) * 1.75, ph: 0.14, th: 0 });
      else if (camCmd.type === "inside") Object.assign(stateRef.current, { tx: W / 2, ty: 4.5, tz: L / 2, r: 0.5, ph: 1.48, th: 0.2 });
      else Object.assign(stateRef.current, { tx: W / 2, ty: (room.H || 9) / 3, tz: L / 2, r: Math.max(W, L) * 1.65 + 7, ph: 0.96, th: 0.5 });
    }, [camCmd]);

    return h("div", { ref: hostRef, className: "m-cv", "aria-label": "Interactive 3D room view" });
  }

  /* ---------------- Main React App Component ---------------- */
  function RoomifyMobileApp() {
    const SCREENS = ["home","catalog","product","inspiration","planner","view3d","house","colors","materials","budget","designs","profile"];
    const initScreen = (() => { const x = location.hash.slice(1); return SCREENS.includes(x) ? x : "home"; })();
    const [screen, setScreen] = useState(initScreen);
    const [prevScreen, setPrevScreen] = useState("home");
    const [fullscreen, setFullscreen] = useState(() => location.search.includes("full=1"));
    const [theme, setTheme] = useState(() => lsGet("rm_m_theme", "light"));
    const [haptics, setHaptics] = useState(() => lsGet("rm_m_haptics", true));
    const [cookieOk, setCookieOk] = useState(() => lsGet("rm_m_cookie", null));

    const [D, setD] = useState(() => lsGet("rm_m_active", mkPreset(P[1])));
    const [hist, setHist] = useState([]);
    const [redoList, setRedoList] = useState([]);
    const [sel, setSel] = useState(-1);
    const [zoom, setZoom] = useState(0.68);
    const [snapGrid, setSnapGrid] = useState(true);

    const [house, setHouse] = useState(() => {
      const saved = lsGet("rm_m_house", null);
      return saved && saved.length ? saved : [mkPreset(P[1]), mkPreset(P[0]), mkPreset(P[4])];
    });
    const [wish, setWish] = useState(() => lsGet("rm_m_wish", [7, 8, 31]));
    const [designs, setDesigns] = useState(() => lsGet("rm_m_designs", []));
    const [quotes, setQuotes] = useState(() => lsGet("rm_m_quotes", []));
    const [user, setUser] = useState(() => lsGet("rm_m_session", null));
    const [users, setUsers] = useState(() => lsGet("rm_m_users", []));

    // Catalog / Filter state
    const [catQ, setCatQ] = useState("");
    const [catSel, setCatSel] = useState("");
    const [catStyle, setCatStyle] = useState("");
    const [catPrice, setCatPrice] = useState("");
    const [catRoom, setCatRoom] = useState("");
    const [catFavOnly, setCatFavOnly] = useState(false);
    const [catSort, setCatSort] = useState("");
    const [cardColor, setCardColor] = useState({});

    // Product detail
    const [prodIdx, setProdIdx] = useState(7);
    const [prodCol, setProdCol] = useState(F[7].col);
    const [prodQty, setProdQty] = useState(1);
    const [unitCm, setUnitCm] = useState(false);

    // Filters on other screens
    const [inspStyle, setInspStyle] = useState("All");
    const [palMood, setPalMood] = useState("All");
    const [paintHex, setPaintHex] = useState("#2A493D");
    const [matCat, setMatCat] = useState("All");
    const [budgetSrc, setBudgetSrc] = useState("room");
    const [budgetCap, setBudgetCap] = useState(2500);
    const [optDel, setOptDel] = useState(true);
    const [optTax, setOptTax] = useState(false);

    // 3D state
    const [isNight, setIsNight] = useState(false);
    const [lightsOn, setLightsOn] = useState(false);
    const [fansSpin, setFansSpin] = useState(true);
    const [wallGlass, setWallGlass] = useState(false);
    const [tab3d, setTab3d] = useState(0);
    const [camCmd, setCamCmd] = useState(null);

    // Sheets / Modals / Auth
    const [sheet, setSheet] = useState(null); // "more" | "filters" | "addItem" | "addHouse" | "quote"
    const [addQ, setAddQ] = useState("");
    const [addHouseType, setAddHouseType] = useState("Bedroom");
    const [quoteName, setQuoteName] = useState("Living Room Quote");
    const [quoteNote, setQuoteNote] = useState("");
    const [designName, setDesignName] = useState("");
    const [authMode, setAuthMode] = useState("login");
    const [authName, setAuthName] = useState("");
    const [authEmail, setAuthEmail] = useState("");
    const [authPass, setAuthPass] = useState("");
    const [authErr, setAuthErr] = useState("");
    const [toastMsg, setToastMsg] = useState("");
    const toastRef = useRef(null);
    const dragRef = useRef(null);
    const roomRef = useRef(null);

    const buzz = useCallback((ms = 10) => {
      if (haptics && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} }
    }, [haptics]);
    const showToast = useCallback(msg => {
      setToastMsg(msg);
      clearTimeout(toastRef.current);
      toastRef.current = setTimeout(() => setToastMsg(""), 2400);
    }, []);

    useEffect(() => {
      if (theme === "dark") document.documentElement.setAttribute("data-theme", "dark");
      else document.documentElement.removeAttribute("data-theme");
      lsSet("rm_m_theme", theme);
    }, [theme]);
    useEffect(() => { lsSet("rm_m_haptics", haptics); }, [haptics]);
    useEffect(() => { lsSet("rm_m_active", D); }, [D]);
    useEffect(() => { lsSet("rm_m_wish", wish); }, [wish]);
    useEffect(() => { lsSet("rm_m_house", house); }, [house]);
    useEffect(() => { lsSet("rm_m_designs", designs); }, [designs]);
    useEffect(() => { lsSet("rm_m_quotes", quotes); }, [quotes]);
    useEffect(() => { lsSet("rm_m_session", user); }, [user]);
    useEffect(() => { lsSet("rm_m_users", users); }, [users]);
    useEffect(() => {
      if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      }
    }, []);

    useEffect(() => {
      const onHash = () => { const x = location.hash.slice(1); if (SCREENS.includes(x)) setScreen(x); };
      window.addEventListener("hashchange", onHash);
      return () => window.removeEventListener("hashchange", onHash);
    }, []);
    const go = (to) => {
      buzz(8);
      setPrevScreen(screen);
      setScreen(to);
      setSheet(null);
      try { history.replaceState(null, "", "#" + to); } catch (e) {}
    };

    const mutateRoom = fn => {
      setHist(prev => [...prev.slice(-24), clone(D)]);
      setRedoList([]);
      setD(prev => { const next = clone(prev); fn(next); return next; });
    };
    const undo = () => {
      if (!hist.length) return;
      buzz(8);
      setRedoList(r => [...r, clone(D)]);
      setD(hist[hist.length - 1]);
      setHist(prev => prev.slice(0, -1));
      setSel(-1);
      showToast("Undone");
    };
    const redo = () => {
      if (!redoList.length) return;
      buzz(8);
      setHist(prev => [...prev, clone(D)]);
      setD(redoList[redoList.length - 1]);
      setRedoList(r => r.slice(0, -1));
      setSel(-1);
      showToast("Redone");
    };

    const addFurniture = (idx, customColor, goPlan) => {
      const f = F[idx]; if (!f) return;
      buzz(12);
      mutateRoom(r => {
        const it = {
          f: idx,
          x: Math.max(0, (r.room[0] - f.w) / 2 * SC),
          y: Math.max(0, (r.room[1] - f.h) / 2 * SC),
          r: 0,
          c: customColor || f.col
        };
        r.items.push(it);
        setSel(r.items.length - 1);
      });
      showToast(`Added ${f.n}`);
      if (goPlan) go("planner");
    };

    const toggleWish = idx => {
      buzz(10);
      setWish(prev => {
        const has = prev.includes(idx);
        showToast(has ? `Removed ${F[idx].n}` : `Saved ${F[idx].n}`);
        return has ? prev.filter(x => x !== idx) : [...prev, idx];
      });
    };

    const openProduct = idx => {
      setProdIdx(idx);
      setProdCol(cardColor[idx] || F[idx].col);
      setProdQty(1);
      go("product");
    };

    const openPreset = idx => {
      if (!P[idx]) return;
      buzz(10);
      setHist([]); setRedoList([]); setSel(-1);
      setD(mkPreset(P[idx]));
      go("planner");
      showToast(`Loaded ${P[idx][0]}`);
    };

    const startRoomType = name => {
      const info = RT[name];
      const base = blankRoom();
      base.name = name; base.type = name;
      base.room = (info ? info.size : [14, 12]).slice();
      if (HR[name]?.w) base.wall = HR[name].w;
      if (HR[name]?.f) base.floor = HR[name].f;
      base.walls = [base.wall, base.wall, base.wall, base.wall];
      base.out = HR[name]?.out ? 1 : 0;
      if (base.out) base.fx = [];
      setHist([]); setRedoList([]); setSel(-1);
      setD(base);
      go("planner");
      showToast(`New ${name} ready`);
    };

    /* Overlaps helper */
    const overlapSet = useMemo(() => {
      const bad = new Set();
      const solids = (D.items || []).map((it, i) => ({ it, i })).filter(o => !nc(o.it));
      for (let i = 0; i < solids.length; i++) {
        for (let j = i + 1; j < solids.length; j++) {
          const A = solids[i], B = solids[j];
          const [a, b] = dm(A.it), [c, d] = dm(B.it);
          const ax = A.it.x / SC, ay = A.it.y / SC, bx = B.it.x / SC, by = B.it.y / SC;
          if (ax < bx + c - 0.04 && ax + a > bx + 0.04 && ay < by + d - 0.04 && ay + b > by + 0.04) {
            bad.add(A.i); bad.add(B.i);
          }
        }
      }
      return bad;
    }, [D.items]);

    /* Planner pointer drag */
    const onItemDown = (e, idx) => {
      e.stopPropagation();
      setSel(idx);
      const rect = roomRef.current.getBoundingClientRect();
      const it = D.items[idx];
      dragRef.current = {
        idx,
        dx: (e.clientX - rect.left) / zoom - 10 - it.x,
        dy: (e.clientY - rect.top) / zoom - 10 - it.y,
        moved: false
      };
    };
    const onPlanMove = e => {
      const dg = dragRef.current; if (!dg || !roomRef.current) return;
      const rect = roomRef.current.getBoundingClientRect();
      const it = D.items[dg.idx]; if (!it) return;
      const [a, b] = dm(it);
      let nx = (e.clientX - rect.left) / zoom - 10 - dg.dx;
      let ny = (e.clientY - rect.top) / zoom - 10 - dg.dy;
      if (snapGrid) { nx = Math.round(nx / (SC / 2)) * (SC / 2); ny = Math.round(ny / (SC / 2)) * (SC / 2); }
      nx = Math.round(Math.min(Math.max(0, nx), D.room[0] * SC - a * SC));
      ny = Math.round(Math.min(Math.max(0, ny), D.room[1] * SC - b * SC));
      dg.moved = true;
      setD(prev => {
        const items = prev.items.slice();
        items[dg.idx] = { ...items[dg.idx], x: nx, y: ny };
        return { ...prev, items };
      });
    };
    const onPlanUp = () => { dragRef.current = null; };

    /* Filtered catalog list */
    const catList = useMemo(() => {
      const q = catQ.trim().toLowerCase();
      let list = F.map((f, i) => ({ f, i })).filter(({ f, i }) => {
        if (catSel && f.c !== catSel) return false;
        if (catFavOnly && !wish.includes(i)) return false;
        if (catStyle && f.style !== catStyle) return false;
        if (catRoom && !f.rooms.includes(catRoom)) return false;
        if (catPrice) { const [lo, hi] = catPrice.split("-").map(Number); if (f.p < lo || f.p > hi) return false; }
        if (q && !`${f.n} ${f.c} ${f.material} ${f.sku} ${f.style}`.toLowerCase().includes(q)) return false;
        return true;
      });
      if (catSort === "a") list.sort((a, b) => a.f.p - b.f.p);
      else if (catSort === "d") list.sort((a, b) => b.f.p - a.f.p);
      else if (catSort === "r") list.sort((a, b) => b.f.rating - a.f.rating);
      return list;
    }, [catQ, catSel, catFavOnly, catStyle, catRoom, catPrice, catSort, wish]);

    /* Budget rows */
    const budgetRows = useMemo(() => {
      let raw = [];
      if (budgetSrc === "room") raw = (D.items || []).map(it => it.f);
      else if (budgetSrc === "house") house.forEach(r => (r.items || []).forEach(it => raw.push(it.f)));
      else raw = wish.slice();
      const map = new Map();
      raw.forEach(i => {
        const f = F[i]; if (!f) return;
        if (!map.has(i)) map.set(i, { i, f, qty: 0 });
        map.get(i).qty++;
      });
      return [...map.values()];
    }, [budgetSrc, D.items, house, wish]);

    const exportPlanPng = () => {
      const k = 38, pad = 52, W = D.room[0] * k + pad * 2, H = D.room[1] * k + pad * 2 + 30;
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const x = cv.getContext("2d");
      x.fillStyle = "#F7F5F0"; x.fillRect(0, 0, W, H);
      x.fillStyle = "#1F1D1A"; x.font = "bold 18px Georgia, serif";
      x.fillText(`Roomify — ${D.name || "Floor Plan"} (${D.room[0]}×${D.room[1]} ft)`, pad, 32);
      x.fillStyle = D.wall; x.fillRect(pad - 10, pad, D.room[0] * k + 20, D.room[1] * k + 20);
      x.fillStyle = D.floor; x.fillRect(pad, pad + 10, D.room[0] * k, D.room[1] * k);
      (D.items || []).forEach(it => {
        const f = F[it.f], [a, b] = dm(it);
        x.fillStyle = it.c; x.fillRect(pad + it.x / SC * k, pad + 10 + it.y / SC * k, a * k, b * k);
        x.strokeStyle = "rgba(0,0,0,.35)"; x.strokeRect(pad + it.x / SC * k, pad + 10 + it.y / SC * k, a * k, b * k);
      });
      const a = document.createElement("a"); a.download = "roomify-mobile-plan.png"; a.href = cv.toDataURL("image/png"); a.click();
      showToast("Floorplan PNG exported");
    };

    const exportCsv = () => {
      if (!budgetRows.length) { showToast("No items to export"); return; }
      const csv = ["SKU,Item,Category,Qty,UnitPrice,LineTotal", ...budgetRows.map(r => `${r.f.sku},"${r.f.n}",${r.f.c},${r.qty},${r.f.p},${r.f.p * r.qty}`)].join("\n");
      const a = document.createElement("a"); a.download = "roomify-mobile-budget.csv"; a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.click();
      showToast("CSV exported");
    };

    const loadHousePreset = kind => {
      buzz(12);
      const defs = kind === "studio" ? [0, 1, 4] : kind === "1bed" ? [1, 0, 4] : [1, 5, 4, 0, 2];
      const next = defs.map(i => mkPreset(P[i]));
      setHouse(next);
      showToast(`Loaded ${kind === "studio" ? "Studio Loft" : kind === "1bed" ? "1-Bed Home" : "Family Home"}`);
    };

    const submitAuth = async () => {
      const e = authEmail.trim().toLowerCase(), p = authPass;
      if (authMode === "signup") {
        if (authName.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(e) || p.length < 6) {
          setAuthErr("Enter name, valid email, and 6+ character password."); return;
        }
        if (users.some(u => u.email === e)) { setAuthErr("Email already registered on this device."); return; }
        const salt = Math.random().toString(36).slice(2);
        const u = { id: "u_" + Date.now().toString(36), name: authName.trim(), email: e, salt, hash: await hashPw(p, salt) };
        setUsers(prev => [...prev, u]); setUser({ id: u.id, name: u.name, email: u.email });
        setAuthPass(""); setAuthErr(""); buzz(14); showToast(`Welcome, ${u.name.split(" ")[0]}`);
      } else {
        const u = users.find(x => x.email === e);
        if (!u || u.hash !== await hashPw(p, u.salt)) { setAuthErr("Incorrect email or password."); return; }
        setUser({ id: u.id, name: u.name, email: u.email });
        setAuthPass(""); setAuthErr(""); buzz(14); showToast(`Signed in as ${u.name.split(" ")[0]}`);
      }
    };

    /* ---------------- Screen Renderers ---------------- */
    const renderProductCard = (f, i, style) => {
      const col = cardColor[i] || f.col;
      const saved = wish.includes(i);
      return h("div", { key: f.sku, className: "p-card", style },
        h("div", { className: "p-stage", onClick: () => openProduct(i) },
          h("button", { className: "p-wish" + (saved ? " saved" : ""), onClick: e => { e.stopPropagation(); toggleWish(i); }, "aria-label": "Wishlist" }, saved ? "♥" : "♡"),
          htmlBox(window.RM_IC(f.s, col), "", { width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" })
        ),
        h("div", { className: "p-body" },
          h("div", { className: "between" },
            h("span", { className: "xs mono mut" }, f.sku),
            h("span", { className: "xs num" }, "★ ", f.rating)
          ),
          h("div", { className: "p-title", onClick: () => openProduct(i) }, f.n),
          h("span", { className: "xs mut" }, `${f.w}×${f.h} ft · ${f.style}`),
          h("div", { className: "sw-row" },
            (f.swatches || []).map(c => h("button", {
              key: c, className: "sw-dot" + (c === col ? " on" : ""),
              style: { background: c }, "aria-label": "Finish " + c,
              onClick: e => { e.stopPropagation(); buzz(6); setCardColor(m => ({ ...m, [i]: c })); }
            }))
          ),
          h("div", { className: "between", style: { marginTop: "auto", paddingTop: 6 } },
            h("strong", { className: "sm num" }, fmt(f.p)),
            h("button", { className: "btn btn-p btn-sm", onClick: () => addFurniture(i, col) }, "+ Add")
          )
        )
      );
    };

    const renderHome = () => h("div", { className: "app-body" },
      h("div", { className: "m-hero" },
        h("img", { src: "assets/hero-living.jpg", alt: "Sunlit Scandinavian living room" }),
        h("div", { className: "m-hero-overlay" },
          h("span", { className: "eyebrow", style: { color: "#E6C7A8" } }, "Roomify Studio"),
          h("h1", null, "Design real spaces on the go."),
          h("p", null, "2D floor plans, interactive 3D rooms, curated palettes & budgets."),
          h("div", { className: "row" },
            h("button", { className: "btn btn-p btn-sm", onClick: () => go("planner") }, "Open Planner"),
            h("button", { className: "btn btn-sm", style: { background: "rgba(255,255,255,0.92)", color: "#1F1D1A", border: 0 }, onClick: () => go("catalog") }, "Catalog")
          )
        )
      ),
      h("div", null,
        h("div", { className: "section-title-row" },
          h("h2", null, "Start with a room"),
          h("button", { className: "link-btn", onClick: () => go("house") }, "My House →")
        ),
        h(HRail, { label: "Start with a room" },
          Object.entries(RT).map(([name, info]) =>
            h("button", { key: name, className: "r-tile", onClick: () => startRoomType(name) },
              h("span", { className: "tag tag-acc", style: { alignSelf: "flex-start" } }, `${info.size[0]}×${info.size[1]} ft`),
              h("strong", null, name),
              h("span", { className: "xs mut" }, `Est. ${info.avg}`)
            )
          )
        )
      ),
      h("div", null,
        h("div", { className: "section-title-row" },
          h("h2", null, "Material stories"),
          h("button", { className: "link-btn", onClick: () => go("inspiration") }, "All looks →")
        ),
        h("div", { className: "stack", style: { gap: 10 } },
          h("div", { className: "story-m", onClick: () => openPreset(0), style: { cursor: "pointer" } },
            h("img", { src: "assets/room-bedroom.jpg", alt: "Oak and sage bedroom" }),
            h("div", { className: "story-m-body" },
              h("div", { className: "between" }, h("span", { className: "tag tag-acc" }, "Bedroom"), h("span", { className: "xs mut" }, "14×12 ft")),
              h("strong", { className: "serif", style: { fontSize: 19 } }, "Restful Oak & Sage Bedroom"),
              h("span", { className: "xs mut" }, "Limewash plaster walls, white oak platform bed, and layered sage linen.")
            )
          ),
          h("div", { className: "story-m", onClick: () => openPreset(5), style: { cursor: "pointer" } },
            h("img", { src: "assets/room-dining.jpg", alt: "Walnut dining room" }),
            h("div", { className: "story-m-body" },
              h("div", { className: "between" }, h("span", { className: "tag" }, "Dining"), h("span", { className: "xs mut" }, "14×12 ft")),
              h("strong", { className: "serif", style: { fontSize: 19 } }, "Walnut & Rush Dining Room"),
              h("span", { className: "xs mut" }, "Solid walnut six-seat table, woven chairs, and matte linen pendant.")
            )
          )
        )
      ),
      h("div", null,
        h("div", { className: "section-title-row" },
          h("h2", null, "Popular pieces"),
          h("button", { className: "link-btn", onClick: () => go("catalog") }, "See all 96 →")
        ),
        h(HRail, { label: "Popular pieces" },
          [7, 8, 31, 0, 62, 48].map(i => renderProductCard(F[i], i, { width: 162 }))
        )
      )
    );

    const renderCatalog = () => {
      const cats = [...new Set(F.map(f => f.c))];
      return h("div", { className: "app-body" },
        h("div", { className: "row", style: { flexWrap: "nowrap" } },
          h("div", { className: "search-wrap" },
            ico("search", "s-ico"),
            h("input", { type: "search", placeholder: "Search furniture, SKU, style...", value: catQ, onChange: e => setCatQ(e.target.value) })
          ),
          h("button", { className: "hdr-btn", onClick: () => setSheet("filters"), "aria-label": "Filters" }, ico("filter"))
        ),
        h(HRail, { compact: true, label: "Catalog categories" },
          h("button", { className: "chip" + (!catSel && !catFavOnly ? " active" : ""), onClick: () => { setCatSel(""); setCatFavOnly(false); } }, `All (${F.length})`),
          h("button", { className: "chip" + (catFavOnly ? " active" : ""), onClick: () => setCatFavOnly(x => !x) }, `♥ Saved (${wish.length})`),
          cats.map(c => h("button", { key: c, className: "chip" + (catSel === c ? " active" : ""), onClick: () => setCatSel(c === catSel ? "" : c) }, c))
        ),
        h("div", { className: "between" },
          h("span", { className: "xs mut" }, `${catList.length} item${catList.length === 1 ? "" : "s"}`),
          h("select", { value: catSort, onChange: e => setCatSort(e.target.value), style: { width: "auto", minHeight: 32, fontSize: 12 } },
            h("option", { value: "" }, "Featured"),
            h("option", { value: "a" }, "Price: Low → High"),
            h("option", { value: "d" }, "Price: High → Low"),
            h("option", { value: "r" }, "Highest Rated")
          )
        ),
        catList.length
          ? h("div", { className: "grid-2" }, catList.map(({ f, i }) => renderProductCard(f, i)))
          : h("div", { className: "card", style: { textAlign: "center", padding: 28 } },
              h("strong", null, "No matching furniture"),
              h("p", { className: "xs mut" }, "Try clearing filters or changing your search."),
              h("button", { className: "btn btn-p btn-sm", onClick: () => { setCatQ(""); setCatSel(""); setCatStyle(""); setCatPrice(""); setCatRoom(""); setCatFavOnly(false); } }, "Reset filters")
            )
      );
    };

    const renderProduct = () => {
      const f = F[prodIdx]; if (!f) return null;
      const saved = wish.includes(prodIdx);
      const dims = unitCm ? `${Math.round(f.w * 30.48)} × ${Math.round(f.h * 30.48)} cm` : `${f.w} × ${f.h} ft`;
      const rel = F.map((x, i) => ({ x, i })).filter(o => o.i !== prodIdx && o.x.c !== f.c && o.x.rooms.some(r => f.rooms.includes(r))).slice(0, 4);
      return h(React.Fragment, null,
        h("div", { className: "app-body" },
          h("div", { className: "pd-stage" }, htmlBox(window.RM_IC(f.s, prodCol), "", { width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" })),
          h("div", { className: "between" },
            h("div", { className: "row", style: { gap: 6 } }, h("span", { className: "tag tag-acc" }, f.style), h("span", { className: "tag mono" }, f.sku)),
            h("span", { className: "sm num" }, "★ ", f.rating, ` (${f.reviews})`)
          ),
          h("div", null,
            h("h1", { style: { margin: "2px 0", fontSize: 28 } }, f.n),
            h("div", { style: { fontSize: 22, fontWeight: 700, fontVariantNumeric: "tabular-nums" } }, fmt(f.p)),
            h("p", { className: "sm mut", style: { margin: "6px 0 0" } }, f.desc)
          ),
          h("div", { className: "card stack" },
            h("div", { className: "between" }, h("strong", { className: "sm" }, "Finish"), h("span", { className: "xs mut" }, cn(prodCol))),
            h("div", { className: "row" },
              f.swatches.map(c => h("button", { key: c, className: "pd-finish" + (c === prodCol ? " on" : ""), style: { background: c }, onClick: () => { buzz(6); setProdCol(c); } }))
            )
          ),
          h("div", { className: "card" },
            h("div", { className: "between", style: { marginBottom: 6 } },
              h("strong", { className: "sm" }, "Specifications"),
              h("div", { className: "seg", style: { width: 92 } },
                h("button", { className: !unitCm ? "active" : "", onClick: () => setUnitCm(false) }, "ft"),
                h("button", { className: unitCm ? "active" : "", onClick: () => setUnitCm(true) }, "cm")
              )
            ),
            h("table", { className: "spec-tbl" }, h("tbody", null,
              h("tr", null, h("td", null, "Footprint"), h("td", { className: "num" }, dims)),
              h("tr", null, h("td", null, "Category"), h("td", null, f.c)),
              h("tr", null, h("td", null, "Material"), h("td", null, f.material)),
              h("tr", null, h("td", null, "Rooms"), h("td", null, f.rooms.join(", "))),
              h("tr", null, h("td", null, "Availability"), h("td", null, f.lead))
            ))
          ),
          h("div", { className: "card-soft" }, h("strong", { className: "xs" }, "Placement & Care"), h("p", { className: "xs mut", style: { margin: "4px 0 0" } }, f.care)),
          h("div", null,
            h("div", { className: "section-title-row" }, h("h2", null, "Pairs well with")),
            h(HRail, { label: "Pairs well with" }, rel.map(o => renderProductCard(o.x, o.i, { width: 158 })))
          )
        ),
        h("div", { className: "sticky-cta" },
          h("div", { className: "row", style: { gap: 4, flexWrap: "nowrap" } },
            h("button", { className: "hdr-btn", onClick: () => setProdQty(q => Math.max(1, q - 1)) }, "−"),
            h("strong", { className: "sm num", style: { minWidth: 20, textAlign: "center" } }, prodQty),
            h("button", { className: "hdr-btn", onClick: () => setProdQty(q => Math.min(10, q + 1)) }, "+")
          ),
          h("button", { className: "btn btn-p", style: { flex: 1 }, onClick: () => { for (let k = 0; k < prodQty; k++) addFurniture(prodIdx, prodCol, false); go("planner"); } }, `Add to Room · ${fmt(f.p * prodQty)}`),
          h("button", { className: "hdr-btn", onClick: () => toggleWish(prodIdx), "aria-label": "Wishlist" }, saved ? "♥" : "♡")
        )
      );
    };

    const renderInspiration = () => {
      const styles = ["All", ...new Set(TEMPLATES.map(x => x.style))];
      const list = TEMPLATES.filter(x => inspStyle === "All" || x.style === inspStyle);
      return h("div", { className: "app-body" },
        h(HRail, { compact: true, label: "Inspiration styles" }, styles.map(s => h("button", { key: s, className: "chip" + (inspStyle === s ? " active" : ""), onClick: () => setInspStyle(s) }, s))),
        list.map(t => h("div", { key: t.n, className: "card stack" },
          htmlBox(window.RM_PV(t.D)),
          h("div", { className: "between" },
            h("div", { className: "row", style: { gap: 6 } }, h("span", { className: "tag tag-acc" }, t.style), h("span", { className: "tag" }, t.roomType)),
            h("strong", { className: "sm num" }, fmt(itemCost(t.D)))
          ),
          h("strong", { className: "serif", style: { fontSize: 20 } }, t.n),
          h("p", { className: "xs mut", style: { margin: 0 } }, t.desc),
          h("div", { className: "row" },
            h("button", { className: "btn btn-p btn-sm", style: { flex: 1 }, onClick: () => openPreset(t.idx) }, "Open in 2D"),
            h("button", { className: "btn btn-sm", style: { flex: 1 }, onClick: () => { setD(mkPreset(P[t.idx])); go("view3d"); } }, "View in 3D")
          )
        ))
      );
    };

    const renderPlanner = () => {
      const area = D.room[0] * D.room[1];
      const cov = Math.min(100, Math.round((D.items || []).filter(o => !nc(o)).reduce((s, it) => { const [a, b] = dm(it); return s + a * b; }, 0) / area * 100));
      const selIt = D.items[sel];
      return h("div", { className: "app-body tight", onPointerMove: onPlanMove, onPointerUp: onPlanUp, onPointerCancel: onPlanUp },
        h("div", { className: "pl-toolbar" },
          h("button", { className: "btn btn-sm", disabled: !hist.length, onClick: undo }, "↶"),
          h("button", { className: "btn btn-sm", disabled: !redoList.length, onClick: redo }, "↷"),
          h("button", { className: "btn btn-sm", onClick: () => setZoom(z => Math.max(0.45, +(z - 0.1).toFixed(2))) }, "−"),
          h("span", { className: "xs mono" }, Math.round(zoom * 100) + "%"),
          h("button", { className: "btn btn-sm", onClick: () => setZoom(z => Math.min(1.2, +(z + 0.1).toFixed(2))) }, "+"),
          h("button", { className: "chip" + (snapGrid ? " active" : ""), onClick: () => setSnapGrid(s => !s) }, "Snap"),
          h("button", { className: "btn btn-sm", onClick: exportPlanPng }, "PNG"),
          h("button", { className: "btn btn-p btn-sm", onClick: () => go("view3d") }, "3D →")
        ),
        h("div", { className: "pl-canvas-wrap", onPointerDown: () => setSel(-1) },
          h("div", {
            ref: roomRef, className: "m-room",
            style: {
              width: D.room[0] * SC + 20, height: D.room[1] * SC + 20,
              backgroundColor: D.floor, border: `10px solid ${D.wall}`,
              backgroundSize: `${SC}px ${SC}px`, transform: `scale(${zoom})`
            }
          },
            (D.items || []).map((it, i) => {
              const f = F[it.f]; if (!f) return null;
              const [a, b] = dm(it);
              const sd = ["bottom", "right", "top", "left"][it.r & 3];
              const isObj = ["rug", "plant", "round", "stool", "lamp", "art", "tree", "umbrella"].includes(f.s);
              const cls = "m-it" + (i === sel ? " on" : "") + (overlapSet.has(i) ? " overlap" : "");
              return h("div", {
                key: i, className: cls,
                style: {
                  left: it.x, top: it.y, width: a * SC, height: b * SC,
                  background: it.c, zIndex: f.s === "rug" ? 1 : 2,
                  borderBottom: !isObj && sd === "bottom" ? "4px solid #D99B26" : undefined,
                  borderRight: !isObj && sd === "right" ? "4px solid #D99B26" : undefined,
                  borderTop: !isObj && sd === "top" ? "4px solid #D99B26" : undefined,
                  borderLeft: !isObj && sd === "left" ? "4px solid #D99B26" : undefined
                },
                onPointerDown: e => onItemDown(e, i)
              }, f.n);
            }),
            (D.fx || []).map((f, i) => {
              const K = fk(f.k), W = D.room[0], L = D.room[1];
              if (K[2] === "w") {
                const len = f.w % 2 ? L : W, hw = HW[f.k] || 1.5, p = Math.min(len - hw - 0.2, Math.max(hw + 0.2, len * f.t / 100));
                const a = (p - hw) * SC, n = 2 * hw * SC, T = 10;
                const pos = [[a, -T, n, T], [W * SC, a, T, n], [a, L * SC, n, T], [-T, a, T, n]][f.w];
                return h("div", { key: "fx" + i, className: "m-fx", style: { left: pos[0], top: pos[1], width: pos[2], height: pos[3], background: f.c, borderRadius: 2 } });
              }
              const rad = (CRD[f.k] || 1.1) * SC;
              return h("div", { key: "fx" + i, className: "m-fx", style: { left: W * SC * f.x / 100 - rad, top: L * SC * f.z / 100 - rad, width: rad * 2, height: rad * 2, borderRadius: "50%", border: "1.5px dashed rgba(31,29,26,.45)", background: "rgba(239,226,198,.42)" } }, FGS[K[4]]);
            })
          ),
          h("button", { className: "fab", onClick: () => { setAddQ(""); setSheet("addItem"); }, "aria-label": "Add furniture" }, ico("plus"))
        ),
        selIt && F[selIt.f] ? h("div", { style: { padding: "10px 12px", background: "var(--card)", borderTop: "1px solid var(--line)" } },
          h("div", { className: "between", style: { marginBottom: 6 } },
            h("div", null, h("strong", { className: "sm" }, F[selIt.f].n), h("span", { className: "xs mut", style: { marginLeft: 6 } }, `${F[selIt.f].w}×${F[selIt.f].h} ft`)),
            h("button", { className: "btn btn-sm btn-d", onClick: () => { mutateRoom(r => r.items.splice(sel, 1)); setSel(-1); } }, "Delete")
          ),
          h("div", { className: "row", style: { gap: 6 } },
            h("button", { className: "btn btn-sm", onClick: () => mutateRoom(r => { r.items[sel].r = ((r.items[sel].r || 0) + 1) % 4; }) }, "Rotate 90°"),
            h("button", { className: "btn btn-sm", onClick: () => mutateRoom(r => { const c = clone(r.items[sel]); c.x = Math.min(r.room[0] * SC - 40, c.x + 18); c.y = Math.min(r.room[1] * SC - 40, c.y + 18); r.items.push(c); }) }, "Duplicate"),
            h("button", { className: "btn btn-sm", onClick: () => openProduct(selIt.f) }, "Specs"),
            F[selIt.f].swatches.slice(0, 3).map(c => h("button", { key: c, className: "sw-dot" + (selIt.c === c ? " on" : ""), style: { background: c, width: 20, height: 20 }, onClick: () => mutateRoom(r => { r.items[sel].c = c; }) }))
          )
        ) : null,
        h("div", { className: "pl-status" },
          h("span", null, `${D.items.length} pcs · ${cov}% full`),
          overlapSet.size > 0 ? h("span", { style: { color: "#F5B7B1" } }, "⚠ Overlap") : null,
          h("button", { className: "link-btn", style: { color: "#E6C7A8" }, onClick: () => go("budget") }, `${fmt(itemCost(D))} →`)
        )
      );
    };

    const renderView3D = () => h("div", { className: "app-body tight" },
      h("div", { className: "pl-toolbar" },
        h("button", { className: "btn btn-sm", onClick: () => setCamCmd({ type: "corner", ts: Date.now() }) }, "Corner"),
        h("button", { className: "btn btn-sm", onClick: () => setCamCmd({ type: "top", ts: Date.now() }) }, "Top"),
        h("button", { className: "btn btn-sm", onClick: () => setCamCmd({ type: "inside", ts: Date.now() }) }, "Inside"),
        h("button", { className: "chip" + (isNight ? " active" : ""), onClick: () => setIsNight(x => !x) }, isNight ? "Night" : "Day"),
        h("button", { className: "chip" + (lightsOn ? " active" : ""), onClick: () => setLightsOn(x => !x) }, "Lights"),
        h("button", { className: "chip" + (wallGlass ? " active" : ""), onClick: () => setWallGlass(x => !x) }, "Glass"),
        h("button", { className: "btn btn-sm", onClick: () => { if (window.__RM_3D_SNAP) { const a = document.createElement("a"); a.download = "roomify-3d.png"; a.href = window.__RM_3D_SNAP(); a.click(); showToast("3D Snapshot saved"); } } }, "Snap")
      ),
      h(ThreeViewport, { mode: "room", room: D, wallGlass, isNight, lightsOn, fansSpin, camCmd }),
      h("div", { className: "m-cv-panel" },
        h("div", { className: "seg", style: { marginBottom: 10 } },
          h("button", { className: tab3d === 0 ? "active" : "", onClick: () => setTab3d(0) }, "Surfaces"),
          h("button", { className: tab3d === 1 ? "active" : "", onClick: () => setTab3d(1) }, "Fixtures"),
          h("button", { className: tab3d === 2 ? "active" : "", onClick: () => setTab3d(2) }, "Furniture")
        ),
        tab3d === 0 ? h("div", { className: "stack" },
          h("div", { className: "between" }, h("span", { className: "xs mut" }, "Wall paint"), h("div", { className: "row", style: { gap: 5 } }, ["#F5F2EC", "#E8DFD1", "#D9E2E6", "#E2E8DF", "#2A493D", "#3D404A"].map(c => h("button", { key: c, className: "fam-dot", style: { background: c, width: 22, height: 22 }, onClick: () => mutateRoom(r => { r.wall = c; r.walls = [c, c, c, c]; }) })))),
          h("div", { className: "between" }, h("span", { className: "xs mut" }, "Flooring"), h("div", { className: "row", style: { gap: 5 } }, ["#C9AD88", "#8F6D4E", "#6E4F3A", "#DDD2C0", "#CFCAC2", "#4E4943"].map(c => h("button", { key: c, className: "fam-dot", style: { background: c, width: 22, height: 22 }, onClick: () => mutateRoom(r => { r.floor = c; }) })))),
          h("div", { className: "between" }, h("span", { className: "xs mut" }, "Ceiling Height"), h("input", { type: "number", value: D.H || 9, min: 8, max: 14, style: { width: 70, minHeight: 32 }, onChange: e => mutateRoom(r => { r.H = Math.min(14, Math.max(8, +e.target.value || 9)); }) }))
        ) : tab3d === 1 ? h("div", { className: "row", style: { gap: 6 } },
          ["window", "bigwin", "arch", "door", "curtain", "fan", "drum", "chand"].map(k => h("button", { key: k, className: "btn btn-sm", onClick: () => { mutateRoom(r => { r.fx.push({ k, w: 0, t: 50, x: 50, z: 50, c: fk(k)[3] }); }); showToast("Added " + fk(k)[1]); } }, "+ " + fk(k)[1].split(" ")[0]))
        ) : h("div", { className: "stack" },
          h("div", { className: "row", style: { gap: 6 } }, (D.items || []).map((it, i) => h("button", { key: i, className: "chip", onClick: () => mutateRoom(r => r.items.splice(i, 1)) }, `${F[it.f]?.n} ✕`))),
          h("button", { className: "btn btn-sm btn-p", onClick: () => { setAddQ(""); setSheet("addItem"); } }, "+ Add Furniture")
        )
      )
    );

    const renderHouse = () => {
      const totalArea = house.reduce((s, r) => s + r.room[0] * r.room[1], 0);
      const totalCost = house.reduce((s, r) => s + itemCost(r), 0);
      return h("div", { className: "app-body" },
        h(HRail, { compact: true, label: "House presets" },
          h("button", { className: "chip", onClick: () => loadHousePreset("studio") }, "Studio Loft"),
          h("button", { className: "chip", onClick: () => loadHousePreset("1bed") }, "1-Bed Home"),
          h("button", { className: "chip", onClick: () => loadHousePreset("family") }, "Family Home"),
          h("button", { className: "chip active", onClick: () => setSheet("addHouse") }, "+ Add Room")
        ),
        h("div", { className: "grid-3" },
          h("div", { className: "card-soft" }, h("span", { className: "xs mut" }, "Rooms"), h("div", { className: "serif", style: { fontSize: 22 } }, house.length)),
          h("div", { className: "card-soft" }, h("span", { className: "xs mut" }, "Area"), h("div", { className: "serif", style: { fontSize: 22 } }, `${totalArea} ft²`)),
          h("div", { className: "card-soft" }, h("span", { className: "xs mut" }, "Est. Cost"), h("div", { className: "serif", style: { fontSize: 20 } }, fmt(totalCost)))
        ),
        house.length
          ? h("div", { style: { height: 220, borderRadius: 14, overflow: "hidden", border: "1px solid var(--line)", display: "flex" } },
              h(ThreeViewport, { mode: "house", houseRooms: house, wallGlass, isNight, lightsOn, fansSpin })
            )
          : h("div", { className: "card", style: { textAlign: "center", padding: 24 } },
              h("strong", null, "No rooms yet"),
              h("p", { className: "xs mut" }, "Tap a preset above or add rooms one by one to view your house in 3D.")
            ),
        house.map((r, i) => h("div", { key: i, className: "card between" },
          h("div", null, h("strong", { className: "sm" }, r.name), h("div", { className: "xs mut" }, `${r.room[0]}×${r.room[1]} ft · ${(r.items || []).length} pcs · ${fmt(itemCost(r))}`)),
          h("div", { className: "row", style: { gap: 5 } },
            h("button", { className: "btn btn-sm btn-p", onClick: () => { setD(clone(r)); go("planner"); } }, "2D"),
            h("button", { className: "btn btn-sm", onClick: () => { setD(clone(r)); go("view3d"); } }, "3D"),
            h("button", { className: "btn btn-sm btn-d", onClick: () => setHouse(prev => prev.filter((_, k) => k !== i)) }, "✕")
          )
        ))
      );
    };

    const renderColors = () => {
      const moods = ["All", "Neutral", "Warm", "Cool", "Earthy", "Moody"];
      const list = S.filter(p => palMood === "All" || p.mood === palMood);
      const ratio = contrast(paintHex, D.floor);
      return h("div", { className: "app-body" },
        h(HRail, { compact: true, label: "Palette moods" }, moods.map(m => h("button", { key: m, className: "chip" + (palMood === m ? " active" : ""), onClick: () => setPalMood(m) }, m))),
        h("div", { className: "card stack" },
          h("div", { className: "between" },
            h("strong", { className: "sm" }, "Custom Paint Lab"),
            h("span", { className: "tag " + (ratio >= 2 ? "tag-ok" : ratio >= 1.4 ? "tag-warn" : "tag-bad") }, `Contrast ${ratio.toFixed(2)}:1`)
          ),
          htmlBox(window.RM_ELEV(paintHex, D.floor, "#5E6E5D", "#B8845B", "#FAF9F6")),
          h("div", { className: "row" },
            h("input", { type: "color", value: paintHex, onChange: e => setPaintHex(e.target.value.toUpperCase()) }),
            h("span", { className: "mono sm" }, paintHex),
            h("span", { className: "xs mut", style: { marginLeft: "auto" } }, cn(paintHex))
          ),
          h("div", { className: "row" },
            h("button", { className: "btn btn-p btn-sm", style: { flex: 1 }, onClick: () => { mutateRoom(r => { r.wall = paintHex; r.walls = [paintHex, paintHex, paintHex, paintHex]; }); showToast("Wall paint updated"); } }, "Apply Wall"),
            h("button", { className: "btn btn-sm", style: { flex: 1 }, onClick: () => { mutateRoom(r => { r.floor = paintHex; }); showToast("Floor updated"); } }, "Apply Floor")
          )
        ),
        list.map((p, idx) => h("div", { key: p.name, className: "card stack" },
          htmlBox(window.RM_ELEV(p.colors[0][1], p.colors[2][1], p.colors[3][1], p.colors[1][1], p.colors[0][1])),
          h("div", { className: "between" }, h("span", { className: "tag tag-acc" }, p.mood), h("span", { className: "xs mut" }, p.rooms)),
          h("strong", { className: "serif", style: { fontSize: 19 } }, p.name),
          h("div", { className: "sw-strip" },
            p.colors.map(([nm, hx]) => h("button", { key: hx, className: "sw-chip", onClick: () => { buzz(6); try { navigator.clipboard.writeText(hx); } catch (e) {} showToast(`Copied ${nm} (${hx})`); } },
              h("i", { style: { background: hx } }), h("small", null, hx)
            ))
          ),
          h("button", { className: "btn btn-p btn-sm btn-block", onClick: () => {
            const c = p.colors.map(x => x[1]);
            mutateRoom(r => { r.wall = c[0]; r.walls = [c[0], c[0], c[0], c[0]]; r.floor = c[2]; r.items.forEach((it, k) => { it.c = c[2 + (k % 3)]; }); });
            go("planner"); showToast(`Applied ${p.name}`);
          } }, "Apply to room")
        ))
      );
    };

    const renderMaterials = () => {
      const cats = ["All", ...new Set(MATERIALS.map(m => m.cat))];
      const list = MATERIALS.filter(m => matCat === "All" || m.cat === matCat);
      return h("div", { className: "app-body" },
        h(HRail, { compact: true, label: "Material categories" }, cats.map(c => h("button", { key: c, className: "chip" + (matCat === c ? " active" : ""), onClick: () => setMatCat(c) }, c))),
        h("div", { className: "grid-2" },
          list.map(m => h("div", { key: m.name, className: "p-card" },
            h("div", { style: { height: 76, background: m.css, borderBottom: "1px solid var(--line)" } }),
            h("div", { className: "p-body" },
              h("div", { className: "between" }, h("span", { className: "tag" }, m.cat), h("span", { className: "xs mono mut" }, m.tier)),
              h("strong", { className: "sm" }, m.name),
              h("span", { className: "xs mut" }, `${m.finish} · ${m.durability}`),
              h("button", { className: "btn btn-sm btn-block", style: { marginTop: "auto" }, onClick: () => {
                buzz(10);
                if (m.target === "floor") mutateRoom(r => { r.floor = m.col; });
                else if (m.target === "wall") mutateRoom(r => { r.wall = m.col; r.walls = [m.col, m.col, m.col, m.col]; });
                else if (sel >= 0 && D.items[sel]) mutateRoom(r => { r.items[sel].c = m.col; });
                else { showToast("Select an item in Planner first"); return; }
                showToast(`Applied ${m.name}`);
              } }, m.target === "floor" ? "Use Floor" : m.target === "wall" ? "Use Wall" : "Use Piece")
            )
          ))
        )
      );
    };

    const renderBudget = () => {
      const sub = budgetRows.reduce((s, r) => s + r.f.p * r.qty, 0);
      const del = optDel && budgetRows.length ? 140 : 0;
      const tax = optTax ? Math.round(sub * 0.08) : 0;
      const total = sub + del + tax;
      const pct = Math.min(100, Math.round(total / Math.max(200, budgetCap) * 100));
      return h("div", { className: "app-body" },
        h("div", { className: "seg" },
          h("button", { className: budgetSrc === "room" ? "active" : "", onClick: () => setBudgetSrc("room") }, "Room"),
          h("button", { className: budgetSrc === "house" ? "active" : "", onClick: () => setBudgetSrc("house") }, "House"),
          h("button", { className: budgetSrc === "wish" ? "active" : "", onClick: () => setBudgetSrc("wish") }, "Wishlist")
        ),
        h("div", { className: "card stack" },
          h("div", { className: "between" },
            h("strong", { className: "sm" }, "Target Limit ($)"),
            h("span", { className: "tag " + (total > budgetCap ? "tag-bad" : total > budgetCap * 0.85 ? "tag-warn" : "tag-ok") }, total > budgetCap ? "Over budget" : "Within budget")
          ),
          h("input", { type: "number", value: budgetCap, step: 100, onChange: e => setBudgetCap(Math.max(200, +e.target.value || 2500)) }),
          h("div", { className: "pbar" }, h("i", { className: total > budgetCap ? "bad" : total > budgetCap * 0.85 ? "warn" : "", style: { width: pct + "%" } })),
          h("span", { className: "xs mut" }, `${pct}% of ${fmt(budgetCap)} used`)
        ),
        h("div", { className: "card" },
          budgetRows.length
            ? budgetRows.map(r => h("div", { key: r.i, className: "b-row" },
                h("div", null, h("strong", { className: "sm", style: { cursor: "pointer" }, onClick: () => openProduct(r.i) }, r.f.n), h("div", { className: "xs mono mut" }, `${r.f.sku} · Qty ${r.qty}`)),
                h("div", { className: "row", style: { gap: 6 } },
                  h("strong", { className: "sm num" }, fmt(r.f.p * r.qty)),
                  budgetSrc === "wish" ? h("button", { className: "btn btn-sm", onClick: () => toggleWish(r.i) }, "✕") : null
                )
              ))
            : h("p", { className: "sm mut", style: { margin: 0, textAlign: "center" } }, "No items in this view yet.")
        ),
        h("div", { className: "card stack" },
          h("div", { className: "switch-row" }, h("span", { className: "sm" }, "Delivery & assembly ($140)"), h("button", { className: "toggle" + (optDel ? " on" : ""), onClick: () => setOptDel(x => !x) })),
          h("div", { className: "switch-row" }, h("span", { className: "sm" }, "Estimated tax (8%)"), h("button", { className: "toggle" + (optTax ? " on" : ""), onClick: () => setOptTax(x => !x) })),
          h("div", { className: "between", style: { paddingTop: 6 } }, h("strong", null, "Estimated Total"), h("strong", { style: { fontSize: 20 } }, fmt(total))),
          h("div", { className: "row" },
            h("button", { className: "btn btn-sm", style: { flex: 1 }, onClick: exportCsv }, "Export CSV"),
            h("button", { className: "btn btn-p btn-sm", style: { flex: 1.4 }, onClick: () => { if (!budgetRows.length) { showToast("Add items first"); return; } setQuoteName((D.name || "Roomify") + " Quote"); setSheet("quote"); } }, "Save Quote")
          )
        )
      );
    };

    const renderDesigns = () => {
      const list = [...designs, ...TEMPLATES];
      return h("div", { className: "app-body" },
        h("div", { className: "card stack" },
          h("strong", { className: "sm" }, "Save current room plan"),
          h("div", { className: "row", style: { flexWrap: "nowrap" } },
            h("input", { type: "text", placeholder: "Design name...", value: designName, onChange: e => setDesignName(e.target.value) }),
            h("button", { className: "btn btn-p btn-sm", onClick: () => {
              const name = designName.trim() || D.name || "My Design";
              setDesigns(prev => [{ id: "d_" + Date.now(), n: name, t: new Date().toLocaleDateString(), D: clone(D) }, ...prev]);
              setDesignName(""); buzz(12); showToast(`Saved "${name}"`);
            } }, "Save")
          )
        ),
        list.map((d, i) => h("div", { key: d.id || d.n, className: "card stack" },
          htmlBox(window.RM_PV(d.D)),
          h("div", { className: "between" },
            h("span", { className: "tag " + (d.s ? "" : "tag-acc") }, d.s ? "Template" : "Saved " + d.t),
            h("span", { className: "xs mono mut" }, `${d.D.room[0]}×${d.D.room[1]} ft`)
          ),
          h("strong", { className: "serif", style: { fontSize: 19 } }, d.n),
          h("span", { className: "xs mut" }, `${d.D.items.length} pcs · ${nl(d.D)} · ${fmt(itemCost(d.D))}`),
          h("div", { className: "row" },
            h("button", { className: "btn btn-p btn-sm", style: { flex: 1 }, onClick: () => { setD(clone(d.D)); go("planner"); } }, "Open"),
            h("button", { className: "btn btn-sm", onClick: () => { setDesigns(prev => [{ id: "d_" + Date.now(), n: d.n + " (Copy)", t: new Date().toLocaleDateString(), D: clone(d.D) }, ...prev]); showToast("Duplicated"); } }, "Copy"),
            !d.s ? h("button", { className: "btn btn-sm btn-d", onClick: () => setDesigns(prev => prev.filter(x => x.id !== d.id)) }, "Delete") : null
          )
        ))
      );
    };

    const renderProfile = () => h("div", { className: "app-body" },
      user
        ? h("div", { className: "card stack" },
            h("div", { className: "between" },
              h("div", null, h("strong", { className: "serif", style: { fontSize: 22 } }, user.name), h("div", { className: "xs mut" }, user.email)),
              h("button", { className: "btn btn-sm btn-d", onClick: () => { setUser(null); showToast("Signed out"); } }, "Sign out")
            )
          )
        : h("div", { className: "card stack" },
            h("div", { className: "seg" },
              h("button", { className: authMode === "login" ? "active" : "", onClick: () => { setAuthMode("login"); setAuthErr(""); } }, "Sign in"),
              h("button", { className: authMode === "signup" ? "active" : "", onClick: () => { setAuthMode("signup"); setAuthErr(""); } }, "Create Account")
            ),
            authMode === "signup" ? h("input", { type: "text", placeholder: "Full name", value: authName, onChange: e => setAuthName(e.target.value) }) : null,
            h("input", { type: "email", placeholder: "Email address", value: authEmail, onChange: e => setAuthEmail(e.target.value) }),
            h("input", { type: "password", placeholder: "Password (6+ chars)", value: authPass, onChange: e => setAuthPass(e.target.value) }),
            authErr ? h("span", { className: "xs", style: { color: "var(--bad)" } }, authErr) : null,
            h("button", { className: "btn btn-p btn-block", onClick: submitAuth }, authMode === "signup" ? "Create Account" : "Sign in")
          ),
      h("div", { className: "grid-3" },
        h("div", { className: "card-soft", style: { textAlign: "center" } }, h("strong", { className: "serif", style: { fontSize: 22 } }, designs.length), h("div", { className: "xs mut" }, "Designs")),
        h("div", { className: "card-soft", style: { textAlign: "center" } }, h("strong", { className: "serif", style: { fontSize: 22 } }, wish.length), h("div", { className: "xs mut" }, "Saved")),
        h("div", { className: "card-soft", style: { textAlign: "center" } }, h("strong", { className: "serif", style: { fontSize: 22 } }, quotes.length), h("div", { className: "xs mut" }, "Quotes"))
      ),
      h("div", { className: "card" },
        h("div", { className: "switch-row" }, h("span", { className: "sm" }, "Dark appearance"), h("button", { className: "toggle" + (theme === "dark" ? " on" : ""), onClick: () => setTheme(t => t === "dark" ? "light" : "dark") })),
        h("div", { className: "switch-row" }, h("span", { className: "sm" }, "Haptic feedback"), h("button", { className: "toggle" + (haptics ? " on" : ""), onClick: () => setHaptics(x => !x) })),
        h("div", { className: "switch-row" }, h("span", { className: "sm" }, "Desktop phone frame"), h("button", { className: "toggle" + (!fullscreen ? " on" : ""), onClick: () => setFullscreen(x => !x) })),
        h("div", { className: "switch-row" }, h("span", { className: "sm" }, "Local cookies consent"), h("button", { className: "toggle" + (cookieOk ? " on" : ""), onClick: () => { const n = !cookieOk; setCookieOk(n); lsSet("rm_m_cookie", n); } }))
      ),
      quotes.length ? h("div", { className: "card stack" },
        h("strong", { className: "sm" }, "Saved Quotes"),
        quotes.map(q => h("div", { key: q.id, className: "between", style: { borderBottom: "1px solid var(--line)", paddingBottom: 6 } },
          h("div", null, h("strong", { className: "xs" }, q.name), h("div", { className: "xs mut" }, `${q.id} · ${q.date} · ${q.count} pcs`)),
          h("strong", { className: "sm num" }, fmt(q.total))
        ))
      ) : null
    );

    const SCREEN_TITLE = {
      home: "Roomify", catalog: "Catalog", product: F[prodIdx]?.n || "Details",
      inspiration: "Inspiration", planner: D.name || "Room Planner", view3d: "3D Room View",
      house: "My House", colors: "Color Schemes", materials: "Materials",
      budget: "Budget & Quote", designs: "My Designs", profile: "Profile"
    };
    const isSub = ["product", "inspiration", "house", "colors", "materials", "budget", "designs", "profile"].includes(screen);
    const activeTab = ["home", "catalog", "planner", "view3d"].includes(screen) ? screen : "more";

    /* ---------------- Bottom Sheets ---------------- */
    const renderSheet = () => {
      if (!sheet) return null;
      return h("div", { className: "sheet-backdrop", onClick: e => { if (e.target === e.currentTarget) setSheet(null); } },
        h("div", { className: "sheet" },
          h("div", { className: "sheet-handle" }),
          sheet === "more" && h("div", { className: "stack" },
            h("strong", { className: "serif", style: { fontSize: 21 } }, "Explore Roomify"),
            h("div", { className: "grid-2" },
              [["inspiration", "Inspiration", "8 curated templates"], ["house", "My House", "Multi-room 3D"],
               ["colors", "Color Schemes", "12 palettes + lab"], ["materials", "Materials", "16 real finishes"],
               ["budget", "Budget & Quote", "Estimate & CSV"], ["designs", "My Designs", "Saved library"],
               ["profile", user ? user.name.split(" ")[0] : "Account", "Theme & privacy"]].map(([id, t, sub]) =>
                h("button", { key: id, className: "more-tile", onClick: () => go(id) },
                  h("strong", null, t), h("span", { className: "xs mut" }, sub)
                )
              )
            )
          ),
          sheet === "filters" && h("div", { className: "stack" },
            h("div", { className: "between" }, h("strong", { className: "serif", style: { fontSize: 21 } }, "Filter Catalog"), h("button", { className: "link-btn", onClick: () => { setCatStyle(""); setCatPrice(""); setCatRoom(""); setCatFavOnly(false); } }, "Reset")),
            h("label", { className: "xs mut" }, "Design Style"),
            h("select", { value: catStyle, onChange: e => setCatStyle(e.target.value) }, h("option", { value: "" }, "All styles"), STYLES.map(s => h("option", { key: s }, s))),
            h("label", { className: "xs mut" }, "Price Range"),
            h("select", { value: catPrice, onChange: e => setCatPrice(e.target.value) },
              h("option", { value: "" }, "All prices"), h("option", { value: "0-150" }, "Under $150"),
              h("option", { value: "150-400" }, "$150 – $400"), h("option", { value: "400-800" }, "$400 – $800"), h("option", { value: "800-9999" }, "$800+")
            ),
            h("label", { className: "xs mut" }, "Room Fit"),
            h("select", { value: catRoom, onChange: e => setCatRoom(e.target.value) },
              h("option", { value: "" }, "All rooms"), [...new Set(F.flatMap(f => f.rooms))].map(r => h("option", { key: r }, r))
            ),
            h("button", { className: "btn btn-p btn-block", onClick: () => setSheet(null) }, `Show ${catList.length} Items`)
          ),
          sheet === "addItem" && h("div", { className: "stack" },
            h("strong", { className: "serif", style: { fontSize: 21 } }, "Add Furniture"),
            h("input", { type: "search", placeholder: "Search 96 pieces...", value: addQ, onChange: e => setAddQ(e.target.value) }),
            h("div", { className: "stack", style: { maxHeight: 330, overflowY: "auto" } },
              F.map((f, i) => ({ f, i })).filter(o => !addQ || o.f.n.toLowerCase().includes(addQ.toLowerCase())).slice(0, 32).map(({ f, i }) =>
                h("button", { key: f.sku, className: "rail-btn", onClick: () => { addFurniture(i, f.col, false); setSheet(null); } },
                  htmlBox(window.RM_IC(f.s, f.col), "rail-thumb"),
                  h("span", { style: { flex: 1, fontSize: 13, fontWeight: 500 } }, f.n),
                  h("span", { className: "xs mut num" }, fmt(f.p))
                )
              )
            )
          ),
          sheet === "addHouse" && h("div", { className: "stack" },
            h("strong", { className: "serif", style: { fontSize: 21 } }, "Add Room to House"),
            h("select", { value: addHouseType, onChange: e => setAddHouseType(e.target.value) }, Object.keys(HR).map(t => h("option", { key: t }, t))),
            h("button", { className: "btn btn-p btn-block", onClick: () => {
              const pIdx = HR[addHouseType]?.p;
              const nr = pIdx >= 0 ? mkPreset(P[pIdx]) : blankRoom();
              nr.name = `${addHouseType} ${house.filter(x => x.type === addHouseType).length + 1}`;
              nr.type = addHouseType;
              setHouse(prev => [...prev, nr]); setSheet(null); showToast(`Added ${nr.name}`);
            } }, "Add Room")
          ),
          sheet === "quote" && h("div", { className: "stack" },
            h("strong", { className: "serif", style: { fontSize: 21 } }, "Save Project Quote"),
            h("input", { type: "text", value: quoteName, onChange: e => setQuoteName(e.target.value), placeholder: "Quote label" }),
            h("textarea", { rows: 2, value: quoteNote, onChange: e => setQuoteNote(e.target.value), placeholder: "Optional notes..." }),
            h("button", { className: "btn btn-p btn-block", onClick: () => {
              const sub = budgetRows.reduce((s, r) => s + r.f.p * r.qty, 0);
              const total = sub + (optDel ? 140 : 0) + (optTax ? Math.round(sub * 0.08) : 0);
              setQuotes(prev => [{ id: "Q-" + Date.now().toString().slice(-5), name: quoteName.trim() || "Quote", note: quoteNote, date: new Date().toLocaleDateString(), count: budgetRows.reduce((s, r) => s + r.qty, 0), total }, ...prev]);
              setSheet(null); buzz(16); showToast("Quote saved!");
            } }, "Confirm Quote")
          )
        )
      );
    };

    const body = screen === "home" ? renderHome()
      : screen === "catalog" ? renderCatalog()
      : screen === "product" ? renderProduct()
      : screen === "inspiration" ? renderInspiration()
      : screen === "planner" ? renderPlanner()
      : screen === "view3d" ? renderView3D()
      : screen === "house" ? renderHouse()
      : screen === "colors" ? renderColors()
      : screen === "materials" ? renderMaterials()
      : screen === "budget" ? renderBudget()
      : screen === "designs" ? renderDesigns()
      : renderProfile();

    return h("div", { className: "stage" + (fullscreen ? " full" : "") },
      h("div", { className: "stage-bar" },
        h("span", null, "Roomify Mobile App · React 18 Preview"),
        h("button", { className: "btn btn-sm", onClick: () => setFullscreen(f => !f) }, fullscreen ? "Phone Frame" : "Fullscreen")
      ),
      h("div", { className: "phone-frame" },
        h("div", { className: "phone-screen" },
          h("div", { className: "status-bar" },
            h("span", null, "9:41"),
            h("div", { className: "dynamic-island" }),
            h("div", { className: "status-icons" }, h("span", null, "5G"), h("span", null, "▮▮▮"))
          ),
          h("header", { className: "app-hdr" },
            isSub
              ? h("button", { className: "hdr-btn", onClick: () => go(prevScreen === screen ? "home" : prevScreen), "aria-label": "Back" }, ico("back"))
              : h("div", { className: "brand-dot" }, h("svg", { width: 14, height: 14, viewBox: "0 0 18 18", fill: "none", stroke: "currentColor", strokeWidth: 2 }, h("rect", { x: 2, y: 2, width: 14, height: 14, rx: 2 }), h("line", { x1: 2, y1: 9, x2: 10, y2: 9 }), h("line", { x1: 10, y1: 2, x2: 10, y2: 16 }))),
            h("div", { className: "hdr-title" }, SCREEN_TITLE[screen] || "Roomify"),
            h("button", { className: "hdr-btn", onClick: () => go("budget"), "aria-label": "Budget" },
              ico("bag"),
              D.items.length > 0 ? h("span", { className: "hdr-badge" }, D.items.length) : null
            ),
            h("button", { className: "hdr-btn", onClick: () => setTheme(t => t === "dark" ? "light" : "dark"), "aria-label": "Theme" }, ico(theme === "dark" ? "sun" : "moon"))
          ),
          body,
          h("nav", { className: "tab-bar", "aria-label": "Bottom navigation" },
            [["home", "Home", "home"], ["catalog", "Catalog", "catalog"], ["planner", "Planner", "planner"], ["view3d", "3D", "cube"]].map(([id, lbl, icn]) =>
              h("button", { key: id, className: "tab-btn" + (activeTab === id ? " active" : ""), onClick: () => go(id) }, ico(icn), h("span", null, lbl))
            ),
            h("button", { className: "tab-btn" + (activeTab === "more" ? " active" : ""), onClick: () => { buzz(8); setSheet("more"); } }, ico("menu"), h("span", null, "More"))
          ),
          renderSheet(),
          toastMsg ? h("div", { className: "m-toast", role: "status" }, toastMsg) : null
        )
      )
    );
  }

  // Expose screen switcher for automated screenshot checks
  const root = ReactDOM.createRoot(document.getElementById("root"));
  root.render(h(RoomifyMobileApp));
})();
