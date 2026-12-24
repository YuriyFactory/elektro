/* Интерактивный фасад щита (ЩА / ЩР). Общий компонент для asu.html и panel.html.
   Геометрия — assets/cabinets.js (из source/cabinet_layout.py), данные линий — data.js / light.js. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const PEND = '<span class="tag-pending small">уточняется</span>';

  const DESC = {
    S201: "Автоматический выключатель ABB, 1 полюс: защита линии от перегрузки и короткого замыкания.",
    S203: "Автоматический выключатель ABB, 3 полюса.",
    DS201: "Дифавтомат ABB (АВДТ) 1P+N: автомат и УЗО в одном корпусе — защита от перегрузки, КЗ и утечки тока.",
    "DS203 NC": "Дифавтомат ABB 3P+N: автомат и УЗО в одном корпусе.",
    SD203: "Выключатель нагрузки ABB, 3 полюса — вводной рубильник щита (отключает весь щит, не защищает от КЗ).",
    F204: "УЗО ABB, 4 полюса (3 фазы + N): отключает при утечке тока.",
    "WB-MDM3": "Диммер Wiren Board, 3 канала: плавно регулирует яркость светильников 230 В.",
    "WB-MDALI3": "Шлюз Wiren Board WB-MDALI3: 3 канала DALI-2.",
    "WB-MAO4": "Модуль Wiren Board WB-MAO4: 4 аналоговых выхода.",
    "WB-MAI6": "Модуль Wiren Board WB-MAI6: аналоговые входы.",
    "WB-MR6C v.2": "Релейный модуль Wiren Board, 6 каналов.",
    "WB-UPS v.3": "Модуль бесперебойного питания контроллера Wiren Board.",
    "Mean Well": "Блок питания Mean Well на DIN-рейку. Точная модель на фото не читается.",
    "?": "Надпись на корпусе по фото не читается, модель не определена.",
    "WB-MR6LV/I": "Релейный модуль Wiren Board, 6 каналов, с дискретными входами.",
    "WB-MR6LV/S": "Релейный модуль Wiren Board WB-MR6LV/S, 6 каналов.",
    rail: "Металлическая перфорированная рейка в конце ряда.",
    "WB-MRWL3": "Релейный модуль Wiren Board, 3 канала, мощные реле.",
    "WB-MR6C": "Релейный модуль Wiren Board, 6 каналов.",
    "WB-MCM8": "Модуль Wiren Board: 8 дискретных входов / счётчиков импульсов — сюда подключаются выключатели.",
    "WB-MWAC v2": "Модуль Wiren Board: учёт воды и защита от протечек (датчики, краны).",
    "WBIO-DO-SSR…": "Модуль расширения Wiren Board: выходы на твердотельных реле.",
    "DALI-GW2": "Шлюз DALI: управляет светильниками по цифровой шине DALI.",
    "HDR15-12": "Блок питания Mean Well на DIN-рейку, 12 В, 15 Вт.",
    "HDR15-24": "Блок питания Mean Well на DIN-рейку, 24 В, 15 Вт.",
    "HDR30-12": "Блок питания Mean Well на DIN-рейку, 12 В, 30 Вт.",
    "WB-UPS": "Модуль бесперебойного питания контроллера Wiren Board.",
    "Wiren Board8": "Контроллер Wiren Board 8 — «мозг» автоматики: управляет всеми модулями щита по шине RS-485.",
    "ESB20-11N": "Модульный контактор ABB ESB20-11N, 20 А, контакты 1НО + 1НЗ.",
    term: "Клеммные колодки: сюда приходят кабели линий из квартиры.",
    tblock: "Клеммный блок (распределительные клеммы).",
  };
  const RU2EN = { й: "q", ц: "w", у: "e", к: "r", е: "t", н: "y", г: "u", ш: "i", щ: "o", з: "p", ф: "a", ы: "s", в: "d", а: "f", п: "g", р: "h", о: "j", л: "k", д: "l", я: "z", ч: "x", с: "c", м: "v", и: "b", т: "n", ь: "m", б: ",", ю: "." };
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/ю/g, ".")
      .replace(/[а-яё]/g, (c) => RU2EN[c] || c)
      .replace(/[\s_\-·]/g, "")
      .replace(/,/g, ".");

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ---------- рисование аппаратов ---------- */
  function screws(g, x0, x1, y, n, r) {
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const cx = x0 + w * (i + 0.5);
      el("circle", { cx, cy: y, r, class: "c-screw" }, g);
      el("path", { d: `M${cx - r * 0.55} ${y}h${r * 1.1}M${cx} ${y - r * 0.55}v${r * 1.1}`, class: "c-slot" }, g);
    }
  }
  function txt(g, x, y, s, cls, extra) {
    const t = el("text", Object.assign({ x, y, class: cls }, extra || {}), g);
    t.textContent = s;
    return t;
  }
  function fitWidth(t, maxW, charW) {
    const s = t.textContent || "";
    if (s.length * charW > maxW) {
      t.setAttribute("textLength", Math.max(4, maxW));
      t.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
    return t;
  }
  function fitTiny(g, x, w, y, s) {
    const maxW = Math.max(4, w - 2);
    const t = txt(g, x + w / 2, y, s, "c-tiny", { "text-anchor": "middle" });
    return fitWidth(t, maxW, 2.05);
  }
  function fitLabel(g, x, w, y, s) {
    const maxW = Math.max(4, w - 2);
    const t = txt(g, x + w / 2, y, s, "c-ylab", { "text-anchor": "middle" });
    return fitWidth(t, maxW, 2.45);
  }

  function drawDevice(g, d, y, h, cab) {
    const x = d.x0, w = d.x1 - d.x0;
    const k = d.kind;
    if (k === "term") {
      el("rect", { x, y, width: w, height: h, class: "c-term" }, g);
      const step = cab.id === "asu" ? 5.9 : 6;
      for (let xx = x + step / 2; xx < x + w - 1; xx += step) {
        el("rect", { x: xx - 1.4, y: y + 2, width: 2.8, height: h - 4, class: "c-rib" }, g);
        el("circle", { cx: xx, cy: y + 5, r: 1.2, class: "c-ribdot" }, g);
        el("circle", { cx: xx, cy: y + h - 5, r: 1.2, class: "c-ribdot" }, g);
      }
      if (d.mark) txt(g, x + w * 0.62, y + h * 0.62, d.mark, "c-mark");
      return;
    }
    el("rect", { x, y, width: w, height: h, class: "c-body" }, g);
    if (k === "tblock") {
      const rows = 4, pad = 6;
      el("rect", { x: x + 2, y: y + h * 0.1, width: w - 4, height: h * 0.8, class: "c-body2" }, g);
      for (let r = 0; r < rows; r++) {
        const yy = y + h * 0.27 + r * (h * 0.15);
        el("rect", { x: x + pad, y: yy - 2.6, width: w - pad * 2, height: 5.2, rx: 1.5, class: "c-trow" }, g);
        for (let xx = x + pad + 3; xx < x + w - pad - 1; xx += 4.4) el("circle", { cx: xx, cy: yy, r: 1.25, class: "c-tdot" }, g);
      }
      return;
    }
    if (k === "rail") {
      const cx = x + w / 2;
      for (let yy = y + 7; yy < y + h - 5; yy += 7) el("circle", { cx, cy: yy, r: 2.1, class: "c-tdot" }, g);
      return;
    }
    const stripeY = y + h * 0.235, stripeH = Math.max(4, h * 0.075);
    if (k === "brk" || k === "rcd" || k === "kontaktor") {
      const n = (d.poles || 1) + (d.n ? 1 : 0);
      const band = h * 0.2;
      el("line", { x1: x, y1: y + band, x2: x + w, y2: y + band, class: "c-seam" }, g);
      el("line", { x1: x, y1: y + h - band, x2: x + w, y2: y + h - band, class: "c-seam" }, g);
      if (k === "kontaktor") {
        for (const yy of [y + band / 2, y + h - band / 2]) el("rect", { x: x + 2.5, y: yy - 3.5, width: w - 5, height: 7, rx: 1, class: "c-ksq" }, g);
      } else {
        const r = Math.min(band * 0.36, (w / n) * 0.3);
        screws(g, x, x + w, y + band / 2, n, r);
        screws(g, x, x + w, y + h - band / 2, n, r);
      }
      el("rect", { x, y: stripeY, width: w, height: stripeH, class: "c-red" }, g);
      if (d.small) fitTiny(g, x, w, stripeY + stripeH - 1.2, d.small);
      if (k !== "kontaktor") el("rect", { x: x + 2, y: stripeY + stripeH + 2, width: Math.min(9, w * 0.4), height: 3.6, class: "c-black" }, g);
      if (k === "brk") {
        const hy = y + h * 0.5, hh = h * 0.16;
        el("rect", { x: x + 1.5, y: hy, width: w - 3, height: hh, class: "c-handle" }, g);
        el("rect", { x: x + w * 0.18, y: hy + hh * 0.2, width: w * 0.64, height: hh * 0.55, class: "c-handle2" }, g);
        el("rect", { x: x + 2, y: hy + hh * 0.82, width: w - 4, height: h * 0.065, class: "c-black" }, g);
      }
      if (k === "rcd") {
        const bx = x + w - 20, by = y + h * 0.5;
        el("rect", { x: bx, y: by, width: 17, height: h * 0.2, class: "c-handle" }, g);
        el("rect", { x: bx + 2, y: by + h * 0.12, width: 13, height: h * 0.065, class: "c-blue" }, g);
      }
      if (k === "kontaktor") el("circle", { cx: x + w / 2, cy: y + h * 0.62, r: 1.3, class: "c-ksq" }, g);
      const lab = k === "kontaktor" ? "ESB20" : d.label;
      const lw = Math.min(w - 3, Math.max(12, String(lab || "").length * 3.4 + 4));
      el("rect", { x: x + (w - lw) / 2, y: y + h * 0.71, width: lw, height: h * 0.075, rx: 2.5, class: "c-yellow" }, g);
      fitLabel(g, x, w, y + h * 0.71 + h * 0.075 - 1.3, lab);
      return;
    }
    // модули WB / DALI / блоки питания / контроллер
    el("rect", { x: x + w / 2 - 6, y: y - 2.2, width: 12, height: 2.2, class: "c-clip" }, g);
    el("rect", { x, y: stripeY, width: w, height: stripeH, class: "c-green" }, g);
    txt(g, x + w / 2, stripeY + stripeH - 1.3, d.type, "c-tiny", { "text-anchor": "middle" });
    el("line", { x1: x, y1: y + h * 0.83, x2: x + w, y2: y + h * 0.83, class: "c-seam faint" }, g);
  }

  function drawLabels(g, d, y, cab) {
    const x = (d.x0 + d.x1) / 2, w = d.x1 - d.x0;
    const big = cab.id === "shr" ? 13 : 11;
    if (d.kind === "term") {
      txt(g, d.x0 + 2, y - 5, d.label, "c-lsmall");
      if (d.label2) txt(g, d.x0 + w * 0.55, y - 5, d.label2, "c-lsmall");
      return;
    }
    if (d.kind === "kontaktor") {
      txt(g, 0, 0, "ESB2011N", "c-lv", { transform: `translate(${x + 4} ${y - 4}) rotate(-90)`, "font-size": 10.5 });
      return;
    }
    if (d.kind === "brk" || d.kind === "rcd") {
      txt(g, 0, 0, d.label, "c-lv", { transform: `translate(${x + big * 0.36} ${y - 5}) rotate(-90)`, "font-size": big });
      return;
    }
    if (d.toplabel) txt(g, x, y - 7, d.toplabel, "c-lt", { "text-anchor": "middle" });
    if (d.label) {
      txt(g, x, y - 20, d.label, "c-lh", { "text-anchor": "middle" });
      // имя модели 7.6px шире оценки 4.4px/знак и на узком модуле налезает на соседей; на корпусе оно уже есть
      if (d.type && d.type.length * 5.4 <= w - 4) txt(g, x, y - 7, d.type, "c-lt", { "text-anchor": "middle" });
    }
  }

  /* ---------- компонент ---------- */
  function mount(host, cab, api) {
    const devs = [];
    const byId = {};
    host.classList.add("cab");
    host.innerHTML = `
      <div class="cab-tools">
        <label class="cab-search"><span>Найти</span><input type="search" placeholder="${cab.id === "shr" ? "QF14, QD…" : "QF24, Di2, DL1…"}" autocomplete="off" spellcheck="false" aria-label="Поиск аппарата по обозначению"></label>
        <div class="cab-zoom" role="group" aria-label="Масштаб">
          <button type="button" data-z="-1" aria-label="Уменьшить">−</button><button type="button" data-z="0" aria-label="По ширине">⤢</button><button type="button" data-z="1" aria-label="Увеличить">+</button>
        </div>
        <div class="cab-legend" role="group" aria-label="Фильтр по типу аппаратов"></div>
      </div>
      <div class="cab-grid">
        <div class="cab-scroll"><div class="cab-canvas"></div></div>
        <aside class="cab-info" aria-live="polite"><div class="cab-info-in"></div></aside>
      </div>`;
    const canvas = host.querySelector(".cab-canvas");
    const scroll = host.querySelector(".cab-scroll");
    const info = host.querySelector(".cab-info");
    const infoIn = host.querySelector(".cab-info-in");
    const svg = el("svg", { viewBox: `0 0 ${cab.w} ${cab.h}`, class: "cab-svg", role: "img", "aria-label": "Фасад щита: " + cab.title }, canvas);
    // фон и рамка
    el("rect", { x: 0, y: 0, width: cab.w, height: cab.h, class: "c-bg" }, svg);
    const f = cab.frame;
    el("rect", { x: f[0], y: f[1], width: f[2] - f[0], height: f[3] - f[1], class: "c-panel" }, svg);
    el("rect", { x: f[0] + 14, y: f[1] + 14, width: f[2] - f[0] - 28, height: f[3] - f[1] - 28, class: "c-inner" }, svg);
    if (cab.head) txt(svg, cab.w / 2, 24, cab.head, "c-title", { "text-anchor": "middle" });
    txt(svg, cab.w / 2, cab.head ? 44 : 30, cab.title, "c-title", { "text-anchor": "middle" });

    const rowsG = el("g", { class: "c-rows" }, svg);
    const over = el("g", { class: "c-over" }, svg);
    const railRows = cab.rails || cab.rows.map((r) => [r.y, r.y + r.h]);
    railRows.forEach((rr, i) => {
      const rg = el("g", { class: "c-row", style: `--i:${i}` }, rowsG);
      const y0 = rr[0], h = rr[1] - rr[0];
      cab.sections.forEach((s) => {
        const ry = y0 + h * 0.3, rh = Math.min(h * 0.4, 34);
        el("rect", { x: s[0], y: ry, width: s[1] - s[0], height: rh, class: "c-rail" }, rg);
        el("rect", { x: s[0], y: ry + rh * 0.18, width: s[1] - s[0], height: rh * 0.64, class: "c-rail2" }, rg);
        for (let xx = s[0] + 20; xx < s[1] - 20; xx += 40) el("rect", { x: xx, y: ry + rh * 0.35, width: 22, height: rh * 0.3, class: "c-slotr" }, rg);
        el("rect", { x: s[0] - 3, y: ry - 2, width: 5, height: rh + 4, class: "c-railend" }, rg);
        el("rect", { x: s[1] - 2, y: ry - 2, width: 5, height: rh + 4, class: "c-railend" }, rg);
      });
      const row = cab.rows[i];
      if (!row) return;
      row.devices.forEach((d) => {
        const meta = api.describe(d);
        const g = el("g", { class: "dv k-" + d.kind + (meta.pending ? " is-pend" : ""), "data-id": d.id, tabindex: 0, role: "button", "aria-label": meta.aria }, rg);
        d.small = meta.small;
        drawDevice(g, d, row.y, row.h, cab);
        drawLabels(g, d, row.y, cab);
        el("rect", { x: d.x0, y: row.y - (d.kind === "brk" || d.kind === "rcd" || d.kind === "kontaktor" ? 40 : 28), width: d.x1 - d.x0, height: row.h + (d.kind === "brk" || d.kind === "rcd" || d.kind === "kontaktor" ? 40 : 28), class: "c-hit" }, g);
        const rec = { d, g, meta, row: i + 1, y: row.y, h: row.h, cx: (d.x0 + d.x1) / 2, cy: row.y + row.h / 2 };
        devs.push(rec);
        byId[d.id] = rec;
      });
    });

    /* легенда / фильтр */
    const legend = host.querySelector(".cab-legend");
    let filter = null;
    api.groups.forEach((gr) => {
      const n = devs.filter((r) => gr.match(r)).length;
      if (!n) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cab-chip";
      b.style.setProperty("--c", gr.color);
      b.innerHTML = `<i></i>${esc(gr.label)} <small>${n}</small>`;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        filter = filter === gr ? null : gr;
        legend.querySelectorAll(".cab-chip").forEach((c) => c.setAttribute("aria-pressed", String(c === b && !!filter)));
        devs.forEach((r) => {
          r.g.classList.toggle("is-dim", !!filter && !filter.match(r));
          r.g.classList.toggle("is-match", !!filter && filter.match(r));
        });
      });
      legend.appendChild(b);
    });

    /* подсветка, связи */
    let sel = null;
    function box(r, cls) {
      const pad = 2;
      const b = el("rect", { x: r.d.x0 - pad, y: r.y - pad, width: r.d.x1 - r.d.x0 + pad * 2, height: r.h + pad * 2, rx: 3, class: cls }, over);
      if (cls === "o-blink") setTimeout(() => b.remove(), 3000);
      return b;
    }
    function clearOver() {
      while (over.firstChild) over.removeChild(over.firstChild);
    }
    function select(id, opts) {
      opts = opts || {};
      const r = byId[id];
      devs.forEach((x) => x.g.classList.remove("is-sel", "is-rel"));
      clearOver();
      if (!r) {
        sel = null;
        info.classList.remove("open");
        renderEmpty();
        return;
      }
      sel = r;
      r.g.classList.add("is-sel");
      const rel = (r.meta.rel || []).map((x) => byId[x]).filter((x) => x && x !== r);
      rel.forEach((x, i) => {
        x.g.classList.add("is-rel");
        box(x, "o-rel");
        const x1 = r.cx, y1 = r.cy, x2 = x.cx, y2 = x.cy;
        const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 30 - Math.abs(x1 - x2) * 0.08;
        const p = el("path", { d: `M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`, class: "o-wire", style: `animation-delay:${i * 40}ms` }, over);
        p.style.setProperty("--len", Math.round(Math.hypot(x2 - x1, y2 - y1) * 1.3));
      });
      box(r, "o-sel");
      if (opts.blink) box(r, "o-blink");
      renderInfo(r, rel);
      info.classList.add("open");
      if (opts.scroll) {
        const bb = r.g.getBoundingClientRect();
        const sb = scroll.getBoundingClientRect();
        scroll.scrollBy({ left: bb.left - sb.left - sb.width / 2 + bb.width / 2, behavior: "smooth" });
        const vy = bb.top + bb.height / 2 - window.innerHeight / 2;
        if (Math.abs(vy) > window.innerHeight * 0.3) window.scrollBy({ top: vy, behavior: "smooth" });
      }
    }
    function renderEmpty() {
      infoIn.innerHTML = `<p class="cab-hint">Наведите или нажмите на аппарат на фасаде — здесь появится, что это за устройство и какие линии к нему относятся.</p>`;
    }
    function renderInfo(r, rel) {
      const m = r.meta;
      let h = `<button type="button" class="cab-close" aria-label="Закрыть">×</button>`;
      const dup = r.d.label && devs.filter((o) => o.d.label === r.d.label).length > 1;
      h += `<div class="cab-id">${esc(m.title)}${dup ? `<small class="cab-row-n"> · ряд ${r.row}</small>` : ""}</div><div class="cab-type">${esc(m.type || "")}${m.typePending ? " " + PEND : ""}</div>`;
      if (m.desc) h += `<p class="cab-desc">${esc(m.desc)}</p>`;
      if (m.rows && m.rows.length) h += `<dl class="cab-dl">${m.rows.map((x) => `<dt>${esc(x[0])}</dt><dd>${x[2] ? x[1] : esc(x[1])}</dd>`).join("")}</dl>`;
      h += `<div class="cab-sub">Линии и помещения</div>`;
      if (m.lines && m.lines.length) h += `<ul class="cab-lines">${m.lines.map((x) => `<li>${x}</li>`).join("")}</ul>`;
      else h += `<p class="cab-none">${PEND} ${esc(m.linesNote || "в данных сайта привязки к линиям нет")}</p>`;
      if (rel.length) h += `<div class="cab-sub">Связано на фасаде</div><p class="cab-rel">${rel.map((x) => `<button type="button" data-go="${esc(x.d.id)}">${esc(x.d.label || x.d.id)}${devs.filter((o) => o.d.label === x.d.label).length > 1 ? " · ряд " + x.row : ""}</button>`).join("")}</p>`;
      if (m.notes) m.notes.forEach((n) => (h += `<p class="cab-note">${esc(n)}</p>`));
      if (m.links && m.links.length) h += `<p class="cab-links">${m.links.map((l) => `<a href="${esc(l[1])}">${esc(l[0])}</a>`).join("")}</p>`;
      infoIn.innerHTML = h;
      infoIn.querySelector(".cab-close").addEventListener("click", () => select(null));
      infoIn.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => select(b.dataset.go, { blink: true, scroll: true })));
    }
    renderEmpty();

    // hover = предпросмотр (только мышь), click/tap/Enter = выбор
    let hoverBox = null;
    devs.forEach((r) => {
      r.g.addEventListener("mouseenter", () => {
        if (hoverBox) hoverBox.remove();
        hoverBox = box(r, "o-hover");
        if (!sel) renderInfo(r, []);
      });
      r.g.addEventListener("mouseleave", () => {
        if (hoverBox) hoverBox.remove();
        hoverBox = null;
        if (!sel) renderEmpty();
      });
      r.g.addEventListener("click", () => select(sel === r ? null : r.d.id));
      r.g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          select(r.d.id);
        }
      });
    });

    /* поиск */
    const input = host.querySelector(".cab-search input");
    function find(q) {
      const n = norm(q);
      if (!n) return [];
      const ex = devs.filter((r) => norm(r.d.label || r.d.id) === n || norm(r.d.id) === n || norm(r.d.id.split("#")[0]) === n);
      if (ex.length) return ex;
      return devs.filter((r) => norm(r.d.label + " " + (r.d.type || "") + " " + r.d.id).includes(n));
    }
    function blinkAll(list) {
      clearOver();
      if (sel) select(sel.d.id);
      list.forEach((r) => box(r, "o-blink"));
    }
    let tmr;
    input.addEventListener("input", () => {
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        const list = find(input.value);
        devs.forEach((r) => r.g.classList.toggle("is-dim", !!input.value.trim() && !list.includes(r)));
        if (list.length === 1) select(list[0].d.id, { blink: true, scroll: true });
        else if (list.length) blinkAll(list);
      }, 220);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const list = find(input.value);
        if (list.length) select(list[0].d.id, { blink: true, scroll: true });
      }
      if (e.key === "Escape") {
        input.value = "";
        devs.forEach((r) => r.g.classList.remove("is-dim"));
      }
    });

    /* масштаб */
    let z = 1;
    const zs = [1, 1.5, 2, 3];
    function setZ(v) {
      z = v;
      canvas.style.width = z * 100 + "%";
    }
    host.querySelectorAll(".cab-zoom button").forEach((b) =>
      b.addEventListener("click", () => {
        const k = +b.dataset.z;
        const i = zs.indexOf(z);
        setZ(k === 0 ? 1 : zs[Math.max(0, Math.min(zs.length - 1, i + k))]);
      })
    );

    /* ссылки: #QF24, ?dev=DL1 */
    function resolve(q) {
      if (!q) return null;
      if (byId[q]) return q;
      const l = find(q);
      return l.length ? l[0].d.id : null;
    }
    function fromUrl(initial) {
      const p = new URLSearchParams(location.search);
      const h = decodeURIComponent((location.hash || "").replace(/^#/, ""));
      const want = h || p.get("dev") || (initial ? api.initial && api.initial() : null);
      const id = resolve(want);
      if (id) setTimeout(() => select(id, { blink: true, scroll: true }), initial ? 650 : 0);
    }
    window.addEventListener("hashchange", () => fromUrl(false));
    fromUrl(true);
    return { select, find };
  }

  window.Cabinet = { mount, esc, PEND, DESC };
})();
