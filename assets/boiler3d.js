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
  controls.minDistance = 4; controls.maxDistance = 36; controls.maxPolarAngle = Math.PI * 0.56;
  var HOME = { pos: [0.6, 2.0, 23], target: [0, 0.6, 0] };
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
    var liquid = new THREE.Mesh(new THREE.TubeGeometry(cp, seg, r * 0.74, 10, false), liquidMat);
    var glass = new THREE.Mesh(new THREE.TubeGeometry(cp, seg, r, 12, false), o.glass || glassMat); glass.renderOrder = 5;
    grp.add(liquid); grp.add(glass);
    if (o.sleeve) { var sl = new THREE.Mesh(new THREE.TubeGeometry(cp, seg, o.sleeve, 10, false), sleeveMat); sl.renderOrder = 6; grp.add(sl); glass.userData.sleeve = sl; }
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
  var Z = { c: 0.7, h: 0, r: -0.35 };
  /* холодная: ХВС — правый из трёх верхних стояков */
  pipe({ id: "cold", pts: [P(416, -60, Z.c), P(416, 640, Z.c)], temp: T("cold"), flow: fl.coldDraw });
  pipe({ id: "cold", pts: [P(416, 640, Z.c), P(416, 690, Z.c), P(300, 690, Z.c)], temp: T("cold"), flow: fl.fixCold });
  pipe({ id: "cold", pts: [P(416, 640, Z.c), P(327, 640, Z.c), P(327, 440, Z.c), P(240, 440, Z.c), P(240, 320, Z.c)], temp: T("cold"), flow: fl.coldBoil });
  /* горячая городская: ГВС — средний стояк */
  pipe({ id: "city", pts: [P(358, -60, Z.h), P(358, 493, Z.h)], temp: T("city"), flow: fl.cF });
  pipe({ id: "city", pts: [P(358, 493, Z.h), P(358, 650, Z.h), P(358, 650, 0.35), P(470, 650, 0.35)], temp: T("hot"), flow: fl.cF });
  /* горячая из бойлера */
  pipe({ id: "boiler", pts: [P(45, 300, -0.9), P(45, 700, -0.9), P(140, 700, -0.9), P(140, 810, -0.9)], temp: T("top"), flow: fl.bOut });
  pipe({ id: "boiler", pts: [P(140, 810, -0.9), P(140, 880, -0.9), P(430, 880, -0.9), P(430, 650, -0.9), P(430, 650, 0.35), P(470, 650, 0.35)], temp: T("hot"), flow: fl.bOut });
  /* гребёнка подачи, контуры, гребёнка обратки */
  pipe({ id: "loops", pts: [P(470, 650, 0.35), P(640, 650, 0.35)], r: 0.13, glass: steelMat, temp: T("hot"), flow: fl.tot });
  [495, 540, 585].forEach(function (x) {
    pipe({ id: "loops", pts: [P(x, 650, 0.35), P(x, 960, 0.35), P(x, 985, 0)], r: 0.075, sleeve: 0.125, temp: T("loops"), flow: fl.lp });
    pipe({ id: "loops", pts: [P(x, 985, 0), P(x + 22, 960, -0.35), P(x + 22, 775, -0.35)], r: 0.075, sleeve: 0.125, temp: T("ret"), flow: fl.lp });
  });
  pipe({ id: "loops", pts: [P(625, 775, -0.35), P(450, 775, -0.35)], r: 0.13, glass: steelMat, temp: T("ret"), flow: fl.lp });
  /* обратка: ОБРАТКА — левый стояк */
  pipe({ id: "city", pts: [P(450, 775, -0.35), P(420, 775, -0.35), P(420, 545, -0.35), P(300, 545, -0.35), P(300, 480, -0.35)], temp: T("ret"), flow: fl.cF });
  pipe({ id: "city", pts: [P(300, 480, -0.35), P(300, -60, -0.35)], temp: T("ret"), flow: fl.cF });
  pipe({ id: "boiler", pts: [P(420, 775, -0.35), P(420, 760, -0.8), P(260, 760, -0.8), P(260, 552, -0.8), P(205, 552, -0.8)], temp: T("ret"), flow: fl.bF });
  pipe({ id: "boiler", pts: [P(205, 552, -0.8), P(150, 552, -0.8)], temp: T("ret"), flow: fl.bF });
  pipe({ id: "boiler", pts: [P(150, 552, -0.8), P(100, 552, -0.8), P(100, 400, -0.8), P(170, 400, -0.8), P(170, 320, -0.8)], temp: T("ret"), flow: fl.bF });
  /* латунные гребёнки у раздачи по помещениям (водоразбор) */
  pipe({ id: "manC", pts: [P(300, 690, Z.c), P(150, 690, Z.c)], r: 0.14, glass: brassGlass, temp: T("cold"), flow: fl.fixCold });
  pipe({ id: "manH", pts: [P(215, 880, -0.9), P(215, 880, 0.5), P(215, 830, 0.5)], temp: T("hot"), flow: fl.fixHot });
  pipe({ id: "manH", pts: [P(215, 830, 0.5), P(290, 830, 0.5)], r: 0.14, glass: brassGlass, temp: T("hot"), flow: fl.fixHot });
  pipe({ id: "manH", pts: [P(215, 830, 0.5), P(150, 830, 0.5)], r: 0.14, glass: brassGlass, temp: T("hot"), flow: fl.fixHot });
  [165, 190, 245, 270].forEach(function (x) {
    pipe({ id: "manC", pts: [P(x, 690, Z.c), P(x, 712, Z.c), P(x, 730, 0.1), P(x, 1000, 0.1)], r: 0.06, sleeve: 0.11, temp: T("cold"), flow: fl.fixCold });
    pipe({ id: "manH", pts: [P(x, 830, 0.5), P(x, 850, 0.5), P(x, 870, 0.1), P(x, 1000, 0.1)], r: 0.06, sleeve: 0.11, temp: T("hot"), flow: fl.fixHot });
  });

  /* частицы потока */
  var pGeo = new THREE.SphereGeometry(0.034, 6, 4), pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
  var inst = new THREE.InstancedMesh(pGeo, pMat, Math.max(1, particleTotal)); inst.frustumCulled = false; inst.renderOrder = 7;
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  inst.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(inst);
  var _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _c = new THREE.Color();

  /* ---------- кабинет: стена и пол ---------- */
  var wall = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 11.8), new THREE.MeshPhongMaterial({ color: 0xd9cfb8, shininess: 5 }));
  wall.position.set(0, 0.8, -1.6); scene.add(wall);
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 6.2), new THREE.MeshPhongMaterial({ color: 0xe6dec6, shininess: 5 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -5.02, 1.5); scene.add(floor);
  var sideL = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 11.8), new THREE.MeshPhongMaterial({ color: 0xcfc5ad, shininess: 5 }));
  sideL.rotation.y = Math.PI / 2; sideL.position.set(-4.6, 0.8, 1.5); scene.add(sideL);

  /* ---------- бойлер Royal Thermo Aquatec Inox ---------- */
  var BX = (145 - 384) / 100, BR = 1.45, BH = 4.2, BYc = 2.14 + BH / 2;
  function tankProfile(r, h, cr) {
    var pts = [], i, a;
    pts.push(new THREE.Vector2(0.001, -h / 2));
    for (i = 0; i <= 8; i++) { a = -Math.PI / 2 + (Math.PI / 2) * i / 8; pts.push(new THREE.Vector2(r - cr + Math.cos(a) * cr, -h / 2 + cr + Math.sin(a) * cr)); }
    for (i = 0; i <= 8; i++) { a = (Math.PI / 2) * i / 8; pts.push(new THREE.Vector2(r - cr + Math.cos(a) * cr, h / 2 - cr + Math.sin(a) * cr)); }
    pts.push(new THREE.Vector2(0.001, h / 2));
    return pts;
  }
  var boilerG = new THREE.Group(); boilerG.position.set(BX, BYc, 0); scene.add(boilerG);
  var shell = new THREE.Mesh(new THREE.LatheGeometry(tankProfile(BR, BH, 0.28), 48), new THREE.MeshPhongMaterial({ color: 0x111214, transparent: true, opacity: 0.34, shininess: 90, specular: 0x888888, depthWrite: false }));
  shell.renderOrder = 8; boilerG.add(shell); regMesh("boiler", shell);
  var liqGeo = new THREE.LatheGeometry(tankProfile(BR - 0.1, BH - 0.2, 0.24), 40);
  var lcol = new Float32Array(liqGeo.attributes.position.count * 3); liqGeo.setAttribute("color", new THREE.BufferAttribute(lcol, 3));
  var liquid = new THREE.Mesh(liqGeo, new THREE.MeshBasicMaterial({ vertexColors: true })); boilerG.add(liquid);
  var liqY = []; for (var vi = 0; vi < liqGeo.attributes.position.count; vi++) liqY.push((liqGeo.attributes.position.getY(vi) + (BH - 0.2) / 2) / (BH - 0.2));
  // нагреватель (ТЭН) внизу
  var helix = []; for (var hi = 0; hi <= 90; hi++) { var ha = hi / 90 * Math.PI * 6; helix.push(new V3(Math.cos(ha) * 0.75, -BH / 2 + 0.5 + hi / 90 * 0.5, Math.sin(ha) * 0.75)); }
  var coilMat = new THREE.MeshPhongMaterial({ color: 0x9a9a9a, emissive: 0x000000, shininess: 80 });
  boilerG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 160, 0.05, 6, false), coilMat));
  var ntc = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), darkMat); ntc.position.set(0, -0.6, BR - 0.35); boilerG.add(ntc); regMesh("ntc", ntc);
  var bl1 = label([{ t: "ROYAL THERMO", s: 54, b: true, c: "#e8e8e8" }, { t: "AQUATEC INOX", s: 40, c: "#cfcfcf" }], 1.7, 0.62, { bg: "rgba(10,10,12,.0)", border: "rgba(0,0,0,0)" });
  bl1.position.set(0.15, 0.2, BR + 0.05); bl1.material.depthTest = true; boilerG.add(bl1);
  var bTemp = label([{ t: "Бойлер №8", s: 56, b: true }, { t: "20 °C", s: 84, b: true, c: "#b3261b" }], 1.9, 1.0); bTemp.position.set(BX, BYc + BH / 2 + 0.75, 0.6); scene.add(bTemp); bTemp.userData.last = "";
  [[45, "Ph"], [170, "Pr"], [240, "Pc"]].forEach(function (pp) { var f = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 14), brassMat); f.position.copy(P(pp[0], 305, pp[0] === 240 ? 0.7 : pp[0] === 45 ? -0.9 : -0.8)); scene.add(f); f.position.x = P(pp[0], 0, 0).x; });

  /* ---------- расширительный бак, фильтры, манометры ---------- */
  var exp = new THREE.Mesh(new THREE.LatheGeometry(tankProfile(0.46, 1.1, 0.3), 24), whiteMat); exp.position.copy(P(130, 440, 0.2)); scene.add(exp); regMesh("exp", exp);
  var expL = label([{ t: "расш. бак", s: 60, b: true }], 0.8, 0.3); expL.position.set(-2.54, 1.5, 1.0); scene.add(expL);
  function gauge(x, y, z, r) {
    var g = new THREE.Group(), face = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 20), whiteMat); face.rotation.x = Math.PI / 2; g.add(face);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 20), new THREE.MeshPhongMaterial({ color: 0x888888 })); g.add(rim);
    var nd = new THREE.Mesh(new THREE.BoxGeometry(0.02, r * 0.8, 0.02), new THREE.MeshBasicMaterial({ color: 0xcc0000 })); nd.position.set(0, r * 0.25, 0.04); nd.rotation.z = -0.8; g.add(nd);
    g.position.copy(P(x, y, z)); scene.add(g); return g;
  }
  [[358, 600], [416, 595]].forEach(function (a) {
    var f = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 16), new THREE.MeshPhongMaterial({ color: 0xa9adb3, shininess: 120, specular: 0xffffff })); f.position.copy(P(a[0], a[1], a[0] === 358 ? 0.1 : 0.75)); scene.add(f); regMesh("flt", f);
    var gg = gauge(a[0], a[1] - 38, (a[0] === 358 ? 0.1 : 0.75) + 0.2, 0.15); gg.traverse(function (o) { if (o.isMesh) { o.userData.id = "flt"; pickables.push(o); } });
  });
  var xg = gauge(655, 722, 0.45, 0.28);

  /* ---------- латунные гребёнки (хол./гор.), ручки ---------- */
  [[690, "manC", 0xf2f2ee], [830, "manH", 0xd7252b]].forEach(function (m) {
    [165, 190, 245, 270].forEach(function (x) {
      var hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10), new THREE.MeshPhongMaterial({ color: m[2], shininess: 60 })); hdl.position.copy(P(x, m[0] - 28, m[1] === "manC" ? Z.c : 0.5)); scene.add(hdl); regMesh(m[1], hdl);
      var vb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), brassMat); vb.position.copy(P(x, m[0] + 6, m[1] === "manC" ? Z.c : 0.5)); scene.add(vb);
    });
  });
  var lC = label([{ t: "ХВС — гребёнка", s: 54, b: true }], 1.5, 0.3, { border: "#2d7bff" }); lC.position.set(-3.1, -1.78, 1.0); scene.add(lC);
  var lH = label([{ t: "ГВС — гребёнка", s: 54, b: true }], 1.5, 0.3, { border: "#d33" }); lH.position.set(-3.1, -3.25, 1.0); scene.add(lH);
  /* нержавеющие гребёнки справа: подача / обратка, белые колпачки */
  [[0.35, 650, "подачи"], [-0.35, 775, "обратки"]].forEach(function (m) {
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), steelMat); cap.position.copy(P(470, m[1], m[0])); scene.add(cap);
  });
  [470, 495, 520, 545, 570].forEach(function (x) { var c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 12), whiteMat); c.position.copy(P(x, 745, -0.2)); scene.add(c); });
  var lS = label([{ t: "Гребёнка подачи", s: 52, b: true }], 1.6, 0.3); lS.position.copy(P(560, 615, 1.0)); scene.add(lS);
  var lR = label([{ t: "Гребёнка обратки", s: 52, b: true }], 1.7, 0.3); lR.position.copy(P(560, 815, 0.5)); scene.add(lR);
  /* декоративные приводы на правых стояках */
  function actuatorBody(pos) {
    var g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.36), yellowMat); g.add(box);
    var knob = new THREE.Group(); var kc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 20), greyMat); kc.rotation.x = Math.PI / 2; knob.add(kc);
    var ptr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.04), darkMat); ptr.position.set(0, 0.07, 0.05); knob.add(ptr); knob.position.set(0, -0.04, 0.22); g.add(knob);
    var led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0x888888 })); led.position.set(-0.19, 0.16, 0.19); g.add(led);
    var tag = label([{ t: "NEPTUN", s: 70, b: true, c: "#a07300" }], 0.34, 0.09, { bg: "rgba(0,0,0,0)", border: "rgba(0,0,0,0)" }); tag.position.set(0.02, 0.17, 0.19); tag.material.depthTest = true; g.add(tag);
    g.scale.setScalar(1.18); g.position.copy(pos); scene.add(g); return { g: g, box: box, knob: knob, led: led, kc: kc };
  }
  [[697, 780, "xa1"], [620, 885, "xa2"]].forEach(function (a) {
    var pos = P(a[0], a[1], 0.4); var ac = actuatorBody(pos); [ac.box, ac.kc].forEach(function (m) { regMesh(a[2], m); });
    ac.knob.rotation.z = a[2] === "xa1" ? -0.5 : 0;
    var bp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 10), sleeveMat); bp.position.copy(P(a[0], 890, 0.1)); scene.add(bp);
    var lb = label([{ t: "привод Neptun", s: 54, b: true }, { t: "назначение уточняется", s: 34 }], 1.5, 0.45, { border: "#999" }); lb.position.copy(pos.clone().add(new V3(0.2, 0.62, 0.3))); scene.add(lb);
  });

  /* ---------- краны №1–6: привод Neptun, поворотная ручка за ~6 с ---------- */
  var VAL = [
    { n: 1, x: 416, y: 508, z: 0.75, cap: "ХВС", lx: 1.55, ly: 1.25 },
    { n: 2, x: 358, y: 493, z: 0.05, cap: "ГВС", lx: 1.55, ly: 2.0 },
    { n: 3, x: 300, y: 480, z: -0.3, cap: "ОБРАТКА", lx: 1.55, ly: 2.75 },
    { n: 4, x: 327, y: 617, z: 0.75, cap: "ХВС → бойлер", lx: 1.0, ly: -0.3 },
    { n: 5, x: 140, y: 810, z: -0.6, cap: "ГВС ← бойлер", lx: -3.2, ly: -2.4 },
    { n: 6, x: 150, y: 560, z: -0.5, cap: "возврат → бойлер", lx: -3.2, ly: 0.35 }
  ];
  VAL.forEach(function (v) {
    var pos = P(v.x, v.y, v.z + 0.28); v.ac = actuatorBody(pos); v.ac.g.position.z = v.z + 0.28;
    [v.ac.box, v.ac.kc].forEach(function (m) { regMesh("v" + v.n, m); });
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), brassMat); body.position.copy(P(v.x, v.y + 36, v.z)); scene.add(body);
    // ручка ручного шарового крана над приводом
    var hnd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.07), new THREE.MeshPhongMaterial({ color: v.n === 3 ? 0xd7252b : v.n === 1 ? 0xe6d36a : 0x1a1a1a })); hnd.position.copy(P(v.x, v.y - 48, v.z)); scene.add(hnd);
    var lab = label([{ t: "№" + v.n, s: 118, b: true }, { t: v.cap, s: 50, b: true, c: "#444" }], 1.25, 0.76);
    lab.position.set(v.lx, v.ly, 1.3); scene.add(lab); v.lab = lab;
    var ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([lab.position.clone().add(new V3(v.lx > v.ac.g.position.x ? -0.62 : 0.62, 0, 0)), v.ac.g.position.clone().add(new V3(0, 0.0, 0.25))]), new THREE.LineBasicMaterial({ color: 0x555555 })); scene.add(ln);
  });

  /* ---------- насос №7 ---------- */
  var pumpG = new THREE.Group(); pumpG.position.copy(P(205, 552, -0.8)); scene.add(pumpG);
  var pvol = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 24), brassMat); pvol.rotation.x = Math.PI / 2; pumpG.add(pvol); regMesh("pump", pvol);
  var phead = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 24), new THREE.MeshPhongMaterial({ color: 0x0f8f7a, transparent: true, opacity: 0.38, shininess: 90, depthWrite: false })); phead.rotation.x = Math.PI / 2; phead.position.z = 0.4; phead.renderOrder = 9; pumpG.add(phead); regMesh("pump", phead);
  var imp = new THREE.Group(); imp.position.z = 0.4;
  for (var bi = 0; bi < 6; bi++) { var bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.3), new THREE.MeshPhongMaterial({ color: 0x1b1b1b, shininess: 60 })); bl.position.set(0.14, 0, 0); var bg = new THREE.Group(); bg.add(bl); bg.rotation.z = bi * Math.PI / 3; bl.rotation.z = 0.35; imp.add(bg); }
  var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 12), new THREE.MeshPhongMaterial({ color: 0xcccccc })); hub.rotation.x = Math.PI / 2; imp.add(hub);
  pumpG.add(imp);
  var pumpLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0x888888 })); pumpLed.position.set(0.22, 0.22, 0.68); pumpG.add(pumpLed);
  var pumpL = label([{ t: "Насос №7", s: 100, b: true }], 1.2, 0.5, { border: "#0f8f7a" }); pumpL.position.set(-1.8, -1.2, 1.2); scene.add(pumpL);

  /* ---------- розетка на бойлер ---------- */
  var sockG = new THREE.Group(); sockG.position.set(P(330, 200).x, P(330, 200).y, -1.55); scene.add(sockG);
  var sPlate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.1), whiteMat); sockG.add(sPlate); regMesh("socket", sPlate);
  var sFace = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 20), new THREE.MeshPhongMaterial({ color: 0xffffff })); sFace.rotation.x = Math.PI / 2; sFace.position.z = 0.06; sockG.add(sFace);
  var sLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9d9686 })); sLed.position.set(0.18, -0.2, 0.07); sockG.add(sLed);
  var sGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeCanvasTexture(function (c, w, h) { var g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, "rgba(255,214,120,.95)"); g.addColorStop(1, "rgba(255,214,120,0)"); c.fillStyle = g; c.fillRect(0, 0, w, h); }, 64, 64), transparent: true, depthTest: false, opacity: 0 }));
  sGlow.scale.set(0.45, 0.45, 1); sGlow.position.copy(sLed.position); sGlow.position.z = 0.12; sockG.add(sGlow);
  var sockL = label([{ t: "Розетка на бойлер", s: 54, b: true }, { t: "модель уточняется", s: 36 }], 1.7, 0.5); sockL.position.set(sockG.position.x, sockG.position.y + 0.55, -1.0); scene.add(sockL);
  var cableCurve = new THREE.CatmullRomCurve3([new V3(sockG.position.x, sockG.position.y - 0.25, -1.55), new V3(sockG.position.x - 0.3, sockG.position.y - 0.9, -1.2), new V3(BX + BR * 0.9, BYc + 0.8, -0.5), new V3(BX + BR * 0.98, BYc + 0.8, 0)]);
  var cableMat = new THREE.MeshBasicMaterial({ color: 0x777777 });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 30, 0.025, 6, false), cableMat));

  /* ---------- пол: помещения и 14 датчиков протечки ---------- */
  var rooms = [["Санузел Евы", -3.2, 2.6, [1, 2]], ["Санузел Богдана", -1.92, 2.6, [3, 4]], ["Гостевой санузел", -0.64, 2.6, [5, 6]], ["Санузел родителей", 0.64, 2.6, [7, 8, 9]], ["Кухня (под раковиной)", 1.92, 2.6, [10]], ["Постирочная", 3.2, 2.6, [11, 12]]];
  var sensors = {};
  function addTile(name, cx, cz, w, d, ids, color) {
    var t = planeLabel(name, w, d, color); t.position.set(cx, -5.0, cz); scene.add(t);
    ids.forEach(function (id, i) {
      var g = new THREE.Group(), x = cx + (i - (ids.length - 1) / 2) * 0.42, z = cz - 0.2;
      var puck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 18), new THREE.MeshPhongMaterial({ color: 0xe8e8e8, emissive: 0x000000, shininess: 60 }));
      var dot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), new THREE.MeshPhongMaterial({ color: 0x3a3a3a })); dot.position.y = 0.01;
      g.add(puck); g.add(dot); g.position.set(x, -4.96, z); scene.add(g);
      var pud = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshBasicMaterial({ color: 0x2b6cf0, transparent: true, opacity: 0, depthWrite: false })); pud.rotation.x = -Math.PI / 2; pud.position.set(x, -4.985, z); scene.add(pud);
      var num = label([{ t: "№" + id, s: 80, b: true }], 0.5, 0.26, { border: "#777" }); num.position.set(x, -4.55, z); scene.add(num);
      sensors[id] = { puck: puck, pud: pud, num: num, g: g };
      regMesh("sw" + id, puck); regMesh("sw" + id, dot);
    });
  }
  rooms.forEach(function (r) { addTile(r[0], r[1], r[2], 1.26, 2.2, r[3]); });
  addTile("Под гребёнками", 1.45, -0.1, 2.4, 1.5, [13, 14], "#e5ddc2");

  var leakLbl = label([{ t: "ПРОТЕЧКА!", s: 96, b: true, c: "#fff" }, { t: "", s: 10 }], 1.5, 0.5, { bg: "rgba(217,54,43,.95)", border: "#7a150b" }); leakLbl.visible = false; scene.add(leakLbl);
  var leakRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 32), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); leakRing.rotation.x = -Math.PI / 2; leakRing.visible = false; scene.add(leakRing);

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
    // датчики
    Object.keys(sensors).forEach(function (id) {
      var s = sensors[id], alarm = S.leak && S.leakSensor === +id, mat = s.puck.material;
      if (alarm) { var k = 0.5 + 0.5 * Math.sin(tnow * 12); mat.emissive.setRGB(k, 0.05, 0.02); mat.color.setRGB(1, 0.5 + 0.2 * k, 0.45); s.pud.material.opacity = Math.min(0.55, s.pud.material.opacity + dt * 0.25); s.pud.scale.setScalar(1 + Math.min(1.4, s.pud.material.opacity * 3)); }
      else { mat.emissive.setRGB(0, 0, 0); mat.color.setRGB(0.91, 0.91, 0.91); s.pud.material.opacity = Math.max(0, s.pud.material.opacity - dt * 0.6); }
    });
    var ls = S.leak && sensors[S.leakSensor];
    leakLbl.visible = leakRing.visible = !!ls;
    if (ls) { leakLbl.position.set(ls.g.position.x, -3.7, ls.g.position.z + 0.3); leakLbl.material.opacity = 0.6 + 0.4 * Math.abs(Math.sin(tnow * 6)); leakRing.position.set(ls.g.position.x, -4.97, ls.g.position.z); leakRing.scale.setScalar(1 + 0.6 * ((tnow * 1.5) % 1)); leakRing.material.opacity = 0.9 - 0.8 * ((tnow * 1.5) % 1); }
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
