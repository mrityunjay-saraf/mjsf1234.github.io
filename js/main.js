(function () {
  const p = window.PROFILE;
  if (!p) return;

  function localTime() {
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: p.timezone,
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
        .format(new Date())
        .toLowerCase();
    } catch {
      return "";
    }
  }

  const meta = document.getElementById("location-time");
  if (meta) {
    const t = localTime();
    meta.textContent = t ? `${p.location} · ${t}` : p.location;
    setInterval(() => {
      const tick = localTime();
      meta.textContent = tick ? `${p.location} · ${tick}` : p.location;
    }, 30000);
  }
})();