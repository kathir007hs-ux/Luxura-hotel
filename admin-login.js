
const API_BASE_URL = window.LUXORA_API_BASE_URL || "http://localhost:8080/api";

document.querySelectorAll(".toggle-password").forEach(button => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.target);

    input.type = input.type === "password" ? "text" : "password";
    button.textContent = input.type === "password" ? "Show" : "Hide";
  });
});

document.getElementById("adminLoginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;
  const message = document.getElementById("authMessage");

  message.textContent = "Verifying administrator...";
  message.className = "auth-message";

  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok || !data.token) {
      throw new Error(data.message || "Invalid administrator credentials.");
    }

    if (String(data.role).toUpperCase() !== "ADMIN") {
      throw new Error("Access denied. Administrator account required.");
    }

    sessionStorage.setItem("luxoraAdminToken", data.token);

    message.textContent = "Admin login successful.";
    message.className = "auth-message success";

    window.location.href = "admin-dashboard.html";

  } catch (error) {
    message.textContent = error.message;
    message.className = "auth-message error";
  }
});
