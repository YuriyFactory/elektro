/* Фасад щита ЩР: данные аппаратов для общего компонента Cabinet */
(function () {
  const ui = EomUI, C = Cabinet, esc = C.esc;
  const host = document.getElementById("cab-shr");
  if (!host) return;
  const NOTES = {
    QF1: "На плане силового оборудования выноска M.3.1 читается как «Ввод ЩА», на однолинейной — «Ввод ЩР».",
    QF2: "Лист устройства щита (1.8.1) даёт S203 С16, однолинейная схема — S203 С20.",
    QF19: "На однолинейной одновременно «п. 3» и «Санузел Богдана».",
  };
  function breaker(d) {
    const b = ui.breakerById(d.id);
    if (!b) return { title: d.label, type: "", typePending: true, pending: true, aria: d.label };
    const rt = ui.ratingText(b);
    const m = { title: b.id, type: rt, small: rt, desc: C.DESC[b.device] || "", rows: [], lines: [], notes: [], links: [], rel: [] };
    m.rows.push(["Фаза", b.phase], ["Группа", b.group], ["Система", b.system], ["Потребитель", b.consumer], ["Помещение", "п. " + b.roomNo + " · " + b.room]);
    m.rows.push(["Кабель", b.cable + " · " + b.length], ["Нагрузка", b.power + " · " + b.current]);
    const pts = ui.pointsForBreaker(b.id);
    m.lines.push(`<a href="plan.html?breaker=${encodeURIComponent(b.id)}"><b>${esc(b.group)}</b></a> · ${esc(b.consumer)} · п. ${esc(b.roomNo)} ${esc(b.room)}`);
    if (pts.length) {
      const by = {};
      pts.forEach((p) => {
        const k = p.name + (p.room ? " · п. " + p.room + " " + ui.roomName(p.room) : "");
        by[k] = (by[k] || 0) + 1;
      });
      Object.keys(by).forEach((k) => m.lines.push(esc(k) + " — " + by[k] + " шт."));
    }
    ui.appliancesForBreaker(b.id).forEach((a) => m.lines.push(`Техника: <a href="plan.html?appliance=${encodeURIComponent(a.id)}">${esc(a.device + " " + a.brand + " " + a.model + (a.parts ? " · п. " + a.room + " " + ui.roomName(a.room) : ""))}</a>`));
    if (NOTES[b.id]) m.notes.push(NOTES[b.id]);
    if (b.id === "QF2") m.links.push(["Открыть щит АСУ → SD0", "asu.html#SD0"]);
    m.links.push(["Показать на плане", "plan.html?breaker=" + encodeURIComponent(b.id)]);
    m.aria = b.id + ", " + rt + ", " + b.consumer;
    return m;
  }
  function other(d) {
    if (d.kind === "rcd") {
      const r = EOM.rcd;
      return {
        title: "QD", type: r.device + " " + r.rating, small: "F204  63", desc: C.DESC.F204, rows: [["На однолинейной", r.id + " · " + r.device + " " + r.rating]],
        lines: [], linesNote: "вводное УЗО щита; какие линии через него идут, на листах не подписано",
        notes: ["На листе устройства щита (1.8.1) подписан «F204 63», на однолинейной — QD1 F204 AC40/0.3."], pending: true, aria: "QD, УЗО " + r.device,
      };
    }
    return { title: d.title || "Клеммы", type: "без подписи", desc: C.DESC.tblock, lines: [], linesNote: "назначение клемм на листе не подписано", pending: true, aria: "Клеммный блок" };
  }
  const br = (r) => r.d.kind === "brk" && ui.breakerById(r.d.id);
  Cabinet.mount(host, window.CABINETS.shr, {
    describe: (d) => (d.kind === "brk" ? breaker(d) : other(d)),
    groups: [
      { label: "Ввод и УЗО", color: "#d23a2c", match: (r) => ["QF1", "QD", "QF2"].includes(r.d.id) },
      { label: "Розеточные линии (ЭОМ.РС)", color: "#0d6b73", match: (r) => { const b = br(r); return b && b.system === "ЭОМ.РС"; } },
      { label: "Силовые линии (ЭОМ.ЭО)", color: "#b45314", match: (r) => { const b = br(r); return b && b.system === "ЭОМ.ЭО" && !["QF1", "QF2"].includes(b.id); } },
      { label: "Дифавтоматы", color: "#7b3fb0", match: (r) => { const b = br(r); return b && /^DS/.test(b.device); } },
      { label: "Клеммы", color: "#333", match: (r) => r.d.cat === "term" },
    ],
    initial: () => {
      const q = ui.params();
      if (q.breaker) return q.breaker;
      if (q.socket) { const p = ui.byId(q.socket); return p ? p.breaker : null; }
      if (q.appliance) { const a = ui.appliance(q.appliance); return a ? a.breaker : null; }
      return null;
    },
  });
})();
