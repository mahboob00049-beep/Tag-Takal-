"use strict";

// TAG TAKAL — Supabase-connected application

const db = window.supabaseClient;

if (!db) {
  alert("Connection error. Please refresh TAG TAKAL.");
  throw new Error("Supabase client not initialized");
}

const bookingForm = document.getElementById("bookingForm");
const riderForm = document.getElementById("riderForm");

let selectedService = "ride";
let currentUser = null;
let currentProfile = null;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function message(container, text) {
  let notice = container.querySelector(".form-message");
  if (!notice) {
    notice = el("p", "form-message");
    notice.setAttribute("role", "status");
    container.appendChild(notice);
  }
  notice.textContent = text;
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

// Authentication interface
const authPanel = el("section", "card");
authPanel.id = "authPanel";
authPanel.style.margin = "20px 0";

const authHeading = el("h2", "", "Account access");
authPanel.appendChild(authHeading);

const authForm = el("form");
authForm.id = "authForm";

function addAuthField(labelText, name, type, placeholder) {
  const label = el("label");
  label.appendChild(el("span", "", labelText));

  const input = document.createElement("input");
  input.name = name;
  input.type = type;
  input.placeholder = placeholder;
  input.required = true;

  if (name === "phone") input.inputMode = "tel";
  if (name === "password") input.minLength = 8;

  label.appendChild(input);
  authForm.appendChild(label);
  return input;
}

const fullNameInput = addAuthField(
  "Full name",
  "full_name",
  "text",
  "Your full name"
);

const phoneInput = addAuthField(
  "Mobile number",
  "phone",
  "tel",
  "03xx xxxxxxx"
);

const passwordInput = addAuthField(
  "Password (minimum 8 characters)",
  "password",
  "password",
  "Create or enter password"
);

const otpInput = addAuthField(
  "Verification code",
  "otp",
  "text",
  "Enter OTP"
);
otpInput.inputMode = "numeric";
otpInput.maxLength = 6;
otpInput.hidden = true;

const authMessage = el("p", "form-message");
authMessage.setAttribute("role", "status");

const registerButton = el("button", "primary", "Create account");
registerButton.type = "button";

const loginButton = el("button", "primary", "Log in");
loginButton.type = "button";

const verifyButton = el("button", "primary", "Verify phone");
verifyButton.type = "button";
verifyButton.hidden = true;

const logoutButton = el("button", "danger", "Log out");
logoutButton.type = "button";
logoutButton.hidden = true;

authForm.append(
  registerButton,
  loginButton,
  verifyButton,
  logoutButton,
  authMessage
);

authPanel.appendChild(authForm);

const main = document.querySelector("main");
const hero = main.querySelector(".hero");
hero.insertAdjacentElement("afterend", authPanel);

function setAuthMessage(text) {
  authMessage.textContent = text;
}

function showLoggedOut() {
  currentUser = null;
  currentProfile = null;

  authHeading.textContent = "Create an account or log in";
  fullNameInput.parentElement.hidden = false;
  passwordInput.value = "";
  otpInput.hidden = true;

  registerButton.hidden = false;
  loginButton.hidden = false;
  verifyButton.hidden = true;
  logoutButton.hidden = true;

  bookingForm.hidden = true;
  riderForm.hidden = true;

  document.getElementById("customerRequests").textContent =
    "Log in to view your requests.";

  document.getElementById("riderRequests").textContent =
    "Log in to access the rider portal.";

  setAuthMessage("Register or log in using your mobile number.");
}

function showLoggedIn() {
  authHeading.textContent =
    "Logged in: " + (currentProfile?.full_name || currentUser.phone);

  fullNameInput.parentElement.hidden = true;
  passwordInput.parentElement.hidden = true;
  otpInput.hidden = true;

  registerButton.hidden = true;
  loginButton.hidden = true;
  verifyButton.hidden = true;
  logoutButton.hidden = false;

  bookingForm.hidden = false;
  riderForm.hidden = false;

  setAuthMessage("Your TAG TAKAL account is active.");
  loadMyBookings();
  loadMyRider();
  loadPendingBookings();
}

// Register
registerButton.addEventListener("click", async () => {
  const name = fullNameInput.value.trim();
  const phone = normalizePhone(phoneInput.value);
  const password = passwordInput.value;

  if (!name || !phone || password.length < 8) {
    setAuthMessage("Enter your name, valid phone number and password of at least 8 characters.");
    return;
  }

  registerButton.disabled = true;

  try {
    const { data, error } = await db.auth.signUp({
      phone,
      password,
      options: {
        data: { full_name: name }
      }
    });

    if (error) throw error;

    if (data.session) {
      await loadSession();
      setAuthMessage("Registration successful.");
    } else {
      otpInput.hidden = false;
      verifyButton.hidden = false;
      registerButton.hidden = true;
      loginButton.hidden = true;
      setAuthMessage("Account created. Enter the OTP configured in Supabase.");
    }
  } catch (error) {
    setAuthMessage("Registration error: " + error.message);
  } finally {
    registerButton.disabled = false;
  }
});

// Verify phone
verifyButton.addEventListener("click", async () => {
  const phone = normalizePhone(phoneInput.value);
  const token = otpInput.value.trim();

  if (!token) {
    setAuthMessage("Enter your verification code.");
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
    setAuthMessage("Phone verified successfully.");
  } catch (error) {
    setAuthMessage("Verification error: " + error.message);
  } finally {
    verifyButton.disabled = false;
  }
});

// Login — email or phone
loginButton.addEventListener("click", async () => {
  const identifier = phoneInput.value.trim();
  const password = passwordInput.value;

  if (!identifier || !password) {
    setAuthMessage("Enter your email or mobile number and password.");
    return;
  }

  loginButton.disabled = true;

  try {
    const credentials = identifier.includes("@")
      ? { email: identifier.toLowerCase(), password }
      : { phone: normalizePhone(identifier), password };

    const { error } = await db.auth.signInWithPassword(credentials);

    if (error) throw error;

    await loadSession();
    setAuthMessage("Welcome back to TAG TAKAL.");
  } catch (error) {
    setAuthMessage("Login error: " + error.message);
  } finally {
    loginButton.disabled = false;
  }
});

    if (error) throw error;

    await loadSession();
    setAuthMessage("Welcome back to TAG TAKAL.");
  } catch (error) {
    setAuthMessage("Login error: " + error.message);
  } finally {
    loginButton.disabled = false;
  }
});

