
"use strict";

// ==========================================
// TAG TAKAL — APPLICATION v3
// ==========================================

const db = window.supabaseClient;

if (!db) {
  console.error("Supabase client not initialized.");
  throw new Error("Supabase client unavailable.");
}

// ==========================================
// DOM ELEMENTS
// ==========================================

const $ = id => document.getElementById(id);

const bookingForm = $("bookingForm");
const riderForm = $("riderForm");
const customerRequests = $("customerRequests");
const riderRequests = $("riderRequests");
const adminBookings = $("adminBookings");
const adminRiders = $("adminRiders");

let currentUser = null;
let currentProfile = null;
let selectedService = "ride";
let passwordRecoveryMode = false;

const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".panel");

// ==========================================
// HELPERS
// ==========================================

function el(tag, className, content) {
  const node = document.createElement(tag);

  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;

  return node;
}

function showMessage(container, content) {
  if (!container) return;

  let notice = container.querySelector(".form-message");

  if (!notice) {
    notice = el("p", "form-message");
    notice.setAttribute("role", "status");
    container.appendChild(notice);
  }

  notice.textContent = content;
}

function normalizePhone(value) {
  let phone = value.trim().replace(/[\s()-]/g, "");

  if (phone.startsWith("03")) {
    phone = "+92" + phone.slice(1);
  } else if (phone.startsWith("92")) {
    phone = "+" + phone;
  }

  return phone;
}

function isAdmin() {
  return Boolean(
    currentUser &&
    currentProfile &&
    currentProfile.role === "admin"
  );
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "N/A";
}

// ==========================================
// AUTHENTICATION INTERFACE
// ==========================================

const authPanel = el("section", "card");
authPanel.id = "authPanel";
authPanel.style.margin = "20px 0";

const authHeading = el("h2", "", "Account access");
const authForm = el("form");

authPanel.appendChild(authHeading);
authPanel.appendChild(authForm);

function addField(labelText, name, type, placeholder) {
  const label = el("label");
  label.appendChild(el("span", "", labelText));

  const input = document.createElement("input");

  input.name = name;
  input.type = type;
  input.placeholder = placeholder;
  input.required = true;

  if (
    name === "password" ||
    name === "new_password" ||
    name === "confirm_password"
  ) {
    input.minLength = 8;
  }

  if (name === "phone") {
    input.inputMode = "tel";
  }

  label.appendChild(input);
  authForm.appendChild(label);
authForm.addEventListener("submit", event => {
  event.preventDefault();
});
  return input;
}

const fullNameInput = addField(
  "Full name",
  "full_name",
  "text",
  "Your full name"
);

const phoneInput = addField(
  "Mobile number or email",
  "phone",
  "text",
  "03xx xxxxxxx or email"
);

const passwordInput = addField(
  "Password (minimum 8 characters)",
  "password",
  "password",
  "Enter password"
);

const otpInput = addField(
  "SMS verification code",
  "otp",
  "text",
  "Enter OTP"
);

otpInput.hidden = true;
otpInput.maxLength = 6;
otpInput.inputMode = "numeric";

const newPasswordInput = addField(
  "New password",
  "new_password",
  "password",
  "Enter your new password"
);

const confirmPasswordInput = addField(
  "Confirm new password",
  "confirm_password",
  "password",
  "Confirm your new password"
);

newPasswordInput.parentElement.hidden = true;
confirmPasswordInput.parentElement.hidden = true;

const registerButton = el("button", "primary", "Create account");
const loginButton = el("button", "primary", "Log in");
const verifyButton = el("button", "primary", "Verify phone");
const logoutButton = el("button", "danger", "Log out");

const forgotPasswordButton = el(
  "button",
  "primary",
  "Forgot password?"
);

const resetPasswordButton = el(
  "button",
  "primary",
  "Save new password"
);

[
  registerButton,
  loginButton,
  verifyButton,
  logoutButton,
  forgotPasswordButton,
  resetPasswordButton
].forEach(button => {
  button.type = "button";
});

verifyButton.hidden = true;
logoutButton.hidden = true;
resetPasswordButton.hidden = true;

