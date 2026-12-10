(function () {
  const ui = EomUI;
  const L = window.LIGHT;
  const A = L.asu;
  const q = ui.params();
  const $ = (id) => document.getElementById(id);
  const note = $("from-note");
  $("cabinet").textContent = A.name + ". " + A.enclosure + ". Ввод: " + A.input + ".";
  A.notes.forEach((t) => $("notes").appendChild(ui.el("p", null, t)));

  const active = new Set();
  const activeCh = new Set();
  const roomSet = new Set();
  const qBreaker = q.breaker || q.asu;
  if (qBreaker) active.add(qBreaker);
  if (q.group) {
    const g = ui.group(q.group);
    if (g) {
      active.add(g.asu.breaker);
      activeCh.add(g.code);
      note.hidden = false;
      note.textContent = "Светильник " + g.code + " · " + g.kindLabel + " · п. " + g.room + " " + ui.roomName(g.room) + " → автомат " + g.asu.breaker + (g.asu.channel ? ", " + g.asu.module + ", " + g.asu.channel : "") + ".";
    }
  }
  if (q.room) {
    ui.asuBreakersForRoom(q.room).forEach((b) => roomSet.add(b));
    L.groups.forEach((g) => g.room === q.room && activeCh.add(g.code));
    note.hidden = false;
    note.textContent = "Помещение п. " + q.room + " · " + ui.roomName(q.room) + ": автоматы АСУ " + ([...roomSet].join(", ") || "—") + ".";
  }

  const pend = (code) => {
    const g = ui.group(code);
    return g && g.pending.length;
  };
  const groupLabel = (code) => {
    const g = ui.group(code);
    return g ? code + " · " + g.kindLabel.replace(/\s*\(.*\)$/, "") + " · " + ui.roomName(g.room) : code;
  };

  /* modules */
  A.modules.forEach((m) => {
    const box = ui.el("section", "module");
    const h = ui.el("h3", null, m.name);
    box.append(h, ui.el("p", null, m.sub + (m.basis ? ". " + m.basis : "")));
    const chans = ui.el("div", "chans");
    m.channels.forEach((c) => {
      const b = ui.el("button", "chan" + (c.groups.length ? "" : " empty"));
      b.type = "button";
      const lab = ui.el("b", null, c.ch);
      const txt = ui.el("span");
      if (!c.groups.length) txt.textContent = "свободен";
      c.groups.forEach((code, i) => {
        if (i) txt.appendChild(document.createElement("br"));
        txt.appendChild(document.createTextNode(groupLabel(code)));
        if (pend(code)) txt.appendChild(ui.el("span", "tag-pending small", "уточняется"));
      });
      b.append(lab, txt);
      if (c.groups.some((g) => activeCh.has(g))) b.classList.add("is-on");
      if (c.groups.length) {
        b.addEventListener("click", () => {
          location.href = "plan.html?groups=" + encodeURIComponent(c.groups.join(",")) + "&label=" + encodeURIComponent(m.name + " · " + c.ch);
        });
        b.setAttribute("aria-label", m.name + ", " + c.ch + ": " + c.groups.join(", ") + ". Показать на плане");
      } else b.disabled = true;
      chans.appendChild(b);
    });
    box.appendChild(chans);
    $("modules").appendChild(box);
  });

  /* breakers */
  const list = $("lines");
  A.breakers.forEach((b) => {
    const li = document.createElement("li");
    const lightLine = b.groups.length || b.feeds.length;
    const btn = ui.el("button", "line " + (lightLine ? "asu-l" : "asu-o"));
    btn.type = "button";
    btn.dataset.id = b.id;
    if (active.has(b.id)) btn.classList.add("is-on");
    if (roomSet.has(b.id)) btn.classList.add("is-room");
    const qf = ui.el("span", "qf", b.id);
    const body = ui.el("span", "body");
    const phase = b.id === "SD0" ? "3 фазы" : "фаза L" + b.phase;
    body.append(ui.el("strong", null, [b.type, b.rating].join(" ") + " · " + phase));
    body.append(ui.el("span", null, b.system + " · " + b.consumer + (b.tableGroup && !b.groups.length ? " · в таблице: " + b.tableGroup : "")));
    if (b.room) body.append(ui.el("span", null, "п. " + b.room + " · " + ui.roomName(b.room)));
    const codes = b.groups.length ? b.groups : b.feeds;
    if (codes.length) {
      const chips = ui.el("span", "chips");
      if (b.feeds.length) chips.appendChild(ui.el("span", null, "питание модуля → "));
      codes.forEach((c) => {
        const i = ui.el("i", null, c + (pend(c) ? " ?" : ""));
        if (pend(c)) i.title = "уточняется";
        chips.appendChild(i);
      });
      body.appendChild(chips);
    }
    if (b.note) body.appendChild(ui.el("span", null, b.note));
    btn.append(qf, body);
    btn.setAttribute("aria-label", b.id + ", " + b.consumer + (codes.length ? ", группы " + codes.join(", ") : "") + ". Показать на плане");
    btn.addEventListener("click", () => {
      location.href = "plan.html?asu=" + encodeURIComponent(b.id);
    });
    li.appendChild(btn);
    list.appendChild(li);
  });

  if (qBreaker && !ui.asuBreaker(qBreaker)) {
    note.hidden = false;
    note.textContent = "Автомат " + qBreaker + " на схеме АСУ не найден.";
  }
  const on = list.querySelector(".is-on") || list.querySelector(".is-room") || document.querySelector(".chan.is-on");
  if (on) requestAnimationFrame(() => on.scrollIntoView({ block: "center" }));
})();
