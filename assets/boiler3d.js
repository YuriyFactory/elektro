/* ГВС: 3D-сцена узла (three.js, локально в assets/vendor). Логика и состояние — в boiler.js (window.BL). */
import * as THREE from "./vendor/three.module.min.js";
import { OrbitControls } from "./vendor/OrbitControls.js";

(function () {
  var BL = window.BL, S = BL && BL.S;
  var host = document.getElementById("hyd3d"), msg = document.getElementById("hyd3d-msg");
  function fail(why) { console.warn("3D off:", why); if (msg) msg.textContent = "3D недоступно в этом браузере. Показана схема 2D."; if (BL) BL.ready3d(false); }
  if (!BL || !host) return;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { return fail(e); }
  if (!renderer.getContext()) return fail("no ctx");
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  var canvas = renderer.domElement;
  host.appendChild(canvas);
  canvas.setAttribute("aria-label", "3D-модель узла ГВС: бойлер, краны, насос, гребёнки");
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(36, 1.6, 0.1, 200);
  var controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 4; controls.maxDistance = 46; controls.maxPolarAngle = Math.PI * 0.56;
  var HOME = { pos: [1.2, 7.8, 28.2], target: [0.6, 5.0, 1.5] };
  function home() { camera.position.set.apply(camera.position, HOME.pos); controls.target.set.apply(controls.target, HOME.target); controls.update(); }
  home();

  scene.add(new THREE.HemisphereLight(0xffffff, 0xcdbf9d, 0.95));
  var sun = new THREE.DirectionalLight(0xffffff, 1.0); sun.position.set(5, 9, 10); scene.add(sun);
  var rim = new THREE.PointLight(0xffe2b0, 0.5, 40); rim.position.set(-6, 3, 6); scene.add(rim);

  var V3 = THREE.Vector3;
  function P(x, y, z) { return new V3((x - 384) / 100, (512 - y) / 100, z || 0); }
  var byId = {}, pickables = [];
  function reg(id, obj, pick) { (byId[id] = byId[id] || []).push(obj); obj.userData.id = id; if (pick) pickables.push(pick === true ? obj : pick); }
  function regMesh(id, mesh) { mesh.userData.id = id; (byId[id] = byId[id] || []).push(mesh); pickables.push(mesh); }

  /* ---------- материалы ---------- */
  var glassMat = new THREE.MeshPhongMaterial({ color: 0xdfeeff, transparent: true, opacity: 0.2, shininess: 120, specular: 0xffffff, depthWrite: false });
  var steelMat = new THREE.MeshPhongMaterial({ color: 0xc9d1da, transparent: true, opacity: 0.34, shininess: 140, specular: 0xffffff, depthWrite: false });
  var brassMat = new THREE.MeshPhongMaterial({ color: 0xc89a3c, shininess: 60, specular: 0xffe7a8 });
  var brassGlass = new THREE.MeshPhongMaterial({ color: 0xd8a94a, transparent: true, opacity: 0.45, shininess: 90, specular: 0xffffff, depthWrite: false });
  var sleeveMat = new THREE.MeshPhongMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.55, shininess: 40, depthWrite: false });
  var yellowMat = new THREE.MeshPhongMaterial({ color: 0xf2b705, shininess: 40 });
  var greyMat = new THREE.MeshPhongMaterial({ color: 0x5c6168, shininess: 30 });
  var whiteMat = new THREE.MeshPhongMaterial({ color: 0xf4f3ee, shininess: 50 });
  var darkMat = new THREE.MeshPhongMaterial({ color: 0x222428, shininess: 30 });

  /* ---------- подписи ---------- */
  function makeCanvasTexture(draw, w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function pill(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function label(lines, sw, sh, o) {
    o = o || {};
    var tex = makeCanvasTexture(function (ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      pill(ctx, 6, 6, w - 12, h - 12, 26); ctx.fillStyle = o.bg || "rgba(255,255,255,.93)"; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = o.border || "#222"; ctx.stroke();
      var tot = lines.reduce(function (a, l) { return a + l.s * 1.15; }, 0), y = (h - tot) / 2;
      lines.forEach(function (l) { ctx.font = (l.b ? "700 " : "500 ") + l.s + "px 'Arial Narrow',Arial,sans-serif"; ctx.fillStyle = l.c || "#111"; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillText(l.t, w / 2, y); y += l.s * 1.15; });
    }, 512, Math.round(512 * sh / sw));
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.scale.set(sw, sh, 1); sp.renderOrder = 20; sp.userData.tex = tex;
    return sp;
  }
  function planeLabel(text, w, d, color) {
    var tex = makeCanvasTexture(function (ctx, cw, ch) {
      ctx.fillStyle = color || "#efe7cf"; ctx.fillRect(0, 0, cw, ch); ctx.strokeStyle = "#8a7d57"; ctx.lineWidth = 8; ctx.strokeRect(4, 4, cw - 8, ch - 8);
      ctx.fillStyle = "#3d3718"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      var words = text.split(" "), lines = words.length > 2 ? [words.slice(0, 2).join(" "), words.slice(2).join(" ")] : words.length === 2 ? words : [text];
      var fs = Math.min(86, 470 / Math.max.apply(null, lines.map(function (l) { return l.length; })) * 1.75);
      ctx.font = "700 " + fs + "px 'Arial Narrow',Arial,sans-serif";
      lines.forEach(function (l, k) { ctx.fillText(l, cw / 2, ch - 70 - (lines.length - 1 - k) * fs * 1.1); });
    }, 512, Math.round(512 * d / w));
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex }));
    m.rotation.x = -Math.PI / 2; return m;
  }

  /* ---------- трубы ---------- */
  var pipes = [], particleTotal = 0;
  function pathFrom(pts, rr) {
    var cp = new THREE.CurvePath(), cur = pts[0].clone();
    for (var i = 1; i < pts.length - 1; i++) {
      var a = pts[i - 1], b = pts[i], c = pts[i + 1], d1 = a.distanceTo(b), d2 = b.distanceTo(c), r = Math.min(rr, d1 / 2.1, d2 / 2.1);
      var p1 = b.clone().lerp(a, r / d1), p2 = b.clone().lerp(c, r / d2);
      if (cur.distanceTo(p1) > 1e-4) cp.add(new THREE.LineCurve3(cur.clone(), p1));
      cp.add(new THREE.QuadraticBezierCurve3(p1, b.clone(), p2)); cur = p2;
    }
    var last = pts[pts.length - 1]; if (cur.distanceTo(last) > 1e-4) cp.add(new THREE.LineCurve3(cur.clone(), last.clone()));
    return cp;
  }
  function pipe(o) {
    var r = o.r || 0.085, cp = pathFrom(o.pts, o.bend || 0.28), len = cp.getLength(), seg = Math.max(8, Math.ceil(len / 0.1));
    var grp = new THREE.Group(), liquidMat = new THREE.MeshPhongMaterial({ color: 0x2d7bff, shininess: 70, specular: 0x666666, emissive: 0x000000 });
    var liquid = new THREE.Mesh(new THREE.TubeGeometry(cp, seg, r * 0.74, 8, false), liquidMat);
    var glass = new THREE.Mesh(new THREE.TubeGeometry(cp, seg, r, 10, false), o.glass || glassMat); glass.renderOrder = 5;
    grp.add(liquid); grp.add(glass);
    if (o.sleeve) { var sl = new THREE.Mesh(new THREE.TubeGeometry(cp, seg, o.sleeve, 8, false), o.sleeveMat || sleeveMat); sl.renderOrder = 6; grp.add(sl); glass.userData.sleeve = sl; }
    scene.add(grp);
    if (o.id) regMesh(o.id, glass);
    var n = Math.max(2, Math.round(len / 0.04)), pts = cp.getSpacedPoints(n), cnt = Math.max(2, Math.floor(len / 0.5));
    var pp = { liquidMat: liquidMat, temp: o.temp, flow: o.flow || null, pts: pts, len: len, cnt: cnt, off: 0, base: particleTotal, grp: grp, id: o.id };
    particleTotal += cnt; pipes.push(pp); return pp;
  }
  function T(k) { return function () { return k === "cold" ? 12 : k === "city" ? S.seg.cityIn : k === "hot" ? S.seg.hot : k === "loops" ? S.seg.loops : k === "ret" ? S.seg.ret : S.T; }; }
  var F = { v: null };
  var fl = {
    coldDraw: function () { return F.v.coldDraw; }, coldBoil: function () { return F.v.coldBoil; }, cF: function () { return F.v.cF; }, bOut: function () { return F.v.bOut; },
    bF: function () { return F.v.bF; }, tot: function () { return Math.min(1, F.v.cF + F.v.bOut); }, lp: function () { return Math.min(1, F.v.cF + F.v.bF); },
    fixHot: function () { return F.v.fixHot; }, fixCold: function () { return F.v.fixCold; }
  };
  /* ---------- окружение для металла (дешёвая процедурная карта отражений) ---------- */
  (function () {
    try {
      var es = new THREE.Scene(), cols = [], g = new THREE.SphereGeometry(10, 24, 16), pc = g.attributes.position;
      for (var i = 0; i < pc.count; i++) { var yy = pc.getY(i) / 10, c = new THREE.Color(); if (yy > 0) c.setRGB(0.55 + 0.45 * yy, 0.53 + 0.45 * yy, 0.5 + 0.45 * yy); else c.setRGB(0.28 + 0.2 * (1 + yy), 0.23 + 0.17 * (1 + yy), 0.16 + 0.1 * (1 + yy)); cols.push(c.r, c.g, c.b); }
      g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      es.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      [[0, 7, 8, 7, 3], [-8, 3, 4, 3, 6], [8, 2, -2, 3, 8]].forEach(function (b) { var m = new THREE.Mesh(new THREE.PlaneGeometry(b[3], b[4]), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); m.position.set(b[0], b[1], b[2]); m.lookAt(0, 0, 0); es.add(m); });
      var pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose();
    } catch (e) { console.warn("env off", e); }
  })();
  var brassStd = { color: 0xe6b640, metalness: 0.9, roughness: 0.24, envMapIntensity: 1.35 };
  function brassM() { return new THREE.MeshStandardMaterial(brassStd); }
  var brassS = brassM();
  var steelS = new THREE.MeshStandardMaterial({ color: 0xcfd4da, metalness: 1, roughness: 0.26, envMapIntensity: 1.1 });
  var clampMat = new THREE.MeshStandardMaterial({ color: 0x8eaa9c, metalness: 0.5, roughness: 0.5 });
  var blackSleeve = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.82, metalness: 0, transparent: true, opacity: 0.84 });
  var blackSolid = new THREE.MeshStandardMaterial({ color: 0x131313, roughness: 0.85 });
  function W(x, y, z) { return new V3(x, y, z); }
  function PL(a) { return a.map(function (q) { return W(q[0], q[1], q[2]); }); }
  var YTOP = 12.4, ZR = 0.35;

  /* ---------- помещение: угол с полом и стенами ---------- */
  function noiseTex(base, spots, w, h, seams) {
    return makeCanvasTexture(function (ctx, cw, ch) {
      ctx.fillStyle = base; ctx.fillRect(0, 0, cw, ch);
      var s = 7; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
      for (var i = 0; i < spots; i++) { var r = 8 + rnd() * 50, x = rnd() * cw, y = rnd() * ch; ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(60,50,35,.045)"; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
      if (seams) { ctx.strokeStyle = "rgba(120,105,80,.35)"; ctx.lineWidth = 3; ctx.strokeRect(0, 0, cw, ch); }
    }, w, h);
  }
  var plasterG = new THREE.MeshLambertMaterial({ map: noiseTex("#cbc7be", 140, 512, 512, false) });
  var plasterC = new THREE.MeshLambertMaterial({ map: noiseTex("#e6dfcf", 60, 512, 512, true) });
  plasterC.map.wrapS = plasterC.map.wrapT = THREE.RepeatWrapping; plasterC.map.repeat.set(4, 6);
  plasterG.map.wrapS = plasterG.map.wrapT = THREE.RepeatWrapping; plasterG.map.repeat.set(2, 3);
  var RX = 6.5, LX = -6.5, WH = 12.6, FZ = 7.8;
  var bwL = new THREE.Mesh(new THREE.PlaneGeometry(5.6, WH), plasterG); bwL.position.set(-3.7, WH / 2, 0); scene.add(bwL);
  var bwR = new THREE.Mesh(new THREE.PlaneGeometry(7.4, WH), plasterC); bwR.position.set(2.8, WH / 2, 0); scene.add(bwR);
  var wl = new THREE.Mesh(new THREE.PlaneGeometry(FZ, WH), plasterG); wl.rotation.y = Math.PI / 2; wl.position.set(LX, WH / 2, FZ / 2); scene.add(wl);
  var wr = new THREE.Mesh(new THREE.PlaneGeometry(FZ, WH), plasterC); wr.rotation.y = -Math.PI / 2; wr.position.set(RX, WH / 2, FZ / 2); scene.add(wr);
  var ugTex = makeCanvasTexture(function (ctx, w, h) {
    ctx.fillStyle = "#161719"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#2a2c2f";
    for (var y = 10; y < h; y += 22) for (var x = 10 + ((y / 22) % 2) * 11; x < w; x += 22) { ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); }
    ctx.save(); ctx.translate(w / 2, h / 2); ctx.fillStyle = "rgba(190,192,196,.5)"; ctx.font = "700 40px Arial"; ctx.textAlign = "center";
    ctx.fillText("ACOUSTIC GROUP · ШУМАНЕТ-100", 0, -8); ctx.font = "500 22px Arial"; ctx.fillText("для звукоизоляции полов и стен", 0, 26); ctx.restore();
  }, 512, 512);
  ugTex.wrapS = ugTex.wrapT = THREE.RepeatWrapping; ugTex.repeat.set(5, 3.4);
  var ugMat = new THREE.MeshStandardMaterial({ map: ugTex, roughness: 0.85, metalness: 0.05 });
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(RX - LX, FZ), ugMat); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, FZ / 2); scene.add(floor);
  [[RX - LX, 0.8, 0, 0.4, 0.02, 0], [FZ, 0.8, LX + 0.02, 0.4, FZ / 2, Math.PI / 2], [FZ, 0.8, RX - 0.02, 0.4, FZ / 2, -Math.PI / 2]].forEach(function (u, i) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(u[0], u[1]), ugMat); m.position.set(i === 0 ? 0 : u[2], u[3], i === 0 ? u[4] : u[4]); m.rotation.y = u[5]; scene.add(m);
  });
  /* лента-скотч на пучках труб */
  var tapeMat = new THREE.MeshStandardMaterial({ map: makeCanvasTexture(function (ctx, w, h) { ctx.fillStyle = "#6a3b25"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "#e9dccb"; ctx.font = "700 40px Arial"; ctx.textAlign = "center"; ctx.fillText("TÖNLOS · TÖNLOS", w / 2, h / 2 + 14); }, 256, 64), roughness: 0.6 });
  function tape(cx, cz, sx, sz, rot) { var m = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.05, sz), tapeMat); m.position.set(cx, 0.32, cz); m.rotation.y = rot || 0; scene.add(m); }

  /* ---------- бойлер Royal Thermo Aquatec Inox (висит на стене сверху) ---------- */
  var BX = -0.6, BR = 1.45, BH = 3.6, BYc = 8.95, BZ = 1.5, BYb = BYc - BH / 2;
  function tankProfile(r, h, cr) {
    var pts = [], i, a;
    pts.push(new THREE.Vector2(0.001, -h / 2));
    for (i = 0; i <= 8; i++) { a = -Math.PI / 2 + (Math.PI / 2) * i / 8; pts.push(new THREE.Vector2(r - cr + Math.cos(a) * cr, -h / 2 + cr + Math.sin(a) * cr)); }
    for (i = 0; i <= 8; i++) { a = (Math.PI / 2) * i / 8; pts.push(new THREE.Vector2(r - cr + Math.cos(a) * cr, h / 2 - cr + Math.sin(a) * cr)); }
    pts.push(new THREE.Vector2(0.001, h / 2));
    return pts;
  }
  var boilerG = new THREE.Group(); boilerG.position.set(BX, BYc, BZ); scene.add(boilerG);
  var shell = new THREE.Mesh(new THREE.LatheGeometry(tankProfile(BR, BH, 0.28), 48), new THREE.MeshPhongMaterial({ color: 0x111214, transparent: true, opacity: 0.34, shininess: 90, specular: 0x888888, depthWrite: false }));
  shell.renderOrder = 8; boilerG.add(shell); regMesh("boiler", shell);
  var liqGeo = new THREE.LatheGeometry(tankProfile(BR - 0.1, BH - 0.2, 0.24), 40);
  var lcol = new Float32Array(liqGeo.attributes.position.count * 3); liqGeo.setAttribute("color", new THREE.BufferAttribute(lcol, 3));
  var liquid = new THREE.Mesh(liqGeo, new THREE.MeshBasicMaterial({ vertexColors: true })); boilerG.add(liquid);
  var liqY = []; for (var vi = 0; vi < liqGeo.attributes.position.count; vi++) liqY.push((liqGeo.attributes.position.getY(vi) + (BH - 0.2) / 2) / (BH - 0.2));
  var helix = []; for (var hi = 0; hi <= 90; hi++) { var ha = hi / 90 * Math.PI * 6; helix.push(new V3(Math.cos(ha) * 0.75, -BH / 2 + 0.5 + hi / 90 * 0.5, Math.sin(ha) * 0.75)); }
  var coilMat = new THREE.MeshPhongMaterial({ color: 0x9a9a9a, emissive: 0x000000, shininess: 80 });
  boilerG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 160, 0.05, 6, false), coilMat));
  var ntc = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), darkMat); ntc.position.set(0, -0.6, BR - 0.35); boilerG.add(ntc); regMesh("ntc", ntc);
  var bl1 = label([{ t: "ROYAL THERMO", s: 54, b: true, c: "#e8e8e8" }, { t: "AQUATEC INOX", s: 40, c: "#cfcfcf" }], 1.7, 0.62, { bg: "rgba(10,10,12,.0)", border: "rgba(0,0,0,0)" });
  bl1.position.set(0.15, 0.2, BR + 0.05); bl1.material.depthTest = true; boilerG.add(bl1);
  var bTemp = label([{ t: "Бойлер №8", s: 56, b: true }, { t: "20 °C", s: 84, b: true, c: "#b3261b" }], 1.9, 1.0); bTemp.position.set(BX, BYc + BH / 2 + 0.8, BZ + 0.4); scene.add(bTemp); bTemp.userData.last = "";
  var PORT = { hot: -1.5, ret: -0.5, cold: 0.5 }, PZ = 1.15;
  Object.keys(PORT).forEach(function (k) { var f = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 14), brassS); f.position.set(PORT[k], BYb - 0.1, PZ); scene.add(f); });

  /* ---------- стояки: ОБРАТКА (слева), ГВС (в центре), ХВС (справа) ---------- */
  var R3 = 3.5, R2 = 4.4, R1 = 5.3;
  var YC = 2.1, YH = 3.5, YR = 5.0;           // оси гребёнок: ХВС, ГВС, обратка
  var MX0 = 0.15, MX1 = 2.9;                    // концы гребёнок по x
  var ZM = { cold: 1.35, hot: 0.8, ret: 0.25 };  // глубина осей гребёнок
  /* холодная: ХВС — правый стояк → гребёнка ХВС; ветка через кран №4 к бойлеру */
  pipe({ id: "cold", pts: PL([[R1, YTOP, ZR], [R1, 4.6, ZR]]), temp: T("cold"), flow: fl.coldDraw });
  pipe({ id: "cold", pts: PL([[R1, 4.6, ZR], [R1, YC, ZR], [R1, YC, ZM.cold], [MX1, YC, ZM.cold]]), temp: T("cold"), flow: fl.coldDraw, bend: 0.24 });
  pipe({ id: "cold", pts: PL([[R1, 4.6, ZR], [R1, 4.6, PZ], [PORT.cold, 4.6, PZ], [PORT.cold, BYb - 0.1, PZ]]), temp: T("cold"), flow: fl.coldBoil, bend: 0.24 });
  /* горячая: ГВС — средний стояк → гребёнка ГВС; из бойлера через кран №5 с левого конца */
  pipe({ id: "city", pts: PL([[R2, YTOP, ZR], [R2, 6.3, ZR]]), temp: T("city"), flow: fl.cF });
  pipe({ id: "city", pts: PL([[R2, 6.3, ZR], [R2, YH, ZR], [R2, YH, ZM.hot], [MX1, YH, ZM.hot]]), temp: T("hot"), flow: fl.cF, bend: 0.24 });
  pipe({ id: "boiler", pts: PL([[PORT.hot, BYb - 0.1, PZ], [PORT.hot, 4.4, PZ]]), temp: T("top"), flow: fl.bOut });
  pipe({ id: "boiler", pts: PL([[PORT.hot, 4.4, PZ], [PORT.hot, YH, PZ], [PORT.hot, YH, ZM.hot], [MX0, YH, ZM.hot]]), temp: T("hot"), flow: fl.bOut, bend: 0.24 });
  /* обратка ГВС: гребёнка обратки → ОБРАТКА (город, кран №3) и → насос №7, кран №6 → бойлер */
  pipe({ id: "city", pts: PL([[MX1, YR, ZM.ret], [R3, YR, ZM.ret], [R3, YTOP, ZM.ret]]), temp: T("ret"), flow: fl.cF, bend: 0.24 });
  pipe({ id: "boiler", pts: PL([[MX0, YR, ZM.ret], [PORT.ret, YR, ZM.ret], [PORT.ret, 6.95, ZM.ret], [PORT.ret, 6.95, PZ], [PORT.ret, BYb - 0.1, PZ]]), temp: T("ret"), flow: fl.bF, bend: 0.2 });

  /* ---------- гребёнки ---------- */
  var manifolds = {};
  function manifold(id, y, z, capKind, dx, tempFn) {
    var g = new THREE.Group(); g.position.set(0, y, z); scene.add(g);
    var mat = brassM(), len = MX1 - MX0 + 0.1;
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, len, 20), mat); body.rotation.z = Math.PI / 2; body.position.x = (MX0 + MX1) / 2; g.add(body); regMesh(id, body);
    [MX0 - 0.1, MX1 + 0.1].forEach(function (x, i) {
      var hx = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.2, 6), mat); hx.rotation.z = Math.PI / 2; hx.position.x = x; g.add(hx); regMesh(id, hx);
      var pl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 12), mat); pl.rotation.z = Math.PI / 2; pl.position.x = x + (i ? 0.16 : -0.16); g.add(pl);
    });
    [0.75, 2.3].forEach(function (x) {                       // хомуты + стойки к стене
      var cl = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.04, 8, 20), clampMat); cl.rotation.y = Math.PI / 2; cl.position.x = x; g.add(cl);
      var st = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, z), clampMat); st.position.set(x, 0.15, -z / 2); g.add(st);
    });
    var cols = [];
    for (var k = 0; k < 4; k++) {
      var x = 0.55 + 0.62 * k + dx; cols.push(x);
      var stub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 12), mat); stub.position.set(x, -0.3, 0); g.add(stub); regMesh(id, stub);
      var vb = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.3, 14), mat); vb.position.set(x, -0.52, 0); g.add(vb); regMesh(id, vb);
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 8), steelS); stem.rotation.x = Math.PI / 2; stem.position.set(x, -0.44, 0.17); g.add(stem);
      var cap;
      if (capKind === "white") { cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.22, 16), new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 0.4 })); }
      else { cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 20), new THREE.MeshStandardMaterial({ color: 0xd1262b, roughness: 0.45 })); }
      cap.rotation.x = Math.PI / 2; cap.position.set(x, -0.44, capKind === "white" ? 0.36 : 0.32); g.add(cap); regMesh(id, cap);
      if (capKind !== "white") { var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), steelS); hub.rotation.x = Math.PI / 2; hub.position.set(x, -0.44, 0.37); g.add(hub); }
      [-0.74, -1.02].forEach(function (yy) { var hn = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 6), mat); hn.position.set(x, yy, 0); g.add(hn); });
    }
    manifolds[id] = { mat: mat, temp: tempFn, y: y, z: z, cols: cols };
    return manifolds[id];
  }
  var hotOut = function () { return Math.max(fl.lp(), fl.fixHot()); };
  var mR = manifold("manR", YR, ZM.ret, "white", 0.0, T("ret"));
  var mH = manifold("manH", YH, ZM.hot, "red", 0.14, T("hot"));
  var mC = manifold("manC", YC, ZM.cold, "red", 0.28, T("cold"));
  /* чёрные изолированные трубы (Энергофлекс) вниз и по полу «пучками» */
  var lanes = [], lane = 0;
  [mR, mH, mC].forEach(function (m, mi) { m.cols.forEach(function (x) { lanes.push({ x: x, m: m, mi: mi }); }); });
  lanes.sort(function (a, b) { return a.x - b.x; });
  lanes.forEach(function (ln, l) {
    var m = ln.m, id = mi2id(ln.mi), y0 = m.y - 0.74, zl = 2.0 + 0.3 * l, xt = -1.5 - 0.27 * (11 - l), fl2 = ln.mi === 0 ? fl.lp : ln.mi === 1 ? hotOut : fl.fixCold, tp = ln.mi === 0 ? T("ret") : ln.mi === 1 ? T("hot") : T("cold");
    var rest = [[ln.x, y0 - 0.28, m.z], [ln.x, 0.15, m.z], [ln.x, 0.15, zl], [xt, 0.15, zl], [xt, 0.15, FZ]];
    var path = ln.mi === 0 ? rest.slice().reverse() : rest;   // обратка: поток идёт к гребёнке
    pipe({ id: id, pts: PL(path), r: 0.075, sleeve: 0.15, sleeveMat: blackSleeve, bend: 0.17, temp: tp, flow: fl2 });
    // прозрачный участок под гребёнкой: видно жидкость
    pipe({ id: id, pts: PL(ln.mi === 0 ? [[ln.x, y0 - 0.28, m.z], [ln.x, y0, m.z]] : [[ln.x, y0, m.z], [ln.x, y0 - 0.28, m.z]]), r: 0.085, temp: tp, flow: fl2 });
  });
  function mi2id(i) { return i === 0 ? "manR" : i === 1 ? "manH" : "manC"; }
  tape(-1.0, 3.7, 0.34, 4.0); tape(-0.2, 3.7, 0.3, 3.8); tape(-3.1, 6.2, 3.7, 0.34); tape(-3.9, 2.3, 0.3, 1.0);
  var lC = label([{ t: "Гребёнка ХВС", s: 46, b: true }, { t: "красные маховички", s: 32 }], 1.8, 0.5, { border: "#2d7bff" }); lC.position.set(-3.4, YC, 2.2); scene.add(lC);
  var lH = label([{ t: "Гребёнка ГВС", s: 46, b: true }, { t: "красные маховички", s: 32 }], 1.8, 0.5, { border: "#d33" }); lH.position.set(-3.4, YH, 2.2); scene.add(lH);
  var lR = label([{ t: "Гребёнка обратки ГВС", s: 40, b: true }, { t: "балансировочные вентили", s: 30 }], 2.1, 0.5, { border: "#8a4fe6" }); lR.position.set(-3.4, YR + 0.1, 2.2); scene.add(lR);
  [[lC, YC], [lH, YH], [lR, YR]].forEach(function (a) { scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([W(a[0].position.x + 1.0, a[1], 2.2), W(MX0 - 0.35, a[1], 1.0)]), new THREE.LineBasicMaterial({ color: 0x555555 }))); });

  /* ---------- нержавеющие гребёнки на правой стене (по фото; в схему ГВС не входят) ---------- */
  var rwG = new THREE.Group(); scene.add(rwG);
  function wallManifold(y, x, zoff, white, idn) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 3.3, 18), steelS); m.rotation.x = Math.PI / 2; m.position.set(x, y, 0.9 + 1.65); scene.add(m); regMesh("manS", m);
    [0.85, 4.25].forEach(function (zz) { var hx = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 6), steelS); hx.rotation.x = Math.PI / 2; hx.position.set(x, y, zz); scene.add(hx); regMesh("manS", hx); });
    [1.4, 3.3].forEach(function (zz) { var cl = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 18), clampMat); cl.position.set(x, y, zz); scene.add(cl); });
    var res = [];
    for (var k = 0; k < 5; k++) {
      var z = 1.2 + 0.55 * k + zoff;
      var st = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 10), steelS); st.position.set(x, y - 0.25, z); scene.add(st); regMesh("manS", st);
      if (white) { var cp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 14), new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 0.4 })); cp.position.set(x, y + 0.28, z); scene.add(cp); regMesh("manS", cp); }
      res.push({ x: x, y: y - 0.4, z: z });
    }
    return res;
  }
  var ws = wallManifold(4.8, 6.2, 0, false), wr2 = wallManifold(3.6, 5.65, 0.27, true);
  var wl2 = []; ws.concat(wr2).sort(function (a, b) { return a.z - b.z; }).forEach(function (o, j) {
    var xl = 3.9 + 0.2 * j;
    var cp = pathFrom(PL([[o.x, o.y, o.z], [o.x, 0.15, o.z], [xl, 0.15, o.z], [xl, 0.15, FZ]]), 0.17);
    var tb = new THREE.Mesh(new THREE.TubeGeometry(cp, Math.max(12, Math.ceil(cp.getLength() / 0.1)), 0.115, 10, false), blackSolid); scene.add(tb); regMesh("manS", tb);
  });
  tape(5.0, 5.0, 2.2, 0.34); tape(4.9, 6.4, 2.2, 0.34); tape(5.2, 2.6, 0.3, 3.0);
  /* два привода на правой стене */
  function actuatorBody(pos) {
    var g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.36), yellowMat); g.add(box);
    var knob = new THREE.Group(); var kc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 20), greyMat); kc.rotation.x = Math.PI / 2; knob.add(kc);
    var ptr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.04), darkMat); ptr.position.set(0, 0.07, 0.05); knob.add(ptr); knob.position.set(0, -0.04, 0.22); g.add(knob);
    var led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0x888888 })); led.position.set(-0.19, 0.16, 0.19); g.add(led);
    var tag = label([{ t: "NEPTUN", s: 70, b: true, c: "#a07300" }], 0.34, 0.09, { bg: "rgba(0,0,0,0)", border: "rgba(0,0,0,0)" }); tag.position.set(0.02, 0.17, 0.19); tag.material.depthTest = true; g.add(tag);
    g.scale.setScalar(1.18); g.position.copy(pos); scene.add(g); return { g: g, box: box, knob: knob, led: led, kc: kc };
  }
  var fp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.3, 12), brassS); fp.position.set(6.2, 2.1, 0.35); scene.add(fp);
  [[3.0, "xa1", -0.5], [1.5, "xa2", 0]].forEach(function (a) {
    var ac = actuatorBody(W(6.2, a[0] + 0.36, 0.63)); [ac.box, ac.kc].forEach(function (m) { regMesh(a[1], m); }); ac.knob.rotation.z = a[2];
    var bl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), brassS); bl.position.set(6.2, a[0], 0.35); scene.add(bl);
  });
  var lW = label([{ t: "правая стена: другие контуры", s: 34, b: true }, { t: "назначение уточняется", s: 28 }], 2.0, 0.5, { border: "#999" }); lW.position.set(5.6, 5.85, 2.4); scene.add(lW);
  var lWr = label([{ t: "приводы Neptun", s: 40, b: true }, { t: "назначение уточняется", s: 30 }], 1.6, 0.5, { border: "#999" }); lWr.position.set(4.8, 2.2, 2.4); scene.add(lWr);
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([W(5.6, 2.3, 2.4), W(6.1, 1.9, 0.7)]), new THREE.LineBasicMaterial({ color: 0x555555 })));

  /* ---------- расширительный бак, фильтры, манометры ---------- */
  var exp = new THREE.Mesh(new THREE.LatheGeometry(tankProfile(0.46, 1.1, 0.3), 24), whiteMat); exp.position.set(2.0, 7.2, 0.9); scene.add(exp); regMesh("exp", exp);
  pipe({ id: "exp", pts: PL([[2.0, 6.65, 0.9], [2.0, 6.1, 0.9], [2.0, 6.1, PZ], [PORT.cold, 6.1, PZ]]), temp: T("cold"), flow: null, bend: 0.2 });
  var expL = label([{ t: "расш. бак", s: 60, b: true }], 0.9, 0.3); expL.position.set(2.0, 8.05, 1.6); scene.add(expL);
  function gauge(x, y, z, r) {
    var g = new THREE.Group(), face = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 20), whiteMat); face.rotation.x = Math.PI / 2; g.add(face);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 20), new THREE.MeshPhongMaterial({ color: 0x888888 })); g.add(rim);
    var nd = new THREE.Mesh(new THREE.BoxGeometry(0.02, r * 0.8, 0.02), new THREE.MeshBasicMaterial({ color: 0xcc0000 })); nd.position.set(0, r * 0.25, 0.04); nd.rotation.z = -0.8; g.add(nd);
    g.position.set(x, y, z); scene.add(g); return g;
  }
  [R2, R1].forEach(function (x) {
    var f = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 16), new THREE.MeshStandardMaterial({ color: 0xaeb2b8, metalness: 0.9, roughness: 0.3 })); f.position.set(x, 6.0, ZR); scene.add(f); regMesh("flt", f);
    var gg = gauge(x, 6.5, ZR + 0.22, 0.15); gg.traverse(function (o) { if (o.isMesh) { o.userData.id = "flt"; pickables.push(o); } });
  });
  var gt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 18), new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.6, roughness: 0.45 })); gt.position.set(3.55, 3.0, 1.0); scene.add(gt); regMesh("flt", gt);
  var gtp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 8), brassS); gtp.position.set(3.55, 3.95, PZ - 0.1); scene.add(gtp);

  /* ---------- краны №1–6: привод Neptun, поворотная ручка за ~6 с ---------- */
  var VAL = [
    { n: 1, x: R1, y: 7.0, z: ZR, cap: "ХВС", lx: 6.0, ly: 9.5 },
    { n: 2, x: R2, y: 7.0, z: ZR, cap: "ГВС", lx: 4.45, ly: 9.5 },
    { n: 3, x: R3, y: 7.0, z: ZM.ret, cap: "ОБРАТКА", lx: 2.9, ly: 9.5 },
    { n: 4, x: 3.3, y: 4.6, z: PZ, cap: "ХВС → бойлер", lx: 4.3, ly: 4.15 },
    { n: 5, x: PORT.hot, y: 4.4, z: PZ, cap: "ГВС ← бойлер", lx: -3.4, ly: 4.1 },
    { n: 6, x: PORT.ret, y: 5.3, z: ZR, cap: "возврат → бойлер", lx: -2.5, ly: 6.0 }
  ];
  VAL.forEach(function (v) {
    var pos = W(v.x, v.y + 0.36, v.z + 0.28); v.ac = actuatorBody(pos);
    [v.ac.box, v.ac.kc].forEach(function (m) { regMesh("v" + v.n, m); });
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), brassS); body.position.set(v.x, v.y, v.z); scene.add(body);
    var hnd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.07), new THREE.MeshPhongMaterial({ color: v.n === 3 ? 0xd7252b : v.n === 1 ? 0xe6d36a : 0x1a1a1a })); hnd.position.set(v.x, v.y + 0.84, v.z); scene.add(hnd);
    var lab = label([{ t: "№" + v.n, s: 118, b: true }, { t: v.cap, s: 50, b: true, c: "#444" }], 1.25, 0.76);
    lab.position.set(v.lx, v.ly, 2.3); scene.add(lab); v.lab = lab;
    var ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([lab.position.clone().add(new V3(0, v.ly > v.y ? -0.38 : (v.lx > v.x ? 0 : 0), 0)), v.ac.g.position.clone().add(new V3(0, 0.0, 0.25))]), new THREE.LineBasicMaterial({ color: 0x555555 })); scene.add(ln);
  });

  /* ---------- насос №7 (зелёная головка), на линии возврата в бойлер ---------- */
  var pumpG = new THREE.Group(); pumpG.position.set(PORT.ret, 6.5, ZM.ret); scene.add(pumpG);
  var pvol = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 24), brassS); pvol.rotation.x = Math.PI / 2; pumpG.add(pvol); regMesh("pump", pvol);
  var phead = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 24), new THREE.MeshPhongMaterial({ color: 0x0f8f7a, transparent: true, opacity: 0.38, shininess: 90, depthWrite: false })); phead.rotation.x = Math.PI / 2; phead.position.z = 0.4; phead.renderOrder = 9; pumpG.add(phead); regMesh("pump", phead);
  var imp = new THREE.Group(); imp.position.z = 0.4;
  for (var bi = 0; bi < 6; bi++) { var bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.3), new THREE.MeshPhongMaterial({ color: 0x1b1b1b, shininess: 60 })); bl.position.set(0.14, 0, 0); var bg = new THREE.Group(); bg.add(bl); bg.rotation.z = bi * Math.PI / 3; bl.rotation.z = 0.35; imp.add(bg); }
  var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 12), new THREE.MeshPhongMaterial({ color: 0xcccccc })); hub.rotation.x = Math.PI / 2; imp.add(hub);
  pumpG.add(imp);
  var pumpLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0x888888 })); pumpLed.position.set(0.22, 0.22, 0.68); pumpG.add(pumpLed);
  var pumpL = label([{ t: "Насос №7", s: 100, b: true }], 1.2, 0.5, { border: "#0f8f7a" }); pumpL.position.set(-3.4, 7.4, 2.3); scene.add(pumpL);
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([W(-2.8, 7.4, 2.3), W(PORT.ret - 0.2, 6.5, 0.9)]), new THREE.LineBasicMaterial({ color: 0x555555 })));

  /* ---------- розетка на бойлер (обычная, модель уточняется) ---------- */
  var sockG = new THREE.Group(); sockG.position.set(-4.0, 8.2, 0.05); scene.add(sockG);
  var sPlate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.1), whiteMat); sockG.add(sPlate); regMesh("socket", sPlate);
  var sFace = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 20), new THREE.MeshPhongMaterial({ color: 0xffffff })); sFace.rotation.x = Math.PI / 2; sFace.position.z = 0.06; sockG.add(sFace);
  var sLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9d9686 })); sLed.position.set(0.18, -0.2, 0.07); sockG.add(sLed);
  var sGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeCanvasTexture(function (c, w, h) { var g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, "rgba(255,214,120,.95)"); g.addColorStop(1, "rgba(255,214,120,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); }, 64, 64), transparent: true, depthTest: false, opacity: 0 }));
  sGlow.scale.set(0.45, 0.45, 1); sGlow.position.copy(sLed.position); sGlow.position.z = 0.12; sockG.add(sGlow);
  var sockL = label([{ t: "Розетка на бойлер", s: 54, b: true }, { t: "модель уточняется", s: 36 }], 1.7, 0.5); sockL.position.set(-4.0, 9.0, 0.6); scene.add(sockL);
  var cableCurve = new THREE.CatmullRomCurve3([W(-4.0, 7.95, 0.05), W(-3.8, 7.3, 0.2), W(BX - BR * 0.95, BYc - 0.6, 0.5), W(BX - BR * 0.98, BYc - 0.6, BZ)]);
  var cableMat = new THREE.MeshBasicMaterial({ color: 0x777777 });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 30, 0.025, 6, false), cableMat));
  var lBo = label([{ t: "к санузлам, кухне, постирочной", s: 29, b: true }], 2.4, 0.34); lBo.position.set(-3.2, 0.9, 7.2); scene.add(lBo);

  /* частицы потока */
  var pGeo = new THREE.SphereGeometry(0.034, 6, 4), pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
  var inst = new THREE.InstancedMesh(pGeo, pMat, Math.max(1, particleTotal)); inst.frustumCulled = false; inst.renderOrder = 7;
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  inst.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(inst);
  var _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _c = new THREE.Color();

  /* ---------- протечка: без датчиков — лужа под гребёнками и общая метка ---------- */
  var leakPud = new THREE.Mesh(new THREE.CircleGeometry(0.8, 28), new THREE.MeshBasicMaterial({ color: 0x2b6cf0, transparent: true, opacity: 0, depthWrite: false })); leakPud.rotation.x = -Math.PI / 2; leakPud.position.set(3.3, 0.03, 3.2); scene.add(leakPud);
  var leakLbl = label([{ t: "ПРОТЕЧКА!", s: 96, b: true, c: "#fff" }, { t: "", s: 10 }], 1.5, 0.5, { bg: "rgba(217,54,43,.95)", border: "#7a150b" }); leakLbl.visible = false; leakLbl.position.set(3.3, 1.5, 3.6); scene.add(leakLbl);
  var leakRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 32), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); leakRing.rotation.x = -Math.PI / 2; leakRing.visible = false; leakRing.position.set(3.3, 0.04, 3.2); scene.add(leakRing);

  /* ---------- выбор, подсветка, события ---------- */
  var selBox = new THREE.Box3Helper(new THREE.Box3(), 0xff7a00); selBox.visible = false; scene.add(selBox); selBox.material.depthTest = false; selBox.renderOrder = 30;
  function highlight(id) {
    if (!id || !byId[id]) { selBox.visible = false; return; }
    var b = new THREE.Box3(); byId[id].forEach(function (o) { b.expandByObject(o); }); if (b.isEmpty()) { selBox.visible = false; return; }
    b.expandByScalar(0.08); selBox.box.copy(b); selBox.visible = true;
  }
  BL.hooks.select.push(highlight);
  var ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), down = null;
  function pick(e) {
    var r = canvas.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera); var hits = ray.intersectObjects(pickables, false);
    return hits.length ? hits[0].object.userData.id : null;
  }
  canvas.addEventListener("pointerdown", function (e) { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("pointerup", function (e) {
    if (!down) return; var moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null; if (moved > 6) return;
    var id = pick(e); if (id) BL.select(id, true); else BL.clear();
  });
  var lastHover = 0;
  canvas.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || e.buttons) return;
    var now = performance.now(); if (now - lastHover < 60) return; lastHover = now;
    var id = pick(e); canvas.style.cursor = id ? "pointer" : "grab";
    if (id && !BL.pinned() && id !== BL.selectedId()) BL.select(id, false);
  });
  BL.hooks.reset.push(home);

  /* ---------- размер, видимость ---------- */
  var visible = true, shown = false;
  function resize() { var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; var a = w / h; if (a < 1) { camera.fov = 36 + (1 - a) * 22; } else camera.fov = 36; camera.updateProjectionMatrix(); }
  window.addEventListener("resize", resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
  if (window.IntersectionObserver) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(host);
  BL.hooks.view.push(function (v) { shown = v === "3d"; if (shown) { resize(); } });

  /* ---------- кадр ---------- */
  function setColor(mat, rgb, em) { mat.color.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace); if (mat.emissive) mat.emissive.setRGB(rgb[0] / 255 * em, rgb[1] / 255 * em, rgb[2] / 255 * em, THREE.SRGBColorSpace); }
  var ledCols = { open: 0x2fe05a, closed: 0xe03030, move: 0xffb000 };
  var frameNo = 0, tnow = 0;
  function update(dt) {
    var f = BL.flows(); F.v = f; var sp = S.speed || 1; tnow += dt;
    // трубы и частицы
    pipes.forEach(function (p) {
      var t = p.temp(), rgb = BL.tempRGB(t); setColor(p.liquidMat, rgb, 0.28);
      var s = p.flow ? p.flow() : 0, a = Math.abs(s), lc = rgb.map(function (c) { return Math.min(255, c + (255 - c) * 0.6); });
      p.off = (p.off + s * dt * sp * 1.5) % 1e6;
      var spacing = p.len / p.cnt, n = p.pts.length - 1;
      for (var j = 0; j < p.cnt; j++) {
        var d = ((j * spacing + p.off) % p.len + p.len) % p.len, k = Math.min(n, Math.max(0, Math.round(d / p.len * n))), q = p.pts[k], sc = a > 0.03 ? Math.min(1, a * 1.6) : 0;
        _s.set(sc, sc, sc); _m.compose(q, _q, _s); inst.setMatrixAt(p.base + j, _m);
        if (sc > 0) { _c.setRGB(lc[0] / 255, lc[1] / 255, lc[2] / 255, THREE.SRGBColorSpace); inst.setColorAt(p.base + j, _c); }
      }
    });
    inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    // краны
    VAL.forEach(function (v, i) {
      var p = S.v[i]; v.ac.knob.rotation.z = -(1 - p) * Math.PI / 2;
      v.ac.led.material.color.setHex(p > 0.97 ? ledCols.open : p < 0.03 ? ledCols.closed : ledCols.move);
    });
    // насос
    imp.rotation.z = -S.pumpAng; pumpLed.material.color.setHex(S.pumpW > 0.05 ? 0x2fe05a : 0x888888);
    phead.material.opacity = 0.38;
    // бойлер: жидкость и термоклин
    var ca = liqGeo.attributes.color, T0 = S.T, Tb = S.Tb;
    for (var i2 = 0; i2 < liqY.length; i2++) {
      var y = liqY[i2], m = Math.min(1, Math.max(0, (y - 0.2) / 0.6)); m = m * m * (3 - 2 * m);
      var rgb2 = BL.tempRGB(Tb + (T0 - Tb) * m); ca.setXYZ(i2, rgb2[0] / 255, rgb2[1] / 255, rgb2[2] / 255);
    }
    ca.needsUpdate = true;
    coilMat.emissive.setHex(S.heating ? 0xff2a00 : 0x000000); coilMat.color.setHex(S.heating ? 0xff6a3a : 0x9a9a9a);
    var tt = Math.round(S.T) + " °C";
    if (bTemp.userData.last !== tt) {
      bTemp.userData.last = tt; var tx = bTemp.userData.tex || bTemp.material.map, c2 = tx.image.getContext("2d"), w = tx.image.width, h = tx.image.height;
      c2.clearRect(0, 0, w, h); pill(c2, 6, 6, w - 12, h - 12, 26); c2.fillStyle = "rgba(255,255,255,.93)"; c2.fill(); c2.lineWidth = 5; c2.strokeStyle = "#222"; c2.stroke();
      c2.textAlign = "center"; c2.textBaseline = "top"; c2.fillStyle = "#111"; c2.font = "700 56px 'Arial Narrow',Arial"; c2.fillText("Бойлер №8", w / 2, 34);
      var rc = BL.tempRGB(S.T); c2.fillStyle = "rgb(" + rc.map(Math.round).join(",") + ")"; c2.font = "700 84px 'Arial Narrow',Arial"; c2.fillText(tt, w / 2, 110);
      tx.needsUpdate = true;
    }
    // розетка
    var on = S.heating || (BL.S.step >= 3 && S.mode === "summer" && !S.leak);
    sGlow.material.opacity = on ? 0.75 + 0.25 * Math.sin(tnow * 3) : 0; sLed.material.color.setHex(on ? 0xffe9a8 : 0x9d9686);
    cableMat.color.setHex(S.heating ? 0xff7a00 : on ? 0xd8a030 : 0x777777);
    // гребёнки: лёгкий оттенок жидкости на латуни
    Object.keys(manifolds).forEach(function (k) { var m = manifolds[k], rgb = BL.tempRGB(m.temp()); m.mat.emissive.setRGB(rgb[0] / 255 * 0.1, rgb[1] / 255 * 0.1, rgb[2] / 255 * 0.1, THREE.SRGBColorSpace); });
    // протечка: лужа под гребёнками (без датчиков)
    leakLbl.visible = leakRing.visible = !!S.leak;
    if (S.leak) { leakPud.material.opacity = Math.min(0.55, leakPud.material.opacity + dt * 0.25); leakPud.scale.setScalar(1 + Math.min(1.4, leakPud.material.opacity * 2.4)); leakLbl.material.opacity = 0.6 + 0.4 * Math.abs(Math.sin(tnow * 6)); leakRing.scale.setScalar(1 + 0.8 * ((tnow * 1.5) % 1)); leakRing.material.opacity = 0.9 - 0.8 * ((tnow * 1.5) % 1); }
    else leakPud.material.opacity = Math.max(0, leakPud.material.opacity - dt * 0.6);
    if (selBox.visible) selBox.material.color.setHSL(0.08, 1, 0.5 + 0.1 * Math.sin(tnow * 5));
  }
  BL.hooks.frame.push(function (dt) {
    if (!shown || !visible || document.hidden) return;
    update(Math.min(dt, 0.1)); controls.update(); renderer.render(scene, camera);
  });

  window.BL3D = { THREE: THREE, camera: camera, controls: controls, scene: scene, renderer: renderer, home: home, resize: resize, update: update, setView: function (pos, tgt) { camera.position.set.apply(camera.position, pos); controls.target.set.apply(controls.target, tgt); controls.update(); }, labels: VAL };
  if (msg) msg.remove();
  var hint = document.createElement("div"); hint.className = "bl-3d-hint"; hint.textContent = "тяните — вращать · колесо / щипок — масштаб"; host.appendChild(hint);
  BL.ready3d(true); resize();
})();
