"use strict";

// ==========================================
// TAG TAKAL — MAIN APPLICATION
// PART 1: AUTHENTICATION
// ==========================================

const db = window.supabaseClient;

if (!db) {
  throw new Error("Supabase client not initialized.");
}

// DOM ELEMENTS
const bookingForm = document.getElementById("bookingForm");
const riderForm = document.getElementById("riderForm");

const customerRequests = document.getElementById("customerRequests");
const riderRequests = document.getElementById("riderRequests");
const adminBookings = document.getElementById("adminBookings");
const adminRiders = document.getElementById("adminRiders");

const bookingCount = document.getElementById("bookingCount");
const riderCount = document.getElementById("riderCount");

let selectedService = "ride";
let currentUser = null;
let currentProfile = null;

// ==========================================
// HELPER FUNCTIONS
// ==========================================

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

function isAdmin() {
  return Boolean(
    currentUser &&
    currentProfile &&
    currentProfile.role === "admin"
  );
}

function formatDate(value) {
  if (!value) return "Not available";

  return new Date(value).toLocaleString();
}

// ==========================================
// AUTHENTICATION INTERFACE
// ==========================================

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

  if (name === "phone") {
    input.inputMode = "tel";
  }

  if (name === "password") {
    input.minLength = 8;
  }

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
  "Mobile number or email",
  "phone",
  "text",
  "03xx xxxxxxx or email"
);

const passwordInput = addAuthField(
  "Password (minimum 8 characters)",
  "password",
  "password",
  "Enter password"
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
const loginButton = el("button", "primary", "Log in");
const verifyButton = el("button", "primary", "Verify phone");
const logoutButton = el("button", "danger", "Log out");

registerButton.type = "button";
loginButton.type = "button";
verifyButton.type = "button";
logoutButton.type = "button";

verifyButton.hidden = true;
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

// ==========================================
// AUTHENTICATION MESSAGES
// ==========================================

function setAuthMessage(text) {
  authMessage.textContent = text;
}

// ==========================================
// LOGGED-OUT DISPLAY
// ==========================================

function showLoggedOut() {
  currentUser = null;
  currentProfile = null;

  authHeading.textContent = "Create an account or log in";

  fullNameInput.parentElement.hidden = false;
  passwordInput.parentElement.hidden = false;

  passwordInput.value = "";
  otpInput.hidden = true;

  registerButton.hidden = false;
  loginButton.hidden = false;
  verifyButton.hidden = true;
  logoutButton.hidden = true;

  bookingForm.hidden = true;
  riderForm.hidden = true;

  customerRequests.textContent =
    "Log in to view your requests.";

  riderRequests.textContent =
    "Log in to access the rider portal.";

  setAuthMessage(
    "Register or log in using your mobile number."
  );

  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle(
      "active",
      tab.dataset.tab === "customer"
    );
  });

  document.querySelectorAll(".panel").forEach(panel => {
    panel.classList.toggle(
      "active",
      panel.id === "customer"
    );
  });
}

// ==========================================
// LOGGED-IN DISPLAY
// ==========================================

function showLoggedIn() {
  authHeading.textContent =
    "Logged in: " +
    (currentProfile.full_name ||
     currentUser.phone ||
     currentUser.email);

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

// ==========================================
// REGISTER ACCOUNT
// ==========================================

registerButton.addEventListener("click", async () => {
  const name = fullNameInput.value.trim();
  const identifier = phoneInput.value.trim();
  const password = passwordInput.value;

  if (!name || !identifier || password.length < 8) {
    setAuthMessage(
      "Enter your name, valid phone number and password of at least 8 characters."
    );
    return;
  }

  if (identifier.includes("@")) {
    setAuthMessage(
      "Registration currently requires a mobile number."
    );
    return;
  }

  const phone = normalizePhone(identifier);

  registerButton.disabled = true;

  try {
    const { data, error } = await db.auth.signUp({
      phone,
      password,
      options: {
        data: {
          full_name: name
        }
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

      setAuthMessage(
        "Account created. Enter the SMS verification code."
      );
    }

  } catch (error) {
    setAuthMessage(
      "Registration error: " + error.message
    );

  } finally {
    registerButton.disabled = false;
  }
});

// ==========================================
// VERIFY PHONE
// ==========================================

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
    setAuthMessage(
      "Verification error: " + error.message
    );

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
    setAuthMessage(
      "Enter your email or mobile number and password."
    );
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

    const { error } = await db.auth.signInWithPassword(
      credentials
    );

    if (error) throw error;

    await loadSession();

    setAuthMessage("Welcome back to TAG TAKAL.");

  } catch (error) {
    setAuthMessage(
      "Login error: " + error.message
    );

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
    setAuthMessage(
      "Logout error: " + error.message
    );

  } finally {
    logoutButton.disabled = false;
  }
});

