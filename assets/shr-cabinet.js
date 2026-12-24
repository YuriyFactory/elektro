/* Фасад щита ЩР: данные аппаратов для общего компонента Cabinet */
(function () {
  const ui = EomUI, C = Cabinet, esc = C.esc;
  const host = document.getElementById("cab-shr");
  if (!host) return;
  const NOTES = {
    QF1: "На плане силового оборудования выноска M.3.1 читается как «Ввод ЩА»; в таблице адресации — «ВВОД Щ.Р.».",
    QF2: "В таблице адресации QF2 указан как 3P.C16A. Лист устройства щита (1.8.1) тоже даёт S203 С16; прежняя однолинейная схема давала S203 С20.",
    QF3: "В таблице адресации QF3 — 2P.D-C16A, помещения 5, 8, 12, 13. На плане группа R.1.1 также включает розетку п. 1.",
    QF4: "В таблице адресации помещения 10, 11 и потребитель «РОЗЕТКИ ГАРДЕРОБНАЯ, МАСТЕР С/У»; на плане группа R.11.1 питает розетки п. 10 и п. 11.",
    QF5: "В таблице адресации «РОЗЕТКИ С/У ДЕВОЧКИ, ВОЗЛЕ КРОВАТИ, РАБОЧИЙ СТОЛ», помещения 3, 2; на плане группа R.2.1 питает розетки санузла Евы и спальни Евы.",
    QF15: "Группа К3.1 в таблице указана и у QF15, и у QF19. QF15: помещения 3 и 5, «УНИТАЗ + П.С С/У МАЛЬЧИКА+ С/У ДЕВОЧКИ, УНИТАЗ + П.С».",
    QF17: "В таблице адресации QF17 — РЕЗЕРВ. На плане силового оборудования точка K.12.1 по-прежнему подписана «Зашита от протечек».",
    QF18: "В таблице адресации QF18 — РЕЗЕРВ. На плане силового оборудования точка K.12.2 по-прежнему подписана «Бойлер».",
    QF19: "Группа К3.1 повторяется у QF15 и QF19. QF19: помещение 11, «М. С/У УНИТАЗ + П.С».",
    QF28: "В таблице адресации QF28 — РЕЗЕРВ. На плане силового оборудования точка K.7.7 по-прежнему подписана «Камин».",
    QF29: "В таблице адресации у QF29 пустой номер группы. На плане точка K.3.2 по-прежнему «Домофон» в прихожей; подсветки унитазов на плане относятся к группам NO щита АСУ.",
  };
  function breaker(d) {
    const b = ui.breakerById(d.id);
    if (!b) return { title: d.label, type: "", typePending: true, pending: true, aria: d.label };
    const rt = ui.ratingText(b);
    const m = { title: b.id, type: rt, small: rt, desc: C.DESC[b.device] || "", rows: [], lines: [], notes: [], links: [], rel: [] };
    m.rows.push(["Фаза", b.phase], ["Группа", ui.groupLabel(b)], ["Система", b.system], ["Потребитель", b.consumer], ["Помещение", "п. " + b.roomNo + " · " + b.room]);
    m.rows.push(["Кабель", b.cable + " · " + b.length], ["Нагрузка", b.power + " · " + b.current]);
    m.lines.push(`<a href="plan.html?breaker=${encodeURIComponent(b.id)}"><b>${esc(ui.groupLabel(b))}</b></a> · ${esc(b.consumer)} · п. ${esc(b.roomNo)} ${esc(b.room)}`);
    const pts = ui.pointsForBreaker(b.id);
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
        title: "QD1", type: r.protection || r.device + " " + r.rating, small: r.protection || "F204", desc: C.DESC.F204,
        rows: [["Таблица адресации", r.id + " · " + (r.protection || r.device + " " + r.rating)], ["Группа", r.group || "—"], ["Помещение", "п. " + r.roomNo + " · " + r.room], ["Потребитель", r.consumer || ""]],
        lines: [], linesNote: "вводное УЗО щита; какие линии через него идут, на листах не подписано",
        notes: ["На листе устройства щита (1.8.1) подписан «F204 63»; в таблице адресации — QD1 УЗО.АС40/0,3."], pending: true, aria: "QD1, УЗО " + (r.protection || r.device),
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
      if (q.breaker) return q.breaker === "QD1" ? "QD" : q.breaker;
      if (q.socket) { const p = ui.byId(q.socket); return p ? p.breaker : null; }
      if (q.appliance) { const a = ui.appliance(q.appliance); return a ? a.breaker : null; }
      return null;
    },
  });
})();