const authMessage = el("p", "form-message");
authMessage.setAttribute("role", "status");

authForm.append(
  registerButton,
  loginButton,
  verifyButton,
  logoutButton,
  forgotPasswordButton,
  resetPasswordButton,
  authMessage
);

document.querySelector(".hero").insertAdjacentElement(
  "afterend",
  authPanel
);

function authStatus(text) {
  authMessage.textContent = text;
}

// ==========================================
// NAVIGATION
// ==========================================

function openPanel(target) {
  if (target === "admin" && !isAdmin()) {
    authStatus(
      "Administrator access required. Please log in with an admin account."
    );
    return;
  }

  tabs.forEach(tab => {
    tab.classList.toggle("active", tab.dataset.tab === target);
  });

  panels.forEach(panel => {
    panel.classList.toggle("active", panel.id === target);
  });

  if (target === "admin") {
    loadAdminData();
  }
}

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    openPanel(tab.dataset.tab);
  });
});

// ==========================================
// SERVICE SELECTION
// ==========================================

document.querySelectorAll("[data-service]").forEach(button => {
  button.addEventListener("click", () => {
    selectedService = button.dataset.service;

    document.querySelectorAll(".service").forEach(item => {
      item.classList.toggle("selected", item === button);
    });

    console.log("Selected service:", selectedService);
  });
});

// ==========================================
// AUTHENTICATION DISPLAY
// ==========================================

function showLoggedOut() {
  currentUser = null;
  currentProfile = null;
  passwordRecoveryMode = false;

  authHeading.textContent = "Create an account or log in";

  fullNameInput.parentElement.hidden = false;
  phoneInput.parentElement.hidden = false;
  passwordInput.parentElement.hidden = false;

  newPasswordInput.parentElement.hidden = true;
  confirmPasswordInput.parentElement.hidden = true;

  passwordInput.value = "";
  newPasswordInput.value = "";
  confirmPasswordInput.value = "";
  otpInput.value = "";
  otpInput.hidden = true;

  registerButton.hidden = false;
  loginButton.hidden = false;
  verifyButton.hidden = true;
  logoutButton.hidden = true;
  forgotPasswordButton.hidden = false;
  resetPasswordButton.hidden = true;

  bookingForm.hidden = true;
  riderForm.hidden = true;

  customerRequests.textContent = "Log in to view your requests.";
  riderRequests.textContent = "Log in to view rider applications.";

  authStatus("Register or log in to use TAG TAKAL.");

  openPanel("customer");
}

function showLoggedIn() {
  authHeading.textContent =
    "Logged in: " +
    (
      currentProfile.full_name ||
      currentUser.phone ||
      currentUser.email
    );

  fullNameInput.parentElement.hidden = true;
  phoneInput.parentElement.hidden = true;
  passwordInput.parentElement.hidden = true;
  otpInput.hidden = true;

  newPasswordInput.parentElement.hidden = true;
  confirmPasswordInput.parentElement.hidden = true;

  registerButton.hidden = true;
  loginButton.hidden = true;
  verifyButton.hidden = true;
  logoutButton.hidden = false;
  forgotPasswordButton.hidden = true;
  resetPasswordButton.hidden = true;

  bookingForm.hidden = false;
  riderForm.hidden = false;

  authStatus("Your TAG TAKAL account is active.");

  loadMyBookings();
  loadMyRider();
}

function showPasswordRecovery() {
  passwordRecoveryMode = true;

  authHeading.textContent = "Reset your TAG TAKAL password";

  fullNameInput.parentElement.hidden = true;
  phoneInput.parentElement.hidden = true;
  passwordInput.parentElement.hidden = true;
  otpInput.hidden = true;

  newPasswordInput.parentElement.hidden = false;
  confirmPasswordInput.parentElement.hidden = false;

  registerButton.hidden = true;
  loginButton.hidden = true;
  verifyButton.hidden = true;
  logoutButton.hidden = true;
  forgotPasswordButton.hidden = true;
  resetPasswordButton.hidden = false;

  bookingForm.hidden = true;
  riderForm.hidden = true;

  authStatus("Enter and confirm your new password.");
}