// ==========================================
// LOAD USER SESSION AND PROFILE
// ==========================================

"use strict";

// ==========================================
// TAG TAKAL — MAIN APPLICATION
// PART 1: AUTHENTICATION
// ==========================================

const db = window.supabaseClient;

if (!db) {
  throw new Error("Supabase client not initialized.");
}

// DOM ELEMENTS
const bookingForm = document.getElementById("bookingForm");
const riderForm = document.getElementById("riderForm");

const customerRequests = document.getElementById("customerRequests");
const riderRequests = document.getElementById("riderRequests");
const adminBookings = document.getElementById("adminBookings");
const adminRiders = document.getElementById("adminRiders");

const bookingCount = document.getElementById("bookingCount");
const riderCount = document.getElementById("riderCount");

let selectedService = "ride";
let currentUser = null;
let currentProfile = null;

// ==========================================
// HELPER FUNCTIONS
// ==========================================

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

function isAdmin() {
  return Boolean(
    currentUser &&
    currentProfile &&
    currentProfile.role === "admin"
  );
}

function formatDate(value) {
  if (!value) return "Not available";

  return new Date(value).toLocaleString();
}

// ==========================================
// AUTHENTICATION INTERFACE
// ==========================================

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

  if (name === "phone") {
    input.inputMode = "tel";
  }

  if (name === "password") {
    input.minLength = 8;
  }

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
  "Mobile number or email",
  "phone",
  "text",
  "03xx xxxxxxx or email"
);

const passwordInput = addAuthField(
  "Password (minimum 8 characters)",
  "password",
  "password",
  "Enter password"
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
const loginButton = el("button", "primary", "Log in");
const verifyButton = el("button", "primary", "Verify phone");
const logoutButton = el("button", "danger", "Log out");

registerButton.type = "button";
loginButton.type = "button";
verifyButton.type = "button";
logoutButton.type = "button";

verifyButton.hidden = true;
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

// ==========================================
// AUTHENTICATION MESSAGES
// ==========================================

function setAuthMessage(text) {
  authMessage.textContent = text;
}

// ==========================================
// LOGGED-OUT DISPLAY
// ==========================================

function showLoggedOut() {
  currentUser = null;
  currentProfile = null;

  authHeading.textContent = "Create an account or log in";

  fullNameInput.parentElement.hidden = false;
  passwordInput.parentElement.hidden = false;

  passwordInput.value = "";
  otpInput.hidden = true;

  registerButton.hidden = false;
  loginButton.hidden = false;
  verifyButton.hidden = true;
  logoutButton.hidden = true;

  bookingForm.hidden = true;
  riderForm.hidden = true;

  customerRequests.textContent =
    "Log in to view your requests.";

  riderRequests.textContent =
    "Log in to access the rider portal.";

  setAuthMessage(
    "Register or log in using your mobile number."
  );

  document.querySelectorAll(".tab").forEach(tab => {
    tab.classList.toggle(
      "active",
      tab.dataset.tab === "customer"
    );
  });

  document.querySelectorAll(".panel").forEach(panel => {
    panel.classList.toggle(
      "active",
      panel.id === "customer"
    );
  });
}

// ==========================================
// LOGGED-IN DISPLAY
// ==========================================

function showLoggedIn() {
  authHeading.textContent =
    "Logged in: " +
    (currentProfile.full_name ||
     currentUser.phone ||
     currentUser.email);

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

// ==========================================
// REGISTER ACCOUNT
// ==========================================

registerButton.addEventListener("click", async () => {
  const name = fullNameInput.value.trim();
  const identifier = phoneInput.value.trim();
  const password = passwordInput.value;

  if (!name || !identifier || password.length < 8) {
    setAuthMessage(
      "Enter your name, valid phone number and password of at least 8 characters."
    );
    return;
  }

  if (identifier.includes("@")) {
    setAuthMessage(
      "Registration currently requires a mobile number."
    );
    return;
  }

  const phone = normalizePhone(identifier);

  registerButton.disabled = true;

  try {
    const { data, error } = await db.auth.signUp({
      phone,
      password,
      options: {
        data: {
          full_name: name
        }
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

      setAuthMessage(
        "Account created. Enter the SMS verification code."
      );
    }

  } catch (error) {
    setAuthMessage(
      "Registration error: " + error.message
    );

  } finally {
    registerButton.disabled = false;
  }
});

// ==========================================
// VERIFY PHONE
// ==========================================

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
    setAuthMessage(
      "Verification error: " + error.message
    );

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
    setAuthMessage(
      "Enter your email or mobile number and password."
    );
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

    const { error } = await db.auth.signInWithPassword(
      credentials
    );

    if (error) throw error;

    await loadSession();

    setAuthMessage("Welcome back to TAG TAKAL.");

  } catch (error) {
    setAuthMessage(
      "Login error: " + error.message
    );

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
    setAuthMessage(
      "Logout error: " + error.message
    );

  } finally {
    logoutButton.disabled = false;
  }
});

// ==========================================
// LOAD USER SESSION AND PROFILE
// ==========================================
async function loadSession() {
  try {
    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    const session = data.session;

    if (!session || !session.user) {
      showLoggedOut();
      return;
    }

    // Use the user already available in the session.
    // No separate getUser() request is needed.

    currentUser = session.user;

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

      setAuthMessage(
        "Your profile is not ready. Contact the administrator."
      );

      return;
    }

    currentProfile = profile;
    showLoggedIn();

  } catch (error) {
    console.error("Session loading error:", error);
    showLoggedOut();
    setAuthMessage("Session error: " + error.message);
  }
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

    setAuthMessage(
      "Your profile is not ready. Contact the administrator."
    );

    return;
  }

  currentProfile = profile;

  showLoggedIn();
}
// ==========================================
// PART 2: CUSTOMER BOOKINGS & RIDER REGISTRATION
// ==========================================

