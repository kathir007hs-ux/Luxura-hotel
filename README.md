# Luxora Hotels

Luxora is a hotel booking website with a static HTML/CSS/JavaScript frontend and a Spring Boot REST API.

## Requirements

- Java 21
- MySQL 8+

## Run locally

Create a MySQL database or allow the configured JDBC URL to create it. Set database and administrator credentials in the environment; never commit production credentials.

PowerShell example:

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your-local-database-password"
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "use-a-unique-password-of-at-least-12-characters"
.\mvnw.cmd spring-boot:run
```

By default, the API runs at `http://localhost:8080/api`. The frontend's `config.js` points to this local URL. Set `CORS_ALLOWED_ORIGINS` to a comma-separated list of the frontend origins when they are hosted separately.

The backend creates and updates tables using JPA. It creates the administrator account on first startup when both `ADMIN_EMAIL` and `ADMIN_PASSWORD` are configured. New registrations always receive the customer role.

## API routes

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/rooms`
- `POST /api/bookings` (customer)
- `GET /api/customer/bookings` (customer)
- `GET /api/admin/dashboard`, `GET /api/admin/bookings`
- `PUT /api/admin/bookings/{id}/status?status=CONFIRMED|REJECTED`
- `POST /api/admin/rooms`, `DELETE /api/admin/rooms/{id}`

Login returns an opaque bearer token. Only administrators can call `/api/admin/**`; public registration cannot create administrator accounts.

## Test

```powershell
.\mvnw.cmd test
```