// ==========================================
// PASSWORD RECOVERY REQUEST
// ==========================================

forgotPasswordButton.addEventListener("click", async () => {
  const email = phoneInput.value.trim().toLowerCase();

  if (!email || !email.includes("@")) {
    authStatus("Enter your registered email address first.");
    return;
  }

  forgotPasswordButton.disabled = true;

  try {
    const { error } = await db.auth.resetPasswordForEmail(email, {
      redirectTo:
        window.location.origin + window.location.pathname
    });

    if (error) throw error;

    authStatus("Recovery email sent. Check your inbox.");

  } catch (error) {
    console.error("Password recovery error:", error);
    authStatus("Recovery error: " + error.message);

  } finally {
    forgotPasswordButton.disabled = false;
  }
});

// ==========================================
// SAVE NEW PASSWORD
// ==========================================

resetPasswordButton.addEventListener("click", async () => {
  const newPassword = newPasswordInput.value;
  const confirmPassword = confirmPasswordInput.value;

  if (newPassword.length < 8) {
    authStatus("Password must contain at least 8 characters.");
    return;
  }

  if (newPassword !== confirmPassword) {
    authStatus("Passwords do not match.");
    return;
  }

  resetPasswordButton.disabled = true;

  try {
    const { error } = await db.auth.updateUser({
      password: newPassword
    });

    if (error) throw error;

    passwordRecoveryMode = false;

    newPasswordInput.value = "";
    confirmPasswordInput.value = "";

    await loadSession();

    authStatus("Your password has been updated successfully.");

  } catch (error) {
    console.error("Password update error:", error);
    authStatus("Password update error: " + error.message);

  } finally {
    resetPasswordButton.disabled = false;
  }
});

// ==========================================
// REGISTER
// ==========================================

registerButton.addEventListener("click", async () => {
  const name = fullNameInput.value.trim();
  const identifier = phoneInput.value.trim();
  const password = passwordInput.value;

  if (!name || !identifier || password.length < 8) {
    authStatus(
      "Enter your name, mobile number and a password of at least 8 characters."
    );
    return;
  }

  if (identifier.includes("@")) {
    authStatus("Registration currently requires a mobile number.");
    return;
  }

  registerButton.disabled = true;

  try {
    const { data, error } = await db.auth.signUp({
      phone: normalizePhone(identifier),
      password,
      options: {
        data: { full_name: name }
      }
    });

    if (error) throw error;

    if (data.session) {
      await loadSession();
      authStatus("Registration successful.");

    } else {
      otpInput.hidden = false;
      verifyButton.hidden = false;
      registerButton.hidden = true;
      loginButton.hidden = true;

      authStatus("Enter the SMS verification code.");
    }

  } catch (error) {
    authStatus("Registration error: " + error.message);

  } finally {
    registerButton.disabled = false;
  }
});

// ==========================================
// VERIFY OTP
// ==========================================

verifyButton.addEventListener("click", async () => {
  const phone = normalizePhone(phoneInput.value);
  const token = otpInput.value.trim();

  if (!token) {
    authStatus("Enter your verification code.");
    return;
  }

  verifyButton.disabled = true;

  try {
    const { error } = await db.auth.verifyOtp({
      phone,
      token,
      type: "sms"
    });

    if (error) throw error;

    await loadSession();
    authStatus("Phone verified successfully.");

  } catch (error) {
    authStatus("Verification error: " + error.message);

  } finally {
    verifyButton.disabled = false;
  }
});

// ==========================================
// LOGIN
// ==========================================

loginButton.addEventListener("click", async () => {
  const identifier = phoneInput.value.trim();
  const password = passwordInput.value;

  if (!identifier || !password) {
    authStatus("Enter your mobile number or email and password.");
    return;
  }

  loginButton.disabled = true;

  try {
    const credentials = identifier.includes("@")
      ? {
          email: identifier.toLowerCase(),
          password
        }
      : {
          phone: normalizePhone(identifier),
          password
        };

    const { error } = await db.auth.signInWithPassword(credentials);

    if (error) throw error;

    await loadSession();
    authStatus("Welcome back to TAG TAKAL.");

  } catch (error) {
    authStatus("Login error: " + error.message);

  } finally {
    loginButton.disabled = false;
  }
});

