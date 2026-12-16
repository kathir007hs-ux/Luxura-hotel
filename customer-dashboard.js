
const API_BASE_URL = window.LUXORA_API_BASE_URL || "http://localhost:8080/api";
const token = sessionStorage.getItem("luxoraToken");
let user = {};

if (!token) {
  window.location.replace("login.html");
} else {
  try {
    user = JSON.parse(sessionStorage.getItem("luxoraUser") || "{}");
  } catch (error) {
    console.error("Unable to read the signed-in user from this session.", error);
  }
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value + "T00:00:00");

  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-IN");
}

function safeText(value) {
  return String(value ?? "");
}

function showBookingMessage(message) {
  document.getElementById("bookingMessage").textContent = message;
}

function renderBookings(bookings) {
  const table = document.getElementById("bookingTable");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcoming = bookings.filter(booking =>
    new Date(booking.checkIn + "T00:00:00") >= today &&
    !["CANCELLED", "REJECTED"].includes(
      String(booking.status).toUpperCase()
    )
  );

  const completed = bookings.filter(booking =>
    new Date(booking.checkOut + "T00:00:00") < today &&
    String(booking.status).toUpperCase() !== "CANCELLED"
  );

  document.getElementById("totalBookings").textContent = bookings.length;
  document.getElementById("upcomingBookings").textContent = upcoming.length;
  document.getElementById("completedBookings").textContent = completed.length;

  if (!bookings.length) {
    table.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          You don't have any bookings yet.
          <a href="room.html">Explore rooms</a>
        </td>
      </tr>
    `;
    return;
  }

  table.replaceChildren();

  bookings.forEach(booking => {
    const row = document.createElement("tr");

    const values = [
      booking.id,
      booking.roomName || booking.roomType || "Room",
      formatDate(booking.checkIn),
      formatDate(booking.checkOut),
      "₹" + Number(booking.totalAmount || 0).toLocaleString("en-IN")
    ];

    values.forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = safeText(value);
      row.appendChild(cell);
    });

    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    const statusValue = String(booking.status || "PENDING").toLowerCase();

    status.className = "status " + statusValue;
    status.textContent = statusValue.toUpperCase();

    statusCell.appendChild(status);
    row.appendChild(statusCell);

    table.appendChild(row);
  });
}

async function loadDashboard() {
  const name = user.fullName || "Customer";
  document.getElementById("userName").textContent = name;
  document.getElementById("welcomeName").textContent = name;
  document.getElementById("userAvatar").textContent =
    name.charAt(0).toUpperCase();
  document.getElementById("profileName").textContent = name;
  document.getElementById("profileEmail").textContent =
    user.email || "Not available";
  document.getElementById("profilePhone").textContent =
    user.phone || "Not provided";

  try {
    const response = await fetch(`${API_BASE_URL}/customer/bookings`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem("luxoraToken");
      sessionStorage.removeItem("luxoraUser");
      window.location.replace("login.html");
      return;
    }

    if (!response.ok) {
      throw new Error("Unable to load dashboard data.");
    }

    const bookings = await response.json();
    if (!Array.isArray(bookings)) {
      throw new Error("The bookings API returned an unexpected response.");
    }
    renderBookings(bookings);

  } catch (error) {
    showBookingMessage(
      error.message + " Please check that the backend is running."
    );
  }
}

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("luxoraToken");
  sessionStorage.removeItem("luxoraUser");
  window.location.replace("login.html");
});

if (token) {
  loadDashboard();
}
