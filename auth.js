
const API_BASE_URL =
  window.LUXORA_API_BASE_URL ||
  "https://hotel-booking-6-an3h.onrender.com/api";

// Password visibility
document.querySelectorAll(".toggle-password").forEach(button => {
  button.addEventListener("click", () => {
    const field = document.getElementById(button.dataset.target);

    if (!field) return;

    field.type =
      field.type === "password" ? "text" : "password";

    button.textContent =
      field.type === "password" ? "Show" : "Hide";
  });
});

// Authentication messages
function showMessage(message, type) {
  const element = document.getElementById("authMessage");

  if (!element) return;

  element.textContent = message;
  element.className = "auth-message " + type;
}

// Safely read API response
async function readApiResponse(response) {
  const text = await response.text();

  let data;

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      "Server returned an invalid response. Please check the backend API."
    );
  }

  if (!response.ok) {
    throw new Error(
      data.message || data.error || `Request failed: ${response.status}`
    );
  }

  return data;
}

// LOGIN
const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email =
      document.getElementById("email").value.trim();

    const password =
      document.getElementById("password").value;

    showMessage("Connecting to server...", "");

    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            password
          })
        }
      );

      const data = await readApiResponse(response);

      if (!data.token) {
        throw new Error(
          "Server did not return an authentication token."
        );
      }

      sessionStorage.setItem("luxoraToken", data.token);

      sessionStorage.setItem(
        "luxoraUser",
        JSON.stringify(data)
      );

      showMessage(
        "Login successful. Opening your dashboard...",
        "success"
      );

      const returnTo =
        new URLSearchParams(window.location.search)
          .get("returnTo");

      window.location.href =
        returnTo && returnTo.startsWith("booking.html")
          ? returnTo
          : "customer-dashboard.html";

    } catch (error) {
      console.error("Login error:", error);

      showMessage(
        error.message || "Unable to connect to the server.",
        "error"
      );
    }
  });
}

// SIGNUP
const signupForm = document.getElementById("signupForm");

if (signupForm) {
  signupForm.addEventListener("submit", async event => {
    event.preventDefault();

    const fullName =
      document.getElementById("fullName").value.trim();

    const email =
      document.getElementById("signupEmail").value.trim();

    const phone =
      document.getElementById("phone").value.trim();

    const password =
      document.getElementById("signupPassword").value;

    const confirmPassword =
      document.getElementById("confirmPassword").value;

    if (password.length < 8) {
      showMessage(
        "Password must contain at least 8 characters.",
        "error"
      );
      return;
    }

    if (password !== confirmPassword) {
      showMessage(
        "Passwords do not match.",
        "error"
      );
      return;
    }

    showMessage("Creating your account...", "");

    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            fullName,
            email,
            phone,
            password
          })
        }
      );

      await readApiResponse(response);

      showMessage(
        "Account created successfully. Please sign in.",
        "success"
      );

      signupForm.reset();

      setTimeout(() => {
        window.location.href = "login.html";
      }, 1200);

    } catch (error) {
      console.error("Signup error:", error);

      showMessage(
        error.message || "Unable to connect to the server.",
        "error"
      );
    }
  });
}
