# IDS Project

## Overview

IDS Project is a full-stack team workload and task management platform designed to help organizations efficiently manage employees, tasks, workload distribution, and capacity planning.

The system enables team leaders to assign work, monitor team capacity, manage change requests, and track task progress in real time. It also integrates with **ClickUp**, allowing organizations to synchronize their ClickUp workspace directly into the application while keeping the workload dashboard powered entirely by the local database.

---

# Features

## Team Management

- Team creation and management
- Team member management
- Role-based access control
- Team capacity monitoring

## Task Management

- Create, edit, assign, and track tasks
- Task status management
- Change request workflow
- Task history
- Member task details
- Due date tracking

## Workload Dashboard

- Team workload overview
- Team capacity analysis
- Employee workload percentages
- Total effort hours
- Workload weight calculations
- Overloaded member detection
- Available member detection
- Team insights
- Member workload details
- Search, filtering, and sorting
- Date range filtering
    - This Week
    - Next Week
    - Custom Range

## Authentication

- JWT Authentication
- Google OAuth
- GitHub OAuth
- Forgot Password
- Email Verification
- User Registration
- Secure Password Reset

## ClickUp Integration

- OAuth 2.0 authentication with ClickUp
- Secure encrypted token storage
- Workspace connection management
- Workspace member synchronization
- Task synchronization
- Automatic user matching
- Team creation from ClickUp workspace
- SQL-based synchronization
- Dashboard powered from synchronized data

---

# Project Structure

## Backend

```
src/
│
├── Api
│   ├── Controllers
│   ├── Middleware
│   ├── Program.cs
│   └── appsettings.json
│
├── Application
│   ├── DTOs
│   ├── Services
│   ├── Abstractions
│   └── Validators
│
├── Domain
│   ├── Entities
│   ├── Enums
│   ├── Constants
│   └── Business Rules
│
└── Infrastructure
    ├── Authentication
    ├── Identity
    ├── Persistence
    ├── Integrations
    │   └── ClickUp
    ├── DependencyInjection
    └── Services
```

---

## Frontend

```
frontend/src
│
├── app
├── components
│   ├── dashboard
│   ├── members
│   ├── tasks
│   ├── approvals
│   ├── auth
│   └── common
│
├── pages
├── services
├── types
├── hooks
├── utils
└── assets
```

---

# Technology Stack

## Backend

- ASP.NET Core 8
- Entity Framework Core
- ASP.NET Identity
- SQL Server
- JWT Authentication
- OAuth 2.0
- ClickUp API

## Frontend

- React
- TypeScript
- Material UI
- React Router
- Axios
- Vite

---

# Backend Configuration

The backend uses **.NET User Secrets** (recommended) or **environment variables** for all sensitive values.

Never commit secrets into:

```
appsettings.json
appsettings.Development.json
```

---

# Authentication Configuration

From `src/Api`

```bash
dotnet user-secrets set "Authentication:Google:ClientId" "<google-client-id>"
dotnet user-secrets set "Authentication:Google:ClientSecret" "<google-client-secret>"

dotnet user-secrets set "Authentication:GitHub:ClientId" "<github-client-id>"
dotnet user-secrets set "Authentication:GitHub:ClientSecret" "<github-client-secret>"

dotnet user-secrets set "Jwt:Key" "<32+-character-random-secret>"
```

Backend configuration keys:

```
Authentication:Google:ClientId
Authentication:Google:ClientSecret

Authentication:GitHub:ClientId
Authentication:GitHub:ClientSecret

Jwt:Key
Jwt:Issuer
Jwt:Audience

Backend:BaseUrl
Frontend:BaseUrl
```

---

# ClickUp Configuration

Configure ClickUp using User Secrets or environment variables.

```bash
cd src/Api

dotnet user-secrets set "ClickUp:ClientId" "<clickup-client-id>"
dotnet user-secrets set "ClickUp:ClientSecret" "<clickup-client-secret>"
dotnet user-secrets set "ClickUp:RedirectUri" "https://localhost:5202/api/integrations/clickup/callback"
dotnet user-secrets set "ClickUp:WorkspaceId" "<workspace-id>"
```

Equivalent environment variables:

