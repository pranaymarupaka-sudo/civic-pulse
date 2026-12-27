# CivicPulse — Smart City Issue Reporting & Resolution Platform

**CivicPulse** is a full-featured React.js capstone web application that connects **Citizens**, **Administrators**, and **Field Officers** to report, triage, track, and resolve urban infrastructure issues using a simulated REST API powered by **JSON Server**.

> **Academic / Educational Disclaimer:** Authentication is simulated client-side using JSON Server and browser storage (`localStorage` / `sessionStorage`). It is designed strictly to demonstrate React.js patterns and role-based access control, not for production security.

---

## Features by Role

### Citizen
- Personalized dashboard with live KPI cards, recent complaints, and activity feed.
- 4-step guided **Issue Reporting Form** (Category → Details & Image Upload → GPS Location → Review & Confirm) with automatic `localStorage` draft saving.
- **Complaint Explorer** with debounced search, category/priority/status filters, sorting, pagination, grid/list toggle, and URL search parameter synchronization.
- **Interactive City Map** (React Leaflet + OpenStreetMap) with priority/category color-coded pins, geolocation, nearby distance sorting, and offline fallback handling.
- **Complaint Detail Page** with upvoting (optimistic UI), bookmarking, link sharing, and recursive nested comment threads (reply, edit, delete).
- In-app **Notifications** with live polling, unread count badge, and mark-as-read actions.
- **Settings** with profile editing, light/dark mode toggle, notification preferences, and keyboard accessibility guide.

### Administrator
- City-wide **Admin Dashboard** with inline status, priority, and field officer assignment controls.
- **Drag-and-Drop Kanban Board** (Reported / In Progress / Resolved) backed by **Redux Toolkit normalized state** (`createEntityAdapter`), bulk updates, edit modal, and complaint history timeline.
- **Analytics & Reporting Dashboard** (Recharts, lazy-loaded via `React.lazy` + `Suspense`) featuring monthly trend line chart, status pie chart, category bar chart, officer performance chart, date-range filtering, and CSV export.

### Field Officer
- Dedicated **Field Officer Dashboard** showing **only** complaints assigned to that officer.
- Work progress updates, inspection/resolution notes, and one-click resolution marking.
- Filterable **My Assignments** view (Pending / Completed / All).

---

## Technology Stack

- **Frontend:** HTML5, CSS3, JavaScript (ES6+), React 18, Vite 6
- **Routing & State:** React Router DOM v6, Context API, Redux Toolkit (`createEntityAdapter`)
- **Networking:** Axios (centralized client in `src/services/api.js`)
- **Visualizations & Maps:** Recharts, React Leaflet + OpenStreetMap
- **Icons:** Lucide React
- **Simulated Backend:** JSON Server (`db.json` on port `3001`) + LocalStorage
- **Testing:** Vitest, React Testing Library, `@testing-library/jest-dom`

---

## Project Structure

```text
civic-pulse/
├── public/
├── src/
│   ├── components/
│   │   ├── common/          # Button, Card, Badge, StatCard, Modal (Portal), Pagination, ComplaintCard
│   │   └── layouts/         # AppLayout, Sidebar, Topbar
│   ├── features/
│   │   └── complaints/      # Recursive CommentItem component
│   ├── pages/
│   │   ├── auth/            # LoginPage, RegisterPage
│   │   ├── citizen/         # CitizenDashboard, ReportIssuePage, BookmarksPage
│   │   ├── admin/           # AdminDashboard, AdminKanbanPage, AnalyticsDashboard (lazy)
│   │   ├── officer/         # OfficerDashboard, OfficerAssignmentsPage
│   │   ├── LandingPage.jsx
│   │   ├── ComplaintExplorerPage.jsx
│   │   ├── ComplaintDetailPage.jsx
│   │   ├── CityMapPage.jsx
│   │   ├── NotificationsPage.jsx
│   │   ├── SettingsPage.jsx
│   │   └── NotFoundPage.jsx
│   ├── hooks/               # 10 custom hooks (useFetch, useDebounce, useLocalStorage, etc.)
│   ├── context/             # AuthContext, ThemeContext, NotificationContext, ToastContext
│   ├── store/               # Redux Toolkit store + normalized complaintsSlice
│   ├── services/            # Centralized Axios config + REST API service modules
│   ├── routes/              # ProtectedRoute (RBAC)
│   ├── styles/              # variables.css (light/dark tokens) & global.css
│   ├── utils/               # formatters.js & validators.js
│   ├── constants/           # Shared roles, categories, statuses, priorities
│   ├── tests/               # Vitest + React Testing Library test suites
│   ├── App.jsx
│   └── main.jsx
├── db.json
├── .env.example
├── package.json
└── README.md
```

---

## Installation & Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (optional)
Copy `.env.example` to `.env` if you want to customize the API URL:
```bash
VITE_API_BASE_URL=http://localhost:3001
```

### 3. Start JSON Server (Terminal 1)
```bash
npm run server
```
Runs at `http://localhost:3001`.

### 4. Start React Dev Server (Terminal 2)
```bash
npm run dev
```
Runs at `http://localhost:5173`.

> **Convenience command:** Run both servers together with:
> ```bash
> npm run dev:all
> ```

---

## Demo Login Credentials

| Role | Email | Password |
|---|---|---|
| **Citizen** | `citizen@civicpulse.gov` | `citizen123` |
| **Administrator** | `admin@civicpulse.gov` | `admin123` |
| **Field Officer** | `officer@civicpulse.gov` | `officer123` |

*(Additional demo users exist in `db.json` for realistic multi-user data.)*

---

## Simulated REST API Endpoints (`http://localhost:3001`)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET / POST` | `/users` | Lookup & register simulated user accounts |
| `PATCH` | `/users/:id` | Update user profile |
| `GET / POST` | `/complaints` | List & create infrastructure complaints |
| `GET / PATCH / DELETE` | `/complaints/:id` | Read, update status/priority/notes/upvotes, or delete |
| `GET / POST` | `/comments` | Fetch & add threaded complaint comments |
| `PATCH / DELETE` | `/comments/:id` | Edit or delete comments |
| `GET / POST` | `/officers` | Fetch field officers |
| `GET / POST / DELETE` | `/bookmarks` | Manage saved complaint bookmarks |
| `GET / POST` | `/notifications` | Fetch & generate notifications |
| `PATCH / DELETE` | `/notifications/:id` | Mark notifications read or delete |
| `GET / POST` | `/activityLogs` | Track recent activity feed |

---

## Testing

Run the automated Vitest + React Testing Library suite:
```bash
npm test
```

Run in watch mode:
```bash
npm run test:watch
```

Test coverage includes:
- Login & registration validation and redirects
- Protected route authentication & role-based access control
- Multi-step complaint submission workflow
- Complaint explorer listing, category filtering, and search
- Redux Toolkit normalized complaint status update reducer
- Notifications listing, unread filtering, and mark-as-read flow

---

## Build for Production

```bash
npm run build
npm run preview
```

---

## Screenshots

*Add screenshots of the Landing Page, Citizen Dashboard, Multi-Step Report Form, Complaint Explorer, Interactive Map, Admin Kanban Board, Analytics Charts, and Dark Mode here.*
