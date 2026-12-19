
const API_BASE_URL =
  window.LUXORA_API_BASE_URL || "https://hotel-booking-6-an3h.onrender.com/api";

const grid = document.querySelector(".all-room-grid");
const filterContainer = document.querySelector(".room-filter");
const noRooms = document.getElementById("noRooms");

const originalCards = [...grid.querySelectorAll(".room-card")];
const templates = originalCards.map(card => card.cloneNode(true));

const searchParams = new URLSearchParams(window.location.search);
const requestedGuests = Number(searchParams.get("guests") || 0);

function slug(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function renderFilters(categories) {
  filterContainer.replaceChildren();

  const allButton = document.createElement("button");
  allButton.type = "button";
  allButton.className = "filter-btn active";
  allButton.dataset.filter = "all";
  allButton.textContent = "All Rooms";
  filterContainer.appendChild(allButton);

  categories.forEach(category => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter-btn";
    button.dataset.filter = slug(category);
    button.textContent = category;
    filterContainer.appendChild(button);
  });
}

// Attach filter event only once
filterContainer.addEventListener("click", event => {
  const button = event.target.closest(".filter-btn");
  if (!button) return;

  filterContainer.querySelectorAll(".filter-btn").forEach(item => {
    item.classList.toggle("active", item === button);
  });

  grid.querySelectorAll(".room-card").forEach(card => {
    card.hidden =
      button.dataset.filter !== "all" &&
      card.dataset.category !== button.dataset.filter;
  });
});

function showFallbackRooms() {
  // Preserve existing HTML room cards if API has no records.
  if (templates.length > 0) {
    grid.replaceChildren(
      ...templates.map(card => card.cloneNode(true))
    );

    const categories = [
      ...new Set(
        templates.map(card => card.dataset.category).filter(Boolean)
      )
    ];

    renderFilters(
      categories.map(category =>
        category.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())
      )
    );

    noRooms.hidden = true;
  } else {
    grid.replaceChildren();
    noRooms.hidden = false;
    noRooms.textContent = "No rooms are currently available.";
  }
}

function renderRooms(rooms) {
  const visibleRooms = rooms.filter(room =>
    !requestedGuests || Number(room.capacity) >= requestedGuests
  );

  if (visibleRooms.length === 0) {
    showFallbackRooms();
    return;
  }

  const categories = [
    ...new Set(visibleRooms.map(room => room.category).filter(Boolean))
  ];

  renderFilters(categories);
  grid.replaceChildren();

  visibleRooms.forEach((room, index) => {
    const category = slug(room.category);

    const template =
      templates.find(card => card.dataset.category === category) ||
      templates[index % templates.length];

    if (!template) return;

    const card = template.cloneNode(true);

    card.dataset.category = category;

    card.querySelector(".room-title h3").textContent = room.name;
    card.querySelector(".room-title span").textContent = room.category;

    card.querySelector(".room-info > p").textContent =
      room.description ||
      `${room.category} accommodation for up to ${room.capacity} guests.`;

    const features = card.querySelector(".room-features");
    features.replaceChildren();

    [
      `Up to ${room.capacity} guests`,
      `${room.totalRooms} room${room.totalRooms === 1 ? "" : "s"}`
    ].forEach(label => {
      const feature = document.createElement("span");
      feature.textContent = label;
      features.appendChild(feature);
    });

    card.querySelector(".room-footer strong").textContent =
      `₹${Number(room.pricePerNight).toLocaleString("en-IN")} / night`;

    const bookingParams = new URLSearchParams(searchParams);
    bookingParams.set("room", room.id);

    card.querySelector(".book-btn").href =
      `booking.html?${bookingParams.toString()}`;

    grid.appendChild(card);
  });

  noRooms.hidden = true;
}

async function loadRooms() {
  try {
    const response = await fetch(`${API_BASE_URL}/rooms`);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const rooms = await response.json();

    if (!Array.isArray(rooms)) {
      throw new Error("Invalid rooms API response");
    }

    if (rooms.length === 0) {
      showFallbackRooms();
      return;
    }

    renderRooms(rooms);

  } catch (error) {
    console.error("LUXORA Rooms Error:", error);
    showFallbackRooms();
  }
}

loadRooms();