```
ClickUp__ClientId
ClickUp__ClientSecret
ClickUp__RedirectUri
ClickUp__WorkspaceId
```

> Never commit ClickUp credentials or OAuth tokens to source control.

---

# ClickUp Integration Flow

```
User
      │
      ▼
Connect ClickUp
      │
      ▼
OAuth Authorization
      │
      ▼
Access Token
      │
      ▼
Workspace Selection
      │
      ▼
Store Secure Connection
      │
      ▼
Synchronize Members
      │
      ▼
Synchronize Tasks
      │
      ▼
SQL Database
      │
      ▼
Workload Dashboard
```

---

# ClickUp Synchronization

The synchronization service imports data from ClickUp into the local SQL database.

## Members

Synchronizes:

- ClickUp User ID
- Name
- Email (when available)
- Team
- Local Identity User

Members without email addresses are still synchronized using their ClickUp User ID.

---

## Tasks

Synchronizes:

- External Task ID
- Title
- Assigned Member
- Status
- Priority
- Start Date
- Due Date
- Time Estimate
- External Source

Previously synchronized tasks are updated rather than duplicated.

---

# Database

Primary synchronized entities:

- ClickUpConnections
- AspNetUsers
- Teams
- Tasks

Each synchronized task stores:

- ExternalSource = ClickUp
- ExternalId
- AssignedMemberId
- TeamId

---

# Workload Engine

The dashboard **never calls ClickUp directly.**

Instead, it reads synchronized SQL data through the workload services.

The workload engine uses:

- Estimated Effort Hours
- Task Priority
- Task Complexity
- Task Status
- Start Date
- Due Date

Calculations include:

- Total Team Members
- Total Tasks
- Total Effort Hours
- Total Workload Weight
- Capacity Percentage
- Overloaded Members

Date filters:

- This Week
- Next Week
- Custom Range

---

# OAuth Routes

### Start OAuth

```
GET /api/auth/external/{provider}/start
```

### Provider Callback

Google

```
GET /api/auth/external/google/callback
```

GitHub

```
GET /api/auth/external/github/callback
```

### Complete OAuth

```
GET /api/auth/external/{provider}/complete
```

### Exchange SPA Ticket

```
POST /api/auth/external/exchange
```

Frontend callback

```
/oauth/callback
```

---

# ClickUp API Endpoints

Typical integration endpoints:

```
GET    /api/integrations/clickup/connect
GET    /api/integrations/clickup/callback
POST   /api/integrations/clickup/sync
GET    /api/integrations/clickup/status
DELETE /api/integrations/clickup/disconnect
```

---

# Forgot Password Email

Supports two delivery modes.

## SMTP

Configure:

```bash
dotnet user-secrets set "Email:FromAddress" "<verified-sender@example.com>"
dotnet user-secrets set "Email:FromName" "IDS Project"

dotnet user-secrets set "Email:Smtp:Host" "<smtp-host>"
dotnet user-secrets set "Email:Smtp:Port" "587"
dotnet user-secrets set "Email:Smtp:EnableSsl" "true"
dotnet user-secrets set "Email:Smtp:UseDefaultCredentials" "false"
dotnet user-secrets set "Email:Smtp:Username" "<smtp-username>"
dotnet user-secrets set "Email:Smtp:Password" "<smtp-password>"
```

---

## Local Pickup

If SMTP is not configured, emails are written to:

```
src/Api/App_Data/Emails
```

---

# Local Development

## Backend

```bash
cd src/Api

dotnet restore

dotnet ef database update

dotnet run
```

---

## Frontend

```bash
cd frontend

npm install

npm run dev
```

---

# Security

- JWT authentication
- OAuth 2.0 authentication
- Encrypted ClickUp OAuth tokens
- ASP.NET Identity
- SQL Server
- User Secrets for local development
- Environment variables for deployment
- No secrets committed to Git

---

# Notes

- The backend targets **.NET 8**.
- The installed SDK may be **.NET 10**, but the project should target **.NET 8**.
- Store OAuth credentials, SMTP credentials, JWT keys, and ClickUp credentials using **User Secrets** or **environment variables**.
- The Workload Dashboard reads synchronized SQL data rather than calling ClickUp directly, ensuring consistent performance and supporting existing workload calculations.