// ==========================================
// INITIALIZE AUTHENTICATION SESSION
// ==========================================

db.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    showLoggedOut();
    return;
  }

  if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
    setTimeout(() => {
      loadSession().catch(error => {
        console.error("Session error:", error);
      });
    }, 0);
  }
});

// ==========================================
// CUSTOMER BOOKING SERVICE
// ==========================================

const serviceSelector = document.getElementById("serviceType");

if (serviceSelector) {
  serviceSelector.addEventListener("change", () => {
    selectedService = serviceSelector.value;
  });
}

if (bookingForm) {
  bookingForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser || !currentProfile) {
      message(bookingForm, "Please log in first.");
      return;
    }

    const formData = new FormData(bookingForm);

    const pickup = String(
      formData.get("pickup") || ""
    ).trim();

    const destination = String(
      formData.get("destination") || ""
    ).trim();

    const details = String(
      formData.get("details") || ""
    ).trim();

    const phone = String(
      formData.get("phone") || currentProfile.phone || ""
    ).trim();

    if (!pickup || !destination) {
      message(
        bookingForm,
        "Enter your pickup and destination."
      );
      return;
    }

    const submitButton = bookingForm.querySelector(
      'button[type="submit"]'
    );

    if (submitButton) submitButton.disabled = true;

    try {
      const { data, error } = await db
        .from("bookings")
        .insert({
          customer_id: currentUser.id,
          service_type: selectedService,
          pickup_location: pickup,
          destination: destination,
          details: details,
          phone: phone,
          status: "pending"
        })
        .select()
        .single();

      if (error) throw error;

      message(
        bookingForm,
        "Your request has been submitted successfully!"
      );

      bookingForm.reset();

      await loadMyBookings();
      await loadPendingBookings();

    } catch (error) {
      console.error("Booking error:", error);

      message(
        bookingForm,
        "Booking error: " + error.message
      );

    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}

// ==========================================
// RIDER REGISTRATION
// ==========================================

if (riderForm) {
  riderForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser || !currentProfile) {
      message(riderForm, "Please log in first.");
      return;
    }

    const formData = new FormData(riderForm);

    const vehicleType = String(
      formData.get("vehicle_type") || ""
    ).trim().toLowerCase();

    const vehicleNumber = String(
      formData.get("vehicle_number") || ""
    ).trim();

    const applicantName = String(
      formData.get("full_name") ||
      currentProfile.full_name ||
      ""
    ).trim();

    const riderPhone = String(
      formData.get("phone") ||
      currentProfile.phone ||
      ""
    ).trim();

    if (!applicantName || !riderPhone || !vehicleType) {
      message(
        riderForm,
        "Complete all required rider information."
      );
      return;
    }

    if (!["motorcycle", "taxi"].includes(vehicleType)) {
      message(
        riderForm,
        "Choose motorcycle or taxi."
      );
      return;
    }

    const submitButton = riderForm.querySelector(
      'button[type="submit"]'
    );

    if (submitButton) submitButton.disabled = true;

    try {
      const { error } = await db
        .from("riders")
        .insert({
          user_id: currentUser.id,
          full_name: applicantName,
          phone: riderPhone,
          vehicle_type: vehicleType,
          vehicle_number: vehicleNumber,
          status: "pending"
        });

      if (error) throw error;

      message(
        riderForm,
        "Rider application submitted. Await admin approval."
      );

      riderForm.reset();

      await loadMyRider();
      await loadPendingBookings();

    } catch (error) {
      console.error("Rider registration error:", error);

      message(
        riderForm,
        "Rider registration error: " + error.message
      );

    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}
