(function () {
  const SVG = {
    outlet:
      '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4.5" y="4.5" width="23" height="23" rx="6" fill="none" stroke="currentColor" stroke-width="2"/><rect x="11" y="9" width="2.6" height="8" rx="1.1" fill="currentColor"/><rect x="18.4" y="9" width="2.6" height="8" rx="1.1" fill="currentColor"/><circle cx="16" cy="21.6" r="1.7" fill="currentColor"/></svg>',
    ipx:
      '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M23.2 4.2c2.2 2.6 3.4 4.4 3.4 6.1a3.4 3.4 0 1 1-6.8 0c0-1.7 1.2-3.5 3.4-6.1z" fill="currentColor"/><rect x="4.5" y="8.5" width="19" height="19" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="9" y="13" width="2.3" height="6.5" rx="1" fill="currentColor"/><rect x="15" y="13" width="2.3" height="6.5" rx="1" fill="currentColor"/><circle cx="13.2" cy="22.6" r="1.4" fill="currentColor"/></svg>',
    typec:
      '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4.5" y="4.5" width="23" height="23" rx="6" fill="none" stroke="currentColor" stroke-width="2"/><rect x="11" y="8.5" width="2.4" height="7" rx="1" fill="currentColor"/><rect x="18.2" y="8.5" width="2.4" height="7" rx="1" fill="currentColor"/><circle cx="16" cy="19.2" r="1.5" fill="currentColor"/><rect x="10" y="22.2" width="12" height="4.2" rx="2.1" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    cable:
      '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="9" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 13.2v3.2c0 1.2-2.2 2-2.2 3.6S16 22 16 23.4 13.6 25 13.6 27" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    feed:
      '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="5" width="20" height="22" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 11h20M12 16v6M16 16v6M20 16v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    rack:
      '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="6" width="20" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 9l14 14M23 9L9 23" stroke="currentColor" stroke-width="2"/></svg>',
  };
  // light fixture glyphs (drawn to stay readable at 14–24 px)
  const LG = {
    dl: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#fff" stroke="currentColor" stroke-width="2.4"/><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8"/></svg>',
    chand: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/></svg>',
    pend: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z" fill="#fff" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
    sconce: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18a9 9 0 0 1-18 0z" fill="#fff" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 8v9" stroke="currentColor" stroke-width="2"/></svg>',
    no: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 21.5 20h-19z" fill="#fff" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 9v6" stroke="currentColor" stroke-width="2"/></svg>',
    rl: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="#fff" stroke="currentColor" stroke-width="2.2"/><path d="M6.5 13c2-4 3.5-4 5.5 0s3.5 4 5.5 0" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    cab: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="3" fill="#fff" stroke="currentColor" stroke-width="2.2"/><path d="M6.5 13c2-4 3.5-4 5.5 0s3.5 4 5.5 0" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    tech: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="2.5" width="17" height="19" rx="3" fill="#fff" stroke="currentColor" stroke-width="2.2"/><path d="M3.5 7.5h17" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="14.5" r="4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  };

  function glyph(name) {
    return SVG[name] || SVG.outlet;
  }
  function lightGlyph(kind) {
    return LG[kind] || LG.dl;
  }

  function params() {
    const q = new URLSearchParams(location.search);
    let socket = q.get("socket");
    let breaker = q.get("breaker");
    const hash = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    if (!socket && !breaker && hash) {
      if (/^QF\d+$/i.test(hash) || hash === "QD1") breaker = hash.toUpperCase();
      else socket = hash;
    }
    if (breaker) breaker = breaker.toUpperCase();
    const asu = q.get("asu");
    return {
      socket,
      breaker,
      asu: asu ? asu.toUpperCase() : null,
      group: q.get("group"),
      groups: q.get("groups"),
      appliance: q.get("appliance"),
      room: q.get("room"),
      label: q.get("label"),
    };
  }

  function byId(id) {
    return EOM.points.find((p) => p.id === id) || null;
  }
  function breakerById(id) {
    if (!id) return null;
    return EOM.breakers.find((b) => b.id.toUpperCase() === id.toUpperCase()) || null;
  }
  function pointsForBreaker(id) {
    return EOM.points.filter((p) => p.breaker === id);
  }
  function familyLabel(family) {
    return family === "household" ? "бытовая" : "силовая";
  }
  function ratingText(b) {
    if (b && b.protection) return b.protection;
    return [b.device, b.rating, b.rcd].filter(Boolean).join(" ");
  }
  function roomNos(roomNo) {
    return String(roomNo || "")
      .split(/[,\s]+/)
      .filter(Boolean);
  }
  function groupLabel(b) {
    return (b && b.group) || "группа не указана";
  }
  function roomName(n) {
    return (EOM.rooms && EOM.rooms[n]) || "";
  }

  /* ---- lighting / ASU / appliances helpers ---- */
  const L = window.LIGHT || { groups: [], points: [], appliances: [], asu: { breakers: [], modules: [] }, rooms: {} };
  function group(code) {
    return L.groups.find((g) => g.code === code) || null;
  }
  function asuBreaker(id) {
    return L.asu.breakers.find((b) => b.id === id) || null;
  }
  // light groups that a ASU breaker switches on: its own groups + groups whose module it feeds
  function groupsForAsu(id) {
    const b = asuBreaker(id);
    if (!b) return [];
    return [...new Set([...(b.groups || []), ...(b.feeds || [])])];
  }
  function appliance(id) {
    return L.appliances.find((a) => a.id === id) || null;
  }
  function appliancesForBreaker(id) {
    return L.appliances.filter((a) => a.breaker === id);
  }
  // breakers of ЩР that feed a room (by points located in the room)
  function shrBreakersForRoom(n) {
    const s = new Set();
    EOM.points.forEach((p) => {
      if (p.room === n && p.breaker) s.add(p.breaker);
    });
    L.appliances.forEach((a) => {
      if (a.room === n && a.breaker) s.add(a.breaker);
    });
    EOM.breakers.forEach((b) => {
      if (roomNos(b.roomNo).includes(String(n))) s.add(b.id);
    });
    return [...s].sort((a, b) => Number(a.slice(2)) - Number(b.slice(2)));
  }
  function asuBreakersForRoom(n) {
    const s = new Set();
    L.groups.forEach((g) => {
      if (g.room === n) {
        s.add(g.asu.breaker);
        if (g.asu.supply) s.add(g.asu.supply);
      }
    });
    L.asu.breakers.forEach((b) => {
      if (b.room === n) s.add(b.id);
    });
    const num = (x) => parseFloat(x.replace(/^QF/, "")) || 0;
    return [...s].sort((a, b) => num(a) - num(b));
  }
  function moduleOfGroup(code) {
    for (const m of L.asu.modules) {
      for (const c of m.channels) if (c.groups.includes(code)) return { m, c };
    }
    return null;
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  window.EomUI = {
    glyph,
    lightGlyph,
    params,
    byId,
    breakerById,
    pointsForBreaker,
    familyLabel,
    ratingText,
    roomNos,
    groupLabel,
    roomName,
    group,
    asuBreaker,
    groupsForAsu,
    appliance,
    appliancesForBreaker,
    shrBreakersForRoom,
    asuBreakersForRoom,
    moduleOfGroup,
    el,
  };
})();