// ==========================================
// LOGOUT
// ==========================================

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;

  try {
    const { error } = await db.auth.signOut();

    if (error) throw error;

    showLoggedOut();

  } catch (error) {
    authStatus("Logout error: " + error.message);

  } finally {
    logoutButton.disabled = false;
  }
});

// ==========================================
// LOAD SESSION AND PROFILE
// ==========================================

async function loadSession() {
  const { data, error } = await db.auth.getSession();

  if (error) throw error;

  if (!data.session) {
    showLoggedOut();
    return;
  }

  currentUser = data.session.user;

  // Recovery does not require loading the user's profile.
  if (passwordRecoveryMode) {
    showPasswordRecovery();
    return;
  }

  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("id, full_name, phone, role")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (profileError) throw profileError;

  if (!profile) {
    currentProfile = null;
    bookingForm.hidden = true;
    riderForm.hidden = true;
    authStatus("Profile not ready. Contact the administrator.");
    return;
  }

  currentProfile = profile;

  // Check again in case recovery started while loading the profile.
  if (passwordRecoveryMode) {
    showPasswordRecovery();
    return;
  }

  showLoggedIn();
}

// ==========================================
// CUSTOMER BOOKINGS
// ==========================================

bookingForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser || !currentProfile) {
    showMessage(bookingForm, "Please log in first.");
    return;
  }

  const form = new FormData(bookingForm);

  const customerName = String(
    form.get("name") || currentProfile.full_name || ""
  ).trim();

  const customerPhone = String(
    form.get("phone") || currentProfile.phone || ""
  ).trim();

  const pickup = String(form.get("pickup") || "").trim();
  const destination = String(form.get("destination") || "").trim();
  const details = String(form.get("details") || "").trim();

  if (!customerName || !customerPhone || !pickup) {
    showMessage(
      bookingForm,
      "Please enter your name, phone number and pickup location."
    );
    return;
  }

  const serviceType = selectedService === "shops"
    ? "local_shop"
    : selectedService;

  const submit = bookingForm.querySelector('[type="submit"]');
  submit.disabled = true;

  try {
    const { error } = await db.from("bookings").insert({
      customer_id: currentUser.id,
      service_type: serviceType,
      customer_name: customerName,
      customer_phone: customerPhone,
      pickup_location: pickup,
      destination: destination || null,
      details,
      status: "pending"
    });

    if (error) throw error;

    showMessage(
      bookingForm,
      "Your request has been submitted successfully!"
    );

    bookingForm.reset();

    await loadMyBookings();

    if (isAdmin()) {
      await loadAdminData();
    }
if (target === "seller" || target === "customer" || target === "admin") {
  if (window.TAG_TAKAL) {
    window.TAG_TAKAL.refreshMarketplace();
  }
}
  } catch (error) {
    console.error("Booking submission error:", error);

    showMessage(
      bookingForm,
      "Booking error: " + error.message
    );

  } finally {
    submit.disabled = false;
  }
});

// ==========================================
// RIDER REGISTRATION
// ==========================================

riderForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser || !currentProfile) {
    showMessage(riderForm, "Please log in first.");
    return;
  }

  const form = new FormData(riderForm);

  const fullName = String(
    form.get("name") || currentProfile.full_name || ""
  ).trim();

  const phone = String(
    form.get("phone") || currentProfile.phone || ""
  ).trim();

  const area = String(form.get("area") || "Wari").trim();
  const vehicleType = String(form.get("vehicle") || "").trim();

  const availability = String(
    form.get("availability") || "Available"
  ).trim();

  if (!fullName || !phone) {
    showMessage(
      riderForm,
      "Please enter your name and phone number."
    );
    return;
  }

  if (!["Motorcycle", "Taxi"].includes(vehicleType)) {
    showMessage(riderForm, "Please select a valid vehicle.");
    return;
  }

  const submit = riderForm.querySelector('[type="submit"]');
  submit.disabled = true;

  try {
    const { error } = await db.from("riders").insert({
      user_id: currentUser.id,
      full_name: fullName,
      phone,
      area,
      vehicle_type: vehicleType,
      available: availability.toLowerCase() === "available"
    });

    if (error) throw error;

    showMessage(
      riderForm,
      "Registration submitted! Your application is awaiting admin approval."
    );

    riderForm.reset();

    await loadMyRider();
if (window.TAG_TAKAL) {
  window.TAG_TAKAL.refreshMarketplace();
}
    if (isAdmin()) {
      await loadAdminData();
    }

  } catch (error) {
    console.error("Rider registration error:", error);

    showMessage(
      riderForm,
      "Registration error: " + error.message
    );

  } finally {
    submit.disabled = false;
  }
});

