"use strict";
(() => {
  const $ = id => document.getElementById(id);
  let watchId = null;
  let lastSent = 0;

  const note = (parent, text) => {
    const p = document.createElement("p");
    p.className = "notice";
    p.textContent = text;
    parent.appendChild(p);
  };
  const card = title => {
    const el = document.createElement("div");
    el.className = "card";
    const h = document.createElement("h3");
    h.textContent = title;
    el.appendChild(h);
    return el;
  };
  const line = (el, text) => {
    const p = document.createElement("p");
    p.textContent = text;
    el.appendChild(p);
  };

  async function refresh() {
    const app = window.TAG_TAKAL;
    if (!app || !app.currentUser || !app.db) return;
    const db = app.db;
    const user = app.currentUser;
    const jobsBox = $("riderJobs");
    const activeBox = $("riderActive");
    const customerBox = $("customerRequests");
    if (!jobsBox || !activeBox || !customerBox) return;

    try {
      const { data: rider, error: riderError } = await db.from("riders")
        .select("id,approved,available,vehicle_type")
        .eq("user_id", user.id).eq("approved", true).maybeSingle();
      if (riderError) throw riderError;

      jobsBox.replaceChildren();
      activeBox.replaceChildren();
      if (!rider) {
        note(jobsBox, app.isAdmin() ? "This administrator account is separate from your approved rider account. Use the mobile number or email registered with the rider application to sign in as a rider on another browser or device. Keep this admin session open." : "No approved rider profile is linked to this account. Sign in using the account used for your rider registration.");
        note(activeBox, "No active journey.");
      } else {
        const { data: pending, error } = await db.from("bookings")
          .select("id,service_type,pickup_location,destination,created_at")
          .eq("status", "pending").order("created_at", { ascending: true });
        if (error) throw error;
        if (!pending.length) note(jobsBox, "No pending requests right now.");
        pending.forEach(job => {
          const item = card("Available " + job.service_type);
          line(item, "Pickup: " + job.pickup_location);
          line(item, "Destination: " + (job.destination || "Not specified"));
          const accept = document.createElement("button");
          accept.className = "primary";
          accept.textContent = "Accept request";
          accept.onclick = async () => {
            accept.disabled = true;
            const result = await db.rpc("accept_booking", { p_booking_id: job.id });
            if (result.error) {
              alert("Could not accept: " + result.error.message);
              accept.disabled = false;
              return;
            }
            if (result.data !== true) {
              alert("This request has already been accepted.");
              refresh();
              return;
            }
            alert("Request accepted. It is now in your active journeys.");
            refresh();
          };
          item.appendChild(accept);
          jobsBox.appendChild(item);
        });

        const { data: active, error: activeError } = await db.from("bookings")
          .select("id,service_type,pickup_location,destination,status")
          .eq("accepted_by", user.id).in("status", ["accepted","in_progress"]);
        if (activeError) throw activeError;
        if (!active.length) note(activeBox, "No active journeys assigned to you.");
        active.forEach(job => {
          const item = card("Active " + job.service_type);
          line(item, "Pickup: " + job.pickup_location);
          line(item, "Destination: " + (job.destination || "Not specified"));
          line(item, "Status: " + job.status);
          const share = document.createElement("button");
          share.className = "primary";
          share.textContent = "Share my live location";
          share.onclick = () => startSharing(db, job.id, rider.id, share);
          item.appendChild(share);
          const stop = document.createElement("button");
          stop.textContent = "Stop sharing";
          stop.onclick = stopSharing;
          item.appendChild(stop);
          activeBox.appendChild(item);
        });
      }

      const { data: customerBookings, error: customerError } = await db.from("bookings")
        .select("id,status").eq("customer_id", user.id)
        .in("status", ["accepted","in_progress"]);
      if (customerError) throw customerError;
      const old = $("customerJourneyTracking");
      if (old) old.remove();
      if (customerBookings.length) {
        const panel = card("Live journey updates");
        panel.id = "customerJourneyTracking";
        for (const booking of customerBookings) {
          const { data: latest, error: locationError } = await db.from("journey_locations")
            .select("latitude,longitude,recorded_at")
            .eq("booking_id", booking.id)
            .order("recorded_at", { ascending: false }).limit(1).maybeSingle();
          const item = document.createElement("div");
          line(item, "Request #" + booking.id.slice(0,8));
          if (locationError) {
            line(item, "Tracking unavailable: " + locationError.message);
          } else if (!latest) {
            line(item, "Waiting for your rider to share a location.");
          } else {
            line(item, "Last update: " + new Date(latest.recorded_at).toLocaleString());
            const link = document.createElement("a");
            link.href = "https://www.google.com/maps?q=" +
              encodeURIComponent(latest.latitude + "," + latest.longitude);
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "View rider location on map";
            item.appendChild(link);
          }
          panel.appendChild(item);
        }
        customerBox.appendChild(panel);
      }
    } catch (error) {
      console.error("TAG TAKAL mobility:", error);
      note(jobsBox, "Mobility loading error: " + error.message);
    }
  }

  function startSharing(db, bookingId, riderId, button) {
    if (!navigator.geolocation) {
      alert("This browser does not support location sharing.");
      return;
    }
    stopSharing();
    button.disabled = true;
    button.textContent = "Requesting permission…";
    watchId = navigator.geolocation.watchPosition(async position => {
      if (Date.now() - lastSent < 10000) return;
      lastSent = Date.now();
      const { error } = await db.from("journey_locations").insert({
        booking_id: bookingId,
        rider_id: riderId,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      });
      if (error) {
        console.error("Location upload:", error);
        button.textContent = "Location update failed — retry";
      } else {
        button.textContent = "Live location sharing is active";
      }
      button.disabled = false;
    }, error => {
      button.disabled = false;
      button.textContent = "Share my live location";
      alert("Location permission/error: " + error.message);
      stopSharing();
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
    button.textContent = "Location sharing started";
  }

  function stopSharing() {
    if (watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }

  window.addEventListener("beforeunload", stopSharing);
  window.setInterval(refresh, 15000);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", refresh);
  } else {
    refresh();
  }
})();
