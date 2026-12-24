## Overview

Expense SaaS is a full stack MERN application built around strict multi-tenant workspace isolation. Teams can create separate workspaces, manage member roles, log expenses, enforce monthly category budgets, and monitor spending health through an interactive analytics dashboard with persistent dark mode.

## Features

• Multi-Tenant Workspaces:-
Create and switch between isolated workspaces; all expenses, budgets, and analytics are scoped to the active workspace.

• Role-Based Access Control `(RBAC)`:-

    • Admin/Owner:-
        Rename workspaces, invite/remove members, configure monthly budgets, and manage all workspace expenses.

    • Member:-
        Log expenses, edit or delete their own entries, and view workspace budgets and analytics.

• Expense Tracking:-

Full CRUD with category tagging `(food, travel, software, utilities, other)`, UTC aligned dates, notes and category/period filtering with live totals.

• Monthly Budget Planning:-

Admin managed category limits per month/year with duplicate-period protection and inline limit updates.

• Analytics Dashboard:-

Monthly KPI cards `(Total Spent, Total Budget, Remaining, Utilization %)`, an interactive `Recharts` grouped bar chart (Spent vs Budget), and color-coded category progress bars with over budget alerts.

• Persistent Dark Mode:-

Class-based dark theme using Tailwind CSS v4 `(@custom-variant dark)`, synced with `localStorage`, native form controls `(color-scheme: dark)`, Recharts SVG styling, and an inline pre-paint script to prevent white flash on reload.

### Tech Stack

Layer: `Stack`

Frontend: `React, vite, Redux Toolkit, React Router, Tailwind CSS v4 (@tailwindcss/vite), Recharts v3, Axios`

Backend: `Node.js, Express, MongoDB, Mongoose`

Auth & Security: `JWT authentication, bcrypt password hashing, workspace membership & RBAC middleware`

### Project Structure

expense-saas/
|--- client/
| |--- public/
| | |-- saas.svg
| |--- src/
| |--- api/ # Axios instance & auth interceptors
| |--- app/ # Redux store configuration
| |--- components/ # AppLayout, ProtectedRoute
| |--- features/
| |-- analytics/ # analyticsSlice, DashboardPage
| |-- auth/ # authSlice, LoginPage, RegisterPage
| |-- budgets/ # budgetSlice, BudgetsPage
| |-- expenses/ # expenseSlice, ExpensesPage
| |-- theme/ # themeSlice, (light/dark state)
| |-- workspaces/ # workspaceSlice, MembersPage
|--- server/
|--- controllers/ # Auth, Workspace, Expense, Budget, Analytics
|--- middleware/ # JWT protect, workspace membership & admin
|--- models/ # User, Workspace, Expense, Budget schemas
|--- routes/ # Modular Express routers
|--- utils/ # AppError & helpers

### Getting Started

## Prerequisites

> Node.js >= 18
> MongoDB (local instance or MongoDB Atlas)

# 1. Clone the repository

     `git clone https://github.com/PAGUTHARIVAN/expense-saas.git`
     `cd expense-saas`

# 2. Configure & run the backend

     `cd server`
     `npm install`

## Create `server/.env`:

    `PORT=5000`
    `MONGO_URI=your_mongodb_connection_string`
    `JWT_SECRET=your_jwt_secret_key`
    `CLIENT_URL=http://localhost:5173`

## Start the API server:

    `npm run dev`

## Configure & run the frontend

In a separate terminal:

    `cd client`
    `npm install`

(optional) If your Axios client reads an environment variable, create `client/.env`:

     `VITE_API_URL=http://localhost:5000/api`

## Start the Vite dev server:

     `npm run dev`

Open `http://localhost:5173` in your browser.

### API Reference

# POST /auth/register `Register a new user` - Public

# POST /auth/login `Authenticate and receive JWT` - Public

# GET /auth/me `Fetch current authenticated user` - Authenticated

# GET /workspaces `List user's workspaces` - Authenticated

# POST /workspaces `Create a new workspace` - Authenticated

# PATCH /workspaces/:workspaceId `Rename workspace` - Admin

# POST /workspaces/:workspaceId/members `Add member by email` - Admin

# DELETE /workspaces/:workspaceId/members/:userId `Remove member` - Admin

# GET /workspaces/:workspaceId/expenses `List expenses (supports category, month, year)` - Member

# POST /workspaces/:workspaceId/expenses `Create an Expense` - Member

# PATCH /workspaces/:workspaceId/expenses/:expenseId `Update an expense` - Creator/Admin

# DELETE /workspaces/:workspaceId/expenses/:expenseId `Delete an expense` - Creator/Admin

# GET /workspaces/:workspaceId/budgets `List budgets (supports, month, year)` - Member

# POST /workspaces/:workspaceId/budgets `Create a monthly category budget` - Admin

# PATCH /workspaces/:workspaceId/budgets/:budgetId `Update budget limit` - Admin

# DELETE /workspaces/:workspaceId/budgets/:budgetId `Delete a budget` - Admin

# GET /workspaces/:workspaceId/analytics `Monthly summary & category breakdown (month, year)` - Member

### Architecture

• Parallel Aggregation:-

The analytics controller executes `MongoDB $match / $group` expense aggregation and budget queries concurrently with `Promise.all`, then merges all 5 categories via constant-time lookup maps.

• Pure Redux Theme State:-

`themeSlice` keeps reducers strictly pure; DOM class toggling `(document.documentElement.classList)` and `localstorage` persistence run inside a single `useEffect` in `App.jsx`.

• Clean Workspace Isolation:-

Switching workspaces clears workspace-scoped Redux slices `( expenses, budgets, analytics )` via `extraReducers` and remounts inner views with `key={activeId}` so stale form state never leaks across tenants.
