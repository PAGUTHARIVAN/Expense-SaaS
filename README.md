<div align="center">
  <img src="client/public/saas.svg" alt="Expense SaaS Logo" width="64" height="64" />
  <h1>Expense SaaS</h1>
  <p>
    A full-stack, multi-tenant expense tracking and monthly budget management platform with Role-Based Access Control (RBAC), interactive Recharts analytics, and flicker-free dark mode.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/Redux_Toolkit-State-764ABC?style=flat-square&logo=redux&logoColor=white" alt="Redux Toolkit" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Recharts-Analytics-2563EB?style=flat-square" alt="Recharts" />
    <img src="https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js & Express" />
    <img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/License-MIT-slate?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <a href="#features">Features</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#api-overview">API Overview</a> •
    <a href="#architecture-highlights">Architecture</a>
  </p>
</div>

---

## Overview

**Expense SaaS** enables teams and individuals to manage multiple isolated workspaces, log categorized expenses, enforce monthly category budgets, and monitor spending health in real time through a responsive analytics dashboard.

## Screenshots

|                  Dashboard (Light Mode)                  |                 Dashboard (Dark Mode)                  |
| :------------------------------------------------------: | :----------------------------------------------------: |
| ![Dashboard Light](docs/screenshots/dashboard-light.png) | ![Dashboard Dark](docs/screenshots/dashboard-dark.png) |

|              Expense Tracking              |             Monthly Budgets              |
| :----------------------------------------: | :--------------------------------------: |
| ![Expenses](docs/screenshots/expenses.png) | ![Budgets](docs/screenshots/budgets.png) |

---

## Live Demo

- **Frontend (Vercel):** https://expense-saas-kappa.vercel.app
- **Backend Health Check (Render):** https://expense-saas-wrau.onrender.com/api/health

### Demo Account

you can click **Fill Demo Credentials** directly on the Sign In page, or use:

- **Email:** `demo@expensesaas.com`
- **Password:** `demo@1234`

> **Note:** The backend runs on Render's free tier, which spins down after inactivity. The first request or sing-in typically takes 30-60 seconds to wake the server.

## Features

- **Multi-Tenant Workspaces & RBAC:** Create and switch between isolated workspaces with strict **Admin** and **Member** permissions enforced on both the API and UI.
  - **Admins** can rename workspaces, add/remove members by email, configure monthly budgets, and modify any workspace expense.
  - **Members** can view analytics and budgets, log expenses, and edit/delete only their own entries.
- **Expense Tracking:** Full CRUD workflow across five categories (`food`, `travel`, `software`, `utilities`, `other`) with category, month, and year filtering plus live filtered totals.
- **Monthly Budget Planning:** Configure per-category monthly spending limits with duplicate-period protection and inline limit updates.
- **Interactive Analytics Dashboard:**
  - Four real-time KPI cards (**Total Spent**, **Total Budget**, **Remaining**, and **Budget Utilization %**).
  - Grouped **Spent vs. Budget** bar chart powered by Recharts with currency-formatted tooltips and dynamic light/dark SVG theming.
  - Per-category progress bars with automatic **80% warning** and **Over Budget** alert banners.
- **Flicker-Free Dark Mode:** Global Light/Dark toggle synchronized with Redux Toolkit, `localStorage`, OS color-scheme detection, and a pre-paint `<head>` script to eliminate white flash on reload.

---

## Tech Stack

| Layer               | Technologies                                                                                     |
| :------------------ | :----------------------------------------------------------------------------------------------- |
| **Frontend**        | React, Vite, Redux Toolkit, React Router, Tailwind CSS v4 (`@tailwindcss/vite`), Recharts, Axios |
| **Backend**         | Node.js, Express.js, MongoDB, Mongoose                                                           |
| **Auth & Security** | JSON Web Tokens (JWT), bcrypt password hashing, workspace-scoped RBAC middleware, CORS           |

---

## Project Structure