// ==========================================
// LOAD CUSTOMER REQUESTS
// ==========================================

async function loadMyBookings() {
  if (!currentUser) return;

  customerRequests.textContent = "Loading requests...";

  try {
    const { data, error } = await db
      .from("bookings")
      .select("*")
      .eq("customer_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    customerRequests.replaceChildren();

    if (!data.length) {
      customerRequests.textContent = "No requests yet.";
      return;
    }

    data.forEach(item => {
      const card = el("div", "card");

      card.append(
        el("h3", "", "Booking #" + String(item.id).slice(0, 8)),
        el("p", "", "Service: " + item.service_type),
        el("p", "", "Pickup: " + item.pickup_location),
        el("p", "", "Destination: " + (item.destination || "Not specified")),
        el("p", "", "Status: " + item.status),
        el("p", "", "Date: " + formatDate(item.created_at))
      );

      customerRequests.appendChild(card);
    });

  } catch (error) {
    console.error("Customer requests error:", error);
    customerRequests.textContent = "Loading error: " + error.message;
  }
}

// ==========================================
// LOAD RIDER APPLICATION STATUS
// ==========================================

async function loadMyRider() {
  if (!currentUser) return;

  riderRequests.textContent = "Loading rider information...";

  try {
    const { data, error } = await db
      .from("riders")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    riderRequests.replaceChildren();

    if (!data.length) {
      riderRequests.textContent = "No rider applications yet.";
      return;
    }

    data.forEach(item => {
      const card = el("div", "card");

      const approvalStatus = item.approved
        ? "Approved"
        : "Pending admin approval";

      const availability = item.available
        ? "Available"
        : "Unavailable";

      card.append(
        el("h3", "", item.full_name),
        el("p", "", "Vehicle: " + item.vehicle_type),
        el("p", "", "Area: " + item.area),
        el("p", "", "Availability: " + availability),
        el("p", "", "Application: " + approvalStatus)
      );

      riderRequests.appendChild(card);
    });

  } catch (error) {
    console.error("Rider loading error:", error);
    riderRequests.textContent = "Rider loading error: " + error.message;
  }
}

// ==========================================
// ADMIN MANAGEMENT
// ==========================================

async function loadAdminData() {
  if (!isAdmin()) return;

  try {
    // LOAD BOOKINGS

    const { data: bookings, error: bookingError } = await db
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (bookingError) throw bookingError;

    adminBookings.replaceChildren();

    if (!bookings.length) {
      adminBookings.textContent = "No bookings yet.";
    }

    bookings.forEach(item => {
      const card = el("div", "card");

      card.append(
        el("h3", "", "Booking #" + String(item.id).slice(0, 8)),
        el("p", "", "Customer: " + item.customer_name),
        el("p", "", "Phone: " + item.customer_phone),
        el("p", "", "Service: " + item.service_type),
        el("p", "", "Pickup: " + item.pickup_location),
        el("p", "", "Destination: " + (item.destination || "Not specified")),
        el("p", "", "Status: " + item.status)
      );

      adminBookings.appendChild(card);
    });

    if ($("bookingCount")) {
      $("bookingCount").textContent = bookings.length;
    }

    // LOAD RIDERS

    const { data: riders, error: riderError } = await db
      .from("riders")
      .select("*")
      .order("created_at", { ascending: false });

    if (riderError) throw riderError;

    adminRiders.replaceChildren();

    if (!riders.length) {
      adminRiders.textContent = "No rider applications yet.";
    }

    riders.forEach(item => {
      const card = el("div", "card");

      const status = item.approved
        ? "Approved"
        : "Pending approval";

      card.append(
        el("h3", "", item.full_name),
        el("p", "", "Phone: " + item.phone),
        el("p", "", "Vehicle: " + item.vehicle_type),
        el("p", "", "Area: " + item.area),
        el(
          "p",
          "",
          "Availability: " + (item.available ? "Available" : "Unavailable")
        ),
        el("p", "", "Application: " + status)
      );

      if (!item.approved) {
        const approve = el("button", "primary", "Approve rider");

        approve.type = "button";

        approve.addEventListener("click", async () => {
          approve.disabled = true;

          try {
            const { error } = await db
              .from("riders")
              .update({ approved: true })
              .eq("id", item.id);

            if (error) throw error;

            await loadAdminData();

          } catch (error) {
            console.error("Rider approval error:", error);
            alert("Could not approve rider: " + error.message);
            approve.disabled = false;
          }
        });

        card.appendChild(approve);
      }

      adminRiders.appendChild(card);
    });

    if ($("riderCount")) {
      $("riderCount").textContent = riders.length;
    }

  } catch (error) {
    console.error("Admin loading error:", error);
    adminBookings.textContent = "Admin error: " + error.message;
  }
}

// ==========================================
// UPDATE APPROVAL STATUS
// ==========================================

async function updateStatus(table, id, status) {
  if (!isAdmin()) {
    alert("Administrator access required.");
    return;
  }

  try {
    let updateData;

    if (table === "bookings") {
      const allowedStatuses = [
        "pending",
        "accepted",
        "in_progress",
        "completed",
        "cancelled"
      ];

      if (!allowedStatuses.includes(status)) {
        throw new Error("Invalid booking status.");
      }

      updateData = { status };

    } else if (table === "riders") {
      if (!["approved", "pending"].includes(status)) {
        throw new Error("Invalid rider approval status.");
      }

      updateData = {
        approved: status === "approved"
      };

    } else {
      throw new Error("Unsupported table.");
    }

    const { error } = await db
      .from(table)
      .update(updateData)
      .eq("id", id);

    if (error) throw error;

    alert("Updated successfully.");

    await loadAdminData();

    if (table === "bookings") await loadMyBookings();
    if (table === "riders") await loadMyRider();

  } catch (error) {
    console.error("Update error:", error);
    alert("Update error: " + error.message);
  }
}

// ==========================================
// CLEAR LOCAL DEMO DATA BUTTON
// ==========================================

const clearButton = $("clearData");

if (clearButton) {
  clearButton.addEventListener("click", () => {
    alert(
      "This version does not delete database records. No data was deleted."
    );
  });
}
window.TAG_TAKAL = {
  get currentUser() {
    return currentUser;
  },

  get currentProfile() {
    return currentProfile;
  },

  isAdmin,

  db
};
// ==========================================
// AUTHENTICATION STATE CHANGES
// ==========================================

db.auth.onAuthStateChange(event => {
  if (event === "PASSWORD_RECOVERY") {
    passwordRecoveryMode = true;
    showPasswordRecovery();
  }

  if (event === "SIGNED_OUT") {
    showLoggedOut();
  }

  if (
    event === "SIGNED_IN" ||
    event === "TOKEN_REFRESHED"
  ) {
    setTimeout(() => {
      loadSession().catch(error => {
        console.error("Session error:", error);
        authStatus("Session error: " + error.message);
      });
    }, 0);
  }
});

// ==========================================
// APPLICATION STARTUP
// ==========================================

async function initializeTagTakal() {
  console.log("TAG TAKAL: Starting application...");

  try {
    await loadSession();
    console.log("TAG TAKAL: Application ready.");

  } catch (error) {
    console.error("TAG TAKAL initialization error:", error);
    authStatus("Initialization error: " + error.message);
  }
}

initializeTagTakal();
