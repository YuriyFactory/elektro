/* Фасад щита АСУ (ЩА): данные аппаратов для общего компонента Cabinet */
(function () {
  const ui = EomUI, C = Cabinet, esc = C.esc, PEND = C.PEND;
  const L = window.LIGHT, A = L.asu, CAB = window.CABINETS.asu;
  const host = document.getElementById("cab-asu");
  if (!host) return;
  const spec = CAB.spec || [];
  const roomTxt = (n) => (n ? "п. " + n + " · " + ui.roomName(n) : "");
  const modDevs = (mid) => (mid === "DALI" ? ["DL1"] : /^Di\d$/.test(mid) ? [mid] : []);
  const glink = (code) => {
    const g = ui.group(code);
    if (!g) return esc(code);
    return `<a href="plan.html?group=${encodeURIComponent(code)}"><b>${esc(code)}</b></a> · ${esc(g.kindLabel.replace(/\s*\(.*\)$/, ""))} · ${esc(roomTxt(g.room))} · ${esc(g.qtyText)}${g.pending.length ? " " + PEND : ""}`;
  };
  const SYS = { "АСУ.ОС": "освещение", "АСУ.Шторы": "шторы", "АСУ.Отопления": "отопление" };

  function unreadBreaker(d) {
    const m = {
      title: "Маркировка не прочитана",
      type: (d.poles || 1) + "P",
      desc: "Автомат на фактическом фасаде. Надпись на корпусе по фото не подтверждена, поэтому обозначение из таблицы сюда не подставлено.",
      rows: [["Полюса", String(d.poles || 1)]],
      lines: [],
      notes: [d.photoNote || "Маркировка на фото не читается."],
      links: [],
      rel: [],
      pending: true,
      typePending: true,
      aria: "автомат, маркировка не прочитана",
    };
    return m;
  }

  function reserveBreaker(d) {
    return {
      title: "Резерв",
      type: (d.poles || 1) + "P",
      desc: "Однополюсный автомат на фасаде между QF60 и QF63.",
      rows: [
        ["Полюса", String(d.poles || 1)],
        ["Назначение", "Резерв"],
      ],
      lines: ["Резерв"],
      notes: ["В проекте QF61 и QF62 пока обозначены как резерв."],
      links: [],
      rel: [],
      aria: "Резерв, однополюсный автомат",
    };
  }

  function breaker(d) {
    if (d.reserve) return reserveBreaker(d);
    if (d.unread) return unreadBreaker(d);
    const b = ui.asuBreaker(d.id);
    if (!b) return unreadBreaker(d);
    const m = { title: b.id, type: b.type + " " + b.rating, small: b.rating, desc: C.DESC[b.type] || "", rows: [], lines: [], notes: [], links: [], rel: [] };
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
    if (d.photoNote) m.notes.push(d.photoNote);
    if (b.groups.length || b.feeds.length) m.links.push(["Показать на плане", "plan.html?asu=" + encodeURIComponent(b.id)]);
    m.pending = b.groups.some((c) => (ui.group(c) || { pending: [] }).pending.length);
    m.aria = b.id + ", " + m.type + ", " + b.consumer;
    return m;
  }

  function module(d) {
    const id = d.id, t = d.type;
    const m = { title: d.label && d.label !== "?" ? d.label : t === "?" ? "Модуль без читаемой надписи" : t, type: t, desc: C.DESC[t] || "", rows: [], lines: [], notes: [], links: [], rel: [] };
    if (d.photoNote) m.notes.push(d.photoNote);
    if (d.unread) {
      m.pending = true;
      m.typePending = true;
    }
    let mod = null;
    if (/^Di\d$/.test(id)) mod = A.modules.find((x) => x.id === id);
    if (id === "DL1") mod = A.modules.find((x) => x.id === "DALI");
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
      if (id === "DL1") {
        m.notes.push("В данных сайта: " + mod.name + ", " + mod.sub + ".");
        m.notes.push("На фото один шлюз. Каналы DALI 1 и DALI 2 из данных относятся к этому модулю.");
      } else {
        m.notes.push("Обозначение " + id + " в данных сайта совпадает с адресом модуля на фото.");
      }
    }
    if (id === "WB-UPS") {
      m.rows.push(["Питание", "QF0.1 (в таблице — «UPS»)"]);
      m.rel = ["QF0.1"];
      m.linesNote = "к линиям квартиры не подключается";
    }
    if (id === "WB8") m.linesNote = "к линиям квартиры не подключается: управляет модулями щита";
    if (/^MCM/.test(id)) {
      m.rows.push(["По фото", spec[4]]);
      m.linesNote = "каналы выключателей в данных сайта к адресам MCM8 не разложены";
      m.notes.push("В прежнем фасаде было 8 модулей SW19.1–SW22.2. На фото модулей WB-MCM8 больше, и адреса другие — сопоставить их с SW19–SW22 по фото нельзя.");
    }
    if (/^MR6LV/.test(id)) {
      m.rows.push(["По фото", spec[2]]);
      m.linesNote = "линии штор и входов в данных сайта к этим адресам не привязаны";
      m.notes.push("В прежнем фасаде реле были подписаны RL9–RL14. На фото адреса 9–14 есть, но это адреса модулей, а не подтверждение старых обозначений RL.");
    }
    if (/^MRWL3/.test(id)) {
      m.rows.push(["По фото", spec[3]]);
      m.linesNote = "каналы отопления в данных сайта к адресам 15–17 не привязаны";
    }
    if (/^MR6C/.test(id)) {
      m.rows.push(["По фото", spec[5]]);
      m.linesNote = "каналы реле в данных сайта к этим корпусам не привязаны";
      const rl = A.modules.find((x) => x.id === "RL26");
      if (rl) m.notes.push("В данных освещения есть модуль " + rl.name + " (" + rl.sub + "). Какой из четырёх WB-MR6C на фото ему соответствует, по адресам не видно.");
    }
    if (/^MAO4|^MAI6/.test(id)) {
      m.linesNote = "в данных освещения этот модуль не описан";
      m.pending = true;
    }
    if (d.kind === "term" || d.kind === "tblock") {
      m.title = d.title || "Клеммы";
      m.type = "подписи на фото не читаются";
      m.desc = C.DESC[d.kind];
      m.pending = true;
    }
    if (d.kind === "rail") {
      m.title = d.title || "Перфорированная рейка";
      m.type = "рейка";
      m.desc = C.DESC.rail;
      m.linesNote = "к линиям квартиры не относится";
    }
    if (!m.lines.length && !m.linesNote && !d.unread) m.pending = true;
    m.aria = (d.label && d.label !== "?" ? d.label : m.title) + ", " + (t || m.type);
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
      { label: "Реле", color: "#5b5b5b", match: (r) => r.d.cat === "relay" },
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
