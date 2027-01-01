(function () {
  const { experience, projects, skills, education } = window.RESUME;

  function extLink(href, label) {
    if (!href) return "";
    const a = document.createElement("a");
    a.className = "entry-action";
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = label || "Link";
    return a;
  }

  function renderExperience() {
    const list = document.getElementById("experience-list");
    document.getElementById("exp-count").textContent = String(experience.length);
    experience.forEach((item) => {
      const li = document.createElement("li");
      const body = document.createElement("div");
      body.className = "entry-body";
      const title = document.createElement("span");
      title.className = "entry-title";
      title.textContent = item.title;
      const sub = document.createElement("span");
      sub.className = "entry-sub";
      sub.textContent = [item.sub, item.meta].filter(Boolean).join(" · ");
      body.append(title, sub);
      li.append(body);
      if (item.href) li.append(extLink(item.href, item.linkLabel || "Link"));
      list.appendChild(li);
    });
  }

  function renderProjects(filter) {
    const q = (filter || "").trim().toLowerCase();
    const list = document.getElementById("project-list");
    list.replaceChildren();
    const filtered = projects.filter((p) => {
      if (!q) return true;
      const hay = [p.title, p.sub, ...(p.topics || [])].join(" ").toLowerCase();
      return hay.includes(q);
    });
    document.getElementById("proj-count").textContent = String(projects.length);
    document.getElementById("proj-visible").textContent =
      filtered.length === projects.length
        ? `${projects.length} projects`
        : `${filtered.length} of ${projects.length}`;

    filtered.forEach((p) => {
      const li = document.createElement("li");
      const body = document.createElement("div");
      body.className = "entry-body";
      const title = document.createElement("span");
      title.className = "entry-title";
      title.textContent = p.title;
      const sub = document.createElement("span");
      sub.className = "entry-sub";
      sub.textContent = p.sub;
      body.append(title, sub);
      li.append(body);
      li.append(extLink(p.demo || p.href, p.demo ? "Demo" : "Code"));
      list.appendChild(li);
    });
  }

  function renderSkills() {
    document.getElementById("skill-count").textContent = String(skills.length);
    const wrap = document.getElementById("skill-tags");
    skills.forEach((name) => {
      const span = document.createElement("span");
      span.className = "tag";
      span.textContent = name;
      wrap.appendChild(span);
    });
  }

  function renderEducation() {
    const list = document.getElementById("education-list");
    education.forEach((item) => {
      const li = document.createElement("li");
      const body = document.createElement("div");
      body.className = "entry-body";
      const title = document.createElement("span");
      title.className = "entry-title";
      title.textContent = item.title;
      const sub = document.createElement("span");
      sub.className = "entry-sub";
      sub.textContent = [item.sub, item.meta].filter(Boolean).join(" · ");
      body.append(title, sub);
      li.append(body);
      list.appendChild(li);
    });
  }

  renderExperience();
  renderProjects();
  renderSkills();
  renderEducation();

  const search = document.getElementById("project-search");
  search.addEventListener("input", () => renderProjects(search.value));
})();