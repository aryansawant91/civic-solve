# 🏙️ CivicSolve — Civic Problem Escalation Platform

> AI-powered civic issue management platform built with React + Django + PostgreSQL

---

## 📋 Table of Contents

- [Project Overview](#project-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Running the Project](#running-the-project)
- [API Reference](#api-reference)
- [User Roles](#user-roles)
- [Demo Credentials](#demo-credentials)
- [Features](#features)
- [Troubleshooting](#troubleshooting)

---

## 📌 Project Overview

CivicSolve is a full-stack civic issue management platform where:

- **Citizens** report civic problems (potholes, water leaks, broken streetlights, etc.)
- **AI pipeline** auto-classifies issues, assigns priority, detects duplicates, and routes to the correct department
- **Authorities** manage their department's complaint queue and update resolution status
- **Admins** get full system analytics, charts, and oversight

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Redux Toolkit |
| Backend | Django 4.2 + Django REST Framework |
| AI Service | FastAPI (separate microservice) |
| Database | PostgreSQL via Neon (cloud) |
| Auth | JWT (djangorestframework-simplejwt) |
| Task Queue | Celery + Redis |
| Styling | Custom CSS (no UI library) |
| Maps | Leaflet.js |
| Charts | Recharts |

---

## 📁 Project Structure

```
civic-escalation-platform/
├── backend/                    # Django backend
│   ├── app/
│   │   ├── settings.py         # Django config
│   │   ├── urls.py             # Root URL dispatcher
│   │   ├── wsgi.py
│   │   ├── celery.py           # Celery config
│   │   └── middleware.py       # Custom CORS middleware
│   ├── core/                   # Main Django app (models)
│   │   ├── models.py           # Imports all models
│   │   ├── apps.py
│   │   ├── admin.py
│   │   ├── user_model.py
│   │   ├── complaint_model.py
│   │   ├── department_model.py
│   │   ├── escalation_model.py
│   │   ├── feedback_model.py
│   │   └── ai_analysis_model.py
│   ├── routes/                 # API route handlers
│   │   ├── auth_routes.py      # Register, Login, Me, Logout
│   │   ├── complaint_routes.py # CRUD for complaints
│   │   ├── department_routes.py
│   │   ├── escalation_routes.py
│   │   ├── analytics_routes.py
│   │   └── feedback_routes.py
│   ├── serializers/            # DRF serializers
│   │   ├── user_serializer.py
│   │   ├── complaint_serializer.py
│   │   └── department_serializer.py
│   ├── services/               # Business logic
│   ├── tasks/                  # Celery tasks
│   ├── utils/
│   │   └── auth_utils.py       # Permission classes
│   ├── manage.py
│   ├── requirements.txt
│   └── .env                    # Environment variables
│
└── frontend/                   # React frontend
    ├── src/
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── CitizenDashboard.jsx
    │   │   ├── SubmitComplaint.jsx
    │   │   ├── ComplaintDetail.jsx
    │   │   ├── AuthorityDashboard.jsx
    │   │   └── AdminDashboard.jsx
    │   ├── components/
    │   │   ├── layout/
    │   │   │   └── Navbar.jsx
    │   │   └── ui/
    │   │       └── Toast.jsx
    │   ├── store/
    │   │   ├── store.js
    │   │   ├── authSlice.js
    │   │   └── complaintSlice.js
    │   ├── services/
    │   │   ├── api.js           # Axios instance + interceptors
    │   │   ├── authService.js
    │   │   └── complaintService.js
    │   ├── App.jsx              # Routes + ProtectedRoute
    │   ├── main.jsx
    │   └── index.css
    ├── package.json
    └── vite.config.js
```

---

## ✅ Prerequisites

Make sure you have these installed:

```
Python 3.10+      (via Anaconda recommended)
Node.js 18+
npm 9+
Git
```

Check versions:
```bash
python --version
node --version
npm --version
```

---

## 🔧 Backend Setup

### Step 1 — Navigate to backend

```bash
cd civic-escalation-platform/backend
```

### Step 2 — Install Python dependencies

If using Anaconda (recommended on Windows):
```bash
pip install django==4.2.7 djangorestframework==3.14.0 djangorestframework-simplejwt==5.3.0 django-cors-headers==4.3.0 django-extensions==3.2.3 python-dotenv==1.0.0 cloudinary==1.36.0 celery==5.3.4 redis==5.0.1 django-celery-beat==2.5.0 requests==2.31.0 python-decouple==3.8
conda install psycopg2 -y
conda install Pillow -y
```

If using standard Python venv:
```bash
python -m venv venv
source venv/bin/activate        # Linux/Mac
venv\Scripts\activate           # Windows
pip install -r requirements.txt
```

### Step 3 — Configure environment variables

Copy `.env.example` to `.env` and fill in your values (see [Environment Variables](#environment-variables) section).

### Step 4 — Run migrations

```bash
python manage.py makemigrations core
python manage.py migrate
```

### Step 5 — Create initial data

Create departments:
```bash
python create_departments.py
```

Create test users:
```bash
python fix_users.py
```

Create superuser (for Django admin):
```bash
python create_admin.py
```

### Step 6 — Start the server

```bash
python manage.py runserver
```

Backend runs at: `http://127.0.0.1:8000`
Django Admin: `http://127.0.0.1:8000/admin/`

---

## ⚛️ Frontend Setup

### Step 1 — Navigate to frontend

```bash
cd civic-escalation-platform/frontend
```

### Step 2 — Install dependencies

```bash
npm install
```

### Step 3 — Start development server

```bash
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## 🔐 Environment Variables

Create `backend/.env` with these values:

```env
# Django
SECRET_KEY=django-insecure-your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database (Neon PostgreSQL)
DB_NAME=neondb
DB_USER=neondb_owner
DB_PASSWORD=your_neon_password
DB_HOST=ep-your-neon-host.neon.tech
DB_PORT=5432

# JWT
JWT_ACCESS_TOKEN_LIFETIME=60
JWT_REFRESH_TOKEN_LIFETIME=7

# Redis + Celery
REDIS_URL=redis://localhost:6379/0

# Cloudinary (for image uploads)
CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173
```

### Getting Neon DB credentials

1. Go to [neon.tech](https://neon.tech) and create a free account
2. Create a new project
3. Go to your project dashboard
4. Click **Connection string** → select **psycopg2**
5. Copy the connection string — it looks like:
   ```
   postgresql://neondb_owner:password@ep-xxxx.neon.tech/neondb?sslmode=require
   ```
6. Extract the values into your `.env` file

---

## 🗄️ Database Setup

The project uses **PostgreSQL** hosted on **Neon** (free tier).

### Tables created by migrations

| Table | Description |
|---|---|
| `core_user` | Citizens, authorities, admins |
| `core_department` | PWD, Water, Electricity, etc. |
| `core_complaint` | All civic complaints |
| `core_escalationlog` | Escalation history |
| `core_feedback` | Citizen ratings |
| `core_aianalysis` | AI processing results |

### Run migrations

```bash
python manage.py makemigrations core
python manage.py migrate
```

### Seed departments

Run `backend/create_departments.py` to create 6 departments:

```
Public Works Department    → potholes, road damage
Water Supply Department    → water leaks
Electricity Board          → streetlights, power issues
Sanitation Department      → garbage, sewage
Traffic Department         → traffic issues
General Department         → other issues
```

---

## 🚀 Running the Project

You need **2 terminal windows** running simultaneously:

### Terminal 1 — Django Backend

```bash
cd civic-escalation-platform/backend
python manage.py runserver
```

### Terminal 2 — React Frontend

```bash
cd civic-escalation-platform/frontend
npm run dev
```

Then open: `http://localhost:5173`

### Windows Note

If `python` doesn't work, use the full Anaconda path:
```bash
C:\Users\YourName\anaconda3\python.exe manage.py runserver
```

Add to PATH for current session:
```powershell
$env:PATH = "C:\Users\YourName\anaconda3;" + $env:PATH
```

---

## 📡 API Reference

### Auth Endpoints

| Method | URL | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register/` | Register new citizen | None |
| POST | `/api/auth/login/` | Login + get JWT tokens | None |
| GET | `/api/auth/me/` | Get current user | Bearer |
| POST | `/api/auth/logout/` | Logout + blacklist token | Bearer |
| POST | `/api/auth/refresh/` | Refresh access token | None |

### Complaint Endpoints

| Method | URL | Description | Auth |
|---|---|---|---|
| POST | `/api/complaints/` | Submit new complaint | Citizen |
| GET | `/api/complaints/mine/` | Get my complaints | Citizen |
| GET | `/api/complaints/all/` | Get all complaints | Authority/Admin |
| GET | `/api/complaints/{id}/` | Get complaint detail | All roles |
| POST | `/api/complaints/{id}/status/` | Update status | Authority/Admin |
| DELETE | `/api/complaints/{id}/delete/` | Delete complaint | Admin |

### Query Parameters for `/api/complaints/all/`

```
?status=pending
?priority=1
?category=pothole
```

### Example — Register

```bash
POST /api/auth/register/
Content-Type: application/json

{
  "email": "citizen@example.com",
  "full_name": "John Doe",
  "phone": "9876543210",
  "password": "password123",
  "password2": "password123"
}
```

### Example — Submit Complaint

```bash
POST /api/complaints/
Authorization: Bearer <access_token>
Content-Type: multipart/form-data

{
  "title": "Large pothole on MG Road",
  "description": "Dangerous pothole near bus stop",
  "category": "pothole",
  "address": "MG Road, Mumbai",
  "latitude": "19.0760",
  "longitude": "72.8777",
  "image": <file>
}
```

---

## 👥 User Roles

### 🧑 Citizen
- Register and login
- Submit complaints with photo + GPS
- Track complaint status in real-time
- View complaint timeline and escalation history
- Rate resolution quality

### 🏛️ Authority
- View complaints assigned to their department
- Update complaint status (pending → assigned → in progress → resolved)
- Filter by priority, category, status
- Search complaints

### ⚙️ Admin
- Full system access
- View all complaints across all departments
- Analytics dashboard with charts
- Manage departments and users
- Override escalations

---

## 🔑 Demo Credentials

```
Citizen:   citizen@civic.com   / civic1234
Authority: authority@civic.com / civic1234
Admin:     admin@civic.com     / civic1234
```

---

## ✨ Features

### Implemented
- ✅ JWT Authentication (register, login, refresh, logout)
- ✅ Role-based access control (Citizen / Authority / Admin)
- ✅ Complaint submission with photo upload + GPS coordinates
- ✅ Auto department assignment based on complaint category
- ✅ Complaint status tracking with visual timeline
- ✅ SLA timer with overdue badge
- ✅ Search + filter on all dashboards
- ✅ Toast notifications for all actions
- ✅ Admin analytics dashboard with bar + pie charts
- ✅ Skeleton loading states
- ✅ Django Admin panel for all models

### In Progress / Planned
- 🔄 Leaflet map with GPS pin on submit form
- 🔄 Upvote / support system for complaints
- 🔄 Public dashboard (no login required)
- 🔄 Camera capture for mobile users
- 🔄 Leaderboard / contributor points
- 🔄 FastAPI AI microservice (YOLOv8 CV + NLP)
- 🔄 Celery escalation engine (auto-escalate on SLA breach)
- 🔄 WhatsApp / SMS notifications via Twilio

---

## 🐛 Troubleshooting

### `ModuleNotFoundError: No module named 'django'`
Python is not pointing to the correct environment. Use:
```bash
C:\Users\YourName\anaconda3\python.exe manage.py runserver
```

### `psycopg2 build error` on Python 3.13
Install via conda instead:
```bash
conda install psycopg2 -y
```

### Database connection refused
- Check your `.env` file has correct Neon credentials
- Make sure `DB_HOST` is the pooler URL (not the direct URL)
- Test connection: open Neon dashboard → check project is active (not paused)

### CORS error on PATCH requests
Make sure `app/middleware.py` exists with the custom `CORSMiddleware` class and it's listed FIRST in `MIDDLEWARE` in `settings.py`.

### Login returns 401
Token may be expired. Clear localStorage in browser console:
```javascript
localStorage.clear()
```
Then login again with fresh credentials.

### Vite dev server not found
```bash
cd frontend
npm install
npm run dev
```

### Django admin shows no models
Make sure `core/admin.py` exists with all models registered using `@admin.register()`.

---

## 📦 Key Dependencies

### Backend
```
django==4.2.7
djangorestframework==3.14.0
djangorestframework-simplejwt==5.3.0
django-cors-headers==4.3.0
psycopg2 (via conda)
python-decouple==3.8
celery==5.3.4
redis==5.0.1
cloudinary==1.36.0
Pillow
```

### Frontend
```
react@18
react-router-dom
@reduxjs/toolkit
react-redux
axios
leaflet + react-leaflet
recharts
react-is
```

---

## 👨‍💻 Development Team

Built as Final Year Project — B.E. Computer Science (AI/ML)

---

## 📄 License

This project is for academic purposes.