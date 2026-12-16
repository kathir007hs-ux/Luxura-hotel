const API_BASE_URL = window.LUXORA_API_BASE_URL || "http://localhost:8080/api";
const grid = document.querySelector(".all-room-grid");
const filterContainer = document.querySelector(".room-filter");
const noRooms = document.getElementById("noRooms");
const templates = [...grid.querySelectorAll(".room-card")];
const searchParams = new URLSearchParams(window.location.search);
const requestedGuests = Number(searchParams.get("guests") || 0);

function slug(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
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

function renderRooms(rooms) {
  const categories = [...new Set(rooms.map(room => room.category).filter(Boolean))];
  renderFilters(categories);

  const visibleRooms = rooms.filter(room => !requestedGuests || room.capacity >= requestedGuests);
  grid.replaceChildren();

  visibleRooms.forEach((room, index) => {
    const category = slug(room.category);
    const template = templates.find(card => card.dataset.category === category) ||
      templates[index % templates.length];
    const card = template.cloneNode(true);
    card.dataset.category = category;
    card.querySelector(".room-title h3").textContent = room.name;
    card.querySelector(".room-title span").textContent = room.category;
    card.querySelector(".room-info > p").textContent =
      room.description || `${room.category} accommodation for up to ${room.capacity} guests.`;

    const features = card.querySelector(".room-features");
    features.replaceChildren();
    [`Up to ${room.capacity} guests`, `${room.totalRooms} room${room.totalRooms === 1 ? "" : "s"}`]
      .forEach(label => {
        const feature = document.createElement("span");
        feature.textContent = label;
        features.appendChild(feature);
      });

    card.querySelector(".room-footer strong").textContent =
      `₹${Number(room.pricePerNight).toLocaleString("en-IN")} / night`;

    const bookingParams = new URLSearchParams(searchParams);
    bookingParams.set("room", room.id);
    card.querySelector(".book-btn").href = `booking.html?${bookingParams.toString()}`;
    grid.appendChild(card);
  });

  noRooms.hidden = visibleRooms.length > 0;
  noRooms.textContent = requestedGuests
    ? `No rooms are available for ${requestedGuests} guests.`
    : "No rooms are currently available.";

  filterContainer.addEventListener("click", event => {
    const button = event.target.closest(".filter-btn");
    if (!button) return;

    filterContainer.querySelectorAll(".filter-btn").forEach(item =>
      item.classList.toggle("active", item === button)
    );

    grid.querySelectorAll(".room-card").forEach(card => {
      card.hidden = button.dataset.filter !== "all" &&
        card.dataset.category !== button.dataset.filter;
    });
  });
}

async function loadRooms() {
  try {
    const response = await fetch(`${API_BASE_URL}/rooms`);
    if (!response.ok) {
      throw new Error(`Room request failed (HTTP ${response.status}).`);
    }

    const rooms = await response.json();
    if (!Array.isArray(rooms)) {
      throw new Error("The rooms API returned an unexpected response.");
    }
    renderRooms(rooms);
  } catch (error) {
    grid.replaceChildren();
    noRooms.hidden = false;
    noRooms.textContent = `${error.message} Check that the backend is running at http://localhost:8080.`;
  }
}

loadRooms();
