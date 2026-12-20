const devFrontendPorts = ["5500", "3000", "5173"];
const API = devFrontendPorts.includes(window.location.port)
  ? `${window.location.protocol}//${window.location.hostname}:8080/api`
  : "/api";
const dialog = document.querySelector("#site-dialog");
const roomGrid = document.querySelector("#room-grid");
const roomStatus = document.querySelector("#room-status");
const formMessage = document.querySelector("#form-message");
const authView = document.querySelector("#auth-view");
const bookingView = document.querySelector("#booking-view");
const bookingsView = document.querySelector("#bookings-view");
const tokenKey = "luxora-session";
let rooms = [];
let selectedRoom = null;
let pendingRoomId = null;

const today = new Date();
const toDateInput = (date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
};
const todayString = toDateInput(today);
const tomorrow = new Date(today);
tomorrow.setDate(tomorrow.getDate() + 1);
const tomorrowString = toDateInput(tomorrow);

document.querySelector("#year").textContent = new Date().getFullYear();
document.querySelector("#search-checkin").min = todayString;
document.querySelector("#search-checkin").value = todayString;
document.querySelector("#search-checkout").min = tomorrowString;
document.querySelector("#search-checkout").value = tomorrowString;

function authToken() {
  const session = readSession();
  return session ? session.token : null;
}

function readSession() {
  const stored = sessionStorage.getItem(tokenKey);
  if (!stored) return null;
  try {
    const session = JSON.parse(stored);
    if (session && typeof session.token === "string" && session.token) return session;
  } catch {
    sessionStorage.removeItem(tokenKey);
    return null;
  }
  sessionStorage.removeItem(tokenKey);
  return null;
}

function setDialogView(view) {
  authView.hidden = view !== "auth";
  bookingView.hidden = view !== "booking";
  bookingsView.hidden = view !== "bookings";
  formMessage.textContent = "";
}

function openDialog(view) {
  setDialogView(view);
  if (!dialog.open) dialog.showModal();
}

function updateAccountButton() {
  const button = document.querySelector("#account-button");
  const session = readSession();
  button.textContent = session ? "My stays" : "Sign in";
  button.setAttribute("aria-label", session ? `My stays for ${session.fullName}` : "Sign in");
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (options.body) headers.set("Content-Type", "application/json");
  if (authToken()) headers.set("Authorization", `Bearer ${authToken()}`);

  const response = await fetch(`${API}${path}`, { ...options, headers });
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : await response.text();
  if (!response.ok) {
    const message = body && typeof body === "object"
      ? body.error || Object.values(body).join(" ")
      : body;
    throw new Error(message || `Request failed (${response.status})`);
  }
  return body;
}

function money(amount) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
}

function renderRooms() {
  const destination = document.querySelector("#destination").value;
  const guests = Number(document.querySelector("#search-guests").value);
  const shownRooms = rooms.filter((room) =>
    (destination === "all" || room.category === destination) && room.capacity >= guests
  );
  roomGrid.replaceChildren();

  if (!shownRooms.length) {
    roomStatus.textContent = rooms.length
      ? "No rooms match those filters. Try another destination or guest count."
      : "There are no rooms available right now.";
    return;
  }

  roomStatus.textContent = "";
  for (const room of shownRooms) {
    const card = document.createElement("article");
    card.className = "room-card";
    const art = document.createElement("div");
    art.className = "room-art";
    const badge = document.createElement("span");
    badge.className = "room-art-label";
    badge.textContent = `${room.capacity} ${room.capacity === 1 ? "guest" : "guests"} · ${room.totalRooms} ${room.totalRooms === 1 ? "room" : "rooms"}`;
    art.append(badge);

    const info = document.createElement("div");
    info.className = "room-info";
    const category = document.createElement("span");
    category.className = "room-category";
    category.textContent = room.category;
    const title = document.createElement("h3");
    title.textContent = room.name;
    const description = document.createElement("p");
    description.className = "room-description";
    description.textContent = room.description || "A considered space for a restful stay.";
    const meta = document.createElement("div");
    meta.className = "room-meta";
    const price = document.createElement("span");
    price.className = "room-price";
    price.textContent = money(room.pricePerNight);
    const perNight = document.createElement("small");
    perNight.textContent = " / night";
    price.append(perNight);
    const book = document.createElement("button");
    book.className = "room-book";
    book.type = "button";
    book.textContent = "Reserve →";
    book.addEventListener("click", () => startBooking(room));
    meta.append(price, book);
    info.append(category, title, description, meta);
    card.append(art, info);
    roomGrid.append(card);
  }
}

