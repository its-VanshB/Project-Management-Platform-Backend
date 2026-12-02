# ProjectFlow — Project Management Platform

A complete, full-stack project management platform built with **Node.js, Express 5, MongoDB (Mongoose 9)** on the backend and **React 19 + Vite** on the frontend. Manage projects, collaborate with teams using role-based access control, track work on a drag-and-drop Kanban board, organize subtasks and file attachments, and share project notes.

---

## Features

- **Authentication & Account Management**
  - Register & login with **email or username**
  - Secure JWT **Access & Refresh Tokens** via `HttpOnly` cookies and `Authorization: Bearer` headers, with automatic token refresh in the frontend
  - Email verification & resend verification links (with Mailgen + Nodemailer, plus automatic dev console fallback)
  - Forgot password & token-based password reset flow
  - Profile editing, avatar image upload, and change password
- **Projects & Role-Based Access Control (RBAC)**
  - Create, search, filter, edit, and delete projects (with full cascade cleanup of tasks, subtasks, notes, and memberships)
  - Invite users by email and manage roles (`admin`, `project_admin`, `member`)
  - Built-in safeguards preventing removal or demotion of a project's last admin
- **Tasks, Kanban Board & Attachments**
  - Interactive **Drag-and-Drop Kanban Board** (`To Do`, `In Progress`, `Done`) and **List View** toggle
  - Task priorities (`low`, `medium`, `high`, `urgent`), due dates, assignees, search, and filters
  - Multi-file attachment uploads (up to 5 files per request, 5MB each) with preview/download and deletion
- **Subtasks**
  - Add, check/uncheck, and delete subtasks inside any task with live completion progress tracking
- **Project Notes**
  - Collaborative notes board per project with create, edit, and delete controls
- **Dashboard Analytics**
  - Real-time KPI summary (total projects, total tasks, in-progress count, completion rate), tasks assigned to you, active project progress bars, and recent activity feeds

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js (ESM), Express 5, MongoDB, Mongoose 9, JWT, Bcrypt, Multer, Express Validator, Nodemailer, Mailgen |
| **Frontend** | React 19, Vite 6, React Router 7, Lucide React, Custom CSS Design System |

---

## Project Structure

```text
project_Management_Platform/
├── src/
│   ├── app.js                         # Express app, CORS, routes, static frontend serving, error handler
│   ├── index.js                       # Entry point & MongoDB bootstrap
│   ├── db/
│   │   └── data_base_connection.js    # Mongoose connection helper
│   ├── models/
│   │   ├── user.models.js             # User schema, password hashing, JWT & temp token helpers
│   │   ├── project.models.js          # Project schema
│   │   ├── projectmember.models.js    # Project membership & RBAC roles
│   │   ├── task.models.js             # Task schema (status, priority, dueDate, attachments)
│   │   ├── subtask.models.js          # Subtask schema
│   │   └── note.models.js             # ProjectNote schema
│   ├── controllers/
│   │   ├── auth.controllers.js        # Registration, login, tokens, email verify, password & profile
│   │   ├── project.controllers.js     # Projects CRUD, dashboard stats, members & roles
│   │   ├── task.controller.js         # Tasks, attachments, and subtasks CRUD
│   │   ├── note.controllers.js        # Project notes CRUD
│   │   └── healthcheck.controllers.js # Health check endpoint
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── project.routes.js
│   │   ├── task.routes.js
│   │   ├── note.routes.js
│   │   └── healthcheck.routes.js
│   ├── middlewares/
│   │   ├── auth.middleware.js         # verifyJWT & validateProjectPermission
│   │   ├── multer.middleware.js       # Local disk storage upload handler
│   │   ├── validator.middleware.js    # express-validator error formatter
│   │   └── error.middleware.js        # Global JSON error handler
│   ├── validators/
│   │   └── index.js                   # Request validation rules
│   └── utils/
│       ├── api_error.js               # Standardized ApiError class
│       ├── api_response.js            # Standardized ApiResponse class
│       ├── async_handler.js           # Async route error wrapper
│       ├── constants.js               # Roles, task statuses, and priorities
│       └── mail.js                    # Mailgen + Nodemailer email sender
├── frontend/
│   ├── index.html
│   ├── vite.config.js                 # Vite config with /api & /images proxy to backend
│   └── src/
│       ├── api/client.js              # Fetch client with automatic 401 refresh-token retry
│       ├── context/                   # AuthContext & ToastContext
│       ├── components/                # Layout, Modal, Avatar, ProjectModal, TaskModal, TaskDetailModal
│       └── pages/                     # Auth pages, Dashboard, Projects, ProjectDetail, Settings
├── public/images/                     # Uploaded avatars and task attachments
├── .env.example                       # Environment variable template
└── package.json
```

