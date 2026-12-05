const MAX_VENUE_CAPACITY = 150;
const STORAGE_KEY = "eventpass_bookings_v1";

const TIER_PRICES = {
  Student: 15000,
  Regular: 30000,
  VIP: 75000,
};

const DEFAULT_BOOKINGS = [
  {
    id: "EP-1001",
    name: "Peter Loius",
    phone: "0772456789",
    event: "Nkozi Acoustic Night",
    tier: "VIP",
    qty: 2,
    total: 150000,
    checkedIn: true,
  },
  {
    id: "EP-1002",
    name: "Grace Nyakana",
    phone: "0701987654",
    event: "Kampala Comedy Fest",
    tier: "Regular",
    qty: 3,
    total: 90000,
    checkedIn: false,
  },
  {
    id: "EP-1003",
    name: "David Kato Paul",
    phone: "0783112233",
    event: "Campus Talent Gala",
    tier: "Student",
    qty: 2,
    total: 27000,
    checkedIn: false,
  },
];

let bookings = loadBookings();
const bookingForm = document.getElementById("booking-form");
const nameInput = document.getElementById("attendee-name");
const phoneInput = document.getElementById("attendee-phone");
const eventSelect = document.getElementById("event-select");
const tierSelect = document.getElementById("ticket-tier");
const qtyInput = document.getElementById("ticket-qty");
const promoInput = document.getElementById("promo-code");
const resetBtn = document.getElementById("reset-btn");
const formBanner = document.getElementById("form-banner");

const searchInput = document.getElementById("search-input");
const filterTierSelect = document.getElementById("filter-tier");
const bookingsTbody = document.getElementById("bookings-tbody");

function loadBookings() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : [...DEFAULT_BOOKINGS];
}

function saveBookings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function formatUGX(amount) {
  return "UGX " + amount.toLocaleString("en-UG");
}

function getTotalTicketsSold() {
  return bookings.reduce((sum, item) => sum + item.qty, 0);
}

function calculateOrder(tier, qty, promoCode) {
  const unitPrice = TIER_PRICES[tier] || 0;
  const safeQty = Math.max(1, Number(qty) || 1);
  const subtotal = unitPrice * safeQty;

  const cleanCode = promoCode.trim().toUpperCase();
  const isValidPromo = cleanCode === "PARKA12";
  const discount = isValidPromo ? Math.round(subtotal * 0.1) : 0;

  return {
    unitPrice,
    qty: safeQty,
    discount,
    total: subtotal - discount,
    isValidPromo,
  };
}

function updatePricePreview() {
  const order = calculateOrder(
    tierSelect.value,
    qtyInput.value,
    promoInput.value
  );

  document.getElementById("preview-unit").textContent = formatUGX(order.unitPrice);
  document.getElementById("preview-qty").textContent = order.qty;
  document.getElementById("preview-discount").textContent =
    "- " + formatUGX(order.discount);
  document.getElementById("preview-total").textContent = formatUGX(order.total);

  const promoFeedback = document.getElementById("promo-feedback");
  if (promoInput.value.trim() === "") {
    promoFeedback.textContent = "";
  } else if (order.isValidPromo) {
    promoFeedback.textContent = "Promo PARKA12 applied (10% discount)!";
    promoFeedback.style.color = "#15803d";
  } else {
    promoFeedback.textContent = "Invalid promo code (no discount applied).";
    promoFeedback.style.color = "#b45309";
  }
}

function clearErrors() {
  document.querySelectorAll(".error-msg").forEach((el) => (el.textContent = ""));
  document
    .querySelectorAll(".input-error")
    .forEach((el) => el.classList.remove("input-error"));
  formBanner.textContent = "";
  formBanner.className = "form-banner";
}

function setFieldError(inputEl, errorElId, message) {
  inputEl.classList.add("input-error");
  document.getElementById(errorElId).textContent = message;
}

