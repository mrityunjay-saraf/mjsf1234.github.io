(function () {
  const p = window.PROFILE;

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
  meta.textContent = `${p.location} · ${localTime()}`;

  const bio = document.getElementById("bio");
  p.bio.forEach((line) => {
    const el = document.createElement("p");
    el.textContent = line;
    bio.appendChild(el);
  });

  function appendPathRows(container, rows) {
    rows.forEach((row) => {
      const wrap = document.createElement("div");
      wrap.className = "path-row";
      const lab = document.createElement("div");
      lab.className = "path-label";
      lab.textContent = row.label;
      const body = document.createElement("p");
      body.className = "path-body";
      body.innerHTML = row.html;
      wrap.append(lab, body);
      container.appendChild(wrap);
    });
  }

  appendPathRows(document.getElementById("path-list"), p.path);
  appendPathRows(document.getElementById("project-list"), p.projects);

  if (p.publications && p.publications.length) {
    const section = document.getElementById("publications-section");
    section.hidden = false;
    const root = document.getElementById("publications");
    p.publications.forEach((pub) => {
      const block = document.createElement("article");
      block.className = "pub-block";
      block.innerHTML = `
        <h3>${pub.title}</h3>
        <p class="pub-meta">${pub.authors}</p>
        <p class="pub-meta">${pub.venue}</p>
        <p class="pub-desc">${pub.description}</p>
        <p class="pub-links">${pub.links}</p>
      `;
      root.appendChild(block);
    });
  }
})();