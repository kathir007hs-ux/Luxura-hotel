
const API_BASE_URL = window.LUXORA_API_BASE_URL || "http://localhost:8080/api";
const adminToken = sessionStorage.getItem("luxoraAdminToken");

if (!adminToken) {
  window.location.replace("admin-login.html");
}

const headers = {
  "Content-Type": "application/json",
  "Authorization": `Bearer ${adminToken}`
};

async function apiRequest(url, options = {}) {
  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers: {
      ...headers,
      ...options.headers
    }
  });

  if (response.status === 401 || response.status === 403) {
    sessionStorage.removeItem("luxoraAdminToken");
    window.location.replace("admin-login.html");
    throw new Error("Administrator session expired or access denied.");
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Request failed.");
  }

  if (response.status === 204) return null;

  return response.json();
}

function setMessage(id, message) {
  document.getElementById(id).textContent = message;
}

function createCell(row, value) {
  const cell = document.createElement("td");
  cell.textContent = String(value ?? "-");
  row.appendChild(cell);
  return cell;
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value + "T00:00:00");

  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-IN");
}

function createActionButton(label, className, callback) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.className = `action-btn ${className}`;
  button.addEventListener("click", callback);
  return button;
}

// DASHBOARD STATISTICS

async function loadStats() {
  try {
    const data = await apiRequest("/admin/dashboard");

    document.getElementById("totalRooms").textContent =
      data.rooms ?? 0;

    document.getElementById("totalBookings").textContent =
      data.bookings ?? 0;

    document.getElementById("totalCustomers").textContent =
      data.customers ?? 0;

    document.getElementById("pendingBookings").textContent =
      data.pendingBookings ?? 0;

    document.getElementById("confirmedBookings").textContent =
      data.confirmedBookings ?? 0;
  } catch (error) {
    setMessage("dashboardMessage", error.message);
  }
}

// BOOKING MANAGEMENT

async function loadBookings() {
  const table = document.getElementById("adminBookingTable");

  table.innerHTML = `
    <tr><td colspan="7" class="empty-state">Loading...</td></tr>
  `;

  try {
    const bookings = await apiRequest("/admin/bookings");
    table.replaceChildren();

    if (!bookings.length) {
      table.innerHTML = `
        <tr><td colspan="7" class="empty-state">No bookings found.</td></tr>
      `;
      return;
    }

    bookings.forEach(booking => {
      const row = document.createElement("tr");

      createCell(row, booking.id);
      createCell(row, booking.customerName);
      createCell(row, booking.roomName);
      createCell(row, formatDate(booking.checkIn));
      createCell(
        row,
        "₹" + Number(booking.totalAmount || 0).toLocaleString("en-IN")
      );
      createCell(row, booking.status);

      const actions = createCell(row, "");
      const status = String(booking.status).toUpperCase();

      if (status === "PENDING") {
        actions.appendChild(
          createActionButton("Confirm", "confirm-btn", () =>
            updateBookingStatus(booking.id, "CONFIRMED")
          )
        );

        actions.appendChild(
          createActionButton("Reject", "reject-btn", () =>
            updateBookingStatus(booking.id, "REJECTED")
          )
        );
      }

      table.appendChild(row);
    });

  } catch (error) {
    setMessage("bookingStatusMessage", error.message);
  }
}

async function updateBookingStatus(id, status) {
  if (!confirm(`Are you sure you want to ${status.toLowerCase()} booking #${id}?`)) {
    return;
  }

  try {
    await apiRequest(`/admin/bookings/${id}/status?status=${encodeURIComponent(status)}`, {
      method: "PUT"
    });

    setMessage("bookingStatusMessage", "Booking status updated.");
    await loadBookings();
    await loadStats();

  } catch (error) {
    setMessage("bookingStatusMessage", error.message);
  }
}

// ROOM MANAGEMENT

async function loadRooms() {
  const table = document.getElementById("adminRoomTable");

  try {
    const rooms = await apiRequest("/rooms");
    table.replaceChildren();

    if (!rooms.length) {
      table.innerHTML = `
        <tr><td colspan="6" class="empty-state">No rooms found.</td></tr>
      `;
      return;
    }

    rooms.forEach(room => {
      const row = document.createElement("tr");

      createCell(row, room.id);
      createCell(row, room.name);
      createCell(row, room.category);
      createCell(
        row,
        "₹" + Number(room.pricePerNight).toLocaleString("en-IN")
      );
      createCell(row, room.capacity);

      const actionCell = createCell(row, "");

      actionCell.appendChild(
        createActionButton("Delete", "delete-btn", () =>
          deleteRoom(room.id)
        )
      );

      table.appendChild(row);
    });

  } catch (error) {
    setMessage("roomStatusMessage", error.message);
  }
}

document.getElementById("roomForm").addEventListener("submit", async event => {
  event.preventDefault();

  const room = {
    name: document.getElementById("roomName").value.trim(),
    category: document.getElementById("roomCategory").value,
    pricePerNight: Number(document.getElementById("roomPrice").value),
    capacity: Number(document.getElementById("roomCapacity").value),
    totalRooms: Number(document.getElementById("roomTotalRooms").value)
  };

  try {
    await apiRequest("/admin/rooms", {
      method: "POST",
      body: JSON.stringify(room)
    });

    event.target.reset();
    setMessage("roomStatusMessage", "Room added successfully.");

    await loadRooms();
    await loadStats();

  } catch (error) {
    setMessage("roomStatusMessage", error.message);
  }
});

async function deleteRoom(id) {
  if (!confirm(`Delete room #${id}?`)) return;

  try {
    await apiRequest(`/admin/rooms/${id}`, {
      method: "DELETE"
    });

    setMessage("roomStatusMessage", "Room deleted successfully.");
    await loadRooms();
    await loadStats();

  } catch (error) {
    setMessage("roomStatusMessage", error.message);
  }
}

// REFRESH BUTTONS

document.getElementById("refreshBookings")
  .addEventListener("click", loadBookings);

document.getElementById("refreshRooms")
  .addEventListener("click", loadRooms);

// LOGOUT

document.getElementById("adminLogout").addEventListener("click", () => {
  sessionStorage.removeItem("luxoraAdminToken");
  window.location.replace("admin-login.html");
});

// INITIAL LOAD

if (adminToken) {
  loadStats();
  loadBookings();
  loadRooms();
}
