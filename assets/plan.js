(function () {
  const ui = EomUI;
  const L = window.LIGHT;
  const $ = (id) => document.getElementById(id);
  const viewport = $("viewport");
  const sheet = $("sheet");
  const pins = $("pins");
  const lights = $("lights");
  const techHost = $("tech");
  const rooms = $("rooms");
  const roomBox = $("room-box");
  const banner = $("banner");
  const drawer = $("drawer");
  const drawerList = $("drawer-list");
  const roomDrawer = $("room-drawer");
  const card = $("card");
  const cardBody = $("card-body");
  const BASE = 1500;
  const PLAN_ASPECT = 880 / 1100;
  function sheetAspect() {
    return sheet.classList.contains("view-photo") ? 1 : PLAN_ASPECT;
  }
  const MARGIN = 16;
  const ZMIN = 0.42;
  const ZMAX = 3.2;
  let zoom = 1;
  let family = "all";
  let caps = false;
  const query = ui.params();
  const _hq0 = new URLSearchParams(location.search);
  const hasDeepLink = !!(query.socket || query.breaker || query.asu || query.group || query.groups || query.appliance || query.room || _hq0.get("hvac") || _hq0.get("ac") || _hq0.get("layers"));
  const layers = hasDeepLink
    ? { sockets: true, lights: true, tech: true, vent: false, ac: false }
    : { sockets: false, lights: false, tech: false, vent: false, ac: false };
  const isNarrow = () => viewport.clientWidth < 800;

  /* ---------- geometry ---------- */
  // room around the sheet so any corner can be scrolled out from under the HUD / card
  function applyMargins() {
    const hud = document.querySelector(".hud");
    const narrow = isNarrow();
    const lg = hud.querySelector("#hvac-legend");
    sheet.style.marginTop = hud.querySelector("#layers").offsetHeight + hud.querySelector("#families").offsetHeight + (lg && !lg.hidden ? lg.offsetHeight + 6 : 0) + 30 + "px";
    sheet.style.marginBottom = (narrow ? Math.round(viewport.clientHeight * 0.5) : 90) + "px";
    sheet.style.marginRight = (narrow ? 16 : 430) + "px";
    sheet.style.marginLeft = "16px";
  }
  const offX = () => sheet.offsetLeft;
  const offY = () => sheet.offsetTop;
  function sheetWidth() {
    return BASE * zoom;
  }
  function applySize() {
    const w = sheetWidth();
    sheet.style.width = w + "px";
    sheet.style.height = w * sheetAspect() + "px";
    sheet.style.setProperty("--sheet-w", w + "px");
    sheet.style.setProperty("--lp", Math.max(11, Math.min(26, 12.5 * zoom)) + "px");
    sheet.style.setProperty("--sp", Math.max(28, Math.min(44, 26 * zoom)) + "px");
    sheet.classList.toggle("show-caps", caps || zoom >= 1.9);
  }
  // zoom keeping the sheet point under (cx, cy) [viewport client coords] in place
  function setZoom(z, cx, cy) {
    const vp = viewport.getBoundingClientRect();
    if (cx == null) {
      cx = vp.left + vp.width / 2;
      cy = vp.top + vp.height / 2;
    }
    const ox = cx - vp.left;
    const oy = cy - vp.top;
    const old = sheetWidth();
    const sx = viewport.scrollLeft + ox - offX();
    const sy = viewport.scrollTop + oy - offY();
    zoom = Math.min(ZMAX, Math.max(ZMIN, z));
    applySize();
    const r = sheetWidth() / old;
    viewport.scrollLeft = sx * r + offX() - ox;
    viewport.scrollTop = sy * r + offY() - oy;
  }
  function frameBox(minX, minY, maxX, maxY, pad) {
    const vp = viewport.getBoundingClientRect();
    const p = pad == null ? 3 : pad;
    minX = Math.max(0, minX - p);
    maxX = Math.min(100, maxX + p);
    minY = Math.max(0, minY - p);
    maxY = Math.min(100, maxY + p);
    const fracW = Math.max(0.06, (maxX - minX) / 100);
    const fracH = Math.max(0.06, (maxY - minY) / 100);
    const hudH = document.querySelector(".hud").offsetHeight + 12;
    const bottom = card.classList.contains("show") && isNarrow() ? card.offsetHeight + 8 : 70;
    const availH = Math.max(160, vp.height - hudH - bottom);
    const right = card.classList.contains("show") && !isNarrow() ? 424 : 0;
    const zoomW = (vp.width - 32 - right) / (fracW * BASE);
    const zoomH = availH / (fracH * BASE * sheetAspect());
    zoom = Math.min(ZMAX, Math.max(isNarrow() ? 1.1 : 0.6, Math.min(zoomW, zoomH)));
    applySize();
    const w = sheetWidth();
    const h = w * sheetAspect();
    applyMargins();
    let cy = ((minY + maxY) / 2 / 100) * h + offY();
    const need = hudH + availH / 2 - cy;
    if (need > 0) {
      sheet.style.marginTop = offY() + need + "px";
      cy += need;
    }
    const cx = ((minX + maxX) / 2 / 100) * w + offX();
    viewport.scrollLeft = Math.max(0, cx - (vp.width - right) / 2);
    viewport.scrollTop = Math.max(0, cy - hudH - availH / 2);
  }
  function frame(list) {
    if (!list.length) return;
    const xs = list.map((p) => p.x);
    const ys = list.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const pad = Math.max(5, Math.max(maxX - minX, maxY - minY) * 0.25 + 3);
    frameBox(minX, minY, maxX, maxY, pad);
  }
  function fit() {
    const vp = viewport.getBoundingClientRect();
    const top = offY();
    const fitW = (vp.width - 32) / BASE;
    const fitH = (vp.height - top - 76) / (BASE * sheetAspect());
    const photo = sheet.classList.contains("view-photo");
    const fitZoom = Math.min(fitW, fitH);
    zoom = photo ? Math.max(0.18, fitZoom) : !isNarrow() ? Math.max(ZMIN, fitZoom) : Math.max(fitW, 0.9);
    applySize();
    const w = sheetWidth();
    viewport.scrollLeft = !photo && isNarrow() ? Math.max(0, offX() + w * 0.38 - vp.width / 2) : Math.max(0, offX() + w / 2 - vp.width / 2);
    viewport.scrollTop = 0;
  }

  // after a tap: keep the tapped item visible between the HUD and the card
  function ensureVisible(x, y) {
    const vp = viewport.getBoundingClientRect();
    const w = sheetWidth();
    const px = offX() + (x / 100) * w - viewport.scrollLeft;
    const py = offY() + (y / 100) * w * sheetAspect() - viewport.scrollTop;
    const top = document.querySelector(".hud").offsetHeight + 24;
    const narrow = isNarrow();
    const bottom = vp.height - (card.classList.contains("show") && narrow ? card.offsetHeight + 24 : 80);
    const right = vp.width - (card.classList.contains("show") && !narrow ? 440 : 24);
    let dy = 0;
    let dx = 0;
    if (py > bottom || py < top) dy = py - (top + bottom) / 2;
    if (px > right || px < 24) dx = px - right / 2;
    if (!dx && !dy) return;
    viewport.scrollTop += dy;
    viewport.scrollLeft += dx;
  }

  /* ---------- render ---------- */
  function renderRooms() {
    EOM.roomsOnPlan.forEach((r) => {
      const s = ui.el("span", null, r.n);
      s.style.left = r.x + "%";
      s.style.top = r.y + "%";
      s.title = r.name;
      rooms.appendChild(s);
    });
  }
  function renderPins() {
    EOM.points.forEach((p) => {
      if (!p.placed) return;
      const b = ui.el("button", "pin " + p.family);
      b.type = "button";
      b.style.left = p.x + "%";
      b.style.top = p.y + "%";
      b.dataset.id = p.id;
      b.dataset.family = p.family;
      b.dataset.breaker = p.breaker;
      b.setAttribute("aria-label", p.circuit + ", " + ui.familyLabel(p.family) + ", " + p.name + ", " + p.breaker);
      b.innerHTML = ui.glyph(p.glyph) + '<span class="cap"></span>';
      b.querySelector(".cap").textContent = p.circuit;
      b.addEventListener("click", () => {
        openSocket(p, true);
        ensureVisible(p.x, p.y);
      });
      pins.appendChild(b);
    });
  }
  function renderLights() {
    L.points.forEach((p) => {
      const g = ui.group(p.group);
      const b = ui.el("button", "lp k-" + g.kind + (g.pending.length ? " pending" : "") + (g.deviceModel ? " backlit" : ""));
      b.type = "button";
      b.style.left = p.x + "%";
      b.style.top = p.y + "%";
      b.dataset.group = g.code;
      b.dataset.id = p.id;
      b.setAttribute("aria-label", g.code + ", " + g.kindLabel + ", автомат АСУ " + g.asu.breaker);
      b.innerHTML = ui.lightGlyph(g.kind) + '<span class="cap"></span>';
      b.querySelector(".cap").textContent = g.code;
      // группа из нескольких точек в одном месте (DL.13.1: 3 группы по 4) — одна подпись на группу, по центру группы
      if (p.cluster != null) {
        b.dataset.cluster = p.group + "#" + p.cluster;
        if (p.capHide) b.classList.add("cap-hide");
        else {
          const mates = L.points.filter((q) => q.group === p.group && q.cluster === p.cluster);
          const cx = mates.reduce((s, q) => s + q.x, 0) / mates.length;
          b.style.setProperty("--cap-dx", (cx - p.x).toFixed(2));
          b.classList.add("cap-center");
          if (p.capDy) b.style.setProperty("--cap-dy", p.capDy);
        }
      }
      b.addEventListener("click", () => {
        openLight(g.code, true);
        ensureVisible(p.x, p.y);
      });
      lights.appendChild(b);
    });
  }
  function renderTech() {
    L.appliances.forEach((a) => {
      if (a.x == null) return;
      const b = ui.el("button", "tp");
      b.type = "button";
      b.style.left = a.x + "%";
      b.style.top = a.y + "%";
      b.dataset.id = a.id;
      b.dataset.breaker = a.breaker;
      b.setAttribute("aria-label", a.device + ", " + a.brand + " " + a.model + ", " + a.breaker);
      b.innerHTML = ui.lightGlyph("tech") + '<span class="cap"></span>';
      b.querySelector(".cap").textContent = a.brand;
      if (a.id.indexOf("TOTO.") === 0) b.classList.add("toto");
      b.addEventListener("click", () => {
        openTech(a.id, true);
        ensureVisible(a.x, a.y);
      });
      techHost.appendChild(b);
    });
    // spread appliances sharing one anchor a little apart
    const seen = {};
    techHost.querySelectorAll(".tp").forEach((b) => {
      const k = b.style.left + b.style.top;
      seen[k] = (seen[k] || 0) + 1;
      if (seen[k] > 1) b.style.setProperty("--shift", (seen[k] - 1) * 1.15 + "");
    });
  }

  /* ---------- highlight ---------- */
  function setHi(sel) {
    const any = !!sel;
    pins.querySelectorAll(".pin").forEach((b) => {
      const on = any && sel.sockets && sel.sockets.has(b.dataset.id);
      b.classList.toggle("is-on", !!on);
      b.classList.toggle("is-dim", any && !on);
    });
    lights.querySelectorAll(".lp").forEach((b) => {
      const on = any && ((sel.groups && sel.groups.has(b.dataset.group)) || (sel.lightIds && sel.lightIds.has(b.dataset.id)));
      b.classList.toggle("is-on", !!on);
      b.classList.toggle("is-dim", any && !on);
    });
    techHost.querySelectorAll(".tp").forEach((b) => {
      const on = any && sel.tech && sel.tech.has(b.dataset.id);
      b.classList.toggle("is-on", !!on);
      b.classList.toggle("is-dim", any && !on);
    });
  }
  function lightPoints(codes) {
    return L.points.filter((p) => codes.has(p.group));
  }
  function socketPoints(ids) {
    return EOM.points.filter((p) => p.placed && ids.has(p.id));
  }
  function techPoints(ids) {
    return L.appliances.filter((a) => a.x != null && ids.has(a.id));
  }
  function selFor(kind, key) {
    const s = { sockets: new Set(), groups: new Set(), tech: new Set() };
    if (kind === "breaker") {
      EOM.points.forEach((p) => p.breaker === key && s.sockets.add(p.id));
      L.appliances.forEach((a) => a.breaker === key && s.tech.add(a.id));
    } else if (kind === "asu") {
      ui.groupsForAsu(key).forEach((c) => s.groups.add(c));
    } else if (kind === "groups") {
      key.forEach((c) => s.groups.add(c));
    } else if (kind === "room") {
      EOM.points.forEach((p) => p.room === key && s.sockets.add(p.id));
      L.groups.forEach((g) => g.room === key && s.groups.add(g.code));
      L.appliances.forEach((a) => a.room === key && s.tech.add(a.id));
    } else if (kind === "tech") {
      const a = ui.appliance(key);
      s.tech.add(key);
      if (a) a.sockets.forEach((id) => s.sockets.add(id));
    }
    return s;
  }
  function focusOf(s) {
    return [...socketPoints(s.sockets), ...lightPoints(s.groups), ...techPoints(s.tech)];
  }

  /* ---------- banner ---------- */
  function showBanner(text, links) {
    banner.classList.add("show");
    banner.innerHTML = "";
    const para = ui.el("p", null, text);
    banner.appendChild(para);
    const acts = ui.el("div", "acts");
    (links || []).forEach((l) => {
      if (l.href) {
        const a = ui.el("a", null, l.label);
        a.href = l.href;
        acts.appendChild(a);
      } else {
        const b = ui.el("button", "linkish" + (l.ghost ? " ghost" : ""), l.label);
        b.type = "button";
        b.addEventListener("click", l.onClick);
        acts.appendChild(b);
      }
    });
    acts.appendChild(resetBtn());
    banner.appendChild(acts);
  }
  function resetBtn() {
    const b = ui.el("button", "linkish ghost", "Сбросить");
    b.type = "button";
    b.addEventListener("click", reset);
    return b;
  }
  function hideBanner() {
    banner.classList.remove("show");
    banner.innerHTML = "";
  }
  function reset() {
    applyMargins();
    setHi(null);
    hideBanner();
    closeCard();
    roomBox.classList.remove("show");
    markRoom(null);
    history.replaceState(null, "", "plan.html");
    fit();
  }
  function setUrl(qs) {
    history.replaceState(null, "", "plan.html" + (qs ? "?" + qs : ""));
  }

  /* ---------- cards ---------- */
  function closeCard() {
    card.classList.remove("show");
    if (typeof hvSelect === "function") hvSelect(null);
  }
  function kv(dl, k, v, cls) {
    if (v == null || v === "") return;
    const dt = ui.el("dt", null, k);
    const dd = ui.el("dd", cls || null, String(v));
    dl.append(dt, dd);
  }
  function linkRow(host, href, label) {
    if (!href) return;
    const a = ui.el("a", "ext", label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    host.appendChild(a);
  }
  function actionBtn(host, label, fn, primary) {
    const b = ui.el(fn && fn.href ? "a" : "button", "act" + (primary ? " primary" : ""), label);
    if (fn && fn.href) b.href = fn.href;
    else {
      b.type = "button";
      b.addEventListener("click", fn);
    }
    host.appendChild(b);
    return b;
  }
  function openCard(nodes) {
    cardBody.innerHTML = "";
    nodes.forEach((n) => cardBody.appendChild(n));
    card.classList.add("show");
    card.scrollTop = 0;
    drawer.classList.remove("show");
    roomDrawer.classList.remove("show");
  }
  function pendingTag(text) {
    return ui.el("span", "tag-pending", text || "уточняется");
  }

  function psuBox(p) {
    const box = ui.el("div", "psu-box");
    const hd = ui.el("div", "psu-head");
    hd.append(ui.el("span", "psu-ico", "БП"), ui.el("b", null, "Драйвер (блок питания)"));
    box.appendChild(hd);
    box.appendChild(ui.el("div", "psu-name", p.name));
    const d = ui.el("dl", "kv");
    kv(d, "Артикул", p.article);
    kv(d, "Мощность", p.power);
    kv(d, "Выходной ток", p.current);
    kv(d, "Выходное напряжение", p.voltage);
    kv(d, "Питание", p.input);
    kv(d, "Диммирование", p.dimming);
    kv(d, "Степень защиты", p.ip);
    kv(d, "В спецификации", p.qtySpec ? p.qtySpec + " шт. (поз. " + p.pos + ")" : "");
    box.appendChild(d);
    if (p.basis) box.appendChild(ui.el("p", "psu-basis", "Подбор: " + p.basis + "."));
    if (p.source) box.appendChild(ui.el("p", "psu-src", "Источник: " + p.source));
    return box;
  }

  function openLight(code, fromTap) {
    const g = ui.group(code);
    if (!g) return;
    const s = selFor("groups", [code]);
    setHi(s);
    hideBanner();
    const head = ui.el("div", "card-head");
    const icon = ui.el("span", "card-icon lp-ico k-" + g.kind);
    icon.innerHTML = ui.lightGlyph(g.kind);
    const t = ui.el("div");
    const h = ui.el("h2", null, g.code);
    h.id = "card-title";
    const sub = ui.el("p", "card-sub", g.kindLabel + " · п. " + g.room + " " + ui.roomName(g.room));
    t.append(h, sub);
    head.append(icon, t);
    const out = [head];
    if (g.pending.length) {
      const pd = ui.el("div", "pending-box");
      pd.appendChild(pendingTag());
      g.pending.forEach((x) => pd.appendChild(ui.el("p", null, x)));
      out.push(pd);
    }
    // ASU block — the breaker this fixture hangs on
    const asu = ui.el("div", "asu-box");
    const bt = ui.el("button", "asu-qf");
    bt.type = "button";
    bt.innerHTML = '<small>Автомат АСУ</small><b></b><span></span>';
    bt.querySelector("b").textContent = g.asu.breaker;
    bt.querySelector("span").textContent = [g.asu.rating, g.asu.phase].filter(Boolean).join(" · ");
    bt.addEventListener("click", () => (location.href = "asu.html?breaker=" + encodeURIComponent(g.asu.breaker) + "&group=" + encodeURIComponent(g.code)));
    const ch = ui.el("div", "asu-ch");
    ch.innerHTML = "<small>Канал АСУ</small><b></b><span></span>";
    ch.querySelector("b").textContent = g.asu.channel || "—";
    ch.querySelector("span").textContent = g.asu.module + (g.asu.supply ? " · питание модуля " + g.asu.supply : "");
    asu.append(bt, ch);
    out.push(asu);
    const dl = ui.el("dl", "kv");
    kv(dl, "Количество", g.qtyText);
    kv(dl, "Расположение", g.location);
    kv(dl, "Кабель", g.cable);
    if (g.asu.basis) kv(dl, "Примечание", g.asu.basis);
    out.push(dl);
    if (!g.fixtures.length) {
      const dl2 = ui.el("dl", "kv");
      if (g.deviceModel) {
        kv(dl2, "Модель", g.deviceModel.text);
        if (g.deviceModel.note) kv(dl2, "Источник модели", g.deviceModel.note, "muted");
      } else kv(dl2, "Модель", "уточняется", "muted");
      out.push(dl2);
    }
    g.fixtures.forEach((f) => {
      const box = ui.el("section", "fx");
      box.appendChild(ui.el("h3", null, (f.official_name || f.model || "Светильник") + (f.qty_user ? " · " + f.qty_user + " шт." : "")));
      const d = ui.el("dl", "kv");
      kv(d, "Модель", f.model);
      kv(d, "Производитель", f.manufacturer || "не указан");
      kv(d, "Артикул", f.article || "не указан");
      kv(d, "Тип", f.kind);
      kv(d, "Мощность", f.power || "не указана");
      kv(d, "Световой поток", f.luminous_flux);
      kv(d, "Лампа", f.lamp);
      kv(d, "Цвет. температура", f.cct || "не указана");
      kv(d, "CRI", f.cri || "не указан");
      kv(d, "Угол", f.beam || "не указан");
      kv(d, "IP", f.ip || "не указан");
      kv(d, "DALI / драйвер", f.driver || (g.asu.moduleId === "DALI" ? "управление по DALI (канал " + g.asu.channel + ")" : "диммирование модулем " + (g.asu.module || "")));
      kv(d, "Монтажный вырез", f.cutout);
      kv(d, "Размер", f.size);
      kv(d, "Отделка", f.finish);
      kv(d, "Уточнение", f.user_clarification);
      box.appendChild(d);
      if (f.psu) box.appendChild(psuBox(f.psu));
      if (f.url) linkRow(box, f.url, "Страница на сайте " + (f.manufacturer || "производителя") + " ↗");
      if (f.unclear && f.unclear.length) box.appendChild(ui.el("p", "fine", "В исходных данных нет: " + f.unclear.join("; ")));
      out.push(box);
    });
    const acts = ui.el("div", "card-acts");
    actionBtn(acts, "Показать на щите АСУ", { href: "asu.html?breaker=" + encodeURIComponent(g.asu.breaker) + "&group=" + encodeURIComponent(g.code) }, true);
    actionBtn(acts, "Все светильники " + g.asu.breaker, () => highlightAsu(g.asu.breaker, true));
    out.splice(1, 0, acts);
    openCard(out);
    setUrl("group=" + encodeURIComponent(code));
    if (!fromTap) frame(lightPoints(s.groups));
  }

  function openTech(id, fromTap) {
    const a = ui.appliance(id);
    if (!a) return;
    const s = selFor("tech", id);
    setHi(s);
    hideBanner();
    const head = ui.el("div", "card-head");
    const icon = ui.el("span", "card-icon tech-ico");
    icon.innerHTML = ui.lightGlyph("tech");
    const t = ui.el("div");
    const h = ui.el("h2", null, a.device);
    h.id = "card-title";
    t.append(h, ui.el("p", "card-sub", a.brand + " · п. " + a.room + " " + ui.roomName(a.room)));
    head.append(icon, t);
    const out = [head];
    const acts = ui.el("div", "card-acts");
    if (a.breaker) actionBtn(acts, "Показать на щите ЩР · " + a.breaker, { href: "panel.html?breaker=" + encodeURIComponent(a.breaker) + "&appliance=" + encodeURIComponent(a.id) }, true);
    out.push(acts);
    const dl = ui.el("dl", "kv");
    kv(dl, "Бренд", a.brand);
    kv(dl, "Модель", a.model);
    kv(dl, "Артикул", a.article);
    kv(dl, "Мощность", a.power);
    kv(dl, "Группа ЩР", a.circuit || "без электропитания");
    kv(dl, a.socketLabel || "Розетки", a.sockets.length ? a.sockets.join(", ") + (a.sockets.length > 1 ? " (общая группа, конкретная розетка не указана)" : "") : a.circuit ? "точка на плане не читается" : "");
    kv(dl, "Автомат ЩР", a.breakerText);
    kv(dl, "Привязка", a.match);
    out.push(dl);
    if (a.parts && a.parts.length) {
      out.push(ui.el("div", "group-label", "Комплект"));
      const ul = ui.el("ul", "parts");
      a.parts.forEach((t) => ul.appendChild(ui.el("li", null, t)));
      out.push(ul);
    }
    const links = ui.el("div", "links");
    linkRow(links, a.manual, "Инструкция ↗");
    linkRow(links, a.product, "Страница продукта ↗");
    linkRow(links, a.service, "Сервис ↗");
    out.push(links);
    if (a.manualNote) out.push(ui.el("p", "fine", a.manualNote));
    openCard(out);
    setUrl("appliance=" + encodeURIComponent(id));
    if (!fromTap) frame(focusOf(s));
  }

  function openSocket(p, fromTap) {
    const s = { sockets: new Set([p.id]), groups: new Set(), tech: new Set(L.appliances.filter((a) => a.sockets.includes(p.id) || (a.anchor === p.id)).map((a) => a.id)) };
    setHi(s);
    hideBanner();
    const head = ui.el("div", "card-head");
    const icon = ui.el("span", "card-icon sock-ico " + p.family);
    icon.innerHTML = ui.glyph(p.glyph);
    const t = ui.el("div");
    const h = ui.el("h2", null, p.circuit);
    h.id = "card-title";
    t.append(h, ui.el("p", "card-sub", p.name + " · " + ui.familyLabel(p.family) + " · п. " + p.room + " " + ui.roomName(p.room)));
    head.append(icon, t);
    const acts = ui.el("div", "card-acts");
    if (p.breaker) actionBtn(acts, "Показать на щите ЩР · " + p.breaker, { href: "panel.html?breaker=" + encodeURIComponent(p.breaker) + "&socket=" + encodeURIComponent(p.id) }, true);
    if (p.breaker) actionBtn(acts, "Все точки " + p.breaker, () => highlightBreaker(p.breaker));
    const dl = ui.el("dl", "kv");
    const br = ui.breakerById(p.breaker);
    kv(dl, "Автомат ЩР", br ? br.id + " · " + ui.ratingText(br) + " · " + br.phase : p.breaker || "цепь не читается");
    if (p.callout) kv(dl, "Выноска", p.callout);
    if (p.height) kv(dl, "Высота установки", p.height);
    // техника, привязанная именно к этой точке (TOTO — вывод «Умный унитаз»), иначе — вся техника группы
    let tech = L.appliances.filter((a) => a.sockets.length && (a.sockets.includes(p.id) || a.anchor === p.id));
    if (!tech.length) tech = L.appliances.filter((a) => a.circuit && p.circuit === a.circuit && !a.parts);
    if (tech.length) kv(dl, "Техника на группе", tech.map((a) => a.device + " " + a.brand + (a.parts ? " " + a.model : "")).join("; "));
    const extra = [];
    tech.filter((a) => a.parts).forEach((a) => {
      actionBtn(acts, "Карточка: " + a.device, () => openTech(a.id, true));
      extra.push(ui.el("div", "group-label", "Комплект · " + a.brand + " " + a.model));
      const ul = ui.el("ul", "parts");
      a.parts.forEach((t) => ul.appendChild(ui.el("li", null, t)));
      extra.push(ul);
      if (a.power) { const d2 = ui.el("dl", "kv"); kv(d2, "Питание", a.power); extra.push(d2); }
      const links = ui.el("div", "links");
      linkRow(links, a.manual, "Инструкция ↗");
      if (links.childNodes.length) extra.push(links);
    });
    openCard([head, acts, dl, ...extra]);
    setUrl("socket=" + encodeURIComponent(p.id));
    if (!fromTap) frame([p]);
  }

  /* ---------- selections from links ---------- */
  function highlightBreaker(id) {
    const br = ui.breakerById(id);
    if (!br) {
      showBanner("Такого автомата на схеме ЩР нет.", [{ href: "panel.html", label: "Щит ЩР" }]);
      return;
    }
    closeCard();
    const s = selFor("breaker", br.id);
    setHi(s);
    const f = focusOf(s);
    const tech = L.appliances.filter((a) => a.breaker === br.id);
    let text = br.id + " · " + ui.groupLabel(br) + " · " + br.consumer;
    if (tech.length) text += " · техника: " + tech.map((a) => a.device).join(", ");
    if (!f.length) text += ". Точка на плане не читается.";
    else text += " · " + socketPoints(s.sockets).length + " на плане";
    showBanner(text, [{ href: "panel.html?breaker=" + encodeURIComponent(br.id), label: "Схема" }]);
    setUrl("breaker=" + encodeURIComponent(br.id));
    if (f.length) frame(f);
  }
  function highlightAsu(id, keepCard) {
    const b = ui.asuBreaker(id);
    if (!b) {
      showBanner("Такого автомата на схеме АСУ нет.", [{ href: "asu.html", label: "Щит АСУ" }]);
      return;
    }
    if (!keepCard) closeCard();
    else closeCard();
    const s = selFor("asu", b.id);
    setHi(s);
    const n = lightPoints(s.groups).length;
    let text = b.id + " (АСУ) · " + [b.type, b.rating].join(" ") + " · " + b.consumer + (b.room ? " · п. " + b.room + " " + ui.roomName(b.room) : "");
    if (b.feeds && b.feeds.length) text += " · питает модуль: " + b.feeds.length + " групп";
    text += n ? " · " + n + " светильников на плане" : " · светильников на плане нет";
    showBanner(text, [{ href: "asu.html?breaker=" + encodeURIComponent(b.id), label: "Щит АСУ" }]);
    setUrl("asu=" + encodeURIComponent(b.id));
    if (n) frame(lightPoints(s.groups));
  }
  function highlightGroups(codes, label) {
    closeCard();
    const s = selFor("groups", codes);
    setHi(s);
    const n = lightPoints(s.groups).length;
    showBanner((label ? label + " · " : "") + codes.join(", ") + " · " + n + " светильников на плане", [{ href: "asu.html", label: "Щит АСУ" }]);
    if (n) frame(lightPoints(s.groups));
  }

  /* ---------- rooms ---------- */
  function markRoom(n) {
    $("room-list").querySelectorAll(".row").forEach((r) => r.classList.toggle("is-sel", r.dataset.room === n));
  }
  function selectRoom(n) {
    const r = L.rooms[n];
    if (!r) return;
    closeCard();
    roomDrawer.classList.remove("show");
    $("rooms-toggle").setAttribute("aria-expanded", "false");
    const s = selFor("room", n);
    setHi(s);
    const [x1, y1, x2, y2] = r.box;
    roomBox.style.left = x1 + "%";
    roomBox.style.top = y1 + "%";
    roomBox.style.width = x2 - x1 + "%";
    roomBox.style.height = y2 - y1 + "%";
    roomBox.classList.add("show");
    markRoom(n);
    const shr = ui.shrBreakersForRoom(n);
    const asu = ui.asuBreakersForRoom(n);
    const nl = lightPoints(s.groups).length;
    const text = "п. " + n + " · " + r.name + " · свет " + nl + " · розетки " + socketPoints(s.sockets).length + " · техника " + s.tech.size;
    showBanner(text, [
      { href: "panel.html?room=" + n, label: "Щит ЩР" },
      { href: "asu.html?room=" + n, label: "Щит АСУ" },
    ]);
    const det = ui.el("small", "brk", "Автоматы ЩР: " + (shr.join(", ") || "—") + " · АСУ: " + (asu.join(", ") || "—"));
    banner.querySelector("p").appendChild(det);
    setUrl("room=" + n);
    frameBox(x1, y1, x2, y2, 1.5);
  }
  function renderRoomList() {
    const host = $("room-list");
    Object.keys(L.rooms)
      .sort((a, b) => Number(a) - Number(b))
      .forEach((n) => {
        const r = L.rooms[n];
        const s = selFor("room", n);
        const btn = ui.el("button", "row");
        btn.type = "button";
        btn.dataset.room = n;
        const num = ui.el("i", "num", n);
        const mid = ui.el("span");
        mid.append(ui.el("b", null, r.name), ui.el("small", null, "свет " + lightPoints(s.groups).length + " · розетки " + socketPoints(s.sockets).length + " · техника " + s.tech.size));
        btn.append(num, mid, ui.el("em", null, "›"));
        btn.addEventListener("click", () => selectRoom(n));
        host.appendChild(btn);
      });
  }

  /* ---------- list drawer ---------- */
  function renderDrawer() {
    const byRoom = {};
    const add = (n, item) => (byRoom[n] = byRoom[n] || []).push(item);
    EOM.points.forEach((p) => add(p.room, { t: "s", p }));
    L.groups.forEach((g) => add(g.room, { t: "l", g }));
    L.appliances.forEach((a) => add(a.room, { t: "a", a }));
    Object.keys(byRoom)
      .sort((a, b) => Number(a) - Number(b))
      .forEach((n) => {
        drawerList.appendChild(ui.el("div", "group-label", n + " · " + (ui.roomName(n) || "")));
        byRoom[n].forEach((it) => {
          const btn = ui.el("button", "row");
          btn.type = "button";
          const mid = ui.el("span");
          const side = ui.el("em");
          let dot;
          if (it.t === "s") {
            const p = it.p;
            dot = ui.el("i", "dot " + p.family);
            mid.append(ui.el("b", null, p.circuit + "  " + p.name), ui.el("small", null, ui.familyLabel(p.family) + (p.callout ? " · " + p.callout : "") + (p.heightMm ? " · " + p.heightMm + " мм" : "") + " · " + p.breaker));
            if (!p.placed) {
              side.className = "missing";
              side.textContent = "точка на плане не читается";
            } else side.textContent = p.breaker;
            btn.addEventListener("click", () => (p.placed ? openSocket(p) : highlightBreaker(p.breaker)));
          } else if (it.t === "l") {
            const g = it.g;
            dot = ui.el("i", "ldot k-" + g.kind);
            dot.innerHTML = ui.lightGlyph(g.kind);
            const model = g.fixtures.map((f) => f.official_name || f.model).join(" + ") || (g.deviceModel ? g.deviceModel.model : "модель уточняется");
            mid.append(ui.el("b", null, g.code + "  " + g.kindLabel), ui.el("small", null, model + " · " + g.qty + " на плане"));
            side.textContent = g.asu.breaker;
            if (g.pending.length) side.appendChild(ui.el("span", "tag-pending small", "уточняется"));
            btn.addEventListener("click", () => openLight(g.code));
          } else {
            const a = it.a;
            dot = ui.el("i", "ldot tech");
            dot.innerHTML = ui.lightGlyph("tech");
            mid.append(ui.el("b", null, a.device), ui.el("small", null, a.brand + " " + a.model + (a.x == null ? " · на плане без значка" : "")));
            side.textContent = a.breaker || "—";
            btn.addEventListener("click", () => openTech(a.id));
          }
          btn.append(dot, mid, side);
          drawerList.appendChild(btn);
        });
      });
  }

  /* ---------- controls ---------- */
  $("zoom-in").addEventListener("click", () => setZoom(zoom * 1.3));
  $("zoom-out").addEventListener("click", () => setZoom(zoom / 1.3));
  $("zoom-fit").addEventListener("click", fit);
  $("caps").addEventListener("click", (ev) => {
    caps = !caps;
    ev.currentTarget.setAttribute("aria-pressed", caps ? "true" : "false");
    applySize();
  });
  $("list-toggle").addEventListener("click", () => {
    roomDrawer.classList.remove("show");
    closeCard();
    const open = drawer.classList.toggle("show");
    $("list-toggle").setAttribute("aria-expanded", open ? "true" : "false");
  });
  $("rooms-toggle").addEventListener("click", () => {
    drawer.classList.remove("show");
    closeCard();
    const open = roomDrawer.classList.toggle("show");
    $("rooms-toggle").setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.querySelectorAll("[data-close]").forEach((b) =>
    b.addEventListener("click", () => {
      $(b.dataset.close).classList.remove("show");
      if (b.dataset.close === "card") {
        setHi(null);
        setUrl("");
      }
    })
  );
  document.querySelectorAll("#families button").forEach((btn) => {
    btn.addEventListener("click", () => {
      family = btn.dataset.family;
      document.querySelectorAll("#families button").forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      pins.querySelectorAll(".pin").forEach((b) => (b.hidden = family !== "all" && b.dataset.family !== family));
    });
  });
  document.querySelectorAll("#layers [data-layer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.layer;
      if (planView === "photo") {
        planView = "3d";
        layers[k] = true;
        btn.setAttribute("aria-pressed", "true");
        sheet.classList.remove("hide-" + k);
        $("families").style.visibility = layers.sockets ? "" : "hidden";
        if (k === "vent" || k === "ac") renderHvLegend();
        updateUnderlay();
        applyMargins();
        applySize();
        fit();
        return;
      }
      layers[k] = !layers[k];
      btn.setAttribute("aria-pressed", layers[k] ? "true" : "false");
      sheet.classList.toggle("hide-" + k, !layers[k]);
      updateUnderlay();
      $("families").style.visibility = layers.sockets ? "" : "hidden";
      if (k === "vent" || k === "ac") {
        renderHvLegend();
        applyMargins();
      }
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeCard();
      drawer.classList.remove("show");
      roomDrawer.classList.remove("show");
    }
  });

  /* ---------- touch: pan + pinch (pointer events, works on iOS Safari) ---------- */
  const pointers = new Map();
  let pinch = null;
  let dragged = false;
  const UI_SEL = ".hud, .tools, .drawer, .card-sheet, .list-fab";
  viewport.addEventListener("pointerdown", (ev) => {
    if (ev.target.closest(UI_SEL)) return;
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    if (pointers.size === 0) dragged = false;
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, sx: viewport.scrollLeft, sy: viewport.scrollTop });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom };
      dragged = true;
    }
  });
  viewport.addEventListener("pointermove", (ev) => {
    const rec = pointers.get(ev.pointerId);
    if (!rec) return;
    rec.x = ev.clientX;
    rec.y = ev.clientY;
    if (pointers.size === 1) {
      if (Math.hypot(rec.x - rec.x0, rec.y - rec.y0) > 6) dragged = true;
      if (dragged) {
        viewport.scrollLeft = rec.sx - (rec.x - rec.x0);
        viewport.scrollTop = rec.sy - (rec.y - rec.y0);
      }
      return;
    }
    if (pinch) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      setZoom(pinch.zoom * (dist / pinch.dist), (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
  });
  function endPointer(ev) {
    if (!pointers.has(ev.pointerId)) return;
    pointers.delete(ev.pointerId);
    if (pointers.size < 2) pinch = null;
    // re-anchor the remaining finger so panning continues without a jump
    pointers.forEach((r) => {
      r.x0 = r.x;
      r.y0 = r.y;
      r.sx = viewport.scrollLeft;
      r.sy = viewport.scrollTop;
    });
  }
  viewport.addEventListener("pointerup", endPointer);
  viewport.addEventListener("pointercancel", endPointer);
  viewport.addEventListener("pointerleave", (ev) => ev.pointerType === "mouse" && endPointer(ev));
  // a drag must not count as a tap on a pin
  viewport.addEventListener(
    "click",
    (ev) => {
      if (dragged && !ev.target.closest(UI_SEL)) {
        ev.stopPropagation();
        ev.preventDefault();
        dragged = false;
      }
    },
    true
  );
  viewport.addEventListener(
    "wheel",
    (ev) => {
      if (!ev.ctrlKey) return;
      ev.preventDefault();
      setZoom(zoom * Math.exp(-ev.deltaY * 0.01), ev.clientX, ev.clientY);
    },
    { passive: false }
  );
  ["gesturestart", "gesturechange"].forEach((t) => document.addEventListener(t, (e) => e.preventDefault()));

  /* ---------- вентиляция и кондиционеры (assets/hvac.js из исполнительной DXF) ---------- */
  const HV = window.HVAC || null;
  const hvacHost = $("hvac");
  const hvLegend = $("hvac-legend");
  const HV_SYS = { "К1.1": "k11", "К1.2": "k12", "К1.3": "k13", "К1.4": "k14" };
  const HV_POWER = { "К1.1": "K.1.12-1", "К1.2": "K.1.12-2", "К1.3": "K.1.12-3", "К1.4": "K.1.12-4" };
  const SVGNS = "http://www.w3.org/2000/svg";
  const hvItem = (id) => (HV ? HV.items.find((i) => i.id === id) : null);
  const roomTxt = (n) => (n ? "п. " + n + " " + ui.roomName(n) : "");
  function svgEl(tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach((k) => attrs[k] != null && e.setAttribute(k, attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }
  function hvTitle(it) {
    if (it.kind === "unit") return it.id + " · " + it.type + " " + it.model;
    if (it.kind === "slot") return it.name + " · система " + it.sys;
    if (it.kind === "damper") return (it.asu ? it.asu.code + " · " : "") + (it.fresh ? "клапан КВК с электроприводом" : "клапан на вытяжке");
    if (it.kind === "fan" || it.kind === "switch") return it.name;
    return it.name;
  }
  function renderHvac() {
    if (!HV || !hvacHost) return;
    const svg = svgEl("svg", { viewBox: "0 0 " + HV.vb[0] + " " + HV.vb[1], preserveAspectRatio: "none", "aria-hidden": "false" }, hvacHost);
    const gv = svgEl("g", { class: "hv-vent" }, svg);
    const ga = svgEl("g", { class: "hv-ac" }, svg);
    svgEl("path", { d: HV.vent.exhaust, class: "hv-net hv-duct hv-c-exh hv-dimmable" }, gv);
    svgEl("path", { d: HV.vent.fresh, class: "hv-net hv-duct hv-c-fresh hv-dimmable" }, gv);
    Object.keys(HV_SYS).forEach((k) => svgEl("path", { d: HV.ac[k], class: "hv-net hv-duct hv-dimmable hv-c-" + HV_SYS[k], "data-sys": k }, ga));
    svgEl("path", { d: HV.ac.drain, class: "hv-net hv-pipe hv-c-drain hv-dimmable" }, ga);
    svgEl("path", { d: HV.ac.freon, class: "hv-net hv-pipe hv-c-freon hv-dimmable" }, ga);
    HV.items.forEach((it) => {
      const vent = it.kind === "damper" || it.kind === "grille" || it.kind === "fan" || it.kind === "switch";
      const host = vent ? gv : ga;
      const col = vent ? (it.kind === "fan" ? "fan" : it.kind === "switch" ? "sw" : it.kind === "grille" || !it.fresh ? "exh" : "fresh") : HV_SYS[it.sys];
      const g = svgEl("g", { class: "hv-dimmable", "data-sys": it.sys || "" }, host);
      const ring = it.kind === "fan" ? svgEl("circle", { cx: it.cx, cy: it.cy, r: it.r + 4, class: "hv-ring" }, g) : null;
      const p = svgEl("path", { d: it.d, class: "hv-it " + it.kind + " hv-c-" + col, "data-id": it.id, tabindex: "0", role: "button", "aria-label": hvTitle(it) }, g);
      svgEl("title", {}, p).textContent = hvTitle(it);
      // невидимая зона побольше — чтобы мелкие клапаны и решётки легко нажимались пальцем
      const cx = (it.x * HV.vb[0]) / 100, cy = (it.y * HV.vb[1]) / 100;
      const hit = svgEl("circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: it.kind === "unit" ? 10 : it.kind === "fan" ? 30 : 22, class: "hv-hit", "data-id": it.id }, g);
      svgEl("title", {}, hit).textContent = hvTitle(it);
      if (it.kind === "unit") {
        const t = svgEl("text", { x: (cx + 34).toFixed(1), y: (cy + 9).toFixed(1), class: "hv-lab hv-c-" + col }, g);
        t.textContent = it.id;
      } else if (it.label) {
        const t = svgEl("text", { x: (cx + it.dx).toFixed(1), y: (cy + it.dy).toFixed(1), class: "hv-lab small hv-c-" + col }, g);
        t.textContent = it.label;
      }
      if (it.kind === "switch") {
        // рычажок выключателя
        const k = svgEl("g", { class: "hv-sw-key hv-c-" + col }, g);
        svgEl("circle", { cx: it.cx, cy: (it.cy + 7).toFixed(1), r: 3.2 }, k);
        svgEl("line", { x1: it.cx, y1: (it.cy + 5).toFixed(1), x2: (it.cx + 6).toFixed(1), y2: (it.cy - 7).toFixed(1) }, k);
      }
      if (it.kind === "fan") {
        const b = svgEl("g", { class: "hv-fan-blades" }, g);
        for (let i = 0; i < 3; i++) {
          const a = ((-90 + 120 * i) * Math.PI) / 180;
          svgEl("path", { d: `M${it.cx} ${it.cy} Q${(it.cx + it.r * 0.9 * Math.cos(a - 0.9)).toFixed(1)} ${(it.cy + it.r * 0.9 * Math.sin(a - 0.9)).toFixed(1)} ${(it.cx + it.r * 0.82 * Math.cos(a)).toFixed(1)} ${(it.cy + it.r * 0.82 * Math.sin(a)).toFixed(1)} Q${(it.cx + it.r * 0.55 * Math.cos(a + 0.55)).toFixed(1)} ${(it.cy + it.r * 0.55 * Math.sin(a + 0.55)).toFixed(1)} ${it.cx} ${it.cy}Z` }, b);
        }
        svgEl("circle", { cx: it.cx, cy: it.cy, r: it.r * 0.2 }, b);
      }
      [p, hit].forEach((el) => {
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          openHvac(it.id, true);
        });
        el.addEventListener("keydown", (ev) => (ev.key === "Enter" || ev.key === " ") && (ev.preventDefault(), openHvac(it.id, true)));
      });
    });
    renderHvLegend();
  }
  function renderHvLegend() {
    if (!hvLegend) return;
    const sw = (cls, txt, shape) => '<span class="sw hv-c-' + cls + '"><i class="' + (shape || "") + '"></i><span>' + txt + "</span></span>";
    let h = "";
    if (layers.ac)
      h += "<b>Кондиционеры:</b>" + Object.keys(HV_SYS).map((k) => sw(HV_SYS[k], k)).join("") + sw("freon", "фреон", "ln") + sw("drain", "дренаж", "ln");
    if (layers.vent) h += (h ? '<span style="flex-basis:100%;height:0"></span>' : "") + "<b>Вентиляция:</b>" + sw("fresh", "приток, клапаны КВК") + sw("exh", "вытяжка, решётки") + sw("fan", "канальные вентиляторы", "rnd") + sw("sw", "переключатель вентилятора", "sq");
    hvLegend.innerHTML = h;
    hvLegend.hidden = !h;
  }
  function setLayer(k, on) {
    layers[k] = on;
    const btn = document.querySelector('#layers [data-layer="' + k + '"]');
    if (btn) btn.setAttribute("aria-pressed", on ? "true" : "false");
    sheet.classList.toggle("hide-" + k, !on);
    renderHvLegend();
    updateUnderlay();
  }

  /* ---------- underlay: 3D plan with cut-plane per layer / CAD drawing ---------- */
  const viewBtns = document.querySelectorAll("#viewmode [data-view]");
  const cutHint = $("cut-hint");
  let planView = hasDeepLink ? "3d" : "photo";
  const qv = new URLSearchParams(location.search).get("view");
  if (qv === "cad" || qv === "3d" || qv === "photo") planView = qv;
  function cutKind() {
    if (planView === "photo") return "photo";
    if (planView === "cad") return "cad";
    if (layers.sockets && !layers.lights && !layers.vent && !layers.ac) return "low";
    if (!layers.sockets && (layers.lights || layers.vent || layers.ac)) return "ceiling";
    return "full";
  }
  function updateUnderlay() {
    const kind = cutKind();
    sheet.querySelectorAll("img.bg").forEach((im) => im.classList.toggle("on", im.dataset.bg === kind));
    sheet.classList.toggle("view-3d", planView === "3d");
    sheet.classList.toggle("view-photo", planView === "photo");
    sheet.classList.toggle("cut-ceiling", kind === "ceiling");
    viewBtns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === planView ? "true" : "false"));
    if (cutHint) {
      const t = kind === "photo" ? "Перспективный 3D-вид" : kind === "low" ? "Разрез: уровень розеток (75 мм)" : kind === "ceiling" ? "Разрез: потолочный план" : "";
      cutHint.textContent = t;
      cutHint.hidden = !t;
    }
  }
  viewBtns.forEach((b) =>
    b.addEventListener("click", () => {
      planView = b.dataset.view;
      try {
        localStorage.setItem("eom.planview", planView);
      } catch (e) {}
      updateUnderlay();
      applyMargins();
      applySize();
      fit();
    })
  );
  function hvSelect(id) {
    if (!hvacHost) return;
    const it = id ? hvItem(id) : null;
    hvacHost.classList.toggle("has-sel", !!it);
    hvacHost.querySelectorAll(".hv-it").forEach((e) => e.classList.toggle("is-on", !!it && e.dataset.id === id));
    hvacHost.querySelectorAll(".hv-dimmable").forEach((e) => e.classList.toggle("is-sys", !!it && !!it.sys && e.dataset.sys === it.sys));
  }
  function hvSec(title, lines, fine) {
    const s = ui.el("section", "hv-sec");
    s.appendChild(ui.el("h3", null, title));
    lines.forEach((l) => (typeof l === "string" ? s.appendChild(ui.el("p", null, l)) : s.appendChild(l)));
    if (fine) s.appendChild(ui.el("p", "fine", fine));
    return s;
  }
  function openHvac(id, fromTap) {
    const it = hvItem(id);
    if (!it) return;
    const isVent = it.kind === "damper" || it.kind === "grille" || it.kind === "fan" || it.kind === "switch";
    if (isVent && !layers.vent) setLayer("vent", true);
    if (!isVent && !layers.ac) setLayer("ac", true);
    setHi(null);
    hideBanner();
    hvSelect(id);
    const head = ui.el("div", "card-head");
    const col = isVent ? (it.kind === "fan" ? "fan" : it.kind === "switch" ? "sw" : it.kind === "grille" || !it.fresh ? "exh" : "fresh") : HV_SYS[it.sys];
    const icon = ui.el("span", "card-icon hv-ico hv-c-" + col, it.kind === "unit" ? "❄" : it.kind === "fan" ? "⊛" : it.kind === "switch" ? "⏻" : isVent ? "≋" : "▭");
    const t = ui.el("div");
    const out = [head];
    const acts = ui.el("div", "card-acts");
    const dl = ui.el("dl", "kv");
    let h2, sub;
    if (it.kind === "unit") {
      h2 = it.id + " · кондиционер";
      sub = it.type + " · " + roomTxt(it.asu.room);
      kv(dl, "Система", it.system);
      kv(dl, "Модель", it.model);
      kv(dl, "Ш×В×Г", it.size + " мм");
      kv(dl, "Расход воздуха", it.flow);
      kv(dl, "Мощность", it.cap.replace(/(\d)\.(\d)/g, "$1,$2"));
      kv(dl, "Обслуживает", it.serves.map(roomTxt).join(", "));
      kv(dl, "Наружный блок", "в чертеже ОВ не показан");
      out.push(acts, dl);
      const a = it.asu;
      out.push(
        hvSec(
          "Управление · АСУ.Климат",
          ["Шлюз PDRYCB500 · линия " + a.line, "Шина RS485 щита АСУ: клемма " + a.term + " (позиция " + a.pos + " на листе 4)", "Кабель FTP cat.5e 4х2х0.5 · " + a.len],
          "Шлюз сопоставлен с блоком по помещению: на листе 4 АСУ шлюз линии " + a.line + " стоит в " + roomTxt(a.room) + ", там же блок " + it.id + " на чертеже ОВ и точка питания " + it.id + "."
        )
      );
      const br = ui.breakerById("QF30");
      const pwr = HV_POWER[it.id];
      out.push(hvSec("Питание · щит ЩР", [br ? "Автомат QF30 · " + ui.ratingText(br) + " · " + br.phase + " · группа " + ui.groupLabel(br) : "Автомат QF30 · группа К1.12", "Кабель ППГнг-(А)-HF 3x1,5 · одна группа на все четыре блока К1.1–К1.4"]));
      actionBtn(acts, "Щит АСУ · Wiren Board 8", { href: "asu.html#WB8" }, true);
      actionBtn(acts, "Щит ЩР · QF30", { href: "panel.html?breaker=QF30" + (pwr ? "&socket=" + encodeURIComponent(pwr) : "") });
      if (pwr)
        actionBtn(acts, "Точка питания на плане", () => {
          const p = ui.byId(pwr);
          if (!p) return;
          if (!layers.sockets) document.querySelector('#layers [data-layer="sockets"]').click();
          setHi({ sockets: new Set([p.id]), groups: new Set(), tech: new Set() });
          frame([p]);
        });
    } else if (it.kind === "slot") {
      h2 = "Решётка · " + it.sys;
      sub = it.name + " · " + roomTxt(it.room);
      kv(dl, "Решётка", it.name);
      kv(dl, "Расход по подписи", it.flow || "уточняется");
      kv(dl, "Кондиционер", it.sys);
      out.push(acts, dl);
      actionBtn(acts, "Кондиционер " + it.sys, () => openHvac(it.sys), true);
    } else if (it.kind === "damper") {
      h2 = it.asu ? it.asu.code : "Клапан";
      sub = (it.fresh ? "Клапан КВК с электроприводом · приток" : "Клапан на воздуховоде вытяжки") + " · " + roomTxt(it.room);
      kv(dl, "Тип", it.fresh ? "КВК с электроприводом (по чертежу ф100, один ф125)" : "тип в чертеже не подписан");
      kv(dl, "Помещение", roomTxt(it.room));
      out.push(acts, dl);
      if (it.asu) {
        const lines = ["Линия " + it.asu.code + " · «Клапан вент.»", "Модуль WB-MR6C v2 (XP26), выход " + it.asu.ch, "Кабель КГВВнг(А)-LS 5x1,5 · " + it.asu.len];
        const s = hvSec("Управление · АСУ.Климат", lines, "На листе 4 модуль подписан «WB-MR6C v2 XP26». На фото щита четыре WB-MR6C, обозначение XP26 на них не прочитано. Клапан сопоставлен с линией по помещению.");
        if (it.asu.which) s.appendChild(pendingTag("какой из двух клапанов кухни BL.7.1, а какой BL.7.2 — уточняется"));
        out.push(s);
        actionBtn(acts, "Щит АСУ", { href: "asu.html" }, true);
      } else out.push(hvSec("Управление", ["В листах АСУ линия для этого клапана не найдена."]));
    } else if (it.kind === "fan") {
      if (it.id === "KR.11.1") {
        h2 = "Канальный вентилятор KR.11.1";
        sub = "Вытяжка · " + roomTxt(it.room);
        kv(dl, "Помещение", roomTxt(it.room));
        kv(dl, "Положение", "на вытяжном воздуховоде, приблизительное");
        out.push(acts, dl, ui.el("p", "fine", "По данным пользователя: вентилятор установлен в санузле родителей и запитан от щита АСУ. На чертеже ОВ он не нарисован."));
        out.push(hvSec("Управление · АСУ.Климат", ["Линия KR.11.1 · «Канальный вентилятор»", "Модуль WB-MR6C v2 (XP26), выход 6", "Кабель FTP cat.5e 4х2х0.5 · 22,1 м"], "На листе 4 модуль подписан «WB-MR6C v2 XP26». На фото щита четыре WB-MR6C, обозначение XP26 на них не прочитано."));
        const pw1 = hvSec("Питание", ["От щита АСУ (по данным пользователя) · автомат "]);
        pw1.lastChild.appendChild(pendingTag("уточняется"));
        out.push(pw1);
        actionBtn(acts, "Щит АСУ", { href: "asu.html" }, true);
      } else {
        h2 = "Канальный вентилятор (постирочная)";
        sub = "Вытяжка · " + roomTxt(it.room);
        kv(dl, "Помещение", roomTxt(it.room));
        kv(dl, "Положение", "на вытяжном воздуховоде, приблизительное");
        out.push(acts, dl, ui.el("p", "fine", "По данным пользователя: вентилятор установлен в постирочной по факту. На чертеже ОВ и в листах АСУ он не показан."));
        out.push(hvSec("Управление", ["Ручное — настенный переключатель в мебели, выше сушильного шкафа", "В АСУ не входит"]));
        const pw = hvSec("Питание", ["Источник питания "]);
        pw.lastChild.appendChild(pendingTag());
        out.push(pw);
        actionBtn(acts, "Переключатель на плане", () => openHvac("SW.6"));
      }
    } else if (it.kind === "switch") {
      h2 = "Переключатель канального вентилятора";
      sub = "Настенный переключатель · " + roomTxt(it.room);
      kv(dl, "Где", "в мебели, выше сушильного шкафа");
      kv(dl, "Управляет", "канальным вентилятором в постирочной");
      kv(dl, "АСУ", "не входит");
      out.push(acts, dl, ui.el("p", "fine", "По данным пользователя. Положение на плане приблизительное."));
      actionBtn(acts, "Канальный вентилятор (постирочная)", () => openHvac(it.forFan), true);
    } else {
      h2 = "Решётка вытяжки";
      sub = it.name + " · " + roomTxt(it.room);
      kv(dl, "Решётка", it.name);
      kv(dl, "Расход", "уточняется");
      out.push(dl, ui.el("p", "fine", "В чертеже подписаны расходы 10, 25 и 45 м³/ч, но к конкретным решёткам они не привязаны."));
    }
    const h = ui.el("h2", null, h2);
    h.id = "card-title";
    t.append(h, ui.el("p", "card-sub", sub));
    head.append(icon, t);
    openCard(out);
    setUrl("hvac=" + encodeURIComponent(id));
    if (!fromTap) frameBox(it.x - 28, it.y - 25, it.x + 28, it.y + 25, 0);
    else ensureVisible(it.x, it.y);
  }

  /* ---------- boot ---------- */
  Object.keys(layers).forEach((k) => {
    sheet.classList.toggle("hide-" + k, !layers[k]);
    const btn = document.querySelector('#layers [data-layer="' + k + '"]');
    if (btn) btn.setAttribute("aria-pressed", layers[k] ? "true" : "false");
  });
  $("families").style.visibility = layers.sockets ? "" : "hidden";
  updateUnderlay();
  renderHvac();
  renderRooms();
  renderLights();
  renderTech();
  renderPins();
  renderDrawer();
  renderRoomList();
  applyMargins();
  applySize();
  window.addEventListener("resize", () => {
    applyMargins();
    applySize();
  });
  fit();

  function applyQuery() {
    if (query.socket) {
      const p = ui.byId(query.socket);
      if (!p) return showBanner("Такой точки на чертеже нет.", [{ href: "plan.html", label: "Весь план" }]);
      if (!p.placed) {
        setHi({ sockets: new Set(), groups: new Set(), tech: new Set() });
        return showBanner(p.circuit + " · " + p.name + " · " + p.breaker + ". Точка на плане не читается.", [
          { href: "panel.html?breaker=" + encodeURIComponent(p.breaker), label: p.breaker },
        ]);
      }
      const s = { sockets: new Set([p.id]), groups: new Set(), tech: new Set() };
      setHi(s);
      showBanner(p.circuit + " · " + p.name + " · " + ui.familyLabel(p.family) + " · " + ui.roomName(p.room) + " · " + p.breaker, [
        { href: "panel.html?breaker=" + encodeURIComponent(p.breaker) + "&socket=" + encodeURIComponent(p.id), label: p.breaker },
      ]);
      frame([p]);
    } else if (query.breaker) highlightBreaker(query.breaker);
    else if (query.asu) highlightAsu(query.asu);
    else if (query.group) openLight(query.group);
    else if (query.groups) highlightGroups(query.groups.split(",").filter(Boolean), query.label);
    else if (query.appliance) openTech(query.appliance);
    else if (query.room) selectRoom(query.room);
    const hq = new URLSearchParams(location.search);
    (hq.get("layers") || "").split(",").forEach((k) => (k === "vent" || k === "ac") && setLayer(k, true));
    const hid = hq.get("hvac") || hq.get("ac");
    if (hid) openHvac(hid.replace(/^K(?=\d)/i, "К"));
    applyMargins();
  }
  requestAnimationFrame(applyQuery);
})();