// ==========================================
// PART 3: CUSTOMER DASHBOARD & ADMIN MANAGEMENT
// ==========================================

// ==========================================
// LOAD CUSTOMER BOOKINGS
// ==========================================

async function loadMyBookings() {
  if (!currentUser || !customerRequests) return;

  customerRequests.textContent = "Loading your requests...";

  try {
    const { data, error } = await db
      .from("bookings")
      .select("*")
      .eq("customer_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    customerRequests.replaceChildren();

    if (!data || data.length === 0) {
      customerRequests.textContent = "You have no bookings yet.";
      return;
    }

    data.forEach(booking => {
      const card = el("div", "card");

      card.appendChild(
        el("h3", "", "Booking #" + booking.id.slice(0, 8))
      );

      card.appendChild(
        el("p", "", "Service: " + booking.service_type)
      );

      card.appendChild(
        el("p", "", "Pickup: " + booking.pickup_location)
      );

      card.appendChild(
        el("p", "", "Destination: " + booking.destination)
      );

      card.appendChild(
        el("p", "", "Status: " + booking.status)
      );

      card.appendChild(
        el("p", "", "Date: " + formatDate(booking.created_at))
      );

      customerRequests.appendChild(card);
    });

  } catch (error) {
    console.error("Customer bookings error:", error);
    customerRequests.textContent =
      "Unable to load bookings: " + error.message;
  }
}

// ==========================================
// LOAD RIDER APPLICATION STATUS
// ==========================================

async function loadMyRider() {
  if (!currentUser || !riderRequests) return;

  riderRequests.textContent = "Loading rider information...";

  try {
    const { data, error } = await db
      .from("riders")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    riderRequests.replaceChildren();

    if (!data || data.length === 0) {
      riderRequests.textContent =
        "You have not submitted a rider application.";
      return;
    }

    data.forEach(rider => {
      const card = el("div", "card");

      card.appendChild(
        el("h3", "", rider.full_name)
      );

      card.appendChild(
        el("p", "", "Vehicle: " + rider.vehicle_type)
      );

      card.appendChild(
        el("p", "", "Vehicle number: " + (rider.vehicle_number || "Not provided"))
      );

      card.appendChild(
        el("p", "", "Application status: " + rider.status)
      );

      riderRequests.appendChild(card);
    });

  } catch (error) {
    console.error("Rider status error:", error);
    riderRequests.textContent =
      "Unable to load rider status: " + error.message;
  }
}

// ==========================================
// ADMIN: LOAD PENDING BOOKINGS
// ==========================================

async function loadPendingBookings() {
  if (!isAdmin()) return;

  if (!adminBookings || !adminRiders) return;

  adminBookings.textContent = "Loading bookings...";
  adminRiders.textContent = "Loading rider applications...";

  try {
    const { data: bookings, error: bookingError } = await db
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (bookingError) throw bookingError;

    adminBookings.replaceChildren();

    if (!bookings || bookings.length === 0) {
      adminBookings.textContent = "No booking requests available.";
    } else {
      bookings.forEach(booking => {
        const card = el("div", "card");

        card.appendChild(
          el("h3", "", "Booking #" + booking.id.slice(0, 8))
        );

        card.appendChild(
          el("p", "", "Customer ID: " + booking.customer_id)
        );

        card.appendChild(
          el("p", "", "Service: " + booking.service_type)
        );

        card.appendChild(
          el("p", "", "Pickup: " + booking.pickup_location)
        );

        card.appendChild(
          el("p", "", "Destination: " + booking.destination)
        );

        card.appendChild(
          el("p", "", "Status: " + booking.status)
        );

        card.appendChild(
          el("p", "", "Date: " + formatDate(booking.created_at))
        );

        if (booking.status === "pending") {
          const approveButton = el("button", "primary", "Approve");
          const rejectButton = el("button", "danger", "Reject");

          approveButton.type = "button";
          rejectButton.type = "button";

          approveButton.addEventListener("click", () => {
            updateBookingStatus(booking.id, "approved");
          });

          rejectButton.addEventListener("click", () => {
            updateBookingStatus(booking.id, "rejected");
          });

          card.append(approveButton, rejectButton);
        }

        adminBookings.appendChild(card);
      });
    }

    // Update booking counter
    if (bookingCount) {
      bookingCount.textContent = String(bookings ? bookings.length : 0);
    }

    // ========================================
    // LOAD RIDER APPLICATIONS
    // ========================================

    const { data: riders, error: riderError } = await db
      .from("riders")
      .select("*")
      .order("created_at", { ascending: false });

    if (riderError) throw riderError;

    adminRiders.replaceChildren();

    if (!riders || riders.length === 0) {
      adminRiders.textContent = "No rider applications available.";
    } else {
      riders.forEach(rider => {
        const card = el("div", "card");

        card.appendChild(
          el("h3", "", rider.full_name)
        );

        card.appendChild(
          el("p", "", "Phone: " + rider.phone)
        );

        card.appendChild(
          el("p", "", "Vehicle: " + rider.vehicle_type)
        );

        card.appendChild(
          el("p", "", "Vehicle number: " + (rider.vehicle_number || "Not provided"))
        );

        card.appendChild(
          el("p", "", "Status: " + rider.status)
        );

        if (rider.status === "pending") {
          const approveButton = el("button", "primary", "Approve rider");
          const rejectButton = el("button", "danger", "Reject rider");

          approveButton.type = "button";
          rejectButton.type = "button";

          approveButton.addEventListener("click", () => {
            updateRiderStatus(rider.id, "approved");
          });

          rejectButton.addEventListener("click", () => {
            updateRiderStatus(rider.id, "rejected");
          });

          card.append(approveButton, rejectButton);
        }

        adminRiders.appendChild(card);
      });
    }

    if (riderCount) {
      riderCount.textContent = String(riders ? riders.length : 0);
    }

  } catch (error) {
    console.error("Admin dashboard error:", error);

    adminBookings.textContent =
      "Admin dashboard error: " + error.message;
  }
}

// ==========================================
// UPDATE BOOKING STATUS
// ==========================================

async function updateBookingStatus(bookingId, status) {
  if (!isAdmin()) {
    alert("Administrator access required.");
    return;
  }

  try {
    const { error } = await db
      .from("bookings")
      .update({ status: status })
      .eq("id", bookingId);

    if (error) throw error;

    alert("Booking " + status + " successfully.");

    await loadPendingBookings();
    await loadMyBookings();

  } catch (error) {
    console.error("Booking status error:", error);
    alert("Unable to update booking: " + error.message);
  }
}

// ==========================================
// UPDATE RIDER STATUS
// ==========================================

async function updateRiderStatus(riderId, status) {
  if (!isAdmin()) {
    alert("Administrator access required.");
    return;
  }

  try {
    const { error } = await db
      .from("riders")
      .update({ status: status })
      .eq("id", riderId);

    if (error) throw error;

    alert("Rider application " + status + " successfully.");

    await loadPendingBookings();
    await loadMyRider();

  } catch (error) {
    console.error("Rider status error:", error);
    alert("Unable to update rider: " + error.message);
  }
}
// ==========================================
// PART 4: ADMIN ACCESS & APPLICATION STARTUP
// ==========================================

// ==========================================
// ADMIN PANEL ACCESS
// ==========================================

function updateAdminVisibility() {
  const adminTab = document.querySelector(
    '[data-tab="admin"]'
  );

  if (adminTab) {
    adminTab.hidden = !isAdmin();
  }

  const adminPanel = document.getElementById("admin");

  if (adminPanel && !isAdmin()) {
    adminPanel.hidden = true;
  }

  if (adminPanel && isAdmin()) {
    adminPanel.hidden = false;
  }
}

// ==========================================
// DASHBOARD NAVIGATION
// ==========================================

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.tab;

    if (!target) return;

    if (target === "admin" && !isAdmin()) {
      alert("Administrator access required.");
      return;
    }

    document.querySelectorAll(".tab").forEach(item => {
      item.classList.toggle("active", item === tab);
    });

    document.querySelectorAll(".panel").forEach(panel => {
      panel.classList.toggle(
        "active",
        panel.id === target
      );
    });

    if (target === "admin") {
      loadPendingBookings();
    }
  });
});

