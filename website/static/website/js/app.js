/* Public website. It has NO database access: everything arrives as JSON from the API. */
(() => {
  const API = (window.API_BASE || "/api").replace(/\/$/, "");
  const $ = (s) => document.querySelector(s);
  const esc = (v = "") => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const initials = (n) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  // 1) Ask the API for everything the homepage needs (one GET request)
  async function init() {
    try {
      const res = await fetch(`${API}/home/`);
      if (!res.ok) throw new Error("API " + res.status);
      render(await res.json());
    } catch (err) {
      console.error(err);
      $("#heroTitle").textContent = "We'll be right back";
      $("#heroTitle").classList.remove("skeleton-text");
      $("#heroSub").textContent = "The content could not be loaded. Please refresh the page in a moment.";
    }
  }

  // 2) Turn the JSON into HTML
  function render({ settings: s, stats, services, destinations, testimonials }) {
    document.title = `${s.institute_name} | ${s.tagline}`;
    $("#brandName").textContent = s.institute_name;
    $("#brandMark").textContent = s.institute_name.charAt(0);
    $("#heroTagline").textContent = s.tagline;
    $("#heroTitle").textContent = s.hero_title;
    $("#heroTitle").classList.remove("skeleton-text");
    $("#heroSub").textContent = s.hero_subtitle;
    if (s.hero_image) $("#heroArch").innerHTML = `<img src="${esc(s.hero_image)}" alt="${esc(s.institute_name)}">`;

    $("#stats").innerHTML = stats.map((x) => `<div class="stat"><b>${esc(x.value)}</b><span>${esc(x.label)}</span></div>`).join("");
    $("#stats").style.display = stats.length ? "" : "none";

    renderServices(services);

    $("#destGrid").innerHTML = destinations.map((d) => `
      <article class="dcard reveal">
        <div class="dimg">${d.image ? `<img src="${esc(d.image)}" alt="${esc(d.country)}" loading="lazy">` : esc(d.flag || "🌏")}<span class="dflag">${esc(d.flag || "🌏")}</span></div>
        <div class="dbody">
          <h3>${esc(d.headline || d.country)}</h3>
          <p>${esc(d.description)}</p>
          <ul class="checks">${d.highlights_list.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
          <a href="#contact" class="btn btn-accent btn-sm" data-interest="Study in ${esc(d.country)}">Enquire about ${esc(d.country)}</a>
        </div>
      </article>`).join("");
    if (!destinations.length) $("#abroad").style.display = "none";

    $("#aboutTitle").textContent = s.about_title;
    $("#aboutText").innerHTML = (s.about_text || "").split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("");

    const info = [["📍", s.address], ["🕒", s.office_hours], ["📞", s.phone && `<a href="tel:${esc(s.phone)}">${esc(s.phone)}</a>`, true], ["✉️", s.email && `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`, true]]
      .filter((r) => r[1]).map(([i, t, raw]) => `<li><span>${i}</span><span>${raw ? t : esc(t)}</span></li>`).join("");
    $("#visitList").innerHTML = info;
    $("#contactList").innerHTML = info;

    $("#quotes").innerHTML = testimonials.map((t) => `
      <figure class="quote reveal">
        <div class="stars" aria-label="${t.rating} out of 5">${"★".repeat(t.rating)}${"☆".repeat(5 - t.rating)}</div>
        <p>“${esc(t.message)}”</p>
        <figcaption class="who"><span class="avatar">${t.photo ? `<img src="${esc(t.photo)}" alt="">` : esc(initials(t.name))}</span><span><strong>${esc(t.name)}</strong><small>${esc(t.role)}</small></span></figcaption>
      </figure>`).join("");
    if (!testimonials.length) $("#stories").style.display = "none";

    // contact form dropdown
    const opts = [...services.map((x) => x.title), ...destinations.map((d) => `Study in ${d.country}`), "Something else"];
    $("#interestSelect").innerHTML = `<option value="">Select…</option>` + opts.map((o) => `<option>${esc(o)}</option>`).join("");

    $("#social").innerHTML = [["Facebook", s.facebook_url], ["Instagram", s.instagram_url]].filter((x) => x[1]).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join("");
    $("#footName").textContent = $("#footName2").textContent = s.institute_name;
    $("#footTag").textContent = s.tagline;
    $("#year").textContent = new Date().getFullYear();
    if (s.whatsapp_number) { const wa = $("#wa"); wa.href = `https://wa.me/${s.whatsapp_number.replace(/\D/g, "")}`; wa.hidden = false; }

    observeReveal();
  }

  function renderServices(services) {
    const labels = { tuition: "Academic Tuition", language: "Language & Test Prep" };
    const cats = [...new Set(services.map((s) => s.category))];
    let active = cats[0];
    const draw = () => {
      $("#tabs").innerHTML = cats.map((c) => `<button class="tab" role="tab" data-cat="${c}" aria-selected="${c === active}">${labels[c] || c}</button>`).join("");
      $("#serviceGrid").innerHTML = services.filter((s) => s.category === active).map((s) => `
        <article class="card reveal in">
          <div class="icon">${esc(s.icon || "📘")}</div>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.description)}</p>
          ${s.tag ? `<span class="badge">${esc(s.tag)}</span>` : ""}
        </article>`).join("");
    };
    $("#tabs").onclick = (e) => { const b = e.target.closest(".tab"); if (b) { active = b.dataset.cat; draw(); } };
    draw();
  }

  // 3) Contact form -> POST to the API (JSON)
  $("#inquiryForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target, msg = $("#formMsg"), btn = $("#submitBtn");
    const data = Object.fromEntries(new FormData(form));
    if (!data.name.trim()) { msg.className = "form-msg err"; msg.textContent = "Please enter your name."; return; }
    btn.disabled = true; btn.textContent = "Sending…"; msg.textContent = "";
    try {
      const res = await fetch(`${API}/inquiries/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (res.status === 429) throw new Error("Too many messages. Please try again later.");
      if (!res.ok) { const err = await res.json(); throw new Error(Object.values(err).flat()[0] || "Something went wrong."); }
      form.reset(); msg.className = "form-msg ok"; msg.textContent = "Thank you! We'll contact you very soon.";
    } catch (err) { msg.className = "form-msg err"; msg.textContent = err.message; }
    btn.disabled = false; btn.textContent = "Send message";
  });

  // "Enquire about Japan" buttons pre-select the dropdown
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-interest]");
    if (a) $("#interestSelect").value = a.dataset.interest;
  });

  // UI helpers
  const nav = $("#nav"), links = $("#links"), burger = $("#burger");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  burger.addEventListener("click", () => { const o = links.classList.toggle("open"); burger.setAttribute("aria-expanded", o); });
  links.addEventListener("click", (e) => { if (e.target.tagName === "A") { links.classList.remove("open"); burger.setAttribute("aria-expanded", false); } });

  function observeReveal() {
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: 0.12 });
    document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
  }
  observeReveal();
  init();
})();
