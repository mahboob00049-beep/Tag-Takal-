"use strict";

// TAG TAKAL - First local demo version
// Data stays in this browser. No Supabase connection yet.

const STORAGE_KEY = "tagTakalDemo";

const bookingForm = document.getElementById("bookingForm");
const riderForm = document.getElementById("riderForm");

let selectedService = "ride";

function loadData() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
      bookings: [],
      riders: []
    };
  } catch {
    return { bookings: [], riders: [] };
  }
}

let data = loadData();

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function showMessage(form, message) {
  let notice = form.querySelector(".form-message");

  if (!notice) {
    notice = makeElement("p", "form-message");
    notice.setAttribute("role", "status");
    form.appendChild(notice);
  }

  notice.textContent = message;
}

function addDetails(container, title, entries) {
  container.replaceChildren();

  if (entries.length === 0) {
    container.textContent = "No requests yet.";
    return;
  }

  entries.forEach((entry) => {
    const card = makeElement("div", "card");
    const heading = makeElement("h3", "", title);
    card.appendChild(heading);

    Object.entries(entry).forEach(([key, value]) => {
      if (key === "id") return;

      const line = makeElement(
        "p",
        "muted",
        `${key.replaceAll("_", " ")}: ${value}`
      );

      card.appendChild(line);
    });

    container.appendChild(card);
  });
}

// Navigation tabs
document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => {
    const target = button.dataset.tab;

    document.querySelectorAll(".tab").forEach((tab) => {
      tab.classList.toggle("active", tab === button);
    });

    document.querySelectorAll(".panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === target);
    });
  });
});

// Choose a service
document.querySelectorAll(".service").forEach((button) => {
  button.addEventListener("click", () => {
    selectedService = button.dataset.service;

    document.querySelectorAll(".service").forEach((service) => {
      service.classList.toggle("selected", service === button);
    });
  });
});

// Customer booking form
bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const form = new FormData(bookingForm);

  const booking = {
    id: Date.now(),
    service: selectedService,
    name: String(form.get("name")).trim(),
    phone: String(form.get("phone")).trim(),
    pickup: String(form.get("pickup")).trim(),
    destination: String(form.get("destination")).trim(),
    details: String(form.get("details")).trim(),
    date: new Date().toLocaleString()
  };

  if (!booking.name || !booking.phone ||
      !booking.pickup || !booking.destination) {
    showMessage(bookingForm, "Please complete all required fields.");
    return;
  }

  data.bookings.push(booking);
  saveData();
  bookingForm.reset();

  showMessage(
    bookingForm,
    "Demo request saved on this device. No rider has been contacted."
  );

  render();
});

// Rider registration form
riderForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const form = new FormData(riderForm);

  const rider = {
    id: Date.now(),
    name: String(form.get("name")).trim(),
    phone: String(form.get("phone")).trim(),
    area: String(form.get("area")),
    vehicle: String(form.get("vehicle")),
    availability: String(form.get("availability")),
    date: new Date().toLocaleString()
  };

  if (!rider.name || !rider.phone) {
    showMessage(riderForm, "Please enter your name and mobile number.");
    return;
  }

  data.riders.push(rider);
  saveData();
  riderForm.reset();

  showMessage(
    riderForm,
    "Demo registration saved on this device. You are not yet registered with a live service."
  );

  render();
});

// Demo dashboard and request lists
function render() {
  addDetails(
    document.getElementById("customerRequests"),
    "Your request",
    data.bookings
  );

  addDetails(
    document.getElementById("riderRequests"),
    "Rider registration",
    data.riders
  );

  addDetails(
    document.getElementById("adminBookings"),
    "Booking",
    data.bookings
  );

  addDetails(
    document.getElementById("adminRiders"),
    "Rider",
    data.riders
  );

  document.getElementById("bookingCount").textContent =
    data.bookings.length;

  document.getElementById("riderCount").textContent =
    data.riders.length;
}

// Clear local demo entries
document.getElementById("clearData").addEventListener("click", () => {
  const confirmed = confirm(
    "Delete all TAG TAKAL demo entries stored on this device?"
  );

  if (!confirmed) return;

  data = { bookings: [], riders: [] };
  saveData();
  render();
});

render();
