"use strict";

/* TAG TAKAL — Core application
   Customer, Rider and Seller portals are public to browse.
   Database writes require an authenticated account.
   Admin data is shown only when the profiles.role value is "admin".
*/

(() => {
  const $ = id => document.getElementById(id);
  const db = window.supabaseClient || (
    window.supabase && window.TAG_TAKAL_CONFIG
      ? window.supabase.createClient(
          window.TAG_TAKAL_CONFIG.url,
          window.TAG_TAKAL_CONFIG.anonKey
        )
      : null
  );

  if (!db) {
    console.error("TAG TAKAL: Supabase did not initialize.");
    const message = $("authMessage");
    if (message) message.textContent = "Connection unavailable. Refresh the page and try again.";
    return;
  }
  window.supabaseClient = db;

  let currentUser = null;
  let currentProfile = null;
  let selectedService = "ride";
  const recoveryQuery = new URLSearchParams(window.location.search);
  const recoveryHash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  let recoveryMode =
    recoveryQuery.get("mode") === "recovery" ||
    recoveryHash.get("type") === "recovery";
  let pendingOtpType = "sms";

  const tabs = Array.from(document.querySelectorAll(".tab"));
  const panels = Array.from(document.querySelectorAll(".panel"));

  const auth = {
    name: $("authName"),
    nameWrap: $("authNameWrap"),
    identifier: $("authIdentifier"),
    password: $("authPassword"),
    passwordWrap: $("authPasswordWrap"),
    otp: $("authOtp"),
    otpWrap: $("authOtpWrap"),
    newPassword: $("authNewPassword"),
    newPasswordWrap: $("authNewPasswordWrap"),
    confirmPassword: $("authConfirmPassword"),
    confirmPasswordWrap: $("authConfirmPasswordWrap"),
    register: $("registerButton"),
    login: $("loginButton"),
    verify: $("verifyButton"),
    forgot: $("forgotPasswordButton"),
    reset: $("resetPasswordButton"),
    logout: $("logoutButton"),
    message: $("authMessage"),
    heading: $("authHeading")
  };

  $("authForm").addEventListener("submit", event => event.preventDefault());

  const form = {
    booking: $("bookingForm"),
    rider: $("riderForm"),
    customerRequests: $("customerRequests"),
    riderRequests: $("riderRequests"),
    adminBookings: $("adminBookings"),
    adminRiders: $("adminRiders")
  };

  function element(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function status(message) {
    if (auth.message) auth.message.textContent = message;
  }

  function showMessage(container, message) {
    if (!container) return;
    let note = container.querySelector(".form-message");
    if (!note) {
      note = element("p", "form-message");
      note.setAttribute("role", "status");
      container.appendChild(note);
    }
    note.textContent = message;
  }

  function normalizePhone(value) {
    let phone = String(value || "").trim().replace(/[\s()-]/g, "");
    if (phone.startsWith("03")) phone = "+92" + phone.slice(1);
    else if (phone.startsWith("92")) phone = "+" + phone;
    return phone;
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function isAdmin() {
    return Boolean(currentUser && currentProfile && currentProfile.role === "admin");
  }

  function syncAdminVisibility() {
    const allowed = isAdmin();
    const adminTab = document.querySelector('.tab[data-tab="admin"]');
    const adminPanel = $("admin");
    if (adminTab) adminTab.hidden = !allowed;
    if (adminPanel) adminPanel.hidden = !allowed;
    if (!allowed && adminPanel?.classList.contains("active")) openPanel("customer");
  }

  function formatDate(value) {
    return value ? new Date(value).toLocaleString() : "—";
  }

  function openPanel(target) {
    if (!panels.some(panel => panel.id === target) || (target === "admin" && !isAdmin())) return;
    tabs.forEach(tab => tab.classList.toggle("active", tab.dataset.tab === target));
    panels.forEach(panel => panel.classList.toggle("active", panel.id === target));

    if (target === "admin") {
      if (isAdmin()) {
        $("adminAccessMessage").hidden = true;
        $("adminContent").hidden = false;
        loadAdminData();
        if (window.TAG_TAKAL.refreshMarketplace) window.TAG_TAKAL.refreshMarketplace();
      } else {
        $("adminAccessMessage").hidden = false;
        $("adminContent").hidden = true;
      }
    }
    if (target === "seller" && window.TAG_TAKAL.refreshMarketplace) {
      window.TAG_TAKAL.refreshMarketplace();
    }
  }

  tabs.forEach(tab => tab.addEventListener("click", () => openPanel(tab.dataset.tab)));

  const bottomNav = $("mainBottomNav");
  if (bottomNav) bottomNav.addEventListener("click", event => {
    const button = event.target.closest("[data-nav-target]");
    if (!button) return;
    const target = document.getElementById(button.dataset.navTarget);
    if (!target) return;
    const navTarget = button.dataset.navTarget;
    if (navTarget === "localHelp" || navTarget === "customerActivity" || navTarget === "serviceDashboard") {
      openPanel("customer");
    }
    if (navTarget === "customerActivity") {
      $("customerActivity").hidden = false;
      $("serviceActivity").hidden = false;
    }
    if (navTarget === "authPanel") $("authPanel").hidden = false;
    target.scrollIntoView({behavior:"smooth",block:"start"});
    bottomNav.querySelectorAll(".bottom-nav-item").forEach(item =>
      item.classList.toggle("active", item === button)
    );
  });


  document.querySelectorAll("[data-service]").forEach(button => {
    button.addEventListener("click", () => {
      if (!currentUser) { $("authPanel").hidden = false; $("authPanel").scrollIntoView({behavior:"smooth"}); return; }
      selectedService = button.dataset.service;
      document.querySelectorAll("[data-service]").forEach(item => item.classList.toggle("selected", item === button));
      form.booking.hidden = false;
      $("bookingForm").querySelector("h3").textContent = selectedService === "ride" ? "Book a ride" : selectedService === "delivery" ? "Send a delivery" : "Request from a local shop";
      form.booking.scrollIntoView({behavior:"smooth",block:"start"});
    });
  });

  document.querySelectorAll("[data-open-service]").forEach(button => {
    button.addEventListener("click", () => {
      if (!currentUser) { $("authPanel").hidden = false; $("authPanel").scrollIntoView({behavior:"smooth"}); return; }
      const target = button.dataset.openService;
      openPanel(target);
      if (target === "customer") {
        $("bookingForm").hidden = true;
        document.querySelectorAll("[data-service]").forEach(item => item.classList.remove("selected"));
      }
      if (target === "rider") form.rider.hidden = false;
      const panel = $(target);
      if (panel) panel.scrollIntoView({behavior:"smooth",block:"start"});
    });
  });
  document.querySelectorAll("[data-open-market-category]").forEach(button => {
    button.addEventListener("click", () => {
      if (!currentUser) { $("authPanel").hidden = false; $("authPanel").scrollIntoView({behavior:"smooth"}); return; }
      openPanel("customer");
      $("bookingForm").hidden = true;
      $("marketplaceCategory").value = button.dataset.openMarketCategory;
      $("marketplaceCategory").dispatchEvent(new Event("change"));
      $("marketplace").scrollIntoView({behavior:"smooth",block:"start"});
    });
  });
  document.querySelectorAll("[data-open-professional]").forEach(button => {
    button.addEventListener("click", () => {
      if (!currentUser) { $("authPanel").hidden = false; $("authPanel").scrollIntoView({behavior:"smooth"}); return; }
      openPanel("seller");
      $("seller").scrollIntoView({behavior:"smooth",block:"start"});
    });
  });
  document.querySelectorAll("[data-open-machinery]").forEach(button => {
    button.addEventListener("click", () => {
      if (!currentUser) { $("authPanel").hidden = false; $("authPanel").scrollIntoView({behavior:"smooth"}); return; }
      openPanel("customer");
      $("bookingForm").hidden = true;
      $("marketplaceCategory").value = "machinery";
      $("marketplaceCategory").dispatchEvent(new Event("change"));
      $("marketplace").scrollIntoView({behavior:"smooth",block:"start"});
    });
  });
  document.querySelectorAll("[data-open-vacancies]").forEach(button => {
    button.addEventListener("click", () => {
      openPanel("customer");
      $("bookingForm").hidden = true;
      $("vacanciesSection").scrollIntoView({behavior:"smooth",block:"start"});
      document.dispatchEvent(new CustomEvent("tagtakal:refresh-vacancies"));
    });
  });
  document.querySelectorAll("[data-open-showrooms]").forEach(button => {
    button.addEventListener("click", () => {
      if (!currentUser) { $("authPanel").hidden = false; $("authPanel").scrollIntoView({behavior:"smooth"}); return; }
      openPanel("customer");
      $("bookingForm").hidden = true;
      $("marketplaceCategory").value = "vehicles";
      $("marketplaceCategory").dispatchEvent(new Event("change"));
      $("marketplace").scrollIntoView({behavior:"smooth",block:"start"});
    });
  });
  document.querySelectorAll("[data-open-help]").forEach(button => {
    button.addEventListener("click", () => {
      if (!currentUser) { $("authPanel").hidden = false; $("authPanel").scrollIntoView({behavior:"smooth"}); return; }
      openPanel("customer");
      selectedHelpCategory = button.dataset.openHelp;
      const helpLabels = { electrician: "Electrician", plumber: "Plumber", mechanic: "Mechanic", other: "Other Local Help" };
      $("serviceRequestHeading").textContent = "Request: " + (helpLabels[selectedHelpCategory] || "Other Local Help");
      $("serviceRequestForm").hidden = false;
      $("serviceRequestForm").scrollIntoView({behavior:"smooth",block:"center"});
    });
  });
  document.querySelectorAll("[data-dashboard-action]").forEach(button => {
    button.addEventListener("click", () => {
      if (button.dataset.dashboardAction === "activity") {
        $("customerActivity").hidden = false;
        $("serviceActivity").hidden = false;
        $("customerActivity").scrollIntoView({behavior:"smooth",block:"start"});
      } else {
        $("authPanel").hidden = false;
        $("authPanel").scrollIntoView({behavior:"smooth",block:"start"});
      }
    });
  });

  function setLoggedOutUI() {
    auth.heading.textContent = "Create an account or log in";
    auth.nameWrap.hidden = false;
    auth.passwordWrap.hidden = false;
    auth.otpWrap.hidden = true;
    auth.newPasswordWrap.hidden = true;
    auth.confirmPasswordWrap.hidden = true;
    auth.register.hidden = false;
    auth.login.hidden = false;
    auth.verify.hidden = true;
    auth.forgot.hidden = false;
    auth.reset.hidden = true;
    auth.logout.hidden = true;
    form.booking.hidden = true;
    form.rider.hidden = true;
    $("serviceDashboard").hidden = true;
    $("mainBottomNav").hidden = true;
    $("customerActivity").hidden = true;
    $("serviceActivity").hidden = true;
    form.customerRequests.textContent = "Log in to view your requests.";
    form.riderRequests.textContent = "Log in to view your rider application.";
    $("adminAccessMessage").hidden = true;
    $("adminContent").hidden = true;
    syncAdminVisibility();
    $("authPanel").hidden = false;
    panels.forEach(panel => panel.classList.remove("active"));
    status("Log in or create an account to access TAG TAKAL services.");
  }

  function setLoggedInUI() {
    const displayName = currentProfile?.full_name || currentUser.email || currentUser.phone || "Account";
    auth.heading.textContent = "Signed in: " + displayName;
    auth.nameWrap.hidden = true;
    auth.passwordWrap.hidden = true;
    auth.otpWrap.hidden = true;
    auth.newPasswordWrap.hidden = true;
    auth.confirmPasswordWrap.hidden = true;
    auth.register.hidden = true;
    auth.login.hidden = true;
    auth.verify.hidden = true;
    auth.forgot.hidden = true;
    auth.reset.hidden = true;
    auth.logout.hidden = false;
    form.booking.hidden = true;
    form.rider.hidden = true;
    $("serviceDashboard").hidden = false;
    $("mainBottomNav").hidden = false;
    $("authPanel").hidden = true;
    $("customerActivity").hidden = true;
    $("serviceActivity").hidden = true;
    panels.forEach(panel => panel.classList.remove("active"));
    syncAdminVisibility();
    status("Your TAG TAKAL account is active.");
    loadMyBookings();
    loadMyRider();
    loadMyServiceRequests();
    if (window.TAG_TAKAL.refreshMarketplace) window.TAG_TAKAL.refreshMarketplace();
    panels.forEach(panel => panel.classList.remove("active"));
    tabs.forEach(tab => tab.classList.remove("active"));
    document.querySelectorAll("[data-service]").forEach(item => item.classList.remove("selected"));
    $("bookingForm").hidden = true;
  }

  function setRecoveryUI() {
    auth.heading.textContent = "Reset your TAG TAKAL password";
    auth.nameWrap.hidden = true;
    auth.passwordWrap.hidden = true;
    auth.otpWrap.hidden = true;
    auth.newPasswordWrap.hidden = false;
    auth.confirmPasswordWrap.hidden = false;
    auth.register.hidden = true;
    auth.login.hidden = true;
    auth.verify.hidden = true;
    auth.forgot.hidden = true;
    auth.reset.hidden = false;
    auth.logout.hidden = true;
    status("Enter and confirm your new password.");
  }

  async function loadProfile() {
    if (!currentUser) return null;
    const { data, error } = await db.from("profiles")
      .select("id, full_name, phone, role")
      .eq("id", currentUser.id)
      .maybeSingle();
    if (error) throw error;

    // A profile may be created by a database trigger. If it is not ready,
    // keep the account usable as a normal customer, never as an admin.
    return data || {
      id: currentUser.id,
      full_name: currentUser.user_metadata?.full_name || "",
      phone: currentUser.phone || "",
      role: "customer"
    };
  }

  async function syncSession() {
    const { data, error } = await db.auth.getSession();
    if (error) throw error;
    currentUser = data.session?.user || null;

    if (!currentUser) {
      currentProfile = null;
      recoveryMode = false;
      setLoggedOutUI();
      return;
    }
    if (recoveryMode) {
      setRecoveryUI();
      return;
    }

    try {
      currentProfile = await loadProfile();
    } catch (error) {
      console.error("Profile load:", error);
      currentProfile = {
        id: currentUser.id,
        full_name: currentUser.user_metadata?.full_name || "",
        phone: currentUser.phone || "",
        role: "customer"
      };
      status("Signed in. Profile details could not be loaded; admin access remains disabled.");
    }
    setLoggedInUI();
    if (isAdmin()) {
      $("adminAccessMessage").hidden = true;
      $("adminContent").hidden = false;
    }
  }

  auth.register.addEventListener("click", async () => {
    const name = auth.name.value.trim();
    const identifier = auth.identifier.value.trim();
    const password = auth.password.value;
    if (!name || !identifier || password.length < 8) {
      status("Enter your name, mobile number or email, and a password of at least 8 characters.");
      return;
    }
    auth.register.disabled = true;
    try {
      let result;
      if (isEmail(identifier)) {
        result = await db.auth.signUp({
          email: identifier.toLowerCase(),
          password,
          options: {
            data: { full_name: name },
            emailRedirectTo: window.location.origin + window.location.pathname
          }
        });
        pendingOtpType = "email";
      } else {
        result = await db.auth.signUp({
          phone: normalizePhone(identifier),
          password,
          options: { data: { full_name: name } }
        });
        pendingOtpType = "sms";
      }
      if (result.error) throw result.error;
      if (result.data.session) {
        await syncSession();
        status("Account created successfully.");
      } else {
        auth.otpWrap.hidden = false;
        auth.verify.hidden = false;
        auth.register.hidden = true;
        auth.login.hidden = true;
        status("A verification code has been sent. Enter it to activate your account.");
      }
    } catch (error) {
      status("Registration error: " + error.message);
    } finally {
      auth.register.disabled = false;
    }
  });

  auth.verify.addEventListener("click", async () => {
    const identifier = auth.identifier.value.trim();
    const token = auth.otp.value.trim();
    if (!token) return status("Enter the verification code.");
    auth.verify.disabled = true;
    try {
      const payload = isEmail(identifier)
        ? { email: identifier.toLowerCase(), token, type: "email" }
        : { phone: normalizePhone(identifier), token, type: "sms" };
      const { error } = await db.auth.verifyOtp(payload);
      if (error) throw error;
      await syncSession();
      status("Your account has been verified.");
    } catch (error) {
      status("Verification error: " + error.message);
    } finally {
      auth.verify.disabled = false;
    }
  });

  auth.login.addEventListener("click", async () => {
    const identifier = auth.identifier.value.trim();
    const password = auth.password.value;
    if (!identifier || !password) return status("Enter your mobile number or email and password.");
    auth.login.disabled = true;
    try {
      const credentials = isEmail(identifier)
        ? { email: identifier.toLowerCase(), password }
        : { phone: normalizePhone(identifier), password };
      const { error } = await db.auth.signInWithPassword(credentials);
      if (error) throw error;
      await syncSession();
      status("Welcome back to TAG TAKAL.");
    } catch (error) {
      status("Login error: " + error.message);
    } finally {
      auth.login.disabled = false;
    }
  });

  auth.forgot.addEventListener("click", async () => {
    const email = auth.identifier.value.trim().toLowerCase();
    if (!isEmail(email)) return status("Enter the email address registered to your account.");
    auth.forgot.disabled = true;
    try {
      const recoveryRedirect = new URL(window.location.href);
      recoveryRedirect.searchParams.set("mode", "recovery");
      recoveryRedirect.hash = "";
      const { error } = await db.auth.resetPasswordForEmail(email, {
        redirectTo: recoveryRedirect.toString()
      });
      if (error) throw error;
      status("Password recovery email sent. Open the link in that email to continue.");
    } catch (error) {
      status("Recovery error: " + error.message);
    } finally {
      auth.forgot.disabled = false;
    }
  });

  auth.reset.addEventListener("click", async () => {
    const password = auth.newPassword.value;
    if (password.length < 8) return status("Password must contain at least 8 characters.");
    if (password !== auth.confirmPassword.value) return status("The passwords do not match.");
    auth.reset.disabled = true;
    try {
      const { error } = await db.auth.updateUser({ password });
      if (error) throw error;
      recoveryMode = false;
      window.history.replaceState({}, document.title, window.location.pathname);
      auth.newPassword.value = "";
      auth.confirmPassword.value = "";
      await syncSession();
      status("Your password has been updated.");
    } catch (error) {
      status("Password update error: " + error.message);
    } finally {
      auth.reset.disabled = false;
    }
  });

  auth.logout.addEventListener("click", async () => {
    auth.logout.disabled = true;
    try {
      const { error } = await db.auth.signOut();
      if (error) throw error;
      currentUser = null;
      currentProfile = null;
      setLoggedOutUI();
      if (window.TAG_TAKAL.refreshMarketplace) window.TAG_TAKAL.refreshMarketplace();
    } catch (error) {
      status("Logout error: " + error.message);
    } finally {
      auth.logout.disabled = false;
    }
  });


  let selectedHelpCategory = "electrician";
  const helpLabels = {
    electrician: "Electrician",
    plumber: "Plumber",
    mechanic: "Mechanic",
    other: "Other local service"
  };
  document.querySelectorAll("[data-help-category]").forEach(button => {
    button.addEventListener("click", () => {
      if (!currentUser) { $("authPanel").hidden = false; $("authPanel").scrollIntoView({behavior:"smooth"}); return; }
      selectedHelpCategory = button.dataset.helpCategory;
      document.querySelectorAll("[data-help-category]").forEach(item => {
        item.classList.toggle("selected", item === button);
      });
      $("serviceRequestHeading").textContent = "Request: " + helpLabels[selectedHelpCategory];
      $("serviceRequestForm").hidden = false;
      $("serviceRequestForm").scrollIntoView({behavior:"smooth",block:"center"});
    });
  });

  $("serviceRequestForm").addEventListener("submit", async event => {
    event.preventDefault();
    const requestForm = event.currentTarget;
    const values = Object.fromEntries(new FormData(requestForm).entries());
    const name = String(values.name || currentProfile?.full_name || "").trim();
    const phone = String(values.phone || currentProfile?.phone || currentUser?.phone || "").trim();
    const issue = String(values.issue || "").trim();
    const location = String(values.location || "").trim();
    const message = $("serviceRequestMessage");
    if (!name || !phone || !issue || !location) {
      message.textContent = "Please complete all fields.";
      return;
    }
    if (!currentUser) {
      auth.name.value = name;
      auth.identifier.value = phone;
      message.textContent = "Your details are ready. Log in or create an account to send this request.";
      $("authPanel").scrollIntoView({behavior:"smooth",block:"center"});
      auth.identifier.focus({preventScroll:true});
      return;
    }
    const submit = requestForm.querySelector('[type="submit"]');
    submit.disabled = true;
    message.textContent = "Sending your request…";
    try {
      const {error} = await db.from("service_requests").insert({
        customer_id: currentUser.id,
        customer_name: name,
        customer_phone: phone,
        category: selectedHelpCategory,
        issue_description: issue,
        location
      });
      if(error) throw error;
      requestForm.reset();
      message.textContent = "Your request has been sent. TAG TAKAL will coordinate with you.";
      await loadMyServiceRequests();
      if(isAdmin()) await loadAdminServiceRequests();
    } catch(error) {
      console.error("Service request:",error);
      message.textContent = "Could not send request: " + error.message;
    } finally {
      submit.disabled = false;
    }
  });

  async function loadMyServiceRequests() {
    const box = $("myServiceRequests");
    if(!box || !currentUser) return;
    const {data,error} = await db.from("service_requests").select("*")
      .eq("customer_id",currentUser.id).order("created_at",{ascending:false});
    box.replaceChildren();
    if(error) { box.textContent = "Could not load requests: " + error.message; return; }
    if(!data?.length) { box.textContent = "No service requests yet."; return; }
    data.forEach(item => {
      const card = element("div","card");
      card.append(
        element("h3","",helpLabels[item.category] || item.category),
        element("p","","Problem: " + item.issue_description),
        element("p","","Location: " + item.location),
        element("p","","Status: " + item.status.replaceAll("_"," ")),
        element("small","",formatDate(item.created_at))
      );
      box.appendChild(card);
    });
  }

  async function loadAdminServiceRequests() {
    const box = $("adminServiceRequests");
    if(!box || !isAdmin()) return;
    const {data,error} = await db.from("service_requests").select("*")
      .order("created_at",{ascending:false});
    box.replaceChildren();
    if(error) { box.textContent = "Could not load service requests: " + error.message; return; }
    if(!data?.length) { box.textContent = "No service requests yet."; return; }
    data.forEach(item => {
      const card = element("div","card");
      card.append(
        element("h3","",helpLabels[item.category] || item.category),
        element("p","","Customer: " + item.customer_name),
        element("p","","Phone: " + item.customer_phone),
        element("p","","Problem: " + item.issue_description),
        element("p","","Location: " + item.location),
        element("p","","Current status: " + item.status.replaceAll("_"," "))
      );
      const select = document.createElement("select");
      ["pending","assigned","in_progress","completed","cancelled"].forEach(status => {
        const option = document.createElement("option");
        option.value=status; option.textContent=status.replaceAll("_"," ");
        option.selected=item.status===status; select.appendChild(option);
      });
      const update=element("button","primary","Update request");
      update.type="button";
      update.addEventListener("click",async()=>{
        update.disabled=true;
        const {error:updateError}=await db.from("service_requests")
          .update({status:select.value}).eq("id",item.id);
        if(updateError) { alert("Could not update: "+updateError.message); update.disabled=false; return; }
        await loadAdminServiceRequests();
      });
      card.append(select,update);
      box.appendChild(card);
    });
  }

  form.booking.addEventListener("submit", async event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form.booking).entries());
    const customerName = String(values.name || currentProfile?.full_name || "").trim();
    const customerPhone = String(values.phone || currentProfile?.phone || currentUser.phone || "").trim();
    const pickup = String(values.pickup || "").trim();
    if (!customerName || !customerPhone || !pickup) {
      showMessage(form.booking, "Please enter your name, phone number and pickup location.");
      return;
    }
    const destination = String(values.destination || "").trim();
    if (selectedService !== "shops" && !destination) {
      showMessage(form.booking, "Please enter your destination.");
      form.booking.elements.destination.focus();
      return;
    }
    if (!currentUser) {
      auth.name.value = customerName;
      auth.identifier.value = customerPhone;
      showMessage(form.booking, "Your details are saved here. Log in or create an account below to send this request.");
      $("authPanel").scrollIntoView({ behavior: "smooth", block: "center" });
      auth.identifier.focus({ preventScroll: true });
      return;
    }
    const submit = form.booking.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const { error } = await db.from("bookings").insert({
        customer_id: currentUser.id,
        service_type: selectedService === "shops" ? "local_shop" : selectedService,
        customer_name: customerName,
        customer_phone: customerPhone,
        pickup_location: pickup,
        destination: destination || null,
        details: String(values.details || "").trim(),
        status: "pending"
      });
      if (error) throw error;
      form.booking.reset();
      showMessage(form.booking, "Your request has been submitted.");
      await loadMyBookings();
      if (isAdmin()) await loadAdminData();
    } catch (error) {
      console.error("Booking submission:", error);
      showMessage(form.booking, "Request error: " + error.message);
    } finally {
      submit.disabled = false;
    }
  });

  form.rider.addEventListener("submit", async event => {
    event.preventDefault();
    if (!currentUser) {
      showMessage(form.rider, "Please log in before registering as a rider.");
      return;
    }
    const values = Object.fromEntries(new FormData(form.rider).entries());
    if (!["Motorcycle", "Taxi"].includes(values.vehicle)) {
      showMessage(form.rider, "Choose Motorcycle or Taxi.");
      return;
    }
    const submit = form.rider.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const { error } = await db.from("riders").insert({
        user_id: currentUser.id,
        full_name: String(values.name || "").trim(),
        phone: String(values.phone || "").trim(),
        area: String(values.area || "Wari"),
        vehicle_type: values.vehicle,
        available: values.availability === "Available"
      });
      if (error) throw error;
      form.rider.reset();
      showMessage(form.rider, "Rider application submitted and awaiting admin approval.");
      await loadMyRider();
      if (isAdmin()) await loadAdminData();
    } catch (error) {
      console.error("Rider registration:", error);
      showMessage(form.rider, "Registration error: " + error.message);
    } finally {
      submit.disabled = false;
    }
  });

  async function loadMyBookings() {
    if (!currentUser) return;
    form.customerRequests.textContent = "Loading your requests…";
    try {
      const { data, error } = await db.from("bookings").select("*")
        .eq("customer_id", currentUser.id).order("created_at", { ascending: false });
      if (error) throw error;
      form.customerRequests.replaceChildren();
      if (!data?.length) {
        form.customerRequests.textContent = "No requests yet.";
        return;
      }
      data.forEach(item => {
        const card = element("div", "card");
        card.append(
          element("h3", "", "Request #" + String(item.id).slice(0, 8)),
          element("p", "", "Service: " + item.service_type),
          element("p", "", "Pickup: " + item.pickup_location),
          element("p", "", "Destination: " + (item.destination || "Not specified")),
          element("p", "", "Status: " + item.status),
          element("p", "", "Date: " + formatDate(item.created_at))
        );
        form.customerRequests.appendChild(card);
      });
    } catch (error) {
      form.customerRequests.textContent = "Could not load requests: " + error.message;
    }
  }

  async function loadMyRider() {
    if (!currentUser) return;
    form.riderRequests.textContent = "Loading rider application…";
    try {
      const { data, error } = await db.from("riders").select("*")
        .eq("user_id", currentUser.id).order("created_at", { ascending: false });
      if (error) throw error;
      form.riderRequests.replaceChildren();
      if (!data?.length) {
        form.riderRequests.textContent = "No rider applications yet.";
        return;
      }
      data.forEach(item => {
        const card = element("div", "card");
        card.append(
          element("h3", "", item.full_name),
          element("p", "", "Vehicle: " + item.vehicle_type),
          element("p", "", "Area: " + item.area),
          element("p", "", "Availability: " + (item.available ? "Available" : "Unavailable")),
          element("p", "", "Application: " + (item.approved ? "Approved" : "Pending admin approval"))
        );
        form.riderRequests.appendChild(card);
      });
    } catch (error) {
      form.riderRequests.textContent = "Could not load rider application: " + error.message;
    }
  }

  async function loadAdminData() {
    if (!isAdmin()) return;
    try {
      await loadAdminServiceRequests();
      const [bookingResult, riderResult] = await Promise.all([
        db.from("bookings").select("*").order("created_at", { ascending: false }),
        db.from("riders").select("*").order("created_at", { ascending: false })
      ]);
      if (bookingResult.error) throw bookingResult.error;
      if (riderResult.error) throw riderResult.error;

      form.adminBookings.replaceChildren();
      if (!bookingResult.data?.length) form.adminBookings.textContent = "No booking requests yet.";
      (bookingResult.data || []).forEach(item => {
        const card = element("div", "card");
        card.append(
          element("h3", "", "Request #" + String(item.id).slice(0, 8)),
          element("p", "", "Customer: " + (item.customer_name || "—")),
          element("p", "", "Phone: " + (item.customer_phone || "—")),
          element("p", "", "Service: " + item.service_type),
          element("p", "", "Pickup: " + item.pickup_location),
          element("p", "", "Destination: " + (item.destination || "—")),
          element("p", "", "Status: " + item.status)
        );
        const statusSelect = document.createElement("select");
        ["pending", "accepted", "in_progress", "completed", "cancelled"].forEach(value => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = value.replace("_", " ");
          option.selected = item.status === value;
          statusSelect.appendChild(option);
        });
        const update = element("button", "primary", "Update status");
        update.type = "button";
        update.addEventListener("click", async () => {
          update.disabled = true;
          try {
            const { error } = await db.from("bookings").update({ status: statusSelect.value }).eq("id", item.id);
            if (error) throw error;
            await loadAdminData();
          } catch (error) {
            alert("Booking update failed: " + error.message);
            update.disabled = false;
          }
        });
        card.append(statusSelect, update);
        form.adminBookings.appendChild(card);
      });

      form.adminRiders.replaceChildren();
      if (!riderResult.data?.length) form.adminRiders.textContent = "No rider registrations yet.";
      (riderResult.data || []).forEach(item => {
        const card = element("div", "card");
        card.append(
          element("h3", "", item.full_name),
          element("p", "", "Phone: " + item.phone),
          element("p", "", "Vehicle: " + item.vehicle_type),
          element("p", "", "Area: " + item.area),
          element("p", "", "Availability: " + (item.available ? "Available" : "Unavailable")),
          element("p", "", "Application: " + (item.approved ? "Approved" : "Pending"))
        );
        if (!item.approved) {
          const approve = element("button", "primary", "Approve rider");
          approve.type = "button";
          approve.addEventListener("click", async () => {
            approve.disabled = true;
            try {
              const { error } = await db.rpc("set_rider_approval", {
                p_rider_id: item.id,
                p_approved: true
              });
              if (error) throw error;
              await loadAdminData();
            } catch (error) {
              alert("Rider approval failed: " + error.message);
              approve.disabled = false;
            }
          });
          card.appendChild(approve);
        }
        form.adminRiders.appendChild(card);
      });
      $("bookingCount").textContent = bookingResult.data?.length || 0;
      $("riderCount").textContent = riderResult.data?.length || 0;
    } catch (error) {
      console.error("Admin data:", error);
      form.adminBookings.textContent = "Admin data error: " + error.message;
    }
  }

  db.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") {
      recoveryMode = true;
      setRecoveryUI();
      return;
    }
    if (event === "SIGNED_OUT") {
      currentUser = null;
      currentProfile = null;
      setLoggedOutUI();
      return;
    }
    if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
      Promise.resolve().then(() => syncSession()).catch(error => {
        console.error("Session refresh:", error);
        status("Session error: " + error.message);
      });
    }
  });

  window.TAG_TAKAL = {
    get currentUser() { return currentUser; },
    get currentProfile() { return currentProfile; },
    isAdmin,
    db,
    refreshMarketplace: () => {
      document.dispatchEvent(new CustomEvent("tagtakal:refresh-marketplace"));
    }
  };

  // Admin access is checked against the database profile role only.
  $("adminAccessMessage").hidden = true;
  $("adminContent").hidden = true;
  setLoggedOutUI();
  syncSession().catch(error => {
    console.error("TAG TAKAL startup:", error);
    status("Startup error: " + error.message);
  });
})();