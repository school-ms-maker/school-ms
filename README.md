# 🏫 EduManage — School Management System
### Step 1: Core Foundation

A clean, fully-functional School Management System built with Node.js, Express, and MySQL.

---

## 📁 Project Structure

```
school-ms/
├── backend/
│   ├── config/
│   │   └── db.js              # MySQL connection pool
│   ├── middleware/
│   │   └── auth.js            # JWT auth middleware
│   ├── routes/
│   │   ├── auth.js            # Login / verify routes
│   │   └── students.js        # Student CRUD routes
│   ├── server.js              # Express app entry point
│   ├── .env                   # Environment variables
│   └── package.json
├── frontend/
│   ├── css/
│   │   └── style.css          # All styles
│   ├── js/
│   │   ├── api.js             # Fetch API client
│   │   ├── utils.js           # Toast, confirm, validation
│   │   ├── auth.js            # Login logic
│   │   ├── dashboard.js       # Dashboard page
│   │   ├── students.js        # Students CRUD page
│   │   └── app.js             # SPA router
│   └── index.html             # Main HTML shell
└── database.sql               # DB schema + seed
```

---

## ⚙️ Prerequisites

- Node.js v18+
- MySQL 8.0+
- npm

---

## 🚀 Setup Instructions

### Step 1: Set Up the Database

1. Open MySQL Workbench or your MySQL CLI
2. Run the SQL file:

```sql
source /path/to/school-ms/database.sql
```

Or copy-paste the contents of `database.sql` into MySQL Workbench and execute.

This will:
- Create the `school_ms` database
- Create `admins` and `students` tables
- Insert a default admin user

---

### Step 2: Configure Environment

Open `backend/.env` and update your MySQL credentials:

```env
PORT=5000

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=school_ms

JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=8h
```

---

### Step 3: Install Dependencies

```bash
cd school-ms/backend
npm install
```

---

### Step 4: Start the Server

```bash
# Production
npm start

# Development (auto-restart on changes)
npm run dev
```

You should see:
```
✅ MySQL Database connected successfully
🚀 School MS Server running at http://localhost:5000
```

---

### Step 5: Open the App

Go to: **http://localhost:5000**

**Default Login:**
- Username: `admin`
- Password: `admin123`

---

## 🔌 API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/login` | Login with username + password |
| GET | `/api/auth/verify` | Verify JWT token |

### Students (Protected — requires Bearer token)
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/students` | Get all students |
| GET | `/api/students?search=name` | Search students |
| GET | `/api/students/:id` | Get single student |
| POST | `/api/students` | Add new student |
| PUT | `/api/students/:id` | Update student |
| DELETE | `/api/students/:id` | Delete student |
| GET | `/api/students/stats/summary` | Dashboard stats |

---

## 🔐 Security

- Passwords are hashed with **bcrypt** (10 salt rounds)
- Auth uses **JWT tokens** (8hr expiry)
- All student routes are **protected** by auth middleware
- Input validation on all routes via **express-validator**
- HTML is escaped in the frontend to prevent XSS

---

## 🎯 What's in Step 1

- ✅ Admin login with encrypted password
- ✅ JWT session management
- ✅ Dashboard with live student count
- ✅ Add / Edit / Delete students
- ✅ Real-time search
- ✅ Form validation (frontend + backend)
- ✅ Toast notifications
- ✅ Confirmation dialogs
- ✅ Clean sidebar navigation
- ✅ Persistent MySQL database

## 🗺️ Roadmap (Next Steps)

- Step 2: Teachers module
- Step 3: Attendance system
- Step 4: Exam & results management
- Step 5: Fee management
- Step 6: Reports & exports
