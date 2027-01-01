"use strict";

// ==========================================
// TAG TAKAL — MARKETPLACE MODULE
// ==========================================

(() => {
  const app = window.TAG_TAKAL;
  const db = window.supabaseClient;

  if (!app || !db) {
    console.error("TAG TAKAL marketplace could not initialize.");
    return;
  }

  const $ = id => document.getElementById(id);

  let businesses = [];
  let listings = [];
  let busy = false;

  const categories = [
    ["general-retail", "General retail"],
    ["food", "Food and restaurants"],
    ["groceries", "Groceries"],
    ["spare-parts", "Spare parts"],
    ["vehicles", "Vehicles"],
    ["property", "Property"],
    ["professional-services", "Professional services"],
    ["machinery", "Machinery & equipment"],
    ["machinery", "Machinery & equipment"]
  ];

  const listingTypes = [
    ["product", "Product"],
    ["food", "Food"],
    ["vehicle", "Vehicle"],
    ["property", "Property"],
    ["service", "Service"]
  ];

  function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function message(container, text) {
    if (container) container.textContent = text;
  }

  function makeField(labelText, name, type = "text", required = true) {
    const label = node("label", "", labelText);
    let field;

    if (type === "textarea") {
      field = document.createElement("textarea");
      field.rows = 3;
    } else if (type.startsWith("select:")) {
      field = document.createElement("select");

      const options = type.slice(7).split("|");

      options.forEach(option => {
        const [value, labelText] = option.split("~");
        const item = document.createElement("option");
        item.value = value;
        item.textContent = labelText;
        field.appendChild(item);
      });
    } else {
      field = document.createElement("input");
      field.type = type;
    }

    field.name = name;
    field.required = required;
    label.appendChild(field);

    return label;
  }

  function formData(form) {
    return Object.fromEntries(new FormData(form).entries());
  }

  function button(text, className, callback) {
    const item = node("button", className || "primary", text);
    item.type = "button";
    item.addEventListener("click", callback);
    return item;
  }

  function card(title, lines) {
    const item = node("div", "card");
    item.appendChild(node("h3", "", title));

    lines.forEach(line => {
      item.appendChild(node("p", "", line));
    });

    return item;
  }

  function loggedIn() {
    return Boolean(app.currentUser && app.currentProfile);
  }

  function money(amount, currency) {
    const value = Number(amount || 0);
    return `${currency || "PKR"} ${value.toLocaleString()}`;
  }

  function clearAndShow(container, text) {
    if (!container) return;
    container.replaceChildren(node("p", "empty", text));
  }

  // ========================================
  // SELLER BUSINESS REGISTRATION
  // ========================================

  function buildBusinessForm() {
    const container = $("sellerRegistration");
    if (!container || container.dataset.ready) return;

    container.dataset.ready = "true";

    const form = node("form", "marketplace-form");

    form.append(
      makeField("Business name", "business_name"),
      makeField(
        "Business category",
        "business_type",
        "select:general-retail~General retail|food~Food and restaurant|groceries~Groceries|spare-parts~Spare parts|vehicles~Vehicle showroom|property~Real estate and property|professional-services~Professional services|machinery~Machinery & equipment"
      ),
      makeField("Professional speciality (if applicable)", "professional_specialty", "select:na~Not applicable|electrician~Electrician|plumber~Plumber|mechanic~Mechanic|carpenter~Carpenter|painter~Painter|welder~Welder|appliance-repair~Appliance repair|other~Other local professional", false),
      makeField("Business description", "description", "textarea", false),
      makeField("Business phone", "phone", "tel"),
      makeField("Business email", "email", "email", false),
      makeField("Business address", "address"),
      makeField("City / town", "city"),
      makeField("Region / province", "region"),
      makeField("Country code (e.g. PK)", "country_code"),
      makeField("Currency code (e.g. PKR)", "currency_code")
    );

    const submit = node("button", "primary", "Submit business registration");
    submit.type = "submit";
    form.appendChild(submit);

    form.addEventListener("submit", async event => {
      event.preventDefault();

      if (!loggedIn()) {
        message(container, "Please log in before registering a business.");
        return;
      }

      const values = formData(form);

      values.country_code = values.country_code.trim().toUpperCase();
      values.currency_code = values.currency_code.trim().toUpperCase();

      if (!/^[A-Z]{2}$/.test(values.country_code)) {
        message(container, "Enter a valid two-letter country code.");
        return;
      }

      if (!/^[A-Z]{3}$/.test(values.currency_code)) {
        message(container, "Enter a valid three-letter currency code.");
        return;
      }

      submit.disabled = true;

      try {
        const { error } = await db
          .from("business_profiles")
          .insert({
            user_id: app.currentUser.id,
            business_name: values.business_name.trim(),
            business_type: values.business_type,
            description: [values.professional_specialty && values.professional_specialty !== "na" ? "Professional speciality: " + values.professional_specialty.replace(/-/g, " ") : "", values.description.trim()].filter(Boolean).join("\n\n"),
            phone: values.phone.trim(),
            email: values.email.trim() || null,
            address: values.address.trim(),
            city: values.city.trim(),
            region: values.region.trim(),
            country_code: values.country_code,
            currency_code: values.currency_code
          });

        if (error) throw error;

        form.reset();
        message(container, "Business registration submitted. Await admin verification.");

        await loadBusinesses();

      } catch (error) {
        console.error("Business registration:", error);
        message(container, "Registration error: " + error.message);

      } finally {
        submit.disabled = false;
      }
    });

    container.replaceChildren(form);
  }

  async function loadBusinesses() {
    const container = $("sellerBusinesses");
    if (!container || !loggedIn()) return;

    message(container, "Loading your businesses...");

    const { data, error } = await db
      .from("business_profiles")
      .select("*")
      .eq("user_id", app.currentUser.id)
      .order("created_at", { ascending: false });

    if (error) {
      message(container, "Business loading error: " + error.message);
      return;
    }

    businesses = data || [];
    container.replaceChildren();

    if (!businesses.length) {
      message(container, "You have not registered a business yet.");
      return;
    }

    businesses.forEach(business => {
      const status = business.verification_status || "pending";

      const item = card(business.business_name, [
        "Category: " + business.business_type,
        "Location: " + [business.city, business.region, business.country_code].filter(Boolean).join(", "),
        "Verification: " + status,
        "Status: " + (business.active ? "Active" : "Inactive")
      ]);

      container.appendChild(item);
    });
  }

  // ========================================
  // SELLER LISTING CREATION
  // ========================================

  function buildListingForm() {
    const container = $("sellerListingForm");
    if (!container || container.dataset.ready) return;

    container.dataset.ready = "true";

    const form = node("form", "marketplace-form");

    form.append(
      makeField("Business", "business_id", "select:"),
      makeField(
        "Listing type",
        "listing_type",
        "select:product~Product|food~Food|vehicle~Vehicle|property~Property|service~Service"
      ),
      makeField(
        "Category",
        "category_slug",
        "select:general-retail~General retail|food~Food|groceries~Groceries|spare-parts~Spare parts|vehicles~Vehicles|property~Property|professional-services~Professional services|machinery~Machinery & equipment"
      ),
      makeField("Listing title", "title"),
      makeField("Description", "description", "textarea", false),
      makeField("Price", "price", "number"),
      makeField("Currency code", "currency_code"),
      makeField("Location", "location"),
      makeField("Country code", "country_code"),
      makeField("Quantity (optional)", "quantity", "number", false),
      makeField("Equipment type / rental basis", "equipment_details", "textarea", false)
    );

    const price = form.elements.price;
    price.min = "0";
    price.step = "0.01";

    const quantity = form.elements.quantity;
    quantity.min = "0";
    quantity.step = "1";

    const submit = node("button", "primary", "Submit listing for approval");
    submit.type = "submit";
    form.appendChild(submit);

    form.addEventListener("submit", async event => {
      event.preventDefault();

      if (!loggedIn()) {
        message(container, "Please log in first.");
        return;
      }

      const values = formData(form);
      if (values.category_slug === "machinery") values.listing_type = "service";
      const selectedBusiness = businesses.find(
        item => item.id === values.business_id
      );

      if (!selectedBusiness || !selectedBusiness.active ||
          selectedBusiness.verification_status !== "approved") {
        message(container, "Choose an approved and active business.");
        return;
      }

      const priceValue = Number(values.price);

      if (!Number.isFinite(priceValue) || priceValue < 0) {
        message(container, "Enter a valid price.");
        return;
      }

      submit.disabled = true;

      try {
        const { error } = await db
          .from("marketplace_listings")
          .insert({
            business_id: selectedBusiness.id,
            listing_type: values.listing_type,
            category_slug: values.category_slug,
            title: values.title.trim(),
            description: values.description.trim(),
            price: priceValue,
            currency_code: values.currency_code.trim().toUpperCase(),
            location: values.location.trim(),
            country_code: values.country_code.trim().toUpperCase(),
            quantity: values.quantity === "" ? null : Number(values.quantity),
            attributes: { equipment_details: values.equipment_details || "" }
          });

        if (error) throw error;

        form.reset();
        message(container, "Listing submitted. It will appear publicly after admin approval.");

        await loadSellerListings();

      } catch (error) {
        console.error("Listing creation:", error);
        message(container, "Listing error: " + error.message);

      } finally {
        submit.disabled = false;
      }
    });

    container.replaceChildren(form);
  }

  function updateBusinessOptions() {
    const select = $("sellerListingForm")?.querySelector('[name="business_id"]');
    if (!select) return;

    select.replaceChildren();

    const eligible = businesses.filter(
      business =>
        business.active &&
        business.verification_status === "approved"
    );

    eligible.forEach(business => {
      const option = document.createElement("option");
      option.value = business.id;
      option.textContent = business.business_name;
      select.appendChild(option);
    });

    if (!eligible.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No approved businesses yet";
      select.appendChild(option);
    }
  }

  async function loadSellerListings() {
    const container = $("sellerListings");
    if (!container || !loggedIn()) return;

    if (!businesses.length) {
      clearAndShow(container, "Register a business to manage listings.");
      return;
    }

    const ids = businesses.map(item => item.id);

    const { data, error } = await db
      .from("marketplace_listings")
      .select("*")
      .in("business_id", ids)
      .order("created_at", { ascending: false });

    if (error) {
      message(container, "Listing loading error: " + error.message);
      return;
    }

    container.replaceChildren();

    if (!data.length) {
      message(container, "No listings yet.");
      return;
    }

    data.forEach(item => {
      container.appendChild(card(item.title, [
        "Price: " + money(item.price, item.currency_code),
        "Category: " + item.category_slug,
        "Status: " + item.status,
        "Location: " + (item.location || "Not specified")
      ]));
    });
  }

  // ========================================
  // CUSTOMER MARKETPLACE
  // ========================================

  async function loadMarketplaceListings() {
    const container = $("marketplaceListings");
    if (!container) return;

    message(container, "Loading available listings...");

    let query = db
      .from("marketplace_listings")
      .select("*")
      .eq("status", "active")
      .order("created_at", { ascending: false });

    const category = $("marketplaceCategory")?.value;
    const search = $("marketplaceSearch")?.value.trim();

    if (category) query = query.eq("category_slug", category);
    if (search) query = query.ilike("title", `%${search}%`);

    const { data, error } = await query;

    if (error) {
      message(container, "Marketplace error: " + error.message);
      return;
    }

    listings = data || [];
    container.replaceChildren();

    if (!listings.length) {
      message(container, "No approved listings are available yet.");
      return;
    }

    listings.forEach(item => {
      const listingCard = card(item.title, [
        item.description || "No description provided.",
        "Price / rental rate: " + (item.price == null ? "Contact owner" : money(item.price, item.currency_code)),
        "Category: " + item.category_slug,
        "Location: " + (item.location || "Not specified"),
        item.category_slug === "machinery" ? "Equipment: " + (item.attributes?.equipment_details || "Contact owner for details") : ""
      ].filter(Boolean));

      listingCard.appendChild(
        button(item.category_slug === "machinery" ? "Request machinery" : "Place order", "primary", () => item.category_slug === "machinery" ? requestMachinery(item) : placeOrder(item))
      );

      container.appendChild(listingCard);
    });
  }

  async function placeOrder(listing) {
    if (!loggedIn()) {
      alert("Please log in before placing an order.");
      return;
    }

    const address = window.prompt("Enter your delivery address:");
    if (!address || !address.trim()) return;

    const phone = window.prompt("Enter your contact phone number:");
    if (!phone || !phone.trim()) return;

    const quantityText = window.prompt("Enter quantity:", "1");
    if (quantityText === null) return;

    const quantity = Number(quantityText);

    if (!Number.isInteger(quantity) || quantity < 1) {
      alert("Enter a valid quantity.");
      return;
    }

    if (listing.quantity !== null && listing.quantity !== undefined &&
        quantity > Number(listing.quantity)) {
      alert("Requested quantity exceeds the listed quantity.");
      return;
    }

    const total = Number(listing.price) * quantity;

    try {
      const { error } = await db
        .from("marketplace_orders")
        .insert({
          customer_id: app.currentUser.id,
          business_id: listing.business_id,
          items: [{
            listing_id: listing.id,
            title: listing.title,
            quantity,
            unit_price: Number(listing.price)
          }],
          total_amount: total,
          currency_code: listing.currency_code,
          delivery_address: address.trim(),
          customer_phone: phone.trim(),
          status: "pending"
        });

      if (error) throw error;

      alert("Your order has been submitted.");
      await loadCustomerOrders();

    } catch (error) {
      console.error("Order submission:", error);
      alert("Order error: " + error.message);
    }
  }


  async function requestMachinery(listing) {
    if (!loggedIn()) { alert("Please log in before requesting equipment."); return; }
    const customerName = window.prompt("Your full name:");
    if (!customerName || !customerName.trim()) return;
    const phone = window.prompt("Your mobile number:");
    if (!phone || !phone.trim()) return;
    const workLocation = window.prompt("Where is the machinery required? (village / site)");
    if (!workLocation || !workLocation.trim()) return;
    const workDescription = window.prompt("Describe the work (e.g. ploughing, tubewell bore, excavation):");
    if (!workDescription || !workDescription.trim()) return;
    const rentalDate = window.prompt("Required date (YYYY-MM-DD):");
    if (!rentalDate || !/^\\d{4}-\\d{2}-\\d{2}$/.test(rentalDate)) { alert("Enter the date as YYYY-MM-DD."); return; }
    const duration = window.prompt("Required duration (hours / days):");
    if (!duration || !duration.trim()) return;
    try {
      const { error } = await db.from("machinery_rental_requests").insert({
        listing_id: listing.id, customer_id: app.currentUser.id,
        customer_name: customerName.trim(), customer_phone: phone.trim(),
        work_location: workLocation.trim(), work_description: workDescription.trim(),
        rental_date: rentalDate, rental_duration: duration.trim()
      });
      if (error) throw error;
      alert("Your machinery request has been sent to the equipment provider.");
      await loadMyMachineryRequests();
    } catch (error) {
      alert("Could not send machinery request: " + error.message);
    }
  }

  async function loadMyMachineryRequests() {
    const container = $("myMachineryRequests");
    if (!container || !loggedIn()) return;
    const { data, error } = await db.from("machinery_rental_requests").select("*, marketplace_listings(title)")
      .eq("customer_id", app.currentUser.id).order("created_at", {ascending:false});
    if (error) { message(container, "Could not load machinery requests: " + error.message); return; }
    container.replaceChildren();
    if (!data?.length) { message(container, "No machinery requests yet."); return; }
    data.forEach(item => container.appendChild(card(item.marketplace_listings?.title || "Machinery request", [
      "Work: " + item.work_description, "Location: " + item.work_location,
      "Date: " + item.rental_date, "Duration: " + item.rental_duration, "Status: " + item.status
    ])));
  }

  async function loadSellerMachineryRequests() {
    const container = $("sellerMachineryRequests");
    if (!container || !loggedIn() || !businesses.length) return;
    const ids = businesses.map(b => b.id);
    const { data, error } = await db.from("machinery_rental_requests")
      .select("*, marketplace_listings!inner(title,business_id)")
      .in("marketplace_listings.business_id", ids).order("created_at", {ascending:false});
    if (error) { message(container, "Could not load provider requests: " + error.message); return; }
    container.replaceChildren();
    if (!data?.length) { message(container, "No rental requests for your equipment yet."); return; }
    data.forEach(item => {
      const itemCard = card(item.marketplace_listings?.title || "Equipment request", [
        "Customer: " + item.customer_name, "Phone: " + item.customer_phone,
        "Work: " + item.work_description, "Location: " + item.work_location,
        "Date: " + item.rental_date, "Duration: " + item.rental_duration,
        "Status: " + item.status
      ]);
      if (item.status === "pending") itemCard.appendChild(button("Accept request", "primary", async () => {
        const {error:updateError}=await db.from("machinery_rental_requests").update({status:"accepted"}).eq("id",item.id);
        if(updateError){alert("Could not accept: "+updateError.message);return;}
        await loadSellerMachineryRequests();
      }));
      container.appendChild(itemCard);
    });
  }

  async function loadCustomerOrders() {
    const container = $("customerOrders");
    if (!container || !loggedIn()) return;

    const { data, error } = await db
      .from("marketplace_orders")
      .select("*")
      .eq("customer_id", app.currentUser.id)
      .order("created_at", { ascending: false });

    if (error) {
      message(container, "Order loading error: " + error.message);
      return;
    }

    container.replaceChildren();

    if (!data.length) {
      message(container, "You have not placed any marketplace orders yet.");
      return;
    }

    data.forEach(order => {
      container.appendChild(card("Order #" + order.id.slice(0, 8), [
        "Total: " + money(order.total_amount, order.currency_code),
        "Status: " + order.status,
        "Delivery address: " + order.delivery_address,
        "Date: " + new Date(order.created_at).toLocaleString()
      ]));
    });
  }

  // ========================================
  // SELLER ORDER MANAGEMENT
  // ========================================

  async function loadSellerOrders() {
    const container = $("sellerOrders");
    if (!container || !loggedIn()) return;

    const ids = businesses.map(item => item.id);

    if (!ids.length) {
      clearAndShow(container, "Register a business to receive orders.");
      return;
    }

    const { data, error } = await db
      .from("marketplace_orders")
      .select("*")
      .in("business_id", ids)
      .order("created_at", { ascending: false });

    if (error) {
      message(container, "Seller order error: " + error.message);
      return;
    }

    container.replaceChildren();

    if (!data.length) {
      message(container, "No customer orders yet.");
      return;
    }

    data.forEach(order => {
      const item = card("Order #" + order.id.slice(0, 8), [
        "Total: " + money(order.total_amount, order.currency_code),
        "Customer phone: " + order.customer_phone,
        "Delivery address: " + order.delivery_address,
        "Status: " + order.status
      ]);

      if (["pending", "accepted", "preparing"].includes(order.status)) {
        const choices = {
          pending: ["accepted"],
          accepted: ["preparing"],
          preparing: ["dispatched"]
        };

        (choices[order.status] || []).forEach(nextStatus => {
          item.appendChild(
            button("Mark " + nextStatus, "primary", async () => {
              const { error: updateError } = await db
                .from("marketplace_orders")
                .update({ status: nextStatus })
                .eq("id", order.id);

              if (updateError) {
                alert("Could not update order: " + updateError.message);
                return;
              }

              await loadSellerOrders();
            })
          );
        });
      }

      container.appendChild(item);
    });
  }

  // ========================================
  // ADMIN APPROVALS
  // ========================================

  async function loadAdminMarketplace() {
    if (!app.isAdmin()) return;

    await Promise.all([
      loadAdminBusinesses(),
      loadAdminListings(),
      loadAdminOrders()
    ]);
  }

  async function loadAdminBusinesses() {
    const container = $("adminBusinesses");
    if (!container) return;

    const { data, error } = await db
      .from("business_profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      message(container, "Business admin error: " + error.message);
      return;
    }

    container.replaceChildren();

    if (!data.length) {
      message(container, "No business registrations yet.");
      return;
    }

    data.forEach(business => {
      const item = card(business.business_name, [
        "Type: " + business.business_type,
        "Owner ID: " + business.user_id,
        "Phone: " + business.phone,
        "Location: " + [business.city, business.region, business.country_code].filter(Boolean).join(", "),
        "Verification: " + business.verification_status,
        "Active: " + business.active
      ]);

      if (business.verification_status !== "approved") {
        item.appendChild(
          button("Approve business", "primary", async () => {
            const { error: updateError } = await db
              .from("business_profiles")
              .update({
                verification_status: "approved",
                active: true
              })
              .eq("id", business.id);

            if (updateError) {
              alert("Approval error: " + updateError.message);
              return;
            }

            await loadAdminMarketplace();
          })
        );
      }

      if (business.verification_status !== "rejected") {
        item.appendChild(
          button("Reject business", "danger", async () => {
            const { error: updateError } = await db
              .from("business_profiles")
              .update({
                verification_status: "rejected",
                active: false
              })
              .eq("id", business.id);

            if (updateError) {
              alert("Rejection error: " + updateError.message);
              return;
            }

            await loadAdminMarketplace();
          })
        );
      }

      container.appendChild(item);
    });
  }

  async function loadAdminListings() {
    const container = $("adminListings");
    if (!container) return;

    const { data, error } = await db
      .from("marketplace_listings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      message(container, "Listing admin error: " + error.message);
      return;
    }

    container.replaceChildren();

    if (!data.length) {
      message(container, "No marketplace listings yet.");
      return;
    }

    data.forEach(listing => {
      const item = card(listing.title, [
        "Type: " + listing.listing_type,
        "Price: " + money(listing.price, listing.currency_code),
        "Business ID: " + listing.business_id,
        "Status: " + listing.status
      ]);

      if (listing.status !== "active") {
        item.appendChild(
          button("Approve listing", "primary", async () => {
            const { error: updateError } = await db
              .from("marketplace_listings")
              .update({ status: "active" })
              .eq("id", listing.id);

            if (updateError) {
              alert("Listing approval error: " + updateError.message);
              return;
            }

            await loadAdminMarketplace();
          })
        );
      }

      if (listing.status !== "rejected") {
        item.appendChild(
          button("Reject listing", "danger", async () => {
            const { error: updateError } = await db
              .from("marketplace_listings")
              .update({ status: "rejected" })
              .eq("id", listing.id);

            if (updateError) {
              alert("Listing rejection error: " + updateError.message);
              return;
            }

            await loadAdminMarketplace();
          })
        );
      }

      container.appendChild(item);
    });
  }

  async function loadAdminOrders() {
    const container = $("adminOrders");
    if (!container) return;

    const { data, error } = await db
      .from("marketplace_orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      message(container, "Order admin error: " + error.message);
      return;
    }

    container.replaceChildren();

    if (!data.length) {
      message(container, "No marketplace orders yet.");
      return;
    }

    data.forEach(order => {
      const item = card("Order #" + order.id.slice(0, 8), [
        "Customer ID: " + order.customer_id,
        "Business ID: " + order.business_id,
        "Total: " + money(order.total_amount, order.currency_code),
        "Status: " + order.status
      ]);

      const allowed = [
        "pending", "accepted", "preparing",
        "dispatched", "delivered", "cancelled"
      ];

      const select = document.createElement("select");

      allowed.forEach(status => {
        const option = document.createElement("option");
        option.value = status;
        option.textContent = status;
        option.selected = status === order.status;
        select.appendChild(option);
      });

      const update = button("Update order status", "primary", async () => {
        const { error: updateError } = await db
          .from("marketplace_orders")
          .update({ status: select.value })
          .eq("id", order.id);

        if (updateError) {
          alert("Order update error: " + updateError.message);
          return;
        }

        await loadAdminOrders();
      });

      item.append(select, update);
      container.appendChild(item);
    });
  }

  // ========================================
  // REFRESH
  // ========================================

  async function refreshMarketplace() {
    if (busy || !loggedIn()) return;

    busy = true;

    try {
      buildBusinessForm();
      buildListingForm();

      await loadBusinesses();
      updateBusinessOptions();

      await Promise.all([
        loadSellerListings(),
        loadSellerOrders(),
        loadMarketplaceListings(),
        loadCustomerOrders(),
        loadMyMachineryRequests(),
        loadSellerMachineryRequests()
      ]);

      if (app.isAdmin()) {
        await loadAdminMarketplace();
      }

    } catch (error) {
      console.error("Marketplace refresh error:", error);

    } finally {
      busy = false;
    }
  }

  function initialize() {
    $("marketplaceSearch")?.addEventListener("input", loadMarketplaceListings);
    $("marketplaceCategory")?.addEventListener("change", loadMarketplaceListings);

    buildBusinessForm();
    buildListingForm();

    if (loggedIn()) refreshMarketplace();

    console.log("TAG TAKAL marketplace module initialized.");
  }

  app.refreshMarketplace = refreshMarketplace;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();