```text
Expense-SaaS/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── app/
│   │   │   └── store.js
│   │   ├── components/
│   │   │   ├── AppLayout.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── features/
│   │   │   ├── analytics/     # DashboardPage & analyticsSlice
│   │   │   ├── auth/          # LoginPage, RegisterPage & authSlice
│   │   │   ├── budgets/       # BudgetsPage & budgetSlice
│   │   │   ├── expenses/      # ExpensesPage & expenseSlice
│   │   │   ├── theme/         # themeSlice (light/dark state)
│   │   │   └── workspaces/    # MembersPage & workspaceSlice
│   │   ├── services/          # Axios instance & interceptors
│   │   ├── App.jsx
│   │   └── index.css
│   └── index.html
├── server/
│   ├── src/
│   │   ├── config/            # MongoDB connection
│   │   ├── controllers/       # Route handlers & aggregation logic
│   │   ├── middleware/        # Auth, RBAC, and error handling
│   │   ├── models/            # User, Workspace, Expense, Budget schemas
│   │   └── routes/            # Express REST routers
│   └── package.json
├── LICENSE
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** (v20+ recommended)
- **MongoDB** (MongoDB Atlas connection string or local MongoDB instance)

### 1. Clone the repository

```bash
git clone [https://github.com/PAGUTHARIVAN/Expense-SaaS.git](https://github.com/PAGUTHARIVAN/Expense-SaaS.git)
cd Expense-SaaS
```

### 2. Configure & run the backend

```bash
cd server
npm install
```

Create a `server/.env` file:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_super_secret_jwt_key
CLIENT_URL=http://localhost:5173
```

Start the API server:

```bash
npm run dev
```

### 3. Configure & run the frontend

Open a second terminal from the project root:

```bash
cd client
npm install
```

_(Optional)_ Create `client/.env` if your backend runs on a non-default URL:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the Vite dev server:

```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## API Overview

| Method   | Endpoint                                       | Description                                         | Access          |
| :------- | :--------------------------------------------- | :-------------------------------------------------- | :-------------- |
| `POST`   | `/auth/register`                               | Register a new user account                         | Public          |
| `POST`   | `/auth/login`                                  | Authenticate user and receive JWT                   | Public          |
| `GET`    | `/auth/me`                                     | Fetch current authenticated user                    | Authenticated   |
| `GET`    | `/workspaces`                                  | List workspaces the user belongs to                 | Authenticated   |
| `POST`   | `/workspaces`                                  | Create a new workspace                              | Authenticated   |
| `PATCH`  | `/workspaces/:workspaceId`                     | Rename a workspace                                  | Admin           |
| `POST`   | `/workspaces/:workspaceId/members`             | Add a member by email                               | Admin           |
| `DELETE` | `/workspaces/:workspaceId/members/:userId`     | Remove a workspace member                           | Admin           |
| `GET`    | `/workspaces/:workspaceId/expenses`            | List expenses (`category`, `month`, `year`)         | Member          |
| `POST`   | `/workspaces/:workspaceId/expenses`            | Create an expense                                   | Member          |
| `PATCH`  | `/workspaces/:workspaceId/expenses/:expenseId` | Update an expense                                   | Creator / Admin |
| `DELETE` | `/workspaces/:workspaceId/expenses/:expenseId` | Delete an expense                                   | Creator / Admin |
| `GET`    | `/workspaces/:workspaceId/budgets`             | List monthly budgets (`month`, `year`)              | Member          |
| `POST`   | `/workspaces/:workspaceId/budgets`             | Create a monthly category budget                    | Admin           |
| `PATCH`  | `/workspaces/:workspaceId/budgets/:budgetId`   | Update a budget limit                               | Admin           |
| `DELETE` | `/workspaces/:workspaceId/budgets/:budgetId`   | Delete a budget                                     | Admin           |
| `GET`    | `/workspaces/:workspaceId/analytics`           | Monthly KPIs & category breakdown (`month`, `year`) | Member          |

---

## Architecture Highlights

- **Workspace Isolation via `key={activeId}`:** Workspace-scoped views (`Dashboard`, `Expenses`, `Budgets`, `Members`) reset local filters, form inputs, and stale state cleanly whenever the active workspace changes without convoluted `useEffect` reset chains.
- **UTC Period Alignment:** Monthly date windows and default dashboard period selectors align on UTC boundaries to avoid month-boundary drift across client and server timezones.
- **Pure Redux Theme State:** `themeSlice` holds pure state transitions (`toggleTheme`, `setTheme`), while DOM class toggling (`document.documentElement.classList`) and `localStorage` persistence stay isolated inside a single `useEffect` in `App.jsx`.

---

## Deployment Notes

- **Backend (Render):** Deployed as a Node Web Service with Root Directory set to `server`, Build Command `npm install`, Start Command `npm start`, and `CLIENT_URL` configured to match the exact Vercel origin for CORS.

- **Frontend (Vercel):** Deployed with Root Directory set to `client`, Vite preset, `VITE_API_URL` pointing to `https://<render-url>/api`, and `client/vercel.json` handling SPA client-side routing.

## License

This project is licensed under the [MIT License](LICENSE).
