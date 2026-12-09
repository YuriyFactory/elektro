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
  if (active) active = active.toUpperCase();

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
    btn.className = "line " + (b.group.startsWith("R.") ? "household" : "power");
    btn.dataset.id = b.id;
    if (active === b.id) btn.classList.add("is-on");
    const qf = document.createElement("span");
    qf.className = "qf";
    qf.textContent = b.id;
    const body = document.createElement("span");
    body.className = "body";
    const title = document.createElement("strong");
    title.textContent = ui.ratingText(b) + " · " + b.phase;
    const mid = document.createElement("span");
    mid.textContent = b.group + " · " + b.system + " · " + b.consumer;
    const low = document.createElement("span");
    low.textContent =
      "п. " + b.roomNo + " · " + b.room + " · " + b.count + " · " + b.cable + " · " + b.length +
      " · " + b.power + " · " + b.current + " · " + b.tail + " " + b.mount;
    body.append(title, mid, low);
    btn.append(qf, body);
    const label = b.id + ", " + ui.ratingText(b) + ", " + b.group + ", " + b.consumer;
    btn.setAttribute("aria-label", label + ". Показать точки на плане");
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
      title.textContent = EOM.rcd.id + " · " + EOM.rcd.device + " " + EOM.rcd.rating;
      const sub = document.createElement("span");
      sub.textContent = "вводное УЗО щита, отдельные розетки не подписаны";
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

  const on = list.querySelector(".is-on");
  if (on) on.scrollIntoView({ block: "center" });

  if (active && !ui.breakerById(active)) {
    note.hidden = false;
    note.textContent = "Автомат " + active + " на однолинейной схеме не найден.";
  }
})();
