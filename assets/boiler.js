/* ГВС: переключение на бойлер — анимированная схема (гидравлика + электрическая схема по чертежу) */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function E(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) { return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(lerp(c1[i], c2[i], t)); }).join(",") + ")"; }
  var TSTOPS = [[10, [45, 123, 255]], [35, [138, 79, 230]], [58, [229, 57, 53]], [80, [156, 13, 23]]];
  function tempRGB(T) {
    if (T <= TSTOPS[0][0]) return TSTOPS[0][1];
    for (var i = 1; i < TSTOPS.length; i++) {
      if (T <= TSTOPS[i][0]) { var a = TSTOPS[i - 1], b = TSTOPS[i], t = (T - a[0]) / (b[0] - a[0]); return [0, 1, 2].map(function (k) { return lerp(a[1][k], b[1][k], t); }); }
    }
    return TSTOPS[TSTOPS.length - 1][1];
  }
  function tempColor(T) { var c = tempRGB(T); return "rgb(" + c.map(Math.round).join(",") + ")"; }

  /* ---------------- состояние ---------------- */
  var S = {
    mode: "normal", step: 0, playing: false, finished: false, dwell: 0,
    leak: false, leakSensor: 8, drawUser: false, drawAuto: false, speed: 1,
    T: 20, Tb: 20, v: [1, 1, 1, 0, 0, 0], pump: false, pumpW: 0, pumpAng: 0, heating: false, cut: false, resumeAfterLeak: false, hold: 0,
    seg: { cityIn: 60, hot: 60, loops: 46, ret: 32 }
  };
  var VDUR = [6, 5.5, 6.5, 6, 5.5, 6.5];   // время хода кранов, с
  var STEPS = [
    "Краны №2, №3 закрываются",
    "Краны №4, №5, №6 открываются",
    "Включается нагрев бойлера (управляемая розетка)",
    "При достижении температуры воды в бойлере 60 °C включается насос №7 (датчик NTC)",
    "Нагретая вода начинает циркулировать по контурам санузлов",
    "При падении температуры в бойлере до 30 °C насос №7 выключается до выполнения п. 4"
  ];
  function isNormal() { return S.mode === "normal" || S.step === 0; }
  function targets() {
    if (S.leak) return [0, 0, 0, 0, 0, 0];
    if (isNormal()) return [1, 1, 1, 0, 0, 0];
    var o = S.step >= 2 ? 1 : 0;
    return [1, 0, 0, o, o, o];
  }
  function draw() { return S.drawUser || S.drawAuto; }
  function heaterCmd() { return !isNormal() && !S.leak && S.step >= 3; }
  function op(i) { return S.v[i] > 0.5; }

  function goStep(n, snap) {
    S.step = n; S.dwell = 0; S.hold = 0; S.finished = false;
    S.mode = n > 0 ? "summer" : "normal";
    S.drawAuto = n === 6;
    if (n === 5 && S.T < 60) S.T = 60;
    if (n < 3) { S.cut = false; }
    if (snap) { var t = targets(); for (var i = 0; i < 6; i++) S.v[i] = t[i]; }
    if (n >= 5 && snap) { S.pump = true; S.pumpW = 1; }
  }
  function sim(dt) {
    var tg = targets(), i;
    for (i = 0; i < 6; i++) S.v[i] += clamp(tg[i] - S.v[i], -dt / VDUR[i], dt / VDUR[i]);
    var sum = !isNormal();
    // шаги
    if (S.playing && !S.leak && sum) {
      S.dwell += dt;
      var holdOk = function (c) { if (c) S.hold += dt; else S.hold = 0; return S.hold > 0.6; };
      if (S.step === 1 && holdOk(S.v[1] < 0.02 && S.v[2] < 0.02)) goStep(2);
      else if (S.step === 2 && holdOk(S.v[3] > 0.98 && S.v[4] > 0.98 && S.v[5] > 0.98)) goStep(3);
      else if (S.step === 3 && S.dwell > 1.8) goStep(4);
      else if (S.step === 4 && S.pump) goStep(5);
      else if (S.step === 5 && S.dwell > 5) goStep(6);
      else if (S.step === 6 && S.T <= 30 && !S.pump && S.dwell > 0.5) { S.drawAuto = false; S.playing = false; S.finished = true; }
    }
    // нагрев и термостат 80 °C
    if (heaterCmd()) { if (S.T >= 80) S.cut = true; else if (S.T <= 78) S.cut = false; } else S.cut = false;
    S.heating = heaterCmd() && !S.cut;
    // насос №7: включается при 60 °C, выключается при 30 °C
    var valvesOk = S.v[3] > 0.95 && S.v[4] > 0.95 && S.v[5] > 0.95;
    if (!(sum && !S.leak && S.step >= 4 && valvesOk)) S.pump = false;
    else if (S.T >= 60) S.pump = true;
    else if (S.T <= 30) S.pump = false;
    // температура
    var d = 0;
    if (S.heating) d += 5;
    if (S.pump) d -= 1.2;
    if (draw() && op(0) && op(3) && op(4)) d -= 9;
    if (!S.heating && S.T > 20) d -= isNormal() ? 2 : 0.5;
    S.T = clamp(S.T + d * dt, 10, 80);
    // крыльчатка и температуры участков
    S.pumpW += clamp((S.pump ? 1 : 0) - S.pumpW, -dt / 1.8, dt / 1.8);
    S.pumpAng += S.pumpW * 12 * dt;
    var f = flows();
    var relax = function (cur, tgt, rate) { return cur + (tgt - cur) * Math.min(1, rate * dt); };
    S.Tb = relax(S.Tb, S.T, 0.25);
    if (f.coldBoil > 0.02) S.Tb = relax(S.Tb, 12, 0.6 * f.coldBoil);
    S.Tb = Math.min(S.Tb, S.T);
    S.seg.cityIn = relax(S.seg.cityIn, isNormal() ? 60 : 15, 1.2);
    var tot = f.cF + f.bOut;
    if (tot > 0.02) S.seg.hot = relax(S.seg.hot, (f.cF * S.seg.cityIn + f.bOut * S.T) / tot, 2.5 * Math.min(1, tot));
    else S.seg.hot = relax(S.seg.hot, 18, 0.01);
    var lf = f.cF + f.bF;
    if (lf > 0.02) { S.seg.loops = relax(S.seg.loops, Math.max(12, S.seg.hot - 14), 1.4 * Math.min(1, lf)); S.seg.ret = relax(S.seg.ret, Math.max(12, S.seg.loops - 14), 1.4 * Math.min(1, lf)); }
    else { S.seg.loops = relax(S.seg.loops, 18, 0.01); S.seg.ret = relax(S.seg.ret, 18, 0.01); }
  }
  // интенсивность течения по участкам, 0…1
  function flows() {
    var cF = S.v[1] * S.v[2];
    var bF = S.pumpW * Math.min(S.v[4], S.v[5]);
    var dr = draw() ? 1 : 0;
    var coldDraw = dr * S.v[0], coldBoil = dr * S.v[0] * S.v[3];
    var bOut = Math.max(bF, dr * S.v[0] * S.v[3] * S.v[4]);
    return { cF: cF, bF: bF, bOut: bOut, coldDraw: coldDraw, coldBoil: coldBoil, fixHot: dr * Math.max(cF, bOut), fixCold: coldDraw };
  }

  /* ---------------- описания ---------------- */
  var PEND = '<span class="tag-pending small">уточняется</span>';
  var VROLE = {
    1: "ввод холодной воды (ХВС) в узел",
    2: "ГВС от города, подача",
    3: "ГВС от города, циркуляция",
    4: "холодная вода в бойлер",
    5: "горячая вода из бойлера",
    6: "возврат циркуляции в бойлер"
  };
  var VPHOTO = {
    1: "правый из трёх верхних приводов (стояк ХВС, ручка в жёлтой ткани, манометр под приводом)",
    2: "средний из трёх верхних приводов (стояк ГВС, чёрная ручка с манометром)",
    3: "левый из трёх верхних приводов (стояк ОБРАТКИ, красная ручка)",
    4: "привод у серого бачка в центре",
    5: "левый нижний привод у латунной гребёнки",
    6: "левый привод у циркуляционного насоса"
  };

  var VMODE = {
    1: ["открыт", "открыт", "закрывается"],
    2: ["открыт", "закрыт (шаг 1)", "в «Норме» закрывается, в «Лете» уже закрыт"],
    3: ["открыт", "закрыт (шаг 1)", "в «Норме» закрывается, в «Лете» уже закрыт"],
    4: ["закрыт", "открыт (шаг 2)", "закрывается"],
    5: ["закрыт", "открыт (шаг 2)", "закрывается"],
    6: ["закрыт", "открыт (шаг 2)", "закрывается"]
  };
  function vstate(i) { var p = S.v[i]; if (p > 0.97) return "открыт"; if (p < 0.03) return "закрыт"; return targets()[i] ? "открывается" : "закрывается"; }
  function onoff(b) { return b ? "включён" : "выключен"; }
  function row(k, v) { return "<dt>" + esc(k) + "</dt><dd>" + v + "</dd>"; }
  function mk(title, type, desc, rows, o) {
    o = o || {};
    return { title: title, type: type, desc: desc, rows: rows || [], notes: o.notes || [], links: o.links || [], lines: o.lines || [], act: o.act || "" };
  }
  var SENS = [null,
    "Санузел Евы", "Санузел Евы", "Санузел Богдана", "Санузел Богдана", "Гостевой санузел",
    "Гостевой санузел", "Санузел родителей", "Санузел родителей", "Санузел родителей", "Кухня, под раковиной",
    "Постирочная", "Постирочная", "Под гребёнкой (подача)", "Под гребёнкой (обратка)"];
  var SENSSHORT = [null, "Сан. Евы", "Сан. Евы", "Сан. Богдана", "Сан. Богдана", "Гостевой", "Гостевой", "Сан. родит.", "Сан. родит.", "Сан. родит.", "Кухня", "Постирочная", "Постирочная", "Гребёнка", "Гребёнка"];
  var sensorRow = function (n) { return n <= 5 ? 1 : n <= 10 ? 2 : 3; };

  function info(id) {
    var m;
    if (/^sw\d+$/.test(id)) {
      var n = +id.slice(2), r = sensorRow(n);
      var alarm = S.leak && S.leakSensor === n;
      return mk("Датчик протечки SW005", "№" + n + " из 14 · линия " + r + " из 3",
        "Датчик воды на полу (место: " + SENS[n] + "). Датчики соединены цепочками по пять, пять и четыре штуки, три цепочки заходят в контроллер WB-MWAC. Сработал любой — контроллер даёт команду перекрыть краны.",
        [row("Расположение", "<b>" + SENS[n] + "</b>"),
         row("Состояние", alarm ? "<b style=\"color:#c5362b\">ПРОТЕЧКА</b>" : "норма, сухо"),
         row("Линия", "цепочка " + r + " → вход WB-MWAC " + PEND)],
        { notes: ["Датчики стоят во всех санузлах, на кухне под раковиной, в постирочной и под гребёнками. Точное число по помещениям и принадлежность к цепочкам — уточняется; номер №1–14 введён на этой странице."],
          act: alarm ? '<button type="button" class="bl-btn" data-act="leak-off">Сбросить протечку</button>' : '<button type="button" class="bl-btn bl-alarm" data-act="leak:' + n + '">Сработал этот датчик</button>' });
    }
    if (/^c[1-6]$/.test(id)) {
      var k = +id[1], on = targets()[k - 1] > 0;
      return mk("Контактор №" + k, "ESB20-11N-06",
        "Модульный контактор. Катушку включает реле K" + k + " модуля WB-MR6C v.2 №1, а контакты подают +12 В от HDR30-12 на задвижку №" + k + ".",
        [row("Состояние", on ? "включён: подаёт 12 В на задвижку №" + k : "выключен"),
         row("Реле", "WB-MR6C v.2 №1, канал K" + k + " " + PEND),
         row("Нагрузка", "Задвижка №" + k + " (Neptun Profi Click 12В)")],
        { notes: ["Что означает подача 12 В — «открыть» или «закрыть» — на чертеже не указано. В анимации принято: контактор включён = кран открыт " + "(уточняется)."] });
    }
    if (/^v[1-6]$/.test(id)) {
      var q = +id[1], i = q - 1, md = VMODE[q];
      return mk("Задвижка №" + q, "Neptun Profi Click 12В",
        "Кран с электроприводом на 12 В. Роль в гидравлике: " + VROLE[q] + ".",
        [row("Сейчас", vstate(i) + (S.leak ? " · протечка" : "")),
         row("Режим «Норма»", md[0]), row("Режим «Лето»", md[1]), row("При протечке", md[2]),
         row("Привод на фото", esc(VPHOTO[q]) + (q <= 3 ? "" : " " + PEND)),
         row("Управление", "реле K" + q + " WB-MR6C v.2 №1 → контактор ESB20-11N-06 №" + q + " " + PEND)],
        { notes: ["Роль крана подтверждена владельцем. " + (q <= 3 ? "Три верхних привода подписаны владельцем по фото (слева ОБРАТКА, в центре ГВС, справа ХВС). Порядок K1–K6 — уточняется." : "Какой именно привод Neptun на фото соответствует крану №" + q + ", а также порядок K1–K6, — уточняется.") + " Ход крана в анимации ≈ 6 с."] });
    }
    switch (id) {
      case "QF": return mk("QF", "S201 S10", "Автоматический выключатель (ABB S201). Питает блок питания HDR30-12 и модули Wiren Board этой схемы.",
        [row("Состояние", "включён"), row("Номинал", "по обозначению на чертеже S201 S10 " + PEND), row("Откуда питание", "щит " + PEND)],
        { notes: ["На странице щита АСУ QF62 питает блок HDR15-12 для WB-MWAC. Тот же ли это автомат — уточняется."], links: [["Автомат QF62 на щите АСУ", "asu.html#QF62"]] });
      case "HDR": return mk("HDR30-12", "блок питания 12 В DC", "Преобразует 220 В в 12 В для приводов задвижек. 12 В идут на контакторы ESB20-11N-06, а через них — на краны №1–6.",
        [row("Выход", "12 В (+ красная линия)"), row("Мощность", "30 Вт по обозначению")], { notes: ["На странице щита АСУ для WB-MWAC указан HDR15-12; здесь на чертеже HDR30-12 — расхождение, уточняется."] });
      case "MWAC": return mk("WB-MWAC", "Water Leak and Meters Controller", "Контроллер протечки воды и счётчиков Wiren Board. К нему подключены 14 датчиков SW005 тремя цепочками. При срабатывании любого датчика даёт сигнал на перекрытие кранов.",
        [row("Датчики", "14 × SW005, 3 линии"), row("Сейчас", S.leak ? "<b style=\"color:#c5362b\">ПРОТЕЧКА, краны перекрываются</b>" : "протечек нет"), row("Связь", "RS-485 (зелёная линия) с WB-MR6C и WB-M1W2")],
        { notes: ["На щите АСУ в данных есть WB-MWAC v2 под обозначением Bi27 (учёт воды и контроль протечек). Тот же ли это прибор — вероятно, уточняется."], links: [["Bi27 WB-MWAC v2 на щите АСУ", "asu.html#Bi27"]] });
      case "MR1": return mk("WB-MR6C v.2 №1", "6-Channel Relay", "Шесть реле, по одному на каждую задвижку. Включённые реле запускают контакторы ESB20-11N-06 №1–6.",
        [row("Каналы K1–K6", targets().map(function (t, j) { return "K" + (j + 1) + ": " + (t ? "вкл" : "выкл"); }).join(" · ")), row("Связь", "RS-485")],
        { notes: ["Соответствие K1…K6 → кран №1…№6 принято по порядку на чертеже, уточняется."] });
      case "MR2": return mk("WB-MR6C v.2 №2", "6-Channel Relay", "Включает «Розетку на бойлер» (нагрев бойлера №8) и «Насос №7». Питание по автомату DS201 C16 AC30.",
        [row("Розетка на бойлер", heaterCmd() ? "вкл" : "выкл"), row("Насос №7", S.pump ? "вкл" : "выкл"), row("Каналы", "номера каналов розетки и насоса " + PEND)],
        { notes: ["На схеме показаны условно каналы 1 и 2."] });
      case "DS": return mk("DS201 C16 AC30", "дифференциальный автомат", "Защита цепи «Розетка на бойлер» и «Насос №7». Через него идёт 220 В на второй модуль WB-MR6C v.2.",
        [row("Характеристики", "C16, тип AC, 30 мА (по обозначению)"), row("Состояние", "включён")], { notes: ["Откуда питание — уточняется."] });
      case "socket": return mk("Розетка на бойлер", "управляемая розетка 220 В, модель уточняется", "Через неё бойлер №8 получает питание: включение розетки = нагрев бойлера.",
        [row("Питание", heaterCmd() ? "подано (реле включено)" : "снято"), row("ТЭН бойлера", S.heating ? "греет" : heaterCmd() ? "отключён регулятором при 80 °C" : "без питания"), row("При протечке", "питание 220 В выключается"), row("Модель", PEND), row("Управление", "WB-MR6C v.2 №2, канал " + PEND)],
        { notes: ["Светящаяся точка на розетке — условная визуализация «питание подано», не реальный индикатор."] });
      case "pump": return mk("Насос №7", "циркуляционный насос", "Гонит нагретую воду из бойлера по контурам санузлов. Включается при 60 °C в бойлере, выключается при 30 °C.",
        [row("Состояние", S.pump ? "работает" : "выключен"), row("Включение", "T ≥ 60 °C (датчик NTC), краны №4–6 открыты"), row("Выключение", "T ≤ 30 °C, режим «Норма» или протечка"), row("Управление", "WB-MR6C v.2 №2, канал " + PEND)]);
      case "M1W2": return mk("WB-M1W2", "Temperature Measurement Module", "Модуль измерения температуры. Передаёт температуру воды в бойлере по RS-485.",
        [row("Показание", Math.round(S.T) + " °C"), row("Датчик", "«Датчик температуры на бойлер» (NTC по описанию)")], { notes: ["Как именно NTC-датчик подключён к WB-M1W2, на чертеже не раскрыто, уточняется."] });
      case "ntc": return mk("Датчик температуры на бойлер", "NTC", "Измеряет температуру воды в бойлере. По нему включается и выключается насос №7.",
        [row("Показание", Math.round(S.T) + " °C"), row("Пороги", "60 °C — насос вкл; 30 °C — насос выкл")]);
      case "boiler": return mk("Бойлер №8", "накопительный водонагреватель", "Греет воду летом, когда нет горячей воды от города. Регулятор температуры — в нижней части бойлера.",
        [row("Температура", Math.round(S.T) + " °C"), row("Питание 220 В", heaterCmd() ? "через розетку" : "выключено"), row("ТЭН", S.heating ? "греет" : heaterCmd() ? "отключён регулятором" : "выкл"), row("Установка", "80 °C (регулятор внизу)"), row("Объём", PEND)]);
      case "loops": return mk("Контуры санузлов и гребёнки", "нержавеющие гребёнки подачи и обратки", "Справа на фото — гребёнка подачи и гребёнка обратки, от них чёрные изолированные трубы к санузлам. Горячая вода идёт по контурам санузлов (на схеме условно три). Летом их питает бойлер через насос №7, зимой — городское ГВС.",
        [row("Сейчас", (S.pump && op(4) && op(5)) ? "циркуляция от бойлера" : (isNormal() && !S.leak && op(1) && op(2)) ? "циркуляция городского ГВС" : "циркуляции нет"), row("Количество контуров", PEND)]);
      case "city": return mk("ГВС от города", "подача и циркуляция", "В режиме «Норма» горячая вода идёт от города через краны №2 и №3. Летом города нет, и краны №2, №3 закрываются.",
        [row("Сейчас", isNormal() ? "горячая вода есть" : "горячей воды нет (лето)")]);
      case "exp": return mk("Расширительный бак", "белый мембранный бак", "Гасит скачки давления при нагреве воды в бойлере.", [row("Подключение", PEND)]);
      case "flt": return mk("Фильтр и редуктор давления", "серые корпуса с манометрами", "На стояках холодной и горячей воды под приводами. В схеме переключения участвуют как часть линий кранов №1 и №2.", [row("Точное назначение", PEND)]);
      case "manC": return mk("Латунная гребёнка (холодная)", "распределительный коллектор, белые рукоятки", "Раздаёт холодную воду по помещениям; чёрные трубы в изоляции уходят вниз.", [row("Сейчас", flows().fixCold > 0.05 ? "идёт водоразбор" : "воды не движется")]);
      case "manH": return mk("Латунная гребёнка (горячая)", "распределительный коллектор, красные рукоятки", "Раздаёт горячую воду по помещениям.", [row("Температура", Math.round(S.seg.hot) + " °C"), row("Сейчас", flows().fixHot > 0.05 ? "идёт водоразбор" : "вода не движется")]);
      case "xa1": case "xa2": return mk("Привод Neptun на гребёнке", "жёлтый привод крана", "Два привода на стояках нержавеющей гребёнки справа. В схему переключения на бойлер (краны №1–6) не входят.", [row("Назначение", PEND)], { notes: ["На фото узла таких приводов восемь; в этой схеме шесть. Остальные два — другие контуры, уточняется."] });
      case "cold": return mk("Холодная вода", "ввод", "Холодная вода через кран №1; из неё же набирается бойлер (кран №4).", [row("Кран №1", vstate(0))]);
    }
    return mk(id, "", "", []);
  }

  /* ---------------- гидравлическая схема ---------------- */
  var hydHost = $("#hyd"), wireHost = $("#wire");
  var EL = {};            // id -> [элементы]
  var pipes = [];         // {fill, flows:[{el,on()}], st()}
  var wires = [];         // {el, on()}
  var bGradTop, bGradBot, vglyph = [], pumpG, boilerWater, boilerTxt, boilerCoil, hLeak, vBadges = [], leds = {}, wins = [], sensG = [], sensBox = [];
  var rafId = 0;

  function el(parent, id, attrs, label) {
    var g = E("g", { "class": "bl-el", tabindex: "0", role: "button", "data-id": id, "aria-label": label || id }, parent);
    (EL[id] = EL[id] || []).push(g);
    return g;
  }
  function hit(g, x, y, w, h, rx) {
    E("rect", { "class": "bl-hl", x: x, y: y, width: w, height: h, rx: rx || 4 }, g);
    E("rect", { x: x, y: y, width: w, height: h, fill: "transparent" }, g);
  }

  function buildHydraulic() {
    var svg = E("svg", { viewBox: "0 0 1000 480", role: "img", "aria-label": "Гидравлическая принципиальная схема: краны, бойлер, насос, контуры санузлов" }, hydHost);
    E("rect", { "class": "bl-bg", x: 0, y: 0, width: 1000, height: 480 }, svg);
    E("rect", { "class": "bl-frame", x: 4, y: 4, width: 992, height: 472 }, svg);
    E("text", { x: 16, y: 26, "class": "ht b" }, svg, "Принципиальная гидравлическая схема (составлена по описанию, не по чертежу трубопроводов)");
    var layer = E("g", null, svg);
    function pipe(d, temp, flows) {
      E("path", { "class": "hp-base", d: d }, layer);
      var f = E("path", { "class": "hp-fill", d: d }, layer);
      E("path", { "class": "hp-shine", d: d }, layer);
      var fl = (flows || []).map(function (fd) { return { el: E("path", { "class": "hp-flow", d: fd[0] }, layer), on: fd[1] }; });
      pipes.push({ fill: f, st: function () { return { c: tempColor(temp()), o: 0.92 }; }, flows: fl });
    }
    var F = flows;
    var tCold = function () { return 12; }, tCity = function () { return S.seg.cityIn; }, tHot = function () { return S.seg.hot; }, tRet = function () { return S.seg.ret; }, tTop = function () { return S.T; }, tLoops = function () { return S.seg.loops; };
    var cs = function () { return F().cF; }, tot = function () { return Math.min(1, F().cF + F().bOut); }, lp = function () { return Math.min(1, F().cF + F().bF); };
    // холодная
    pipe("M20,430 H190", tCold, [["M20,430 H190", function () { return F().coldDraw; }]]);
    pipe("M190,430 H835 V410", tCold, [["M190,430 H835 V410", function () { return F().coldDraw; }]]);
    pipe("M835,410 V370", tCold, [["M835,410 V370", function () { return F().coldBoil; }]]);
    pipe("M450,430 V462", tCold, [["M450,430 V462", function () { return F().coldDraw; }]]);
    // городское ГВС
    pipe("M20,70 H190", tCity, [["M20,70 H190", cs]]);
    pipe("M190,70 H420", tHot, [["M190,70 H420", cs]]);
    // бойлер -> J
    pipe("M835,110 V70 H740", tTop, [["M835,110 V70 H740", function () { return F().bOut; }]]);
    pipe("M740,70 H420", tHot, [["M740,70 H420", function () { return F().bOut; }]]);
    // коллектор
    pipe("M420,70 V150", tHot, [["M420,70 V150", tot]]);
    pipe("M300,150 H620", tHot, [["M420,150 H300", tot], ["M420,150 H620", tot]]);
    [330, 460, 590].forEach(function (x) {
      var d = "M" + x + ",150 V186 H" + (x - 22) + " V202 H" + (x + 22) + " V218 H" + (x - 22) + " V234 H" + (x + 22) + " V250 H" + (x - 22) + " V266 H" + x + " V330";
      pipe(d, tLoops, [[d, lp]]);
    });
    pipe("M300,330 H620", tRet, [["M620,330 H300", cs], ["M300,330 H620", function () { return F().bF; }]]);
    pipe("M300,330 H20", tRet, [["M300,330 H20", cs]]);
    pipe("M620,330 H780", tRet, [["M620,330 H780", function () { return F().bF; }]]);

    // контуры санузлов
    var lg = el(svg, "loops", null, "Контуры санузлов");
    hit(lg, 285, 168, 350, 134, 8);
    E("rect", { x: 285, y: 168, width: 350, height: 134, rx: 8, fill: "none", stroke: "#8a867e", "stroke-dasharray": "5 4" }, lg).style.pointerEvents = "none";
    E("text", { x: 292, y: 164, "class": "ht small" }, lg, "контуры санузлов (количество уточняется)");
    ["Санузел 1", "Санузел 2", "Санузел 3"].forEach(function (t, i) { E("text", { x: 330 + i * 130, y: 296, "class": "ht", "text-anchor": "middle" }, lg, t); });
    hLeak = E("g", { opacity: 0 }, svg);
    E("path", { "class": "hy-drop", d: "M460,214 q-7,12 0,16 q7,-4 0,-16 z", fill: "#2b6cf0" }, hLeak);
    E("ellipse", { cx: 460, cy: 262, rx: 28, ry: 5, fill: "rgba(43,108,240,.35)" }, hLeak);
    E("text", { x: 460, y: 126, "text-anchor": "middle", "class": "ht b", fill: "#c5362b", style: "fill:#c5362b" }, hLeak, "ПРОТЕЧКА");

    // подписи входов
    var cg = el(svg, "city", null, "ГВС от города");
    hit(cg, 12, 44, 120, 50, 4);
    E("text", { x: 20, y: 58, "class": "ht b" }, cg, "ГВС от города");
    E("text", { x: 20, y: 88, "class": "ht small" }, cg, "летом города нет");
    var cg2 = el(svg, "city", null, "ГВС от города, циркуляция");
    hit(cg2, 12, 336, 140, 28, 4);
    E("text", { x: 20, y: 350, "class": "ht small" }, cg2, "ГВС города: циркуляция");
    var cd = el(svg, "cold", null, "Холодная вода");
    hit(cd, 12, 438, 130, 30, 4);
    E("text", { x: 20, y: 452, "class": "ht b" }, cd, "Холодная вода (ввод)");
    E("text", { x: 458, y: 456, "class": "ht small" }, svg, "к санузлам (ХВС)");
    E("text", { x: 640, y: 90, "class": "ht small", "text-anchor": "middle" }, svg, "горячая из бойлера");
    E("text", { x: 660, y: 306, "class": "ht small" }, svg, "возврат в бойлер");

    // краны
    var vpos = { 1: [190, 430], 2: [190, 70], 3: [190, 330], 4: [835, 392], 5: [740, 70], 6: [735, 330] };
    var vcap = { 1: [0, 28, "ввод"], 2: [0, -30, "подача города"], 3: [0, 30, "циркул. города"], 4: [26, 4, "в бойлер"], 5: [0, -30, "из бойлера"], 6: [0, 30, "в бойлер"] };
    for (var q = 1; q <= 6; q++) {
      var p = vpos[q], g = el(svg, "v" + q, null, "Задвижка №" + q);
      g.setAttribute("transform", "translate(" + p[0] + "," + p[1] + ")");
      hit(g, -22, -26, 44, 52, 8);
      var body = E("path", { d: "M-12,-9 L12,9 V-9 L-12,9 Z", stroke: "#222", "stroke-width": 1.4, fill: "#2fa84f" }, g);
      var stem = E("line", { x1: 0, y1: 0, x2: 0, y2: -15, stroke: "#222", "stroke-width": 1.6 }, g);
      var lever = E("line", { x1: -9, y1: -15, x2: 9, y2: -15, stroke: "#222", "stroke-width": 3, "stroke-linecap": "round" }, g);
      var c = vcap[q];
      E("text", { x: c[0] === 26 ? 16 : 0, y: c[0] === 26 ? 4 : (c[1] < 0 ? -34 : 22), "text-anchor": c[0] === 26 ? "start" : "middle", "class": "ht b" }, g, "№" + q);
      E("text", { x: c[0] === 26 ? 16 : 0, y: c[0] === 26 ? 16 : (c[1] < 0 ? -22 : 33), "text-anchor": c[0] === 26 ? "start" : "middle", "class": "ht small" }, g, c[2]);
      vglyph.push({ body: body, lever: lever });
    }

    // насос №7
    pumpG = el(svg, "pump", null, "Насос №7");
    pumpG.setAttribute("transform", "translate(680,330)");
    hit(pumpG, -26, -30, 52, 62, 8);
    var pc = E("circle", { r: 18, fill: "#fff", stroke: "#222", "stroke-width": 1.6 }, pumpG);
    var imp = E("g", null, pumpG);
    [0, 120, 240].forEach(function (a) { E("path", { d: "M0,0 L0,-13 L5,-7 Z", fill: "#444", transform: "rotate(" + a + ")" }, imp); });
    E("text", { y: 32, "text-anchor": "middle", "class": "ht b" }, pumpG, "Насос №7");
    pumpG._c = pc; pumpG._imp = imp;

    // бойлер
    var bg = el(svg, "boiler", null, "Бойлер №8");
    hit(bg, 774, 104, 124, 272, 22);
    var defs = E("defs", null, bg);
    var gr = E("linearGradient", { id: "bl-grad", x1: 0, y1: 0, x2: 0, y2: 1 }, defs); bGradTop = E("stop", { offset: "0%", "stop-color": "#3b82f6" }, gr); bGradBot = E("stop", { offset: "100%", "stop-color": "#3b82f6" }, gr);
    var cp = E("clipPath", { id: "bl-clip" }, defs); E("rect", { x: 780, y: 110, width: 110, height: 260, rx: 18 }, cp);
    E("rect", { x: 780, y: 110, width: 110, height: 260, rx: 18, fill: "#fff", stroke: "#222", "stroke-width": 2 }, bg);
    boilerWater = E("rect", { x: 780, y: 110, width: 110, height: 260, "clip-path": "url(#bl-clip)", fill: "url(#bl-grad)", opacity: 0.88 }, bg);
    E("rect", { x: 780, y: 110, width: 110, height: 260, rx: 18, fill: "none", stroke: "#222", "stroke-width": 2 }, bg);
    boilerCoil = E("path", { d: "M796,336 H874 M874,336 V326 H796 V316 H874", fill: "none", stroke: "#8a8a8a", "stroke-width": 3.5, "stroke-linecap": "round" }, bg);
    E("text", { x: 835, y: 134, "text-anchor": "middle", "class": "ht b", style: "fill:#fff;paint-order:stroke;stroke:#333;stroke-width:3px" }, bg, "Бойлер №8");
    boilerTxt = E("text", { x: 835, y: 214, "text-anchor": "middle", style: "font:700 26px ui-monospace,Menlo,monospace;fill:#fff;paint-order:stroke;stroke:#333;stroke-width:4px" }, bg, "20 °C");
    E("circle", { cx: 800, cy: 250, r: 5, fill: "#1c1b18", stroke: "#fff", "stroke-width": 1.5 }, bg);
    E("text", { x: 808, y: 254, style: "font:700 10px Arial;fill:#fff;paint-order:stroke;stroke:#333;stroke-width:2.5px" }, bg, "NTC");
    E("circle", { cx: 872, cy: 356, r: 6, fill: "#eee", stroke: "#222", "stroke-width": 1.2 }, bg);
    E("path", { d: "M872,356 L876,351", stroke: "#222", "stroke-width": 1.4 }, bg);
    E("text", { x: 848, y: 366, "text-anchor": "end", "class": "ht small", style: "fill:#fff;paint-order:stroke;stroke:#333;stroke-width:2px" }, bg, "рег. 80 °C");

    // розетка
    var sg = el(svg, "socket", null, "Розетка на бойлер");
    hit(sg, 908, 180, 90, 100, 6);
    var cable = E("path", { d: "M924,215 H890", stroke: "#8a8a8a", "stroke-width": 3, "stroke-dasharray": "4 3" }, sg);
    E("rect", { x: 924, y: 190, width: 52, height: 52, rx: 5, fill: "#f7f6f0", stroke: "#9a968a", "stroke-width": 1.2 }, sg);
    E("circle", { cx: 950, cy: 216, r: 18, fill: "#fff", stroke: "#b9b5a8", "stroke-width": 1 }, sg);
    E("circle", { cx: 943, cy: 216, r: 2.6, fill: "#333" }, sg); E("circle", { cx: 957, cy: 216, r: 2.6, fill: "#333" }, sg);
    E("rect", { x: 947, y: 196, width: 6, height: 3, fill: "#999" }, sg); E("rect", { x: 947, y: 233, width: 6, height: 3, fill: "#999" }, sg);
    var gdefs = E("defs", null, sg), rg = E("radialGradient", { id: "bl-led" }, gdefs);
    E("stop", { offset: "0%", "stop-color": "#ffd27a", "stop-opacity": 0.95 }, rg); E("stop", { offset: "100%", "stop-color": "#ffd27a", "stop-opacity": 0 }, rg);
    var sglow = E("circle", { cx: 970, cy: 237, r: 13, fill: "url(#bl-led)", opacity: 0 }, sg);
    var sd = E("circle", { cx: 970, cy: 237, r: 2.4, fill: "#b8b0a0" }, sg);
    E("text", { x: 950, y: 258, "text-anchor": "middle", "class": "ht b" }, sg, "220 В");
    E("text", { x: 950, y: 270, "text-anchor": "middle", "class": "ht small" }, sg, "розетка на бойлер");
    sg._glow = sglow;
    sg._cable = cable; sg._dot = sd;

    // шкала порогов
    E("text", { x: 700, y: 400, "class": "ht small", "text-anchor": "middle" }, svg, "насос №7: вкл при 60 °C, выкл при 30 °C");
    E("text", { x: 700, y: 414, "class": "ht small", "text-anchor": "middle" }, svg, "нагрев до 80 °C (регулятор бойлера)");
  }

  /* ---------------- электрическая схема ---------------- */
  var KCOL = { v12: "#d9261c", ac: "#3a3a3a", acd: "#3a3a3a", sig: "#1f3de0", bus: "#27c93f", ntc: "#1f3de0" };
  function buildWiring() {
    var svg = E("svg", { viewBox: "0 56 1000 548", role: "img", "aria-label": "Электрическая схема переключения на бойлер" }, wireHost);
    E("rect", { "class": "bl-bg", x: 0, y: 56, width: 1000, height: 548 }, svg);
    E("rect", { "class": "bl-frame", x: 6, y: 60, width: 988, height: 540 }, svg);
    E("text", { x: 22, y: 84, "class": "bw-t", style: "font-size:22px" }, svg, "Схема переключения на бойлер");
    var wl = E("g", null, svg), dl = E("g", null, svg), ll = E("g", null, svg);
    function wire(d, kind, on, opt) {
      opt = opt || {};
      var b = E("path", { "class": "bw-w", d: d, stroke: opt.col || KCOL[kind] }, wl);
      if (opt.dash) b.setAttribute("stroke-dasharray", opt.dash);
      var o = E("path", { "class": "bw-live k-" + (opt.k || kind), d: d }, ll);
      wires.push({ el: o, on: on });
      return b;
    }
    function T(parent, x, y, s, size, o) { o = o || {}; var t = E("text", { x: x, y: y, "class": "bw-t", "text-anchor": o.a || "start", style: "font-size:" + size + "px" + (o.b ? ";font-weight:700" : "") + (o.fill ? ";fill:" + o.fill : "") }, parent, s); if (o.rot) t.setAttribute("transform", "rotate(" + o.rot + " " + x + " " + y + ")"); return t; }
    var always = function () { return true; };

    /* датчики */
    var cols = [18, 95, 172, 249, 325], rows = [198, 268, 338];
    var sg = [], n = 0;
    rows.forEach(function (y, r) {
      for (var c = r === 2 ? 1 : 0; c < 5; c++) {
        n++;
        var x = cols[c], g = el(dl, "sw" + n, null, "Датчик протечки SW005 №" + n);
        hit(g, x - 2, y - 2, 74, 68, 4);
        var box = E("rect", { "class": "bw-box", x: x, y: y, width: 70, height: 52 }, g);
        T(g, x + 6, y + 17, "Датчик", 13); T(g, x + 6, y + 31, "протечки", 13); T(g, x + 6, y + 45, "SW005", 13);
        T(g, x + 66, y + 10, "№" + n, 8, { a: "end", fill: "#888" });
        T(g, x + 35, y + 62, SENSSHORT[n], 8.5, { a: "middle", fill: "#555" });
        sensG[n] = g; sensBox[n] = box;
        if (c < 4) wire("M" + (x + 70) + "," + (y + 26) + " H" + (cols[c + 1]), "sig", function () { return false; }, { col: "#444" });
      }
    });
    wire("M53,250 V268", "sig", function () { return false; }, { col: "#444" });
    // линии к WB-MWAC
    rows.forEach(function (y, r) {
      var yc = y + 26;
      var red = "M395," + (yc - 5) + " H" + (405 + r * 8) + " V" + (205 - r * 3) + " H" + (472 + r * 8) + " V215";
      var blu = "M395," + (yc + 5) + " H" + (432 + r * 8) + " V" + (209 - r * 3) + " H" + (500 + r * 8) + " V215";
      var alarm = function () { return S.leak && sensorRow(S.leakSensor) === r + 1; };
      wire(red, "v12", alarm, { k: "alarm", col: "#d9261c" });
      wire(blu, "sig", alarm, { k: "alarm" });
      for (var c = (r === 2 ? 4 : 5); c-- > 0;) {}
    });
    T(svg, 22, 190, "14 датчиков протечки, три цепочки", 9, { fill: "#666" });

    /* QF, HDR, шины */
    var qg = el(dl, "QF", null, "QF S201 S10"); hit(qg, 476, 88, 42, 70, 3);
    E("rect", { "class": "bw-body", x: 480, y: 92, width: 34, height: 62, rx: 2 }, qg);
    E("rect", { "class": "bw-red", x: 480, y: 98, width: 34, height: 7 }, qg);
    E("rect", { "class": "bw-dark", x: 486, y: 110, width: 22, height: 18 }, qg);
    E("rect", { "class": "bw-yel", x: 485, y: 132, width: 24, height: 10 }, qg);
    T(qg, 497, 140, "QF", 8, { a: "middle" });
    T(svg, 474, 154, "S201 S10", 12, { rot: -90 }); T(svg, 474, 100, "QF", 12, { rot: -90 });
    var hg = el(dl, "HDR", null, "HDR30-12"); hit(hg, 532, 88, 38, 70, 3);
    E("rect", { "class": "bw-dark", x: 536, y: 92, width: 30, height: 60, rx: 2 }, hg);
    E("rect", { x: 541, y: 100, width: 20, height: 22, fill: "#888" }, hg);
    T(hg, 551, 140, "12 В", 8, { a: "middle", fill: "#fff" });
    T(svg, 532, 154, "HDR30-12", 12, { rot: -90 });
    wire("M496,70 V92", "ac", always, { col: "#d9261c", k: "ac" });
    T(svg, 502, 76, "~220 В", 9, { fill: "#666" });
    wire("M490,154 V172 H800", "ac", always, { col: "#444" });
    wire("M506,154 V179 H810", "acd", always, { col: "#444", dash: "7 3 2 3", k: "ac" });
    wire("M542,152 V172", "ac", always, { col: "#444" });
    wire("M550,152 V179", "acd", always, { col: "#444", dash: "7 3 2 3", k: "ac" });
    T(svg, 806, 170, "L", 12); T(svg, 816, 177, "N", 12);
    // питание модулей (условно)
    var cxs = [0, 1, 2, 3, 4, 5].map(function (i) { return Math.round(652 + 26.2 * i); });
    wire("M559,152 V162 H" + cxs[5], "v12", always);
    T(svg, 574, 159, "+12 В", 9, { fill: "#a32018" });

    /* модули Wiren Board */
    function wb(id, x, y, w, h, name, sub, extra) {
      var g = el(dl, id, null, name); hit(g, x - 3, y - 3, w + 6, h + 6, 4);
      E("rect", { "class": "bw-body", x: x, y: y, width: w, height: h, rx: 2, fill: "#ececec" }, g);
      E("rect", { "class": "bw-dark", x: x + 2, y: y + 2, width: w - 4, height: 11, rx: 1 }, g);
      E("rect", { "class": "bw-dark", x: x + 2, y: y + h - 14, width: w - 4, height: 12, rx: 1 }, g);
      E("rect", { "class": "bw-green", x: x + 2, y: y + 38, width: w - 4, height: 3 }, g);
      E("circle", { "class": "bw-green", cx: x + 11, cy: y + 26, r: 5 }, g);
      T(g, x + w / 2 + 3, y + 54, name, 7.5, { a: "middle", b: true });
      sub.forEach(function (s, i) { T(g, x + w / 2, y + 63 + i * 7, s, 5.6, { a: "middle" }); });
      if (extra) extra(g, x, y, w, h);
      return g;
    }
    var mw = wb("MWAC", 465, 215, 66, 102, "WB-MWAC", ["Water Leak and", "Meters Controller"], function (g, x, y) {
      T(g, x + 6, y + 10, "S1 S2 S3", 5, { fill: "#fff" });
      leds.mwac = E("circle", { "class": "bw-led on", cx: x + 56, cy: y + 26, r: 3 }, g);
    });
    var m1 = wb("MR1", 540, 215, 62, 102, "WB-MR6C v.2", ["6-Channel Relay"], function (g, x, y) {
      T(g, x + 3, y + 10, "K1 K2 K3 C1", 4.2, { fill: "#fff" }); T(g, x + 34, y + 10, "C2 K4 K5 K6", 4.2, { fill: "#fff" });
      leds.r1 = [];
      for (var i = 0; i < 6; i++) { leds.r1.push(E("circle", { "class": "bw-led", cx: x + 9 + i * 9, cy: y + 82, r: 2.6 }, g)); T(g, x + 9 + i * 9, y + 90, "" + (i + 1), 4.5, { a: "middle" }); }
    });
    var m2 = wb("MR2", 892, 215, 62, 102, "WB-MR6C v.2", ["6-Channel Relay"], function (g, x, y) {
      T(g, x + 3, y + 10, "K1 K2 K3 C1", 4.2, { fill: "#fff" }); T(g, x + 34, y + 10, "C2 K4 K5 K6", 4.2, { fill: "#fff" });
      leds.r2 = [];
      for (var i = 0; i < 6; i++) { leds.r2.push(E("circle", { "class": "bw-led", cx: x + 9 + i * 9, cy: y + 82, r: 2.6 }, g)); T(g, x + 9 + i * 9, y + 90, "" + (i + 1), 4.5, { a: "middle" }); }
    });

    /* контакторы */
    cxs.forEach(function (cx, i) {
      var g = el(dl, "c" + (i + 1), null, "Контактор ESB20-11N-06 №" + (i + 1)); hit(g, cx - 12, 228, 24, 80, 3);
      E("rect", { "class": "bw-body", x: cx - 9, y: 232, width: 18, height: 72, rx: 1.5 }, g);
      E("rect", { "class": "bw-dark", x: cx - 9, y: 232, width: 18, height: 9 }, g);
      E("rect", { "class": "bw-dark", x: cx - 9, y: 295, width: 18, height: 9 }, g);
      E("rect", { "class": "bw-red", x: cx - 7, y: 247, width: 14, height: 6 }, g);
      wins[i] = E("rect", { "class": "bw-win", x: cx - 7, y: 270, width: 14, height: 9, rx: 1 }, g);
      T(g, cx, 262, "" + (i + 1), 7, { a: "middle" });
    });
    T(svg, 637, 306, "ESB20-11N-06", 12, { rot: -90 }); T(svg, 806, 306, "ESB20-11N-06", 12, { rot: -90 });

    /* сигналы реле → катушки */
    var xK = [545, 551, 557, 585, 591, 597];
    for (var i = 0; i < 6; i++) {
      (function (i) {
        var ly = 207 - 3 * i;
        wire("M" + xK[i] + ",215 V" + ly + " H" + (cxs[i] - 5) + " V232", "sig", function () { return targets()[i] > 0; });
        wire("M" + cxs[i] + ",162 V232", "v12", always);
        var dd = ["M" + cxs[i] + ",304 V428", "M" + cxs[i] + ",304 V491 H670", "M" + cxs[i] + ",304 V545 H670", "M" + cxs[i] + ",304 V545 H779", "M" + cxs[i] + ",304 V491 H779", "M" + cxs[i] + ",304 V428"][i];
        wire(dd, "v12", function () { return targets()[i] > 0; });
        var bx = cxs[i], by = 366;
        E("path", { d: "M" + (bx - 6) + "," + (by + 6) + " l12,-8 M" + (bx - 6) + "," + (by + 11) + " l12,-8", stroke: "#222", "stroke-width": 1, fill: "none" }, svg);
      })(i);
    }
    /* RS-485 / питание модулей */
    var busOn = function () { return true; };
    wire("M470,318 V325 H925", "bus", busOn);
    wire("M548,318 V325", "bus", busOn); wire("M898,318 V325", "bus", busOn);
    wire("M470,325 V450 H478", "bus", busOn);
    T(svg, 620, 342, "RS-485 и питание модулей (подробности уточняются)", 8.5, { fill: "#1e8f35" });

    /* WB-M1W2 и датчик */
    var mg = el(dl, "M1W2", null, "WB-M1W2"); hit(mg, 474, 408, 50, 86, 3);
    E("rect", { "class": "bw-body", x: 478, y: 412, width: 40, height: 76, rx: 2, fill: "#ececec" }, mg);
    E("rect", { "class": "bw-dark", x: 480, y: 414, width: 36, height: 8 }, mg);
    E("rect", { "class": "bw-dark", x: 480, y: 474, width: 36, height: 12 }, mg);
    E("rect", { "class": "bw-green", x: 480, y: 440, width: 36, height: 2.5 }, mg);
    T(mg, 498, 456, "WB-M1W2", 6.5, { a: "middle", b: true });
    T(mg, 498, 463, "Temperature", 4.2, { a: "middle" }); T(mg, 498, 468, "Measurement Module", 4.2, { a: "middle" });
    wire("M486,488 V520", "ntc", always); wire("M494,488 V520", "v12", always, { col: "#d9261c" });
    var ng = el(dl, "ntc", null, "Датчик температуры на бойлер"); hit(ng, 416, 516, 108, 70, 3);
    E("rect", { "class": "bw-box", x: 420, y: 520, width: 100, height: 62 }, ng);
    T(ng, 426, 538, "Датчик", 13); T(ng, 426, 553, "температуры", 13); T(ng, 426, 568, "на бойлер", 13);
    leds.ntc = T(ng, 514, 578, "20 °C", 10, { a: "end", b: true, fill: "#1f3de0" });

    /* DS201 и реле №2 */
    var dg = el(dl, "DS", null, "DS201 C16 AC30"); hit(dg, 888, 86, 62, 94, 3);
    E("rect", { "class": "bw-body", x: 893, y: 90, width: 52, height: 84, rx: 2 }, dg);
    E("rect", { "class": "bw-red", x: 893, y: 98, width: 52, height: 7 }, dg);
    E("rect", { "class": "bw-dark", x: 900, y: 112, width: 38, height: 22 }, dg);
    E("rect", { "class": "bw-yel", x: 900, y: 148, width: 24, height: 10 }, dg);
    T(svg, 886, 176, "DS201 C16 AC30", 12, { rot: -90 });
    T(svg, 920, 76, "~220 В", 9, { a: "middle", fill: "#666" });
    wire("M919,72 V90", "ac", always, { col: "#d9261c", k: "ac" });
    wire("M921,174 V215", "acd", always, { col: "#444", dash: "7 3 2 3", k: "ac" });
    wire("M899,215 V200 H856 V363 H882", "acd", function () { return heaterCmd(); }, { col: "#444", dash: "7 3 2 3", k: "ac" });
    wire("M909,215 V194 H846 V402 H868", "acd", function () { return S.pump; }, { col: "#444", dash: "7 3 2 3", k: "ac" });
    var sk = el(dl, "socket", null, "Розетка на бойлер"); hit(sk, 878, 340, 76, 50, 3);
    E("rect", { "class": "bw-box", x: 882, y: 344, width: 68, height: 40 }, sk);
    T(sk, 888, 360, "Розетка", 13); T(sk, 888, 376, "на бойлер", 13);
    var pk = el(dl, "pump", null, "Насос №7"); hit(pk, 864, 388, 90, 30, 3);
    E("rect", { "class": "bw-box", x: 868, y: 392, width: 82, height: 22 }, pk);
    T(pk, 874, 408, "Насос №7", 13);
    T(svg, 952, 424, "к бойлеру №8 и насосу №7", 8, { a: "end", fill: "#666" });

    /* задвижки */
    var vb = { 1: [525, 428, 145], 2: [525, 473, 145], 3: [525, 527, 145], 6: [779, 428, 142], 5: [779, 473, 142], 4: [779, 527, 142] };
    for (var q = 1; q <= 6; q++) {
      var b = vb[q], g = el(dl, "v" + q, null, "Задвижка №" + q); hit(g, b[0] - 3, b[1] - 3, b[2] + 6, 44, 3);
      E("rect", { "class": "bw-box", x: b[0], y: b[1], width: b[2], height: 38 }, g);
      T(g, b[0] + 6, b[1] + 15, "Задвижка №" + q, 13); T(g, b[0] + 6, b[1] + 31, "Neptun Profi Click 12В", 13);
      var bd = E("circle", { cx: b[0] + b[2] - 12, cy: b[1] + 11, r: 5, "class": "bw-vstat-open" }, g);
      vBadges.push(bd);
    }

    /* легенда */
    var lg = E("g", null, svg), ly = 440;
    T(lg, 22, ly - 8, "Обозначения", 11, { b: true });
    [["#d9261c", "красная — +12 В и фаза", ""], ["#444", "серая сплошная — L, штрих — N и 220 В", "7 3 2 3"], ["#1f3de0", "синяя — сигнал датчиков и реле", ""], ["#27c93f", "зелёная — RS-485 и питание модулей", ""]].forEach(function (l, i) {
      var yy = ly + 8 + i * 16;
      E("path", { d: "M22," + yy + " H56", stroke: l[0], "stroke-width": 2, "stroke-dasharray": l[2] || "none" }, lg);
      T(lg, 62, yy + 4, l[1], 10.5);
    });
    var gl = ly + 76;
    E("path", { d: "M22," + gl + " H56", stroke: "#ff3b1f", "stroke-width": 2.6, "stroke-dasharray": "5 7", style: "filter:drop-shadow(0 0 3px #ff3b1f)" }, lg);
    T(lg, 62, gl + 4, "светящаяся бегущая — линия под током сейчас", 10.5);
    T(lg, 22, 596, "Позиции без данных на чертеже помечены «уточняется»", 9.5, { fill: "#666" });
  }

  /* ---------------- отрисовка кадра ---------------- */
  var chipsHost = $("#s-chips"), msgEl = $("#s-msg"), tempEl = $("#s-temp"), tempFill = $("#s-temp-fill"), stepLis = [];
  function setCls(e, c, on) { if (e) e.classList.toggle(c, !!on); }
  function render() {
    var tg = targets();
    // краны
    for (var i = 0; i < 6; i++) {
      var p = S.v[i], col = p > 0.97 ? "#2fa84f" : p < 0.03 ? "#d9362b" : "#f59e0b";
      vglyph[i].body.setAttribute("fill", col);
      vglyph[i].lever.setAttribute("transform", "rotate(" + Math.round((1 - p) * 90) + " 0 -15)");
      var bd = vBadges[i];
      if (bd) { bd.setAttribute("fill", col); bd.style.fill = col; }
    }
    // трубы
    pipes.forEach(function (pp) {
      var s = pp.st(); pp.fill.setAttribute("stroke", s.c); pp.fill.setAttribute("opacity", s.o);
      pp.flows.forEach(function (f) { f.el.style.opacity = Math.min(1, f.on() * 1.3).toFixed(2); });
    });
    // бойлер
    var bc = tempColor(S.T);
    bGradTop.setAttribute("stop-color", bc); bGradBot.setAttribute("stop-color", tempColor(S.Tb));
    boilerTxt.textContent = Math.round(S.T) + " °C";
    boilerCoil.setAttribute("stroke", S.heating ? "#ff3b1f" : heaterCmd() ? "#e0a030" : "#8a8a8a");
    boilerCoil.style.filter = S.heating ? "drop-shadow(0 0 4px #ff3b1f)" : "none";
    // насос
    pumpG._c.setAttribute("fill", S.pumpW > 0.05 ? "#c9f2d3" : "#fff");
    pumpG._c.setAttribute("stroke", S.pumpW > 0.05 ? "#1d7a3a" : "#222");
    pumpG._imp.setAttribute("transform", "rotate(" + ((S.pumpAng * 57.3) % 360).toFixed(1) + ")");
    // розетка (гидравлика)
    var sg = EL.socket[0];
    sg._dot.setAttribute("fill", heaterCmd() ? "#ffe9a8" : "#b8b0a0"); sg._glow.setAttribute("opacity", heaterCmd() ? (0.75 + 0.25 * Math.sin(performance.now() / 500)).toFixed(2) : 0);
    sg._cable.setAttribute("stroke", S.heating ? "#ff7a00" : heaterCmd() ? "#e0a030" : "#8a8a8a");
    hLeak.setAttribute("opacity", S.leak ? 1 : 0);
    // электрические провода
    wires.forEach(function (w) { w.el.classList.toggle("on", !!w.on()); });
    leds.r1.forEach(function (l, i) { l.classList.toggle("on", tg[i] > 0); });
    leds.r2[0].classList.toggle("on", heaterCmd()); leds.r2[1].classList.toggle("on", S.pump);
    leds.ntc.textContent = Math.round(S.T) + " °C";
    wins.forEach(function (w, i) { w.classList.toggle("on", tg[i] > 0); });
    for (var s = 1; s <= 14; s++) {
      var a = S.leak && S.leakSensor === s;
      sensG[s].classList.toggle("blink", a); sensBox[s].classList.toggle("alarm", a);
    }
    // панель состояния
    tempEl.textContent = Math.round(S.T) + " °C";
    tempFill.style.width = clamp(S.T, 0, 100) + "%"; tempFill.style.background = bc;
    var chips = "";
    for (var k = 0; k < 6; k++) { var st = S.v[k] > 0.97 ? "on" : S.v[k] < 0.03 ? "" : "warn"; chips += '<span class="bl-chip ' + st + '"><i></i>№' + (k + 1) + ' <b>' + (S.v[k] > 0.97 ? "откр." : S.v[k] < 0.03 ? "закр." : "ход") + "</b></span>"; }
    chips += '<span class="bl-chip ' + (S.pump ? "on" : "") + '"><i></i>Насос №7 <b>' + (S.pump ? "вкл" : "выкл") + "</b></span>";
    chips += '<span class="bl-chip ' + (S.heating ? "on" : heaterCmd() ? "warn" : "") + '"><i></i>Розетка бойлера <b>' + (heaterCmd() ? (S.heating ? "вкл" : "вкл, 80 °C") : "выкл") + "</b></span>";
    if (chipsHost._k !== chips) { chipsHost.innerHTML = chips; chipsHost._k = chips; }
    // сообщение
    var msg, alarm = false;
    if (S.leak) { alarm = true; msg = isNormal() ? "ПРОТЕЧКА (датчик №" + S.leakSensor + "). Краны №1, 2, 3 перекрываются." : "ПРОТЕЧКА (датчик №" + S.leakSensor + "). Краны №1, 4, 5, 6 перекрываются, насос №7 выключен, питание бойлера 220 В отключено."; }
    else if (isNormal()) msg = "Режим «Норма»: краны №1, 2, 3 открыты; №4, 5, 6 закрыты; насос №7 и бойлер №8 выключены. Горячая вода идёт от города.";
    else if (S.finished) msg = "Шаги пройдены. Нагрев продолжается: при 60 °C насос №7 включится снова (п. 4), бойлер греется до 80 °C. Нажмите «Водоразбор», чтобы снова остудить воду.";
    else msg = "Шаг " + S.step + ". " + STEPS[S.step - 1] + "." + (S.step === 3 || S.step === 4 ? " Температура: " + Math.round(S.T) + " °C." : S.step === 6 ? " Идёт водоразбор, температура: " + Math.round(S.T) + " °C." : "");
    if (S.mode === "summer" && !S.playing && !S.leak && !S.finished && S.step > 0) msg += " (пауза)";
    if (msgEl._m !== msg) { msgEl.textContent = msg; msgEl._m = msg; }
    setCls(msgEl, "alarm", alarm);
    // список шагов
    stepLis.forEach(function (li, i) {
      var n = i + 1;
      li.classList.toggle("cur", !isNormal() && S.step === n && !S.finished);
      li.classList.toggle("done", !isNormal() && (S.step > n || (S.finished && S.step === n)));
    });
    // кнопки
    setBtn("b-normal", isNormal() && !S.leak ? "true" : "false");
    setBtn("b-summer", !isNormal() ? "true" : "false");
    setBtn("b-leak", S.leak ? "true" : "false");
    $("#b-leak").textContent = S.leak ? "Сбросить протечку" : "Протечка";
    $("#b-play").textContent = S.playing ? "Пауза ❚❚" : (S.finished || isNormal() ? "Пуск ▶" : "Дальше ▶");
    $("#b-draw").checked = S.drawUser;
    $("#b-prev").disabled = isNormal();
    $("#b-next").disabled = S.step >= 6;
    updateInfo();
  }
  function setBtn(id, v) { var b = $("#" + id); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); }

  /* ---------------- карточка ---------------- */
  var infoBox = $("#bl-info"), infoBody = $("#bl-info-body");
  var selId = null, pinned = false, hooks = { select: [], frame: [], view: [], reset: [] };
  function infoHTML(id) {
    var d = info(id);
    var h = '<div class="cab-id">' + esc(d.title) + "</div>";
    if (d.type) h += '<div class="cab-type">' + esc(d.type) + "</div>";
    if (d.desc) h += '<p class="cab-desc">' + esc(d.desc) + "</p>";
    if (d.rows.length) h += '<dl class="cab-dl">' + d.rows.join("") + "</dl>";
    if (d.act) h += '<p style="margin:8px 0 0">' + d.act + "</p>";
    d.notes.forEach(function (n) { h += '<p class="cab-note">' + n + "</p>"; });
    if (d.links.length) h += '<p class="cab-links">' + d.links.map(function (l) { return '<a href="' + l[1] + '">' + esc(l[0]) + "</a>"; }).join("") + "</p>";
    return h;
  }
  function updateInfo() {
    if (!selId) return;
    var h = infoHTML(selId);
    if (infoBody._h !== h) { infoBody.innerHTML = h; infoBody._h = h; }
  }
  function select(id, pin) {
    Object.keys(EL).forEach(function (k) { EL[k].forEach(function (g) { g.classList.toggle("sel", k === id); }); });
    selId = id; pinned = !!pin; infoBody._h = null; updateInfo(); hooks.select.forEach(function (f) { f(id); });
    if (pin) infoBox.classList.add("open");
  }
  function clearSel() { hooks.select.forEach(function (f) { f(null); }); selId = null; pinned = false; Object.keys(EL).forEach(function (k) { EL[k].forEach(function (g) { g.classList.remove("sel"); }); }); infoBox.classList.remove("open"); infoBody.innerHTML = '<p class="cab-hint">Наведите курсор или нажмите на аппарат на схеме.</p>'; infoBody._h = null; }
  function bindSvg(host) {
    host.addEventListener("click", function (e) {
      var g = e.target.closest(".bl-el");
      if (g) { select(g.getAttribute("data-id"), true); e.stopPropagation(); }
      else clearSel();
    });
    host.addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("bl-el")) { e.preventDefault(); select(e.target.getAttribute("data-id"), true); }
    });
    host.addEventListener("mouseover", function (e) {
      if (pinned || !window.matchMedia("(hover: hover)").matches) return;
      var g = e.target.closest(".bl-el");
      if (g) { var id = g.getAttribute("data-id"); if (id !== selId) select(id, false); }
    });
  }
  infoBody.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var a = b.getAttribute("data-act");
    if (a === "leak-off") setLeak(false); else if (a.indexOf("leak:") === 0) setLeak(true, +a.slice(5));
  });
  $("#bl-close").addEventListener("click", clearSel);

  /* ---------------- управление ---------------- */
  function setLeak(on, sensor) {
    if (on) { if (!S.leak) S.resumeAfterLeak = S.playing; S.leak = true; if (sensor) S.leakSensor = sensor; S.playing = false; }
    else if (S.leak) { S.leak = false; S.playing = S.resumeAfterLeak && !isNormal() && !S.finished; }
  }
  function toNormal() { S.playing = false; S.drawAuto = false; goStep(0); }
  function toSummer() { S.drawAuto = false; goStep(1); S.playing = true; }
  $("#b-normal").addEventListener("click", toNormal);
  $("#b-summer").addEventListener("click", toSummer);
  $("#b-leak").addEventListener("click", function () { setLeak(!S.leak, S.leakSensor); });
  $("#b-play").addEventListener("click", function () {
    if (S.leak) return;
    if (isNormal() || S.finished) toSummer(); else S.playing = !S.playing;
  });
  $("#b-next").addEventListener("click", function () { S.playing = false; if (S.step < 6) goStep(S.step + 1); });
  $("#b-prev").addEventListener("click", function () { S.playing = false; if (S.step > 0) goStep(S.step - 1); });
  $("#b-speed").addEventListener("click", function (e) { S.speed = S.speed === 1 ? 2 : S.speed === 2 ? 4 : 1; e.target.textContent = "×" + S.speed; });
  $("#b-draw").addEventListener("change", function (e) { S.drawUser = e.target.checked; });

  function buildSteps() {
    var ol = $("#steps");
    STEPS.forEach(function (t, i) {
      var li = document.createElement("li"); li.textContent = t; li.tabIndex = 0; li.setAttribute("role", "button");
      function go() { S.playing = false; var n = i + 1; goStep(n, Math.abs(n - S.step) > 1 || isNormal()); }
      li.addEventListener("click", go);
      li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      ol.appendChild(li); stepLis.push(li);
    });
  }

  /* ---------------- 3D / 2D ---------------- */
  var view = "2d", ok3d = false;
  function setView(v) {
    if (v === "3d" && !ok3d) return;
    view = v;
    $("#hyd3d").hidden = v !== "3d"; $("#hyd2d").hidden = v === "3d";
    $("#v-3d").setAttribute("aria-pressed", v === "3d" ? "true" : "false"); $("#v-2d").setAttribute("aria-pressed", v === "2d" ? "true" : "false");
    hooks.view.forEach(function (f) { f(v); });
  }
  $("#v-3d").addEventListener("click", function () { setView("3d"); });
  $("#v-2d").addEventListener("click", function () { setView("2d"); });
  $("#v-reset").addEventListener("click", function () { hooks.reset.forEach(function (f) { f(); }); });
  function ready3d(ok) {
    ok3d = !!ok; $("#v-3d").disabled = !ok; $("#v-reset").disabled = !ok;
    if (ok) setView("3d"); else { $("#hyd3d").hidden = true; }
  }

  /* ---------------- запуск ---------------- */
  buildHydraulic(); buildWiring(); buildSteps();
  bindSvg(hydHost); bindSvg(wireHost);
  var last = 0;
  function frame(ts) {
    var dt = last ? Math.min(0.1, (ts - last) / 1000) : 0; last = ts;
    sim(dt * S.speed); render(); for (var h = 0; h < hooks.frame.length; h++) hooks.frame[h](dt);
    rafId = requestAnimationFrame(frame);
  }
  sim(0); render();
  rafId = requestAnimationFrame(frame);
  /* для проверки: window.BL.run(секунды) — прокрутить модель без ожидания */
  window.BL = {
    S: S, flows: flows, tempRGB: tempRGB, tempColor: tempColor, VDUR: VDUR, SENS: SENS, hooks: hooks, info: info,
    selectedId: function () { return selId; }, pinned: function () { return pinned; }, clear: clearSel, ready3d: ready3d, view: function () { return view; },
    run: function (sec) { for (var t = 0; t < sec; t += 0.05) sim(0.05); render(); },
    summer: toSummer, normal: toNormal, leak: setLeak, goStep: goStep, select: select
  };
})();