// Logout
logoutButton.addEventListener("click", async () => {
  const { error } = await db.auth.signOut();

  if (error) {
    setAuthMessage(error.message);
    return;
  }

  showLoggedOut();
});

// Load user profile
async function loadSession() {
  const { data: authData, error: authError } =
    await db.auth.getUser();

  if (authError) throw authError;

  currentUser = authData.user;

  if (!currentUser) {
    showLoggedOut();
    return;
  }

  const { data, error } = await db
    .from("profiles")
    .select("id, full_name, phone, role")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (error) throw error;

  currentProfile = data;

  if (!currentProfile) {
    setAuthMessage("Your profile is not ready. Please contact the administrator.");
    return;
  }

  showLoggedIn();
}

// Customer booking
bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    message(bookingForm, "Please log in first.");
    return;
  }

  const form = new FormData(bookingForm);

  const booking = {
    customer_id: currentUser.id,
    service_type: selectedService,
    customer_name: String(form.get("name")).trim(),
    customer_phone: normalizePhone(String(form.get("phone"))),
    pickup_location: String(form.get("pickup")).trim(),
    destination: String(form.get("destination")).trim(),
    details: String(form.get("details") || "").trim(),
    status: "pending"
  };

  try {
    const { error } = await db
      .from("bookings")
      .insert(booking);

    if (error) throw error;

    bookingForm.reset();
    message(bookingForm, "Your request was submitted successfully!");
    await loadMyBookings();
  } catch (error) {
    message(bookingForm, "Booking error: " + error.message);
  }
});

// Rider registration
riderForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    message(riderForm, "Please log in first.");
    return;
  }

  const form = new FormData(riderForm);

  const rider = {
    user_id: currentUser.id,
    full_name: String(form.get("name")).trim(),
    phone: normalizePhone(String(form.get("phone"))),
    area: String(form.get("area")),
    vehicle_type: String(form.get("vehicle")),
    available: String(form.get("availability")) === "Available"
  };

  try {
    const { error } = await db
      .from("riders")
      .insert(rider);

    if (error) throw error;

    riderForm.reset();
    message(riderForm, "Registration submitted. Await admin approval.");
    await loadMyRider();
  } catch (error) {
    message(riderForm, "Rider registration error: " + error.message);
  }
});

