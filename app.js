
const API_BASE_URL = window.LUXORA_API_BASE_URL || "http://localhost:8080/api";

// Mobile navigation
const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");

menuToggle?.addEventListener("click", () => {
    navMenu?.classList.toggle("open");
});

document.querySelectorAll(".nav a").forEach(link => {
    link.addEventListener("click", () => {
        navMenu?.classList.remove("open");
    });
});

// Booking dates
const checkin = document.getElementById("checkin");
const checkout = document.getElementById("checkout");

const today = new Date();
const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

if (checkin && checkout) {
    checkin.min = todayString;
    checkout.min = todayString;

    checkin.addEventListener("change", () => {
        checkout.min = checkin.value;

        if (checkout.value && checkout.value <= checkin.value) {
            checkout.value = "";
        }
    });
}

function formatPrice(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN");
}

function renderFeaturedRooms(rooms) {
    const cards = document.querySelectorAll(".rooms-section .room-card");

    cards.forEach((card, index) => {
        const room = rooms[index];
        card.hidden = !room;
        if (!room) return;

        card.querySelector(".room-title h3").textContent = room.name;
        card.querySelector(".room-info > p").textContent =
            room.description || `${room.category} accommodation for up to ${room.capacity} guests.`;

        const price = card.querySelector(".room-footer strong");
        price.replaceChildren(
            document.createTextNode(formatPrice(room.pricePerNight) + " "),
            Object.assign(document.createElement("small"), { textContent: "/ night" })
        );

        card.querySelector(".book-btn").href =
            `booking.html?room=${encodeURIComponent(room.id)}`;
    });

    const message = document.getElementById("searchMessage");
    if (rooms.length === 0 && message) {
        message.textContent = "No rooms are currently available.";
    }
}

async function connectBackend() {
    try {
        const response = await fetch(`${API_BASE_URL}/rooms`);

        if (!response.ok) {
            throw new Error(`Room request failed (HTTP ${response.status}).`);
        }

        const rooms = await response.json();
        if (!Array.isArray(rooms)) {
            throw new Error("The rooms API returned an unexpected response.");
        }
        renderFeaturedRooms(rooms);
        return rooms;
    } catch (error) {
        console.error("Backend connection failed:", error);
        const message = document.getElementById("searchMessage");
        if (message) {
            message.textContent = "Unable to load rooms. Check that the backend is running at http://localhost:8080.";
        }
        return null;
    }
}

document.getElementById("bookingSearch")?.addEventListener("submit", event => {
    event.preventDefault();

    const arrival = checkin?.value;
    const departure = checkout?.value;
    const guests = document.getElementById("guests")?.value;
    const message = document.getElementById("searchMessage");

    if (!arrival || !departure) {
        if (message) message.textContent =
            "Please select check-in and check-out dates.";
        return;
    }

    if (departure <= arrival) {
        if (message) message.textContent =
            "Check-out must be after check-in.";
        return;
    }

    const params = new URLSearchParams({ checkIn: arrival, checkOut: departure, guests });
    window.location.href = `room.html?${params.toString()}`;
});

connectBackend();
