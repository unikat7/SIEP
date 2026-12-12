/* CMS dashboard. Every action = an HTTP request to the API with the login token. */
(() => {
  const API = (window.API_BASE || "/api").replace(/\/$/, "");
  const CMS_BASE = String(window.CMS_BASE ?? "/cms").replace(/\/$/, "");
  const cmsUrl = (path) => `${CMS_BASE}${path}` || "/";
  const $ = (s) => document.querySelector(s);
  const esc = (v = "") => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const token = () => localStorage.getItem("sn_token");
  if (!token()) location.replace(cmsUrl("/login/"));

  // ---- the one function that talks to the API --------------------------------
  async function api(path, { method = "GET", body } = {}) {
    const headers = { Authorization: `Token ${token()}` };
    if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
    const res = await fetch(API + path, { method, headers, body: body instanceof FormData || !body ? body : JSON.stringify(body) });
    if (res.status === 401 || res.status === 403) { logout(); throw new Error("Session expired"); }
    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(errText(data));
    return data;
  }
  const errText = (d) => !d ? "Request failed" : d.detail || Object.entries(d).map(([k, v]) => `${k}: ${[].concat(v).join(" ")}`).join(" · ");
  function logout() { localStorage.removeItem("sn_token"); location.replace(cmsUrl("/login/")); }

  function toast(msg, err) {
    const t = document.createElement("div"); t.className = "toast" + (err ? " err" : ""); t.textContent = msg;
    $("#toasts").append(t); setTimeout(() => t.remove(), 3500);
  }

  // ---- what each editable section looks like ---------------------------------
  const YESNO = { name: "is_active", type: "checkbox", label: "Show on website", def: true };
  const RESOURCES = {
    stats: { title: "Numbers (Stats)", icon: "🔢", endpoint: "/stats/", cols: ["value", "label", "is_active"], noun: "stat",
      fields: [{ name: "value", help: 'e.g. "1,500+"', required: 1 }, { name: "label", required: 1 }, { name: "order", type: "number", def: 0 }, YESNO] },
    services: { title: "Programs", icon: "📚", endpoint: "/services/", cols: ["icon", "title", "category_label", "tag", "is_active"], noun: "program",
      fields: [{ name: "category", type: "select", options: [["tuition", "Academic Tuition"], ["language", "Language & Test Prep"]] },
        { name: "title", required: 1 }, { name: "tag", label: "Badge", help: 'e.g. "Grade 1–5"' }, { name: "icon", help: "One emoji", def: "📘" },
        { name: "description", type: "textarea", full: 1 }, { name: "order", type: "number", def: 0 }, YESNO] },
    destinations: { title: "Study Abroad", icon: "✈️", endpoint: "/destinations/", cols: ["image", "flag", "country", "is_active"], noun: "destination",
      fields: [{ name: "country", required: 1 }, { name: "flag", help: "Flag emoji" }, { name: "headline", full: 1 },
        { name: "description", type: "textarea", full: 1 }, { name: "highlights", type: "textarea", full: 1, help: "One highlight per line" },
        { name: "image", type: "image", full: 1 }, { name: "order", type: "number", def: 0 }, YESNO] },
    testimonials: { title: "Testimonials", icon: "💬", endpoint: "/testimonials/", cols: ["photo", "name", "role", "rating", "is_active"], noun: "testimonial",
      fields: [{ name: "name", required: 1 }, { name: "role" }, { name: "message", type: "textarea", full: 1, required: 1 },
        { name: "rating", type: "select", options: [5, 4, 3, 2, 1].map((n) => [n, "★".repeat(n)]), def: 5 }, { name: "photo", type: "image" },
        { name: "order", type: "number", def: 0 }, YESNO] },
  };
  const SETTINGS = [
    ["Brand", [{ name: "institute_name", required: 1 }, { name: "tagline" }]],
    ["Homepage hero", [{ name: "hero_title", full: 1 }, { name: "hero_subtitle", type: "textarea", full: 1 }, { name: "hero_image", type: "image", full: 1, help: "Portrait photo works best (4:5)" }]],
    ["About section", [{ name: "about_title", full: 1 }, { name: "about_text", type: "textarea", rows: 7, full: 1, help: "Blank line = new paragraph" }]],
    ["Contact details", [{ name: "phone" }, { name: "whatsapp_number", help: "Digits with country code. Leave empty to hide the WhatsApp button" }, { name: "email", type: "email" }, { name: "office_hours" }, { name: "address", full: 1 }]],
    ["Social links", [{ name: "facebook_url", type: "url" }, { name: "instagram_url", type: "url" }]],
  ];
  const NAV = [["dashboard", "Dashboard", "▦"], ["settings", "Site Settings", "⚙️"], ["services", "Programs", "📚"], ["destinations", "Study Abroad", "✈️"],
    ["testimonials", "Testimonials", "💬"], ["stats", "Numbers (Stats)", "🔢"], ["inquiries", "Inquiries", "📨"]];

  // ---- form building ---------------------------------------------------------
  const label = (f) => f.label || f.name.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
  function fieldHTML(f, v) {
    const id = "f_" + f.name, cls = "fld" + (f.full ? " full" : ""), help = f.help ? `<span class="help">${esc(f.help)}</span>` : "";
    v = v ?? f.def ?? "";
    if (f.type === "checkbox") return `<label class="fld check full"><input type="checkbox" name="${f.name}" ${v === "" || v ? "checked" : ""}> ${esc(f.label || "Show on website")}</label>`;
    let input;
    if (f.type === "textarea") input = `<textarea id="${id}" name="${f.name}" rows="${f.rows || 4}">${esc(v)}</textarea>`;
    else if (f.type === "select") input = `<select id="${id}" name="${f.name}">${f.options.map(([k, t]) => `<option value="${k}" ${String(k) === String(v) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
    else if (f.type === "image") input = `${v ? `<img class="preview" src="${esc(v)}" alt="">` : ""}<input id="${id}" name="${f.name}" type="file" accept="image/*">`;
    else input = `<input id="${id}" name="${f.name}" type="${f.type || "text"}" value="${esc(v)}" ${f.required ? "required" : ""}>`;
    return `<label class="${cls}">${esc(label(f))}${f.required ? " *" : ""}${input}${help}</label>`;
  }
  function collect(form, fields) {
    const fd = new FormData();
    fields.forEach((f) => {
      const el = form.elements[f.name];
      if (f.type === "checkbox") fd.append(f.name, el.checked ? "true" : "false");
      else if (f.type === "image") { if (el.files[0]) fd.append(f.name, el.files[0]); }
      else fd.append(f.name, el.value);
    });
    return fd;
  }

  // ---- modal -----------------------------------------------------------------
  const modal = $("#modal");
  const openModal = (title, html) => { $("#modalTitle").textContent = title; $("#modalBody").innerHTML = html; modal.hidden = false; };
  const closeModal = () => { modal.hidden = true; };
  $("#modalClose").onclick = closeModal;
  modal.addEventListener("mousedown", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  // ---- views -----------------------------------------------------------------
  const view = $("#view");
  const views = {
    async dashboard() {
      const d = await api("/dashboard/");
      const card = (n, t, go) => `<a class="stat-card" href="#${go}" style="text-decoration:none;color:inherit"><b>${n}</b><span class="muted">${t}</span></a>`;
      view.innerHTML = `<div class="stat-grid">${card(d.services, "Programs", "services")}${card(d.destinations, "Destinations", "destinations")}
        ${card(d.testimonials, "Testimonials", "testimonials")}${card(d.unread_inquiries + " / " + d.inquiries, "Unread / total inquiries", "inquiries")}</div>
        <div class="panel"><h3>How it works</h3><p class="muted" style="margin-top:8px">Everything you change here is saved through the API and appears on the public website immediately. Use <b>Show on website</b> to hide an item without deleting it.</p>
        <p style="margin-top:14px"><a class="btn primary" href="/" target="_blank">Open website ↗</a></p></div>`;
      refreshBadge(d.unread_inquiries);
    },

    async settings() {
      const s = await api("/settings/");
      view.innerHTML = `<form class="panel" id="sform"><div class="form-grid">${SETTINGS.map(([t, fs]) => `<div class="section-title">${t}</div>${fs.map((f) => fieldHTML(f, s[f.name])).join("")}`).join("")}</div>
        <div class="form-foot"><button class="btn primary">Save changes</button></div></form>`;
      $("#sform").onsubmit = async (e) => {
        e.preventDefault(); const b = e.submitter; b.disabled = true;
        try { await api("/settings/", { method: "PATCH", body: collect(e.target, SETTINGS.flatMap((x) => x[1])) }); toast("Settings saved ✓"); views.settings(); }
        catch (ex) { toast(ex.message, 1); b.disabled = false; }
      };
    },

    async inquiries() {
      const rows = await api("/inquiries/");
      view.innerHTML = rows.length ? `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Interest</th><th>Contact</th><th>Received</th><th></th></tr></thead><tbody>
        ${rows.map((r) => `<tr class="${r.is_read ? "" : "unread"}"><td>${esc(r.name)}</td><td>${esc(r.interest) || "—"}</td><td>${esc(r.phone || r.email)}</td>
        <td>${new Date(r.created_at).toLocaleString()}</td><td class="row-actions"><button class="btn sm" data-view="${r.id}">Open</button></td></tr>`).join("")}</tbody></table></div>`
        : `<div class="panel empty">No inquiries yet. Messages from the website contact form will appear here.</div>`;
      view.onclick = (e) => {
        const b = e.target.closest("[data-view]"); if (!b) return;
        const r = rows.find((x) => x.id == b.dataset.view);
        openModal("Inquiry from " + r.name, `<dl class="detail"><dt>Phone</dt><dd>${esc(r.phone) || "—"}</dd><dt>Email</dt><dd>${esc(r.email) || "—"}</dd><dt>Interested in</dt><dd>${esc(r.interest) || "—"}</dd><dt>Message</dt><dd>${esc(r.message) || "—"}</dd></dl>
          <div class="form-foot"><button class="btn danger" id="delInq">Delete</button><button class="btn primary" id="togInq">Mark as ${r.is_read ? "unread" : "read"}</button></div>`);
        $("#togInq").onclick = async () => { await api(`/inquiries/${r.id}/`, { method: "PATCH", body: { is_read: !r.is_read } }); closeModal(); views.inquiries(); };
        $("#delInq").onclick = async () => { if (confirm("Delete this inquiry?")) { await api(`/inquiries/${r.id}/`, { method: "DELETE" }); closeModal(); toast("Deleted"); views.inquiries(); } };
        if (!r.is_read) api(`/inquiries/${r.id}/`, { method: "PATCH", body: { is_read: true } }).then(() => { r.is_read = true; refreshUnread(); });
      };
    },
  };

  // generic list + add/edit/delete for stats, services, destinations, testimonials
  async function resourceView(key) {
    const R = RESOURCES[key], items = await api(R.endpoint);
    const cell = (item, c) => {
      const v = item[c];
      if (c === "is_active") return `<span class="pill ${v ? "on" : "off"}">${v ? "Visible" : "Hidden"}</span>`;
      if (c === "image" || c === "photo") return v ? `<img class="thumb" src="${esc(v)}" alt="">` : "—";
      if (c === "rating") return "★".repeat(v);
      return esc(v) || "—";
    };
    const head = (c) => c === "category_label" ? "Category" : c === "image" || c === "photo" ? "" : c.replace(/_/g, " ");
    view.innerHTML = `<div class="toolbar"><span class="muted">${items.length} ${R.noun}${items.length === 1 ? "" : "s"}</span><button class="btn primary" id="addBtn">+ Add ${R.noun}</button></div>
      ${items.length ? `<div class="table-wrap"><table><thead><tr>${R.cols.map((c) => `<th>${head(c)}</th>`).join("")}<th></th></tr></thead><tbody>
      ${items.map((it) => `<tr>${R.cols.map((c) => `<td>${cell(it, c)}</td>`).join("")}<td class="row-actions"><button class="btn sm" data-edit="${it.id}">Edit</button><button class="btn sm danger" data-del="${it.id}">Delete</button></td></tr>`).join("")}</tbody></table></div>`
        : `<div class="panel empty">Nothing here yet. Click “Add ${R.noun}” to create the first one.</div>`}`;

    const openForm = (item) => {
      openModal(item ? `Edit ${R.noun}` : `Add ${R.noun}`, `<form id="rform"><div class="form-grid">${R.fields.map((f) => fieldHTML(f, item?.[f.name])).join("")}</div>
        <div class="form-foot"><button type="button" class="btn" id="cancel">Cancel</button><button class="btn primary">${item ? "Save changes" : "Create"}</button></div></form>`);
      $("#cancel").onclick = closeModal;
      $("#rform").onsubmit = async (e) => {
        e.preventDefault(); const b = e.submitter; b.disabled = true;
        try {
          await api(item ? `${R.endpoint}${item.id}/` : R.endpoint, { method: item ? "PATCH" : "POST", body: collect(e.target, R.fields) });
          closeModal(); toast(item ? "Saved ✓" : "Created ✓"); resourceView(key);
        } catch (ex) { toast(ex.message, 1); b.disabled = false; }
      };
    };
    $("#addBtn").onclick = () => openForm(null);
    view.onclick = async (e) => {
      const ed = e.target.closest("[data-edit]"), dl = e.target.closest("[data-del]");
      if (ed) openForm(items.find((x) => x.id == ed.dataset.edit));
      if (dl && confirm("Delete this item permanently?")) {
        try { await api(`${R.endpoint}${dl.dataset.del}/`, { method: "DELETE" }); toast("Deleted"); resourceView(key); } catch (ex) { toast(ex.message, 1); }
      }
    };
  }
  Object.keys(RESOURCES).forEach((k) => (views[k] = () => resourceView(k)));

  // ---- sidebar / routing -----------------------------------------------------
  $("#sideNav").innerHTML = NAV.map(([id, t, i]) => `<a class="nav-item" href="#${id}" data-id="${id}"><span>${i}</span>${t}${id === "inquiries" ? '<span class="count" hidden id="badge"></span>' : ""}</a>`).join("");
  const refreshBadge = (n) => { const b = $("#badge"); if (b) { b.textContent = n; b.hidden = !n; } };
  const refreshUnread = () => api("/dashboard/").then((d) => refreshBadge(d.unread_inquiries)).catch(() => {});

  async function route() {
    const id = location.hash.slice(1) || "dashboard", item = NAV.find((n) => n[0] === id) || NAV[0];
    document.querySelectorAll(".nav-item").forEach((a) => a.classList.toggle("active", a.dataset.id === item[0]));
    $("#pageTitle").textContent = item[1];
    $("#sidebar").classList.remove("open"); $("#scrim").classList.remove("open");
    view.onclick = null; view.innerHTML = '<p class="muted">Loading…</p>';
    try { await views[item[0]](); if (item[0] !== "dashboard") refreshUnread(); } catch (ex) { view.innerHTML = `<div class="panel error">${esc(ex.message)}</div>`; }
  }
  window.addEventListener("hashchange", route);
  $("#logoutBtn").onclick = async () => { try { await api("/auth/logout/", { method: "POST" }); } catch {} logout(); };
  $("#menuBtn").onclick = () => { $("#sidebar").classList.toggle("open"); $("#scrim").classList.toggle("open"); };
  $("#scrim").onclick = () => { $("#sidebar").classList.remove("open"); $("#scrim").classList.remove("open"); };
  api("/auth/me/").then((m) => ($("#whoami").textContent = "Signed in as " + m.username)).catch(() => {});
  route();
})();