---

## Role-Based Access Control (RBAC)

| Action | `admin` | `project_admin` | `member` |
| --- | :---: | :---: | :---: |
| View project, tasks, subtasks, notes, & members | Yes | Yes | Yes |
| Edit or delete project | Yes | No | No |
| Add/remove members & change member roles | Yes | No | No |
| Create, edit, or delete tasks & attachments | Yes | Yes | No |
| Move task status (Kanban drag-and-drop) | Yes | Yes | Yes |
| Create or delete subtasks | Yes | Yes | No |
| Toggle subtask completion | Yes | Yes | Yes |
| Create project notes | Yes | Yes | Yes |
| Edit or delete project notes | Yes | Yes | Own notes |

---

## Getting Started

### Prerequisites

- **Node.js** `v18+` (tested on `v22`)
- **MongoDB** (MongoDB Atlas or local MongoDB instance)

### 1. Clone & Install Dependencies

```bash
git clone <your-repo-url>
cd project_Management_Platform

# Install backend dependencies
npm install

# Install frontend dependencies
npm --prefix frontend install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

| Variable | Description | Example |
| --- | --- | --- |
| `MONGO_URI` | MongoDB connection string | `mongodb+srv://user:pass@cluster.mongodb.net/project_management` |
| `PORT` | Backend server port | `8000` |
| `CORS_ORIGIN` | Allowed frontend origins (comma-separated) | `http://localhost:5173` |
| `ACCESS_TOKEN_SECRET` | Secret key for signing JWT access tokens | `your_strong_access_secret` |
| `ACCESS_TOKEN_EXPIRY` | Access token lifetime | `1d` |
| `REFRESH_TOKEN_SECRET` | Secret key for signing JWT refresh tokens | `your_strong_refresh_secret` |
| `REFRESH_TOKEN_EXPIRY` | Refresh token lifetime | `10d` |
| `MAILTRAP_SMTP_HOST` | SMTP host for emails (optional in dev) | `sandbox.smtp.mailtrap.io` |
| `MAILTRAP_SMTP_PORT` | SMTP port | `2525` |
| `MAILTRAP_SMTP_USER` | SMTP username | `your_mailtrap_user` |
| `MAILTRAP_SMTP_PASS` | SMTP password | `your_mailtrap_pass` |
| `SERVER_URL` | Public backend base URL for uploaded files | `http://localhost:8000` |
| `FORGOT_PASSWORD_REDIRECT_URL` | Frontend reset-password URL base | `http://localhost:5173/reset-password` |
| `EMAIL_VERIFICATION_REDIRECT_URL` | Frontend verify-email URL base | `http://localhost:5173/verify-email` |

> **Note:** If SMTP credentials are omitted or left as placeholders during local development, verification and password-reset links are logged directly to the backend console.

### 3. Run in Development

Run backend and frontend in two terminals:

```bash
# Terminal 1 — Backend API (http://localhost:8000)
npm run dev

# Terminal 2 — React Frontend (http://localhost:5173)
npm run frontend:dev
```

Vite proxies `/api` and `/images` requests to `http://localhost:8000` automatically.

### 4. Production Build

Build the frontend and start the single Express server (which automatically serves `frontend/dist` alongside the API on `http://localhost:8000`):

