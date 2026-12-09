(function () {
  const ui = EomUI;
  const viewport = document.getElementById("viewport");
  const sheet = document.getElementById("sheet");
  const pins = document.getElementById("pins");
  const rooms = document.getElementById("rooms");
  const banner = document.getElementById("banner");
  const drawer = document.getElementById("drawer");
  const drawerList = document.getElementById("drawer-list");
  const BASE = 1500;
  const ASPECT = 880 / 1100;
  let zoom = 1;
  let family = "all";
  let caps = false;
  const query = ui.params();

  function sheetWidth() {
    return BASE * zoom;
  }

  function applySize() {
    const w = sheetWidth();
    sheet.style.width = w + "px";
    sheet.style.height = w * ASPECT + "px";
    sheet.classList.toggle("show-caps", caps || zoom >= 1.9);
  }

  function renderRooms() {
    EOM.roomsOnPlan.forEach((r) => {
      const s = document.createElement("span");
      s.style.left = r.x + "%";
      s.style.top = r.y + "%";
      s.textContent = r.n;
      s.title = r.name;
      rooms.appendChild(s);
    });
  }

  function renderPins() {
    EOM.points.forEach((p) => {
      if (!p.placed) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pin " + p.family;
      b.style.left = p.x + "%";
      b.style.top = p.y + "%";
      b.dataset.id = p.id;
      b.dataset.family = p.family;
      b.dataset.breaker = p.breaker;
      const label = p.circuit + ", " + ui.familyLabel(p.family) + ", " + p.name + ", " + p.breaker;
      b.setAttribute("aria-label", label);
      b.innerHTML = ui.glyph(p.glyph) + '<span class="cap"></span>';
      b.querySelector(".cap").textContent = p.circuit;
      b.addEventListener("click", () => openPoint(p));
      pins.appendChild(b);
    });
  }

  function openPoint(p) {
    if (!p.breaker) {
      showBanner(p.circuit + " · цепь не читается", null);
      return;
    }
    const url = "panel.html?breaker=" + encodeURIComponent(p.breaker) + "&socket=" + encodeURIComponent(p.id);
    location.href = url;
  }

  function showBanner(text, href, hrefLabel) {
    banner.classList.add("show");
    banner.innerHTML = "";
    const para = document.createElement("p");
    para.textContent = text;
    banner.appendChild(para);
    if (href) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = hrefLabel || "К автомату";
      banner.appendChild(a);
    }
  }

  function applyQuery() {
    const buttons = [...pins.querySelectorAll(".pin")];
    let focus = [];
    if (query.socket) {
      const p = ui.byId(query.socket);
      if (!p) {
        showBanner("Такой точки на чертеже нет.", "plan.html", "Весь план");
        return;
      }
      if (!p.placed) {
        buttons.forEach((b) => b.classList.add("is-dim"));
        const br = ui.breakerById(p.breaker);
        showBanner(
          p.circuit + " · " + p.name + " · " + p.breaker + ". Точка на плане не читается.",
          "panel.html?breaker=" + encodeURIComponent(p.breaker),
          p.breaker
        );
        return;
      }
      buttons.forEach((b) => {
        const on = b.dataset.id === p.id;
        b.classList.toggle("is-on", on);
        b.classList.toggle("is-dim", !on);
      });
      focus = [p];
      const room = EOM.rooms[p.room] || "";
      showBanner(
        p.circuit + " · " + p.name + " · " + ui.familyLabel(p.family) + " · " + room + " · " + p.breaker,
        "panel.html?breaker=" + encodeURIComponent(p.breaker) + "&socket=" + encodeURIComponent(p.id),
        p.breaker
      );
    } else if (query.breaker) {
      const br = ui.breakerById(query.breaker);
      if (!br) {
        showBanner("Такого автомата на схеме ЩР нет.", "panel.html", "Щит");
        return;
      }
      const group = ui.pointsForBreaker(br.id);
      const placed = group.filter((p) => p.placed);
      buttons.forEach((b) => {
        const on = b.dataset.breaker === br.id;
        b.classList.toggle("is-on", on);
        b.classList.toggle("is-dim", !on);
      });
      if (!placed.length) {
        showBanner(br.id + " · " + br.group + " · " + br.consumer + ". Точка на плане не читается.", "panel.html?breaker=" + encodeURIComponent(br.id), "Схема");
        return;
      }
      focus = placed;
      showBanner(
        br.id + " · " + br.group + " · " + br.consumer + " · " + placed.length + " на плане",
        "panel.html?breaker=" + encodeURIComponent(br.id),
        "Схема"
      );
    }
    if (focus.length) requestAnimationFrame(() => frame(focus));
  }

  function frame(list) {
    const vp = viewport.getBoundingClientRect();
    const xs = list.map((p) => p.x);
    const ys = list.map((p) => p.y);
    let minX = Math.min(...xs);
    let maxX = Math.max(...xs);
    let minY = Math.min(...ys);
    let maxY = Math.max(...ys);
    const padX = Math.max(6, (maxX - minX) * 0.45 + 4);
    const padY = Math.max(6, (maxY - minY) * 0.45 + 4);
    minX = Math.max(0, minX - padX);
    maxX = Math.min(100, maxX + padX);
    minY = Math.max(0, minY - padY);
    maxY = Math.min(100, maxY + padY);
    const fracW = Math.max(0.08, (maxX - minX) / 100);
    const fracH = Math.max(0.08, (maxY - minY) / 100);
    const zoomW = (vp.width - 48) / (fracW * BASE);
    const zoomH = (vp.height - 120) / (fracH * BASE * ASPECT);
    zoom = Math.min(2.7, Math.max(vp.width < 800 ? 1.85 : 1.05, Math.min(zoomW, zoomH)));
    applySize();
    const w = sheetWidth();
    const h = w * ASPECT;
    const cx = ((minX + maxX) / 2 / 100) * w;
    const cy = ((minY + maxY) / 2 / 100) * h;
    viewport.scrollLeft = Math.max(0, cx - vp.width / 2);
    viewport.scrollTop = Math.max(0, cy - vp.height / 2);
  }

  function fit() {
    const vp = viewport.getBoundingClientRect();
    const fitW = (vp.width - 28) / BASE;
    const fitH = (vp.height - 28) / (BASE * ASPECT);
    zoom = vp.width < 800 ? Math.max(fitW, 1.05) : Math.max(0.42, Math.min(fitW, fitH));
    applySize();
    const w = sheetWidth();
    const h = w * ASPECT;
    viewport.scrollLeft = Math.max(0, (w - vp.width) / 2 + 40);
    viewport.scrollTop = Math.max(0, (h - vp.height) / 2);
  }

  function applyFamily() {
    pins.querySelectorAll(".pin").forEach((b) => {
      const hide = family !== "all" && b.dataset.family !== family;
      b.hidden = hide;
    });
  }

  function renderDrawer() {
    const groups = new Map();
    EOM.points.forEach((p) => {
      const key = p.room + "|" + (EOM.rooms[p.room] || "");
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(p);
    });
    const order = [...groups.keys()].sort((a, b) => Number(a.split("|")[0]) - Number(b.split("|")[0]));
    order.forEach((key) => {
      const [num, name] = key.split("|");
      const h = document.createElement("div");
      h.className = "group-label";
      h.textContent = num + " · " + name;
      drawerList.appendChild(h);
      groups.get(key).forEach((p) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "row";
        const dot = document.createElement("i");
        dot.className = "dot " + p.family;
        const mid = document.createElement("span");
        const title = document.createElement("b");
        title.textContent = p.circuit + "  " + p.name;
        const sub = document.createElement("small");
        sub.textContent = ui.familyLabel(p.family) + (p.callout ? " · " + p.callout : "") + " · " + p.breaker;
        mid.append(title, document.createElement("br"), sub);
        const side = document.createElement("em");
        if (!p.placed) {
          side.className = "missing";
          side.textContent = "точка на плане не читается";
        } else {
          side.textContent = p.breaker;
        }
        btn.append(dot, mid, side);
        btn.addEventListener("click", () => openPoint(p));
        drawerList.appendChild(btn);
      });
    });
  }

  document.getElementById("zoom-in").addEventListener("click", () => {
    zoom = Math.min(2.8, zoom * 1.25);
    applySize();
  });
  document.getElementById("zoom-out").addEventListener("click", () => {
    zoom = Math.max(0.45, zoom / 1.25);
    applySize();
  });
  document.getElementById("zoom-fit").addEventListener("click", fit);
  document.getElementById("caps").addEventListener("click", (ev) => {
    caps = !caps;
    ev.currentTarget.setAttribute("aria-pressed", caps ? "true" : "false");
    applySize();
  });
  document.getElementById("list-toggle").addEventListener("click", () => {
    const open = drawer.classList.toggle("show");
    document.getElementById("list-toggle").setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.querySelectorAll(".filters button").forEach((btn) => {
    btn.addEventListener("click", () => {
      family = btn.dataset.family;
      document.querySelectorAll(".filters button").forEach((b) => {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      applyFamily();
    });
  });

  const pointers = new Map();
  let pinch = null;
  viewport.addEventListener("pointerdown", (ev) => {
    if (ev.target.closest(".tools, .filters, .banner, .drawer, .pin, .list-fab")) return;
    viewport.setPointerCapture(ev.pointerId);
    pointers.set(ev.pointerId, {
      x: ev.clientX,
      y: ev.clientY,
      sx: viewport.scrollLeft,
      sy: viewport.scrollTop,
    });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom };
    }
  });
  viewport.addEventListener("pointermove", (ev) => {
    const rec = pointers.get(ev.pointerId);
    if (!rec) return;
    if (pointers.size === 1) {
      viewport.scrollLeft = rec.sx - (ev.clientX - rec.x);
      viewport.scrollTop = rec.sy - (ev.clientY - rec.y);
      return;
    }
    rec.x = ev.clientX;
    rec.y = ev.clientY;
    if (pinch) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      zoom = Math.min(2.8, Math.max(0.45, pinch.zoom * (dist / pinch.dist)));
      applySize();
    }
  });
  function endPointer(ev) {
    pointers.delete(ev.pointerId);
    if (pointers.size < 2) pinch = null;
  }
  viewport.addEventListener("pointerup", endPointer);
  viewport.addEventListener("pointercancel", endPointer);

  renderRooms();
  renderPins();
  renderDrawer();
  applySize();
  if (query.socket || query.breaker) applyQuery();
  else fit();
})();