// ==========================================
// AUTHENTICATION STATE DISPLAY
// ==========================================

const originalShowLoggedOut = showLoggedOut;
const originalShowLoggedIn = showLoggedIn;

showLoggedOut = function () {
  originalShowLoggedOut();
  updateAdminVisibility();
};

showLoggedIn = function () {
  originalShowLoggedIn();
  updateAdminVisibility();
};

// ==========================================
// APPLICATION INITIALIZATION
// ==========================================

async function initializeTagTakal() {
  try {
    console.log("TAG TAKAL: Initializing application...");

    await loadSession();

    updateAdminVisibility();

    console.log("TAG TAKAL: Application initialized successfully.");

  } catch (error) {
    console.error("TAG TAKAL initialization error:", error);

    setAuthMessage(
      "Initialization error: " + error.message
    );
  }
}

// ==========================================
// START APPLICATION
// ==========================================

initializeTagTakal();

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

    setAuthMessage(
      "Your profile is not ready. Contact the administrator."
    );

    return;
  }

  currentProfile = profile;

  showLoggedIn();
}
// ==========================================
// PART 2: CUSTOMER BOOKINGS & RIDER REGISTRATION
// ==========================================

// ==========================================
// INITIALIZE AUTHENTICATION SESSION
// ==========================================

db.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    showLoggedOut();
    return;
  }

  if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
    setTimeout(() => {
      loadSession().catch(error => {
        console.error("Session error:", error);
      });
    }, 0);
  }
});

// ==========================================
// CUSTOMER BOOKING SERVICE
// ==========================================

const serviceSelector = document.getElementById("serviceType");

if (serviceSelector) {
  serviceSelector.addEventListener("change", () => {
    selectedService = serviceSelector.value;
  });
}

if (bookingForm) {
  bookingForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser || !currentProfile) {
      message(bookingForm, "Please log in first.");
      return;
    }

    const formData = new FormData(bookingForm);

    const pickup = String(
      formData.get("pickup") || ""
    ).trim();

    const destination = String(
      formData.get("destination") || ""
    ).trim();

    const details = String(
      formData.get("details") || ""
    ).trim();

    const phone = String(
      formData.get("phone") || currentProfile.phone || ""
    ).trim();

    if (!pickup || !destination) {
      message(
        bookingForm,
        "Enter your pickup and destination."
      );
      return;
    }

    const submitButton = bookingForm.querySelector(
      'button[type="submit"]'
    );

    if (submitButton) submitButton.disabled = true;

    try {
      const { data, error } = await db
        .from("bookings")
        .insert({
          customer_id: currentUser.id,
          service_type: selectedService,
          pickup_location: pickup,
          destination: destination,
          details: details,
          phone: phone,
          status: "pending"
        })
        .select()
        .single();

      if (error) throw error;

      message(
        bookingForm,
        "Your request has been submitted successfully!"
      );

      bookingForm.reset();

      await loadMyBookings();
      await loadPendingBookings();

    } catch (error) {
      console.error("Booking error:", error);

      message(
        bookingForm,
        "Booking error: " + error.message
      );

    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}

// ==========================================
// RIDER REGISTRATION
// ==========================================

if (riderForm) {
  riderForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser || !currentProfile) {
      message(riderForm, "Please log in first.");
      return;
    }

    const formData = new FormData(riderForm);

    const vehicleType = String(
      formData.get("vehicle_type") || ""
    ).trim().toLowerCase();

    const vehicleNumber = String(
      formData.get("vehicle_number") || ""
    ).trim();

    const applicantName = String(
      formData.get("full_name") ||
      currentProfile.full_name ||
      ""
    ).trim();

    const riderPhone = String(
      formData.get("phone") ||
      currentProfile.phone ||
      ""
    ).trim();

    if (!applicantName || !riderPhone || !vehicleType) {
      message(
        riderForm,
        "Complete all required rider information."
      );
      return;
    }

    if (!["motorcycle", "taxi"].includes(vehicleType)) {
      message(
        riderForm,
        "Choose motorcycle or taxi."
      );
      return;
    }

    const submitButton = riderForm.querySelector(
      'button[type="submit"]'
    );

    if (submitButton) submitButton.disabled = true;

    try {
      const { error } = await db
        .from("riders")
        .insert({
          user_id: currentUser.id,
          full_name: applicantName,
          phone: riderPhone,
          vehicle_type: vehicleType,
          vehicle_number: vehicleNumber,
          status: "pending"
        });

      if (error) throw error;

      message(
        riderForm,
        "Rider application submitted. Await admin approval."
      );

      riderForm.reset();

      await loadMyRider();
      await loadPendingBookings();

    } catch (error) {
      console.error("Rider registration error:", error);

      message(
        riderForm,
        "Rider registration error: " + error.message
      );

    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}
// ==========================================
// PART 3: CUSTOMER DASHBOARD & ADMIN MANAGEMENT
// ==========================================

