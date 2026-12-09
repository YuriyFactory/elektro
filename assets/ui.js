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

  function glyph(name) {
    return SVG[name] || SVG.outlet;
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
    return { socket, breaker };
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
    return [b.device, b.rating, b.rcd].filter(Boolean).join(" ");
  }

  window.EomUI = {
    glyph,
    params,
    byId,
    breakerById,
    pointsForBreaker,
    familyLabel,
    ratingText,
  };
})();