// Display records safely
function displayRecords(container, entries, title) {
  container.replaceChildren();

  if (!entries || entries.length === 0) {
    container.textContent = "No records yet.";
    return;
  }

  entries.forEach((entry) => {
    const card = el("div", "card");
    card.appendChild(el("h3", "", title));

    Object.entries(entry).forEach(([key, value]) => {
      const line = el(
        "p",
        "muted",
        key.replaceAll("_", " ") + ": " +
        (value === null ? "" : String(value))
      );
      card.appendChild(line);
    });

    container.appendChild(card);
  });
}
// Admin: Load pending rider registrations
// Admin: Load and approve pending riders
async function loadAdminRiders() {
  const container = document.getElementById("adminRiders");

  if (!currentUser || currentProfile?.role !== "admin") {
    container.textContent = "Administrator access required.";
    return;
  }

  container.textContent = "Loading pending riders...";

  const { data, error } = await db
    .from("riders")
    .select("id, full_name, phone, area, vehicle_type, available, approved, created_at")
    .eq("approved", false)
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "Unable to load riders: " + error.message;
    return;
  }

  container.replaceChildren();

  if (!data || data.length === 0) {
    container.textContent = "No pending rider registrations.";
    return;
  }

  data.forEach((rider) => {
    const card = el("div", "card");

    card.appendChild(el("h3", "", rider.full_name));
    card.appendChild(el("p", "", "Phone: " + rider.phone));
    card.appendChild(el("p", "", "Area: " + rider.area));
    card.appendChild(el("p", "", "Vehicle: " + rider.vehicle_type));

    const approve = el("button", "primary", "Approve rider");
    approve.type = "button";

    approve.addEventListener("click", async () => {
      if (!confirm("Approve " + rider.full_name + "?")) return;

      approve.disabled = true;

      const { error: updateError } = await db
        .from("riders")
        .update({ approved: true })
        .eq("id", rider.id)
        .eq("approved", false);

      if (updateError) {
        alert("Approval failed: " + updateError.message);
        approve.disabled = false;
        return;
      }

      alert("Rider approved successfully!");
      await loadAdminRiders();
    });

    card.appendChild(approve);
    container.appendChild(card);
  });
}
// Customer bookings
async function loadMyBookings() {
  if (!currentUser) return;

  const { data, error } = await db
    .from("bookings")
    .select("id, service_type, pickup_location, destination, status, created_at, accepted_by")
    .eq("customer_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    document.getElementById("customerRequests").textContent =
      "Unable to load bookings: " + error.message;
    return;
  }

  displayRecords(
    document.getElementById("customerRequests"),
    data,
    "Your booking"
  );
}

// Rider's own registration
async function loadMyRider() {
  if (!currentUser) return;

  const { data, error } = await db
    .from("riders")
    .select("full_name, area, vehicle_type, available, approved")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) {
    document.getElementById("riderRequests").textContent =
      "Rider status: " + error.message;
    return;
  }

  if (!data) {
    document.getElementById("riderRequests").textContent =
      "No rider registration yet.";
    return;
  }

  displayRecords(
    document.getElementById("riderRequests"),
    [data],
    "Your rider status"
  );
}

// Pending requests for approved riders
async function loadPendingBookings() {
  if (!currentUser) return;

  const { data: rider, error: riderError } = await db
    .from("riders")
    .select("approved")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (riderError || !rider || !rider.approved) return;

  const { data, error } = await db
    .from("bookings")
    .select("id, service_type, pickup_location, destination, details, created_at")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  const container = document.getElementById("riderRequests");
  container.replaceChildren();

  if (error) {
    container.textContent = "Unable to load requests: " + error.message;
    return;
  }

  if (!data || data.length === 0) {
    container.textContent = "No pending bookings currently.";
    return;
  }

  data.forEach((booking) => {
    const card = el("div", "card");
    card.appendChild(el("h3", "", "Available booking"));
    card.appendChild(el("p", "", "Service: " + booking.service_type));
    card.appendChild(el("p", "", "Pickup: " + booking.pickup_location));
    card.appendChild(el("p", "", "Destination: " + booking.destination));
    card.appendChild(el("p", "", "Details: " + (booking.details || "")));

    const accept = el("button", "primary", "Accept booking");
    accept.type = "button";

    accept.addEventListener("click", async () => {
      accept.disabled = true;

      try {
        const { data: accepted, error: acceptError } = await db
          .rpc("accept_booking", {
            p_booking_id: booking.id
          });

        if (acceptError) throw acceptError;

        if (accepted === true) {
          card.textContent = "Booking accepted successfully!";
          await loadPendingBookings();
        } else {
          card.textContent = "This booking has already been accepted.";
          await loadPendingBookings();
        }
      } catch (error) {
        card.appendChild(el("p", "", error.message));
        accept.disabled = false;
      }
    });

    card.appendChild(accept);
    container.appendChild(card);
  });
}

// Service selection
document.querySelectorAll(".service").forEach((button) => {
  button.addEventListener("click", () => {
    selectedService = button.dataset.service;

    document.querySelectorAll(".service").forEach((service) => {
      service.classList.toggle("selected", service === button);
    });
  });
});

// Secure tab navigation
document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", async () => {
    const target = button.dataset.tab;

    if (target === "admin") {
      if (!currentUser || !currentProfile || currentProfile.role !== "admin") {
        alert("Access denied. Administrator login required.");
        return;
      }

      await loadAdminRiders();
    }
const phoneInput = addAuthField(
  "Email or mobile number",
  "phone",
  "text",
  "Enter email or mobile number"
);
    document.querySelectorAll(".tab").forEach((tab) => {
      tab.classList.toggle("active", tab === button);
    });

    document.querySelectorAll(".panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === target);
    });
  });
});