async function loadRooms() {
  roomStatus.textContent = "Discovering available stays…";
  try {
    rooms = await request("/rooms");
    const destinations = [...new Set(rooms.map((room) => room.category).filter(Boolean))].sort();
    const select = document.querySelector("#destination");
    for (const destination of destinations) {
      const option = document.createElement("option");
      option.value = destination;
      option.textContent = destination;
      select.append(option);
    }
    renderRooms();
  } catch (error) {
    roomStatus.textContent = `We couldn't load available rooms. ${error.message}`;
  }
}

function startBooking(room) {
  selectedRoom = room;
  if (!authToken()) {
    pendingRoomId = room.id;
    document.querySelector("#dialog-title").innerHTML = "Your stay <em>starts here.</em>";
    document.querySelector("#auth-intro").textContent = "Sign in or create an account to request this reservation.";
    document.querySelector("#switch-auth").hidden = false;
    document.querySelector("#login-form").hidden = false;
    document.querySelector("#register-form").hidden = true;
    openDialog("auth");
    return;
  }
  showBooking(room);
}

function showBooking(room) {
  selectedRoom = room;
  document.querySelector("#dialog-title").innerHTML = "Make it <em>yours.</em>";
  document.querySelector("#booking-room-name").textContent = `${room.name} · ${money(room.pricePerNight)} per night`;
  const form = document.querySelector("#booking-form");
  form.elements.checkIn.min = todayString;
  form.elements.checkIn.value = document.querySelector("#search-checkin").value || todayString;
  form.elements.checkOut.min = tomorrowString;
  form.elements.checkOut.value = document.querySelector("#search-checkout").value || tomorrowString;
  form.elements.guests.value = Math.min(Number(document.querySelector("#search-guests").value), room.capacity);
  openDialog("booking");
}

function showLogin() {
  document.querySelector("#dialog-title").innerHTML = "Welcome <em>back.</em>";
  document.querySelector("#auth-intro").textContent = "Sign in to manage your stays and make a reservation.";
  document.querySelector("#switch-auth").hidden = false;
  document.querySelector("#login-form").hidden = false;
  document.querySelector("#register-form").hidden = true;
  openDialog("auth");
}

document.querySelector("#account-button").addEventListener("click", () => {
  if (authToken()) {
    void showBookings();
  } else {
    showLogin();
  }
});

document.querySelector("#menu-button").addEventListener("click", (event) => {
  const nav = document.querySelector(".main-nav");
  const open = nav.classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(open));
});

document.querySelectorAll(".main-nav a").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelector(".main-nav").classList.remove("open");
    document.querySelector("#menu-button").setAttribute("aria-expanded", "false");
  });
});

document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

document.querySelector("#switch-auth").addEventListener("click", (event) => {
  if (!event.target.closest(".inline-button")) return;
  const login = document.querySelector("#login-form");
  const register = document.querySelector("#register-form");
  const creatingAccount = !register.hidden;
  login.hidden = !creatingAccount;
  register.hidden = creatingAccount;
  document.querySelector("#dialog-title").innerHTML = creatingAccount ? "Welcome <em>back.</em>" : "Join the <em>journey.</em>";
  document.querySelector("#auth-intro").textContent = creatingAccount
    ? "Sign in to manage your stays and make a reservation."
    : "Create your guest account to book a thoughtful stay.";
  document.querySelector("#switch-auth").innerHTML = creatingAccount
    ? 'New to Luxora? <button type="button" class="inline-button">Create an account</button>'
    : 'Already a guest? <button type="button" class="inline-button">Sign in</button>';
  formMessage.textContent = "";
});