function validateBookingForm() {
  clearErrors();
  let isValid = true;

  const nameVal = nameInput.value.trim();
  if (nameVal.length < 3 || !/^[a-zA-Z\s'-]+$/.test(nameVal)) {
    setFieldError(
      nameInput,
      "error-name",
      "Enter a valid full name (at least 3 letters)."
    );
    isValid = false;
  }

  // 2. Validate Ugandan Phone Number (07XXXXXXXX or +2567XXXXXXXX)
  const phoneVal = phoneInput.value.trim().replace(/\s+/g, "");
  if (!/^(07\d{8}|\+2567\d{8})$/.test(phoneVal)) {
    setFieldError(
      phoneInput,
      "error-phone",
      "Enter a valid Ugandan phone number (e.g., 0772123456)."
    );
    isValid = false;
  }

  // 3. Validate Event Selection
  if (!eventSelect.value) {
    setFieldError(eventSelect, "error-event", "Please select an event.");
    isValid = false;
  }

  // 4. Validate Quantity & Remaining Venue Capacity
  const qtyVal = Number(qtyInput.value);
  const remainingSeats = MAX_VENUE_CAPACITY - getTotalTicketsSold();

  if (!Number.isInteger(qtyVal) || qtyVal < 1 || qtyVal > 10) {
    setFieldError(
      qtyInput,
      "error-qty",
      "Ticket quantity must be between 1 and 10."
    );
    isValid = false;
  } else if (qtyVal > remainingSeats) {
    setFieldError(
      qtyInput,
      "error-qty",
      `Only ${remainingSeats} seat(s) remaining for the venue.`
    );
    isValid = false;
  }

  return isValid;
}

// ===== Rendering Functions (Dashboard & Table) =====
function updateDashboardStats() {
  const sold = getTotalTicketsSold();
  const remaining = Math.max(0, MAX_VENUE_CAPACITY - sold);
  const checkedIn = bookings
    .filter((b) => b.checkedIn)
    .reduce((sum, b) => sum + b.qty, 0);
  const revenue = bookings.reduce((sum, b) => sum + b.total, 0);

  document.getElementById("stat-sold").textContent = sold;
  document.getElementById("stat-remaining").textContent = remaining;
  document.getElementById("stat-checked-in").textContent = checkedIn;
  document.getElementById("stat-revenue").textContent = formatUGX(revenue);
}

function renderBookingsTable() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedTier = filterTierSelect.value;

  const filtered = bookings.filter((booking) => {
    const matchesQuery =
      booking.name.toLowerCase().includes(query) ||
      booking.phone.includes(query) ||
      booking.event.toLowerCase().includes(query) ||
      booking.id.toLowerCase().includes(query);

    const matchesTier =
      selectedTier === "ALL" || booking.tier === selectedTier;

    return matchesQuery && matchesTier;
  });

  if (filtered.length === 0) {
    bookingsTbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; color:#6b7280; padding:1.25rem;">
          No matching ticket records found.
        </td>
      </tr>
    `;
    return;
  }

  bookingsTbody.innerHTML = filtered
    .map((booking) => {
      const tierClass = `badge-${booking.tier.toLowerCase()}`;
      const statusClass = booking.checkedIn ? "status-checked" : "status-booked";
      const statusText = booking.checkedIn ? "Checked In" : "Confirmed";

      return `
        <tr>
          <td><strong>${booking.id}</strong></td>
          <td>
            ${booking.name}<br />
            <small style="color:#6b7280;">${booking.phone}</small>
          </td>
          <td>${booking.event}</td>
          <td><span class="badge ${tierClass}">${booking.tier}</span></td>
          <td>${booking.qty}</td>
          <td><strong>${formatUGX(booking.total)}</strong></td>
          <td><span class="badge ${statusClass}">${statusText}</span></td>
          <td>
            <button class="action-btn btn-checkin" data-action="toggle" data-id="${booking.id}">
              ${booking.checkedIn ? "Undo" : "Check In"}
            </button>
            <button class="action-btn btn-delete" data-action="delete" data-id="${booking.id}">
              Cancel
            </button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function refreshApp() {
  saveBookings();
  updateDashboardStats();
  renderBookingsTable();
}

// ===== Event Listeners =====
tierSelect.addEventListener("change", updatePricePreview);
qtyInput.addEventListener("input", updatePricePreview);
promoInput.addEventListener("input", updatePricePreview);

bookingForm.addEventListener("submit", function (event) {
  event.preventDefault();

  if (!validateBookingForm()) {
    formBanner.textContent = "Please fix the highlighted errors before booking.";
    formBanner.classList.add("banner-error");
    return;
  }

  const order = calculateOrder(
    tierSelect.value,
    qtyInput.value,
    promoInput.value
  );

  const newBooking = {
    id: "EP-" + Math.floor(1000 + Math.random() * 9000),
    name: nameInput.value.trim(),
    phone: phoneInput.value.trim().replace(/\s+/g, ""),
    event: eventSelect.value,
    tier: tierSelect.value,
    qty: order.qty,
    total: order.total,
    checkedIn: false,
  };

  bookings.unshift(newBooking);
  refreshApp();

  bookingForm.reset();
  updatePricePreview();
  formBanner.textContent = `Ticket ${newBooking.id} booked successfully for ${newBooking.name}!`;
  formBanner.classList.add("banner-success");
});

resetBtn.addEventListener("click", function () {
  clearErrors();
  setTimeout(updatePricePreview, 0);
});

searchInput.addEventListener("keyup", renderBookingsTable);
filterTierSelect.addEventListener("change", renderBookingsTable);

// Event Delegation for Check-In and Cancel buttons in the table
bookingsTbody.addEventListener("click", function (event) {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;

  const id = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === "toggle") {
    bookings = bookings.map((b) =>
      b.id === id ? { ...b, checkedIn: !b.checkedIn } : b
    );
    refreshApp();
  } else if (action === "delete") {
    bookings = bookings.filter((b) => b.id !== id);
    refreshApp();
  }
});

// ===== Initial Render on Page Load =====
updatePricePreview();
refreshApp();
