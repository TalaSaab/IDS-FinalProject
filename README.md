# IDS Project Structure

This project is a full-stack application designed to manage team workload, task distribution, and capacity planning efficiently.
It allows team leaders to assign tasks, track progress, manage change requests, and monitor team capacity in real-time.

## Backend

- `src/Api`: ASP.NET Core Web API entry point, controllers, presentation wiring
- `src/Application`: DTOs, service abstractions, and application services
- `src/Domain`: entities, enums, and core business rules
- `src/Infrastructure`: Entity Framework Core, ASP.NET Identity, JWT generation, SQL Server configuration

## Frontend

- `frontend/src/app`: route setup and shell composition
- `frontend/src/components`: layout, dashboard, members, tasks, approvals, and common UI
- `frontend/src/pages`: login, dashboard, member details, task details, task form, and change requests
- `frontend/src/services`: API access layer
- `frontend/src/types`: shared frontend models
- `frontend/src/utils`: mock data and helpers for initial UI scaffolding

## Notes

- The backend is built using .NET 8 following modern best practices for scalable web APIs.
- The installed SDK on this machine is `.NET 10`, so actual restore/build requires local `.NET 8` targeting support.
- Secrets must not be committed to `appsettings*.json`. Use `.NET user-secrets` or environment variables for local OAuth and JWT values.

## OAuth (Google + GitHub) Localhost Setup

### Backend setup

From `src/Api`:

```bash
dotnet user-secrets set "Authentication:Google:ClientId" "<google-client-id>"
dotnet user-secrets set "Authentication:Google:ClientSecret" "<google-client-secret>"
dotnet user-secrets set "Authentication:GitHub:ClientId" "<github-client-id>"
dotnet user-secrets set "Authentication:GitHub:ClientSecret" "<github-client-secret>"
dotnet user-secrets set "Jwt:Key" "<32+-character-random-secret>"
```

You can use environment variables instead, but do not store active secrets in tracked files.

### Backend config keys

- `Authentication:Google:ClientId`
- `Authentication:Google:ClientSecret`
- `Authentication:GitHub:ClientId`
- `Authentication:GitHub:ClientSecret`
- `Jwt:Key`
- `Jwt:Issuer` (default: `https://localhost:5202`)
- `Jwt:Audience` (default: `http://localhost:5173`)
- `Backend:BaseUrl` (default: `https://localhost:5202`)
- `Frontend:BaseUrl` (default: `http://localhost:5173`)

## Forgot Password Email Delivery

The forgot-password flow supports two delivery modes:

- SMTP delivery for real email sending
- local `.eml` pickup for development when SMTP is not configured

### SMTP setup for real email delivery

Configure these values with `.NET user-secrets` or environment variables. Do not put active SMTP credentials in tracked files.

```bash
cd src/Api
dotnet user-secrets set "Email:FromAddress" "<verified-sender@example.com>"
dotnet user-secrets set "Email:FromName" "IDS Project"
dotnet user-secrets set "Email:Smtp:Host" "<smtp-host>"
dotnet user-secrets set "Email:Smtp:Port" "587"
dotnet user-secrets set "Email:Smtp:EnableSsl" "true"
dotnet user-secrets set "Email:Smtp:UseDefaultCredentials" "false"
dotnet user-secrets set "Email:Smtp:Username" "<smtp-username>"
dotnet user-secrets set "Email:Smtp:Password" "<smtp-password-or-app-password>"
```

Equivalent environment variables:

- `Email__FromAddress`
- `Email__FromName`
- `Email__Smtp__Host`
- `Email__Smtp__Port`
- `Email__Smtp__EnableSsl`
- `Email__Smtp__UseDefaultCredentials`
- `Email__Smtp__Username`
- `Email__Smtp__Password`

Notes:

- Use a verified sender address accepted by your SMTP provider.
- For Gmail, use `smtp.gmail.com`, port `587`, SSL enabled, and an app password.
- Leave `Email:Smtp:UseDefaultCredentials=false` unless you explicitly use a trusted internal relay that requires machine credentials.

### Local pickup fallback

If `Email:Smtp:Host` is empty, the app keeps using the local pickup directory:

- `src/Api/App_Data/Emails`

Each forgot-password request for a valid active user writes a new `.eml` file there, and the API logs the exact pickup location.

### Provider callback URLs (register exactly)

- Google redirect URI: `https://localhost:5202/api/auth/external/google/callback`
- GitHub callback URL: `https://localhost:5202/api/auth/external/github/callback`

### Frontend env

- Recommended: `VITE_API_BASE_URL=/api` (with Vite proxy) or `http://localhost:5202/api`.
- Optional override for direct backend targeting:
  - `VITE_AUTH_BACKEND_URL` or `VITE_BACKEND_URL` should point to `https://localhost:5202`

### OAuth routes used by the app

- Start: `GET /api/auth/external/{provider}/start?flow=login|signup`
- Provider callbacks:
  - Google: `GET /api/auth/external/google/callback`
  - GitHub: `GET /api/auth/external/github/callback`
- Completion handler: `GET /api/auth/external/{provider}/complete`
- SPA ticket exchange: `POST /api/auth/external/exchange`
- Frontend callback page: `/oauth/callback`

## Local Run

### Backend

```bash
cd src/Api
dotnet restore
dotnet ef database update
dotnet run
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
