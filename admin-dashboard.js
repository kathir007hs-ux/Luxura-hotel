
const API_BASE_URL =
  window.LUXORA_API_BASE_URL || "http://localhost:8080/api";

const adminToken = sessionStorage.getItem("luxoraAdminToken");

if (!adminToken) {
  window.location.replace("admin-login.html");
}

const headers = {
  "Content-Type": "application/json",
  "Authorization": `Bearer ${adminToken}`
};

let editingRoomId = null;

// API REQUEST

async function apiRequest(url, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${url}`, {
      ...options,
      headers: {
        ...headers,
        ...options.headers
      }
    });
  } catch (error) {
    throw new Error(
      "Cannot connect to server. Please check backend connection."
    );
  }

  if (response.status === 401 || response.status === 403) {
    sessionStorage.removeItem("luxoraAdminToken");
    window.location.replace("admin-login.html");
    throw new Error("Admin session expired or access denied.");
  }

  if (response.status === 204) {
    if (!response.ok) {
      throw new Error(`HTTP Error ${response.status}`);
    }
    return null;
  }

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.error ||
      data.detail ||
      data.title ||
      `HTTP Error ${response.status}`
    );
  }

  return data;
}

// HELPERS

function setMessage(id, message) {
  const element = document.getElementById(id);
  if (element) element.textContent = message;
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

  table.innerHTML =
    '<tr><td colspan="7">Loading bookings...</td></tr>';

  try {
    const bookings = await apiRequest("/admin/bookings");

    table.replaceChildren();

    if (!Array.isArray(bookings) || bookings.length === 0) {
      table.innerHTML =
        '<tr><td colspan="7">No bookings found.</td></tr>';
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

    setMessage("bookingStatusMessage", "");

  } catch (error) {
    setMessage("bookingStatusMessage", error.message);
  }
}

async function updateBookingStatus(id, status) {
  if (!confirm(`Are you sure you want to ${status.toLowerCase()} booking #${id}?`)) {
    return;
  }

  try {
    await apiRequest(
      `/admin/bookings/${id}/status?status=${encodeURIComponent(status)}`,
      { method: "PUT" }
    );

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

  table.innerHTML =
    '<tr><td colspan="6">Loading rooms...</td></tr>';

  try {
    const rooms = await apiRequest("/rooms");

    table.replaceChildren();

    if (!Array.isArray(rooms) || rooms.length === 0) {
      table.innerHTML =
        '<tr><td colspan="6">No rooms found.</td></tr>';
      return;
    }

    rooms.forEach(room => {
      const row = document.createElement("tr");

      createCell(row, room.id);
      createCell(row, room.name);
      createCell(row, room.category);

      createCell(
        row,
        "₹" + Number(room.pricePerNight || 0).toLocaleString("en-IN")
      );

      createCell(row, room.capacity);

      const actions = createCell(row, "");

      actions.appendChild(
        createActionButton("Edit", "edit-btn", () =>
          editRoom(room)
        )
      );

      actions.appendChild(
        createActionButton("Delete", "delete-btn", () =>
          deleteRoom(room.id)
        )
      );

      table.appendChild(row);
    });

    setMessage("roomStatusMessage", "");

  } catch (error) {
    setMessage("roomStatusMessage", error.message);
  }
}

// ADD / EDIT ROOM

function editRoom(room) {
  editingRoomId = room.id;

  document.getElementById("roomName").value = room.name || "";
  document.getElementById("roomCategory").value = room.category || "";
  document.getElementById("roomPrice").value = room.pricePerNight ?? "";
  document.getElementById("roomCapacity").value = room.capacity ?? 1;
  document.getElementById("roomTotalRooms").value = room.totalRooms ?? 1;

  const submitButton = document.querySelector("#roomForm button[type='submit']");
  submitButton.textContent = "Update Room";

  setMessage(
    "roomStatusMessage",
    `Editing room #${room.id}. Update the details and submit.`
  );

  document.getElementById("roomForm").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

function resetRoomForm() {
  editingRoomId = null;

  document.getElementById("roomForm").reset();

  document.getElementById("roomTotalRooms").value = 1;

  const submitButton = document.querySelector("#roomForm button[type='submit']");
  submitButton.textContent = "Add Room";
}

document.getElementById("roomForm").addEventListener("submit", async event => {
  event.preventDefault();

  const room = {
    name: document.getElementById("roomName").value.trim(),
    category: document.getElementById("roomCategory").value.trim(),
    pricePerNight: Number(document.getElementById("roomPrice").value),
    capacity: Number(document.getElementById("roomCapacity").value),
    totalRooms: Number(document.getElementById("roomTotalRooms").value),
    active: true
  };

  if (
    !room.name ||
    !room.category ||
    room.pricePerNight < 0 ||
    room.capacity < 1 ||
    room.totalRooms < 1
  ) {
    setMessage("roomStatusMessage", "Please enter valid room details.");
    return;
  }

  const isEditing = editingRoomId !== null;

  try {
    if (isEditing) {
      await apiRequest(`/admin/rooms/${editingRoomId}`, {
        method: "PUT",
        body: JSON.stringify(room)
      });

      setMessage("roomStatusMessage", "Room updated successfully.");

    } else {
      await apiRequest("/admin/rooms", {
        method: "POST",
        body: JSON.stringify(room)
      });

      setMessage("roomStatusMessage", "Room added successfully.");
    }

    resetRoomForm();

    await loadRooms();
    await loadStats();

  } catch (error) {
    setMessage("roomStatusMessage", error.message);
  }
});

// DELETE ROOM

async function deleteRoom(id) {
  if (!confirm(`Delete room #${id}?`)) return;

  try {
    await apiRequest(`/admin/rooms/${id}`, {
      method: "DELETE"
    });

    setMessage("roomStatusMessage", "Room deleted successfully.");

    if (editingRoomId === id) {
      resetRoomForm();
    }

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
