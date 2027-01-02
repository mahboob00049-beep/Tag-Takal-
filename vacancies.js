"use strict";

(() => {
  const db = window.supabaseClient;
  const $ = id => document.getElementById(id);
  const form = $("vacancyForm");
  const list = $("vacancyListings");
  const mine = $("myVacancies");
  if (!db || !form || !list) return;

  const institutionLabels = {
    school: "School", college: "College",
    university: "University", hospital: "Hospital / Clinic",
    retail: "Shop / Mart / Supermarket", restaurant: "Restaurant / Hotel",
    bank: "Bank / Financial Institution", ngo: "NGO / Development Organisation",
    factory: "Factory / Manufacturing", construction: "Construction / Engineering",
    transport: "Transport / Logistics", "real-estate": "Real Estate Agency",
    it: "IT / Technology Company", office: "Private / Government Office", other: "Other employer"
  };
  const el = (tag, cls, value) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (value !== undefined) n.textContent = value;
    return n;
  };
  const setMessage = value => { $("vacancyMessage").textContent = value; };

  function renderVacancy(item, own = false) {
    const card = el("article", "vacancy-card");
    card.append(
      el("h3", "", item.job_title),
      el("p", "vacancy-meta", item.institution_name + " · " + (institutionLabels[item.institution_type] || item.institution_type)),
      el("p", "vacancy-meta", [item.location, item.department, item.employment_type, item.work_mode].filter(Boolean).join(" · ")),
      el("p", "vacancy-description", item.description),
      el("p", "vacancy-meta", "Contact: " + item.contact_phone)
    );
    if (item.salary_range) card.append(el("p", "vacancy-meta", "Pay: " + item.salary_range));
    if (item.qualification) card.append(el("p", "vacancy-meta", "Qualification: " + item.qualification));
    if (item.experience_required) card.append(el("p", "vacancy-meta", "Experience: " + item.experience_required));
    if (item.contact_email) {
      const email = el("a", "", "Email institution");
      email.href = "mailto:" + item.contact_email;
      card.append(email);
    }
    if (item.application_url) {
      try {
        const url = new URL(item.application_url);
        if (url.protocol === "https:" || url.protocol === "http:") {
          const link = el("a", "", "Apply online");
          link.href = url.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          card.append(link);
        }
      } catch (_) {}
    }
    if (item.application_deadline) {
      card.append(el("p", "vacancy-meta", "Application deadline: " + item.application_deadline));
    }
    card.append(el("p", "vacancy-meta", "Published: " + new Date(item.created_at).toLocaleDateString()));
    if (own && item.status === "published") {
      const close = el("button", "primary", "Close vacancy");
      close.type = "button";
      close.addEventListener("click", async () => {
        close.disabled = true;
        const { error } = await db.from("vacancies").update({status:"closed"}).eq("id",item.id);
        if (error) { setMessage("Could not close vacancy: " + error.message); close.disabled = false; return; }
        await refresh();
      });
      card.append(close);
    }
    return card;
  }

  async function loadPublic() {
    list.replaceChildren(el("p","empty","Loading published vacancies…"));
    const { data, error } = await db.from("vacancies").select("*")
      .eq("status","published").order("created_at",{ascending:false});
    list.replaceChildren();
    if (error) { list.append(el("p","empty","Could not load vacancies: " + error.message)); return; }
    if (!data || !data.length) { list.append(el("p","empty","No vacancies have been published yet.")); return; }
    data.forEach(item => list.append(renderVacancy(item)));
  }

  async function loadMine() {
    const { data: { user } } = await db.auth.getUser();
    if (!user) { mine.textContent = "Sign in to view your published vacancies."; return; }
    const { data, error } = await db.from("vacancies").select("*")
      .eq("created_by",user.id).order("created_at",{ascending:false});
    mine.replaceChildren();
    if (error) { mine.textContent = "Could not load your vacancies: " + error.message; return; }
    if (!data || !data.length) { mine.textContent = "You have not published any vacancies yet."; return; }
    data.forEach(item => mine.append(renderVacancy(item,true)));
  }

  async function refresh() { await Promise.all([loadPublic(),loadMine()]); }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const { data: { user } } = await db.auth.getUser();
    if (!user) {
      setMessage("Please log in or create an account before publishing a vacancy.");
      $("authPanel").scrollIntoView({behavior:"smooth",block:"center"});
      return;
    }
    const values = Object.fromEntries(new FormData(form).entries());
    const url = String(values.application_url || "").trim();
    if (url && !/^https?:\/\//i.test(url)) { setMessage("Application link must begin with https:// or http://."); return; }
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    setMessage("Publishing vacancy…");
    try {
      const payload = {
        created_by:user.id,
        institution_name:String(values.institution_name).trim(),
        institution_type:values.institution_type,
        job_title:String(values.job_title).trim(),
        department:String(values.department || "").trim() || null,
        employment_type:values.employment_type,
        salary_range:String(values.salary_range || "").trim() || null,
        qualification:String(values.qualification || "").trim() || null,
        experience_required:String(values.experience_required || "").trim() || null,
        work_mode:values.work_mode || "on-site",
        description:String(values.description).trim(),
        location:String(values.location).trim(),
        contact_phone:String(values.contact_phone).trim(),
        contact_email:String(values.contact_email || "").trim() || null,
        application_url:url || null,
        application_deadline:values.application_deadline || null,
        status:"published"
      };
      const { error } = await db.from("vacancies").insert(payload);
      if (error) throw error;
      form.reset();
      setMessage("Vacancy published successfully and is now visible in the public vacancies list.");
      await refresh();
    } catch (error) {
      setMessage("Could not publish vacancy: " + error.message);
    } finally {
      submit.disabled = false;
    }
  });

  document.addEventListener("tagtakal:refresh-vacancies", refresh);
  db.auth.onAuthStateChange(() => { Promise.resolve().then(loadMine); });
  refresh();
})();
