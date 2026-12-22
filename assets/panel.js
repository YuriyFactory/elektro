(function () {
  const ui = EomUI;
  const query = ui.params();
  const list = document.getElementById("lines");
  const note = document.getElementById("from-note");
  let active = query.breaker;

  if (query.socket && !active) {
    const p = ui.byId(query.socket);
    if (p) active = p.breaker;
  }
  if (query.appliance && !active) {
    const a = ui.appliance(query.appliance);
    if (a) active = a.breaker;
  }
  if (active) active = active.toUpperCase();
  const roomSet = new Set(query.room ? ui.shrBreakersForRoom(query.room) : []);
  if (query.room) {
    note.hidden = false;
    note.textContent = "Помещение п. " + query.room + " · " + ui.roomName(query.room) + ": автоматы ЩР " + ([...roomSet].join(", ") || "—") + ".";
  }
  if (query.appliance) {
    const a = ui.appliance(query.appliance);
    note.hidden = false;
    note.textContent = a ? "С техники: " + a.device + " · " + a.brand + " " + a.model + " · " + (a.breakerText || "без автомата") : "Техника из ссылки не найдена.";
  }

  if (query.socket) {
    const p = ui.byId(query.socket);
    if (p) {
      note.hidden = false;
      note.textContent = "С точки " + p.id + " · " + p.name + (p.placed ? "" : " · точка на плане не читается");
    } else {
      note.hidden = false;
      note.textContent = "Точка из ссылки на чертеже не найдена.";
    }
  }

  EOM.breakers.forEach((b) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "line " + (b.system === "ЭОМ.РС" ? "household" : "power");
    btn.dataset.id = b.id;
    if (active === b.id) btn.classList.add("is-on");
    if (roomSet.has(b.id)) btn.classList.add("is-room");
    const qf = document.createElement("span");
    qf.className = "qf";
    qf.textContent = b.id;
    const body = document.createElement("span");
    body.className = "body";
    const title = document.createElement("strong");
    title.textContent = ui.ratingText(b) + " · " + b.phase;
    const mid = document.createElement("span");
    mid.textContent = ui.groupLabel(b) + " · " + b.system + " · " + b.consumer;
    const low = document.createElement("span");
    low.textContent =
      "п. " + b.roomNo + " · " + b.room + " · " + b.cable + " · " + b.length +
      " · " + b.power + " · " + b.current + " · " + b.tail + " " + b.mount;
    body.append(title, mid, low);
    const tech = ui.appliancesForBreaker(b.id);
    if (tech.length) {
      const t = document.createElement("span");
      t.className = "tech";
      t.textContent = "Техника: " + tech.map((a) => a.device + " " + a.brand + " " + a.model + (a.parts ? " · п. " + a.room + " " + ui.roomName(a.room) : "")).join("; ");
      body.appendChild(t);
    }
    btn.append(qf, body);
    const label = b.id + ", " + ui.ratingText(b) + ", " + ui.groupLabel(b) + ", " + b.consumer;
    btn.setAttribute("aria-label", label + (tech.length ? ", техника: " + tech.map((a) => a.device).join(", ") : "") + ". Показать точки на плане");
    btn.addEventListener("click", () => {
      location.href = "plan.html?breaker=" + encodeURIComponent(b.id);
    });
    li.appendChild(btn);
    list.appendChild(li);
    if (b.id === "QF1") {
      const qdLi = document.createElement("li");
      const qd = document.createElement("div");
      qd.className = "node";
      const box = document.createElement("div");
      const title = document.createElement("div");
      title.className = "mono";
      title.textContent = EOM.rcd.id + " · " + (EOM.rcd.protection || EOM.rcd.device + " " + EOM.rcd.rating);
      const sub = document.createElement("span");
      sub.textContent = (EOM.rcd.group ? EOM.rcd.group + " · " : "") + (EOM.rcd.consumer || "вводное УЗО щита") + " · отдельные розетки не подписаны";
      box.append(title, sub);
      qd.appendChild(box);
      qdLi.appendChild(qd);
      list.appendChild(qdLi);
    }
  });

  const peHost = document.getElementById("pe");
  EOM.pe.forEach((row) => {
    const div = document.createElement("div");
    div.className = "pe-row";
    div.textContent = row.no + " · PE · " + row.group + " · КУП · п. " + row.roomNo + " " + row.room + " · " + row.cable + " · " + row.length + " · " + row.mount;
    peHost.appendChild(div);
  });
  const spare = document.createElement("div");
  spare.className = "spare";
  spare.textContent = "Резерв";
  peHost.appendChild(spare);

  const on = list.querySelector(".is-on") || list.querySelector(".is-room");
  // прокрутка к выбранному — теперь делает фасад щита (cabinet.js)
  void on;

  if (active && active !== "QD1" && !ui.breakerById(active)) {
    note.hidden = false;
    note.textContent = "Автомат " + active + " в таблице адресации щита ЩР не найден.";
  }
})();