// ==========================================
// LOAD CUSTOMER BOOKINGS
// ==========================================

async function loadMyBookings() {
  if (!currentUser || !customerRequests) return;

  customerRequests.textContent = "Loading your requests...";

  try {
    const { data, error } = await db
      .from("bookings")
      .select("*")
      .eq("customer_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    customerRequests.replaceChildren();

    if (!data || data.length === 0) {
      customerRequests.textContent = "You have no bookings yet.";
      return;
    }

    data.forEach(booking => {
      const card = el("div", "card");

      card.appendChild(
        el("h3", "", "Booking #" + booking.id.slice(0, 8))
      );

      card.appendChild(
        el("p", "", "Service: " + booking.service_type)
      );

      card.appendChild(
        el("p", "", "Pickup: " + booking.pickup_location)
      );

      card.appendChild(
        el("p", "", "Destination: " + booking.destination)
      );

      card.appendChild(
        el("p", "", "Status: " + booking.status)
      );

      card.appendChild(
        el("p", "", "Date: " + formatDate(booking.created_at))
      );

      customerRequests.appendChild(card);
    });

  } catch (error) {
    console.error("Customer bookings error:", error);
    customerRequests.textContent =
      "Unable to load bookings: " + error.message;
  }
}

// ==========================================
// LOAD RIDER APPLICATION STATUS
// ==========================================

async function loadMyRider() {
  if (!currentUser || !riderRequests) return;

  riderRequests.textContent = "Loading rider information...";

  try {
    const { data, error } = await db
      .from("riders")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    riderRequests.replaceChildren();

    if (!data || data.length === 0) {
      riderRequests.textContent =
        "You have not submitted a rider application.";
      return;
    }

    data.forEach(rider => {
      const card = el("div", "card");

      card.appendChild(
        el("h3", "", rider.full_name)
      );

      card.appendChild(
        el("p", "", "Vehicle: " + rider.vehicle_type)
      );

      card.appendChild(
        el("p", "", "Vehicle number: " + (rider.vehicle_number || "Not provided"))
      );

      card.appendChild(
        el("p", "", "Application status: " + rider.status)
      );

      riderRequests.appendChild(card);
    });

  } catch (error) {
    console.error("Rider status error:", error);
    riderRequests.textContent =
      "Unable to load rider status: " + error.message;
  }
}

// ==========================================
// ADMIN: LOAD PENDING BOOKINGS
// ==========================================

async function loadPendingBookings() {
  if (!isAdmin()) return;

  if (!adminBookings || !adminRiders) return;

  adminBookings.textContent = "Loading bookings...";
  adminRiders.textContent = "Loading rider applications...";

  try {
    const { data: bookings, error: bookingError } = await db
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (bookingError) throw bookingError;

    adminBookings.replaceChildren();

    if (!bookings || bookings.length === 0) {
      adminBookings.textContent = "No booking requests available.";
    } else {
      bookings.forEach(booking => {
        const card = el("div", "card");

        card.appendChild(
          el("h3", "", "Booking #" + booking.id.slice(0, 8))
        );

        card.appendChild(
          el("p", "", "Customer ID: " + booking.customer_id)
        );

        card.appendChild(
          el("p", "", "Service: " + booking.service_type)
        );

        card.appendChild(
          el("p", "", "Pickup: " + booking.pickup_location)
        );

        card.appendChild(
          el("p", "", "Destination: " + booking.destination)
        );

        card.appendChild(
          el("p", "", "Status: " + booking.status)
        );

        card.appendChild(
          el("p", "", "Date: " + formatDate(booking.created_at))
        );

        if (booking.status === "pending") {
          const approveButton = el("button", "primary", "Approve");
          const rejectButton = el("button", "danger", "Reject");

          approveButton.type = "button";
          rejectButton.type = "button";

          approveButton.addEventListener("click", () => {
            updateBookingStatus(booking.id, "approved");
          });

          rejectButton.addEventListener("click", () => {
            updateBookingStatus(booking.id, "rejected");
          });

          card.append(approveButton, rejectButton);
        }

        adminBookings.appendChild(card);
      });
    }

    // Update booking counter
    if (bookingCount) {
      bookingCount.textContent = String(bookings ? bookings.length : 0);
    }

    // ========================================
    // LOAD RIDER APPLICATIONS
    // ========================================

    const { data: riders, error: riderError } = await db
      .from("riders")
      .select("*")
      .order("created_at", { ascending: false });

    if (riderError) throw riderError;

    adminRiders.replaceChildren();

    if (!riders || riders.length === 0) {
      adminRiders.textContent = "No rider applications available.";
    } else {
      riders.forEach(rider => {
        const card = el("div", "card");

        card.appendChild(
          el("h3", "", rider.full_name)
        );

        card.appendChild(
          el("p", "", "Phone: " + rider.phone)
        );

        card.appendChild(
          el("p", "", "Vehicle: " + rider.vehicle_type)
        );

        card.appendChild(
          el("p", "", "Vehicle number: " + (rider.vehicle_number || "Not provided"))
        );

        card.appendChild(
          el("p", "", "Status: " + rider.status)
        );

        if (rider.status === "pending") {
          const approveButton = el("button", "primary", "Approve rider");
          const rejectButton = el("button", "danger", "Reject rider");

          approveButton.type = "button";
          rejectButton.type = "button";

          approveButton.addEventListener("click", () => {
            updateRiderStatus(rider.id, "approved");
          });

          rejectButton.addEventListener("click", () => {
            updateRiderStatus(rider.id, "rejected");
          });

          card.append(approveButton, rejectButton);
        }

        adminRiders.appendChild(card);
      });
    }

    if (riderCount) {
      riderCount.textContent = String(riders ? riders.length : 0);
    }

  } catch (error) {
    console.error("Admin dashboard error:", error);

    adminBookings.textContent =
      "Admin dashboard error: " + error.message;
  }
}

// ==========================================
// UPDATE BOOKING STATUS
// ==========================================

async function updateBookingStatus(bookingId, status) {
  if (!isAdmin()) {
    alert("Administrator access required.");
    return;
  }

  try {
    const { error } = await db
      .from("bookings")
      .update({ status: status })
      .eq("id", bookingId);

    if (error) throw error;

    alert("Booking " + status + " successfully.");

    await loadPendingBookings();
    await loadMyBookings();

  } catch (error) {
    console.error("Booking status error:", error);
    alert("Unable to update booking: " + error.message);
  }
}

// ==========================================
// UPDATE RIDER STATUS
// ==========================================

async function updateRiderStatus(riderId, status) {
  if (!isAdmin()) {
    alert("Administrator access required.");
    return;
  }

  try {
    const { error } = await db
      .from("riders")
      .update({ status: status })
      .eq("id", riderId);

    if (error) throw error;

    alert("Rider application " + status + " successfully.");

    await loadPendingBookings();
    await loadMyRider();

  } catch (error) {
    console.error("Rider status error:", error);
    alert("Unable to update rider: " + error.message);
  }
}
// ==========================================
// PART 4: ADMIN ACCESS & APPLICATION STARTUP
// ==========================================

// ==========================================
// ADMIN PANEL ACCESS
// ==========================================

function updateAdminVisibility() {
  const adminTab = document.querySelector(
    '[data-tab="admin"]'
  );

  if (adminTab) {
    adminTab.hidden = !isAdmin();
  }

  const adminPanel = document.getElementById("admin");

  if (adminPanel && !isAdmin()) {
    adminPanel.hidden = true;
  }

  if (adminPanel && isAdmin()) {
    adminPanel.hidden = false;
  }
}

// ==========================================
// DASHBOARD NAVIGATION
// ==========================================

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.tab;

    if (!target) return;

    if (target === "admin" && !isAdmin()) {
      alert("Administrator access required.");
      return;
    }

    document.querySelectorAll(".tab").forEach(item => {
      item.classList.toggle("active", item === tab);
    });

    document.querySelectorAll(".panel").forEach(panel => {
      panel.classList.toggle(
        "active",
        panel.id === target
      );
    });

    if (target === "admin") {
      loadPendingBookings();
    }
  });
});

// ==========================================
// AUTHENTICATION STATE DISPLAY
// ==========================================

const originalShowLoggedOut = showLoggedOut;
const originalShowLoggedIn = showLoggedIn;

showLoggedOut = function () {
  originalShowLoggedOut();
  updateAdminVisibility();
};

showLoggedIn = function () {
  originalShowLoggedIn();
  updateAdminVisibility();
};

// ==========================================
// APPLICATION INITIALIZATION
// ==========================================

async function initializeTagTakal() {
  try {
    console.log("TAG TAKAL: Initializing application...");

    await loadSession();

    updateAdminVisibility();

    console.log("TAG TAKAL: Application initialized successfully.");

  } catch (error) {
    console.error("TAG TAKAL initialization error:", error);

    setAuthMessage(
      "Initialization error: " + error.message
    );
  }
}

// ==========================================
// START APPLICATION
// ==========================================

initializeTagTakal();
