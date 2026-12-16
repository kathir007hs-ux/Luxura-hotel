const API_BASE_URL = window.LUXORA_API_BASE_URL || "http://localhost:8080/api";
const roomType = document.getElementById("roomType");
const checkIn = document.getElementById("checkIn");
const checkOut = document.getElementById("checkOut");
const guests = document.getElementById("guests");
const bookingForm = document.getElementById("bookingForm");
const bookingMessage = document.getElementById("bookingMessage");
const params = new URLSearchParams(window.location.search);

function showMessage(message, type = "") {
  bookingMessage.textContent = message;
  bookingMessage.className = `booking-note ${type}`;
}

function updateSummary() {
  const selected = roomType.options[roomType.selectedIndex];
  if (!selected || !selected.value) return;

  const price = Number(selected.dataset.price);
  const start = new Date(checkIn.value + "T00:00:00");
  const end = new Date(checkOut.value + "T00:00:00");
  const nights = checkIn.value && checkOut.value && end > start
    ? Math.round((end - start) / 86400000)
    : 0;

  document.getElementById("summaryRoom").textContent = selected.textContent;
  document.getElementById("summaryPrice").textContent =
    "₹" + price.toLocaleString("en-IN");
  document.getElementById("summaryNights").textContent = nights;
  document.getElementById("summaryGuests").textContent = guests.value;
  document.getElementById("summaryTotal").textContent =
    "₹" + (price * nights).toLocaleString("en-IN");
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

    roomType.replaceChildren();
    rooms.forEach(room => {
      const option = document.createElement("option");
      option.value = room.id;
      option.textContent = room.name;
      option.dataset.price = room.pricePerNight;
      option.dataset.capacity = room.capacity;
      roomType.appendChild(option);
    });

    if (rooms.length === 0) {
      roomType.add(new Option("No rooms available", ""));
      roomType.disabled = true;
      showMessage("No active rooms are available to book.", "error");
      return;
    }

    const requestedRoom = params.get("room");
    const selectedRoom = rooms.find(room =>
      String(room.id) === requestedRoom ||
      room.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === requestedRoom ||
      room.category.toLowerCase().replace(/[^a-z0-9]+/g, "-") === requestedRoom
    );
    if (selectedRoom) roomType.value = String(selectedRoom.id);

    const requestedGuests = params.get("guests");
    if (requestedGuests) guests.value = requestedGuests;

    updateSummary();
  } catch (error) {
    roomType.replaceChildren(new Option("Unable to load rooms", ""));
    roomType.disabled = true;
    showMessage(`${error.message} Check that the backend is running at http://localhost:8080.`, "error");
  }
}

const today = new Date();
const todayString = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0")
].join("-");

checkIn.min = todayString;
checkOut.min = todayString;
checkIn.value = params.get("checkIn") || "";
checkOut.value = params.get("checkOut") || "";

checkIn.addEventListener("change", () => {
  checkOut.min = checkIn.value || todayString;
  if (checkOut.value && checkOut.value <= checkIn.value) checkOut.value = "";
  updateSummary();
});

[roomType, checkOut, guests].forEach(element => {
  element.addEventListener("change", updateSummary);
});

bookingForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!bookingForm.reportValidity()) return;

  if (!checkIn.value || !checkOut.value || checkOut.value <= checkIn.value) {
    showMessage("Check-out must be after check-in.", "error");
    return;
  }

  const token = sessionStorage.getItem("luxoraToken");
  if (!token) {
    const returnTo = `booking.html${window.location.search}`;
    window.location.href = `login.html?returnTo=${encodeURIComponent(returnTo)}`;
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        roomId: Number(roomType.value),
        checkIn: checkIn.value,
        checkOut: checkOut.value,
        guests: Number(guests.value)
      })
    });

    const data = await response.json();
    if (response.status === 401 || response.status === 403) {
      sessionStorage.removeItem("luxoraToken");
      sessionStorage.removeItem("luxoraUser");
      const returnTo = `booking.html${window.location.search}`;
      window.location.href = `login.html?returnTo=${encodeURIComponent(returnTo)}`;
      return;
    }
    if (!response.ok) {
      throw new Error(data.message || `Booking request failed (HTTP ${response.status}).`);
    }

    showMessage(`Booking request #${data.id} submitted. Status: ${data.status}.`, "success");
  } catch (error) {
    showMessage(error.message || "Unable to connect to the booking service.", "error");
  }
});

loadRooms();