async function authenticate(event, endpoint) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  formMessage.textContent = "";
  try {
    const session = await request(endpoint, { method: "POST", body: JSON.stringify(data) });
    sessionStorage.setItem(tokenKey, JSON.stringify({ token: session.token, fullName: session.fullName }));
    updateAccountButton();
    form.reset();
    if (pendingRoomId !== null) {
      const room = rooms.find((item) => item.id === pendingRoomId);
      pendingRoomId = null;
      if (room) showBooking(room);
      else dialog.close();
    } else {
      dialog.close();
    }
  } catch (error) {
    formMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

document.querySelector("#login-form").addEventListener("submit", (event) => {
  void authenticate(event, "/auth/login");
});
document.querySelector("#register-form").addEventListener("submit", (event) => {
  void authenticate(event, "/auth/register");
});

document.querySelector("#booking-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!selectedRoom) return;
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form).entries());
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  formMessage.textContent = "";
  try {
    await request("/bookings", {
      method: "POST",
      body: JSON.stringify({
        roomId: selectedRoom.id,
        checkIn: values.checkIn,
        checkOut: values.checkOut,
        guests: Number(values.guests)
      })
    });
    formMessage.style.color = "#496d52";
    formMessage.textContent = "Your reservation request is in. You can follow its status from My stays.";
    form.reset();
    window.setTimeout(() => dialog.close(), 1700);
  } catch (error) {
    formMessage.style.color = "";
    formMessage.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

async function showBookings() {
  document.querySelector("#dialog-title").innerHTML = "Your Luxora <em>stays.</em>";
  document.querySelector("#bookings-list").textContent = "Loading your reservations…";
  openDialog("bookings");
  try {
    const bookings = await request("/customer/bookings");
    const list = document.querySelector("#bookings-list");
    list.replaceChildren();
    if (!bookings.length) {
      list.textContent = "No reservations yet. Your next escape is waiting.";
      return;
    }
    for (const booking of bookings) {
      const item = document.createElement("div");
      item.className = "booking-item";
      const details = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = booking.roomName;
      const dates = document.createElement("small");
      dates.textContent = `${booking.checkIn} — ${booking.checkOut} · ${booking.guests} guests · ${money(booking.totalAmount)} · ${booking.status}`;
      details.append(name, dates);
      item.append(details);
      if (!["COMPLETED", "CANCELLED"].includes(booking.status)) {
        const cancel = document.createElement("button");
        cancel.className = "cancel-booking";
        cancel.type = "button";
        cancel.textContent = "Cancel";
        cancel.addEventListener("click", async () => {
          cancel.disabled = true;
          try {
            await request(`/customer/bookings/${booking.id}/cancel`, { method: "PUT" });
            await showBookings();
          } catch (error) {
            formMessage.textContent = error.message;
            cancel.disabled = false;
          }
        });
        item.append(cancel);
      }
      list.append(item);
    }
  } catch (error) {
    document.querySelector("#bookings-list").textContent = `We couldn't load your reservations. ${error.message}`;
  }
}

document.querySelector("#search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const checkIn = document.querySelector("#search-checkin").value;
  const checkOut = document.querySelector("#search-checkout").value;
  if (checkOut <= checkIn) {
    roomStatus.textContent = "Check-out must be after check-in.";
    return;
  }
  renderRooms();
  document.querySelector("#stays").scrollIntoView({ behavior: "smooth" });
});

document.querySelector("#search-guests").addEventListener("change", renderRooms);
document.querySelector("#destination").addEventListener("change", renderRooms);
document.querySelector("#search-checkin").addEventListener("change", (event) => {
  const checkout = document.querySelector("#search-checkout");
  const nextDay = new Date(`${event.target.value}T00:00:00`);
  nextDay.setDate(nextDay.getDate() + 1);
  checkout.min = toDateInput(nextDay);
  if (checkout.value <= event.target.value) checkout.value = checkout.min;
});

if (authToken()) updateAccountButton();
loadRooms();
