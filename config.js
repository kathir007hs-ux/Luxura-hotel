
const isLocal = ["localhost", "127.0.0.1"].includes(
    window.location.hostname
);

window.LUXORA_API_BASE_URL = isLocal
    ? "http://localhost:8080/api"
    : "https://hotel-booking-6-an3h.onrender.com/api";