```bash
npm run frontend:build
npm start
```

---

## API Reference

Base URL: `/api/v1`

### Healthcheck
- `GET /healthcheck` — Verify server status

### Authentication (`/api/v1/auth`)
- `POST /register` — Register a new user
- `POST /login` — Login with email or username & password
- `POST /logout` — Logout and clear cookies *(protected)*
- `GET /current-user` — Fetch authenticated user *(protected)*
- `PATCH /profile` — Update full name and/or upload avatar *(protected, multipart/form-data)*
- `POST /refresh-token` — Issue new access & refresh tokens
- `GET /verify-email/:verificationToken` — Verify email address
- `POST /resend-email-verification` — Resend verification email *(protected)*
- `POST /forgot-password` — Request a password reset link
- `POST /reset-password/:resetToken` — Reset password using token
- `POST /change-password` — Change current password *(protected)*

### Projects & Members (`/api/v1/projects`) *(all protected)*
- `GET /stats/dashboard` — Dashboard overview & assigned tasks
- `GET /` — List projects for current user (with member & task counts)
- `POST /` — Create a new project (creator becomes `admin`)
- `GET /:projectId` — Get project details
- `PUT /:projectId` — Update project *(admin)*
- `DELETE /:projectId` — Delete project & cascade clean up *(admin)*
- `GET /:projectId/members` — List project members
- `POST /:projectId/members` — Add member by email & role *(admin)*
- `PUT /:projectId/members/:userId` — Update member role *(admin)*
- `DELETE /:projectId/members/:userId` — Remove member *(admin)*

### Tasks & Subtasks (`/api/v1/tasks`) *(all protected)*
- `GET /:projectId` — List tasks (supports `?status=`, `?priority=`, `?assignedTo=`, `?search=`)
- `POST /:projectId` — Create task with optional file attachments *(admin / project_admin)*
- `GET /:projectId/t/:taskId` — Get task details including subtasks & attachments
- `PUT /:projectId/t/:taskId` — Update task & upload additional attachments *(admin / project_admin)*
- `PATCH /:projectId/t/:taskId/status` — Update task status *(any project member)*
- `DELETE /:projectId/t/:taskId` — Delete task & subtasks *(admin / project_admin)*
- `DELETE /:projectId/t/:taskId/attachments/:attachmentId` — Delete attachment *(admin / project_admin)*
- `POST /:projectId/t/:taskId/subtasks` — Create subtask *(admin / project_admin)*
- `PUT /:projectId/st/:subTaskId` — Toggle completion *(any member)* or rename *(admin / project_admin)*
- `DELETE /:projectId/st/:subTaskId` — Delete subtask *(admin / project_admin)*

### Project Notes (`/api/v1/notes`) *(all protected)*
- `GET /:projectId` — List project notes
- `POST /:projectId` — Create a note
- `GET /:projectId/n/:noteId` — Get a single note
- `PUT /:projectId/n/:noteId` — Update a note *(author / admin / project_admin)*
- `DELETE /:projectId/n/:noteId` — Delete a note *(author / admin / project_admin)*

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start backend with `nodemon` hot reload |
| `npm start` | Start backend in production mode |
| `npm run seed` | Seed MongoDB with realistic demo users, projects, tasks, subtasks, and notes |
| `npm run frontend:dev` | Start Vite frontend dev server |
| `npm run frontend:build` | Build frontend production bundle |

---

## Demo Account (Interview / Preview)

Run `npm run seed` (already seeded in MongoDB Atlas) and sign in using the **Sign in with Demo Account** button on `/login`, or use:

- **Primary Admin Demo:** `demo@projectflow.dev` / `Demo@123` (Alex Rivera)
- **Teammate Accounts:** `priya@projectflow.dev`, `marcus@projectflow.dev`, `sara@projectflow.dev` (password: `Demo@123`)

---

## Author & License

- **Author:** Vansh Bhardwaj
- **License:** ISC
