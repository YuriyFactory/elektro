/* Фасад щита АСУ (ЩА): данные аппаратов для общего компонента Cabinet */
(function () {
  const ui = EomUI, C = Cabinet, esc = C.esc, PEND = C.PEND;
  const L = window.LIGHT, A = L.asu, CAB = window.CABINETS.asu;
  const host = document.getElementById("cab-asu");
  if (!host) return;
  const spec = CAB.spec || [];
  const roomTxt = (n) => (n ? "п. " + n + " · " + ui.roomName(n) : "");
  const modDevs = (mid) => (mid === "DALI" ? ["DL1#1", "DL1#2"] : /^Di\d$/.test(mid) ? [mid] : []);
  const glink = (code) => {
    const g = ui.group(code);
    if (!g) return esc(code);
    return `<a href="plan.html?group=${encodeURIComponent(code)}"><b>${esc(code)}</b></a> · ${esc(g.kindLabel.replace(/\s*\(.*\)$/, ""))} · ${esc(roomTxt(g.room))} · ${esc(g.qtyText)}${g.pending.length ? " " + PEND : ""}`;
  };
  const specFor = (id) => {
    const n = parseFloat(id.replace(/^[A-Za-z]+/, ""));
    if (/^RL/.test(id)) return n <= 14 ? spec[2] : spec[3];
    if (/^SW/.test(id)) return n < 23 ? spec[4] : spec[5];
    if (id === "OT15") return spec[5];
    if (id === "Bi27") return spec[1];
    if (/^(HDR|WB-UPS|WB8)/.test(id)) return spec[0];
    return null;
  };
  const SYS = { "АСУ.ОС": "освещение", "АСУ.Шторы": "шторы", "АСУ.Отопления": "отопление" };

  function breaker(d) {
    const b = ui.asuBreaker(d.id);
    if (!b) return { title: d.label, type: "", typePending: true, pending: true, aria: d.label };
    const m = { title: b.id, type: b.type + " " + b.rating, small: b.type + " " + b.rating, desc: C.DESC[b.type] || "", rows: [], lines: [], notes: [], links: [], rel: [] };
    m.rows.push(["Фаза", b.id === "SD0" ? "3 фазы" : "L" + b.phase]);
    m.rows.push(["Система", b.system + (SYS[b.system] ? " (" + SYS[b.system] + ")" : "")]);
    m.rows.push(["Потребитель", b.consumer]);
    if (b.tableGroup) m.rows.push(["Группа в таблице", b.tableGroup]);
    if (b.room) m.rows.push(["Помещение", roomTxt(b.room)]);
    b.groups.forEach((c) => m.lines.push(glink(c)));
    if (b.feeds.length) {
      m.lines.push("<i>питание модуля, через него:</i>");
      b.feeds.forEach((c) => m.lines.push(glink(c)));
    }
    if (!m.lines.length && b.id !== "SD0" && b.consumer) m.lines.push(esc([b.tableGroup, b.consumer, roomTxt(b.room)].filter(Boolean).join(" · ")));
    const mods = new Set();
    [...b.groups, ...b.feeds].forEach((c) => {
      const g = ui.group(c);
      if (g) modDevs(g.asu.moduleId).forEach((x) => mods.add(x));
    });
    m.rel = [...mods];
    if (b.id === "QF0.1") m.rel.push("WB-UPS");
    if (b.id === "SD0") {
      m.lines.push('Питание щита АСУ приходит от щита ЩР: автомат <a href="panel.html#QF2"><b>QF2</b></a> «Ввод ЩА»');
      m.links.push(["Открыть щит ЩР → QF2", "panel.html#QF2"]);
    }
    if (b.note) m.notes.push(b.note);
    if (b.groups.length || b.feeds.length) m.links.push(["Показать на плане", "plan.html?asu=" + encodeURIComponent(b.id)]);
    m.pending = b.groups.some((c) => (ui.group(c) || { pending: [] }).pending.length);
    m.aria = b.id + ", " + m.type + ", " + b.consumer;
    return m;
  }

  function module(d) {
    const id = d.id, t = d.type;
    const m = { title: d.label || t, type: t, desc: C.DESC[t] || "", rows: [], lines: [], notes: [], links: [], rel: [] };
    const sp = specFor(id);
    if (sp) m.rows.push(["По спецификации", sp]);
    if (d.typeNote) {
      m.notes.push("Модель: " + d.typeNote + ".");
      m.typePending = true;
    }
    let mod = null;
    if (/^Di\d$/.test(id)) mod = A.modules.find((x) => x.id === id);
    if (/^DL1/.test(id)) mod = A.modules.find((x) => x.id === "DALI");
    if (mod) {
      const gs = L.groups.filter((g) => g.asu.moduleId === mod.id);
      const sup = [...new Set(gs.map((g) => g.asu.supply).filter(Boolean))];
      if (sup.length) m.rows.push(["Питание", sup.join(", ")]);
      mod.channels.forEach((c) => {
        if (!c.groups.length) m.lines.push(`<b>${esc(c.ch)}</b> · свободен`);
        c.groups.forEach((code) => {
          const g = ui.group(code);
          m.lines.push(`<b>${esc(c.ch)}</b> → ${glink(code)}${g ? " · автомат <b>" + esc(g.asu.breaker) + "</b>" : ""}`);
        });
      });
      m.rel = [...sup, ...new Set(gs.map((g) => g.asu.breaker))];
      const all = mod.channels.flatMap((c) => c.groups);
      if (all.length) m.links.push(["Показать на плане", "plan.html?groups=" + encodeURIComponent(all.join(",")) + "&label=" + encodeURIComponent((d.label || id) + " · " + t)]);
      if (mod.basis) m.notes.push(mod.basis + ".");
      if (/^DL1/.test(id)) {
        m.rel.push(id === "DL1#1" ? "DL1#2" : "DL1#1");
        m.notes.push("На фасаде два шлюза с обозначением DL1. В данных сайта каналы DALI 1 и DALI 2 не привязаны к конкретному корпусу — какой шлюз ведёт какой канал, уточняется.");
        m.notes.push("В данных: " + mod.name + ", " + mod.sub + ".");
        m.pending = true;
      }
    }
    if (/^DLPW/.test(id)) {
      m.rows.push(["По спецификации", CAB.daliSpec]);
      m.desc = "На фасаде подписан как DALI-GW2. Назначение и подключённые линии в данных сайта не указаны.";
      m.pending = true;
    }
    if (id === "WB-UPS") {
      m.rows.push(["Питание", "QF0.1 (в таблице — «UPS»)"]);
      m.rel = ["QF0.1"];
      m.linesNote = "к линиям квартиры не подключается";
    }
    if (id === "WB8") m.linesNote = "к линиям квартиры не подключается: управляет модулями щита";
    if (/^HDR15-24/.test(id)) m.notes.push("По однолинейной схеме QF1 питает шлюз DALI через блок HDR15-24. На фасаде два HDR15-24 — какой из них этот, уточняется.");
    if (/^HDR15-12/.test(id)) m.notes.push("По схеме QF62 питает блок HDR15-12 для WB-MWAC. На фасаде два HDR15-12 — какой из них этот, уточняется.");
    if (d.kind === "kontaktor") {
      m.title = "ESB20-11N";
      m.type = "ABB ESB20-11N · " + d.id.replace("ESB#", "№ ") + " из 6";
      m.desc = C.DESC["ESB20-11N"];
    }
    if (d.kind === "term" || d.kind === "tblock") {
      m.title = d.title || "Клеммы";
      m.type = d.kind === "term" ? "подпись на фасаде: " + [d.label, d.label2].filter(Boolean).join(", ") + (d.mark ? " · «" + d.mark + "»" : "") : "без подписи";
      m.desc = C.DESC[d.kind];
    }
    if (!m.lines.length && !m.linesNote) m.pending = true;
    m.aria = (d.label || m.title) + ", " + (t || m.type);
    return m;
  }

  const sysOf = (r) => {
    const b = r.d.kind === "brk" && ui.asuBreaker(r.d.id);
    return b ? b.system : "";
  };
  Cabinet.mount(host, CAB, {
    describe: (d) => (d.kind === "brk" ? breaker(d) : module(d)),
    groups: [
      { label: "Автоматы: освещение", color: "#d23a2c", match: (r) => sysOf(r) === "АСУ.ОС" },
      { label: "Автоматы: шторы", color: "#e0791a", match: (r) => sysOf(r) === "АСУ.Шторы" },
      { label: "Автоматы: отопление", color: "#b0216b", match: (r) => sysOf(r) === "АСУ.Отопления" },
      { label: "Реле и контакторы", color: "#5b5b5b", match: (r) => r.d.cat === "relay" },
      { label: "Диммеры", color: "#7b3fb0", match: (r) => r.d.cat === "dim" },
      { label: "DALI", color: "#b98100", match: (r) => r.d.cat === "dali" },
      { label: "Блоки питания", color: "#2563c9", match: (r) => r.d.cat === "psu" },
      { label: "Контроллер и модули входов", color: "#2f8a3a", match: (r) => r.d.cat === "ctrl" },
      { label: "Клеммы", color: "#333", match: (r) => r.d.cat === "term" },
    ],
    initial: () => {
      const q = ui.params();
      if (q.asu) return q.asu;
      if (q.breaker) return q.breaker;
      if (q.group) {
        const g = ui.group(q.group);
        return g ? g.asu.breaker : null;
      }
      return null;
    },
  });
})();
