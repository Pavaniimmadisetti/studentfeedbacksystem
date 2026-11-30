# 🎓 FeedBack College Management System

A full-stack college management system built with **React + FastAPI + MySQL**.

---

## 📁 Project Structure

```
college-management/
├── backend/          # FastAPI Python backend
└── frontend/         # React + Vite frontend
```

---

## ⚙️ Prerequisites

- Python 3.10+
- Node.js 18+
- MySQL 8.0+

---

## 🗃️ Database Setup

1. Create the database in MySQL:
```sql
CREATE DATABASE college_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Run your schema SQL (the one you designed with all 9 tables).

3. Fix the `Forms` table trailing comma before running:
```sql
-- Remove the trailing comma after CreatedOn line
CreatedOn DATETIME DEFAULT CURRENT_TIMESTAMP
-- ↑ no comma here
```

4. Create an admin user manually:
```sql
INSERT INTO Login (UserID, UserType, Password) VALUES ('admin001', 'Admin', 'Bec@1234');
INSERT INTO Faculty (FacultyID, Name, Department) VALUES ('admin001', 'Admin User', 'Administration');
```

---

## 🚀 Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your MySQL credentials and a strong SECRET_KEY

# Run development server
uvicorn main:app --reload --port 8000
```

API docs available at: `http://localhost:8000/docs`

---

## ⚛️ Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure API URL (already set to localhost:8000)
# Edit .env if your backend runs on a different port

# Run development server
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## 🏗️ Production Deployment

### Backend (using gunicorn)
```bash
pip install gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Frontend (build for production)
```bash
cd frontend
npm run build
# Serve the dist/ folder with nginx or any static host
```

### nginx config example
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Frontend
    location / {
        root /var/www/college-management/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API proxy
    location /api/ {
        proxy_pass http://localhost:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

> If using nginx proxy, update `VITE_API_URL=/api` in `frontend/.env` before building.

---

## 🔐 Default Credentials

| Role | User ID | Password |
|------|---------|----------|
| Admin | admin001 | Bec@1234 |
| Student | (RegistrationNo) | Bec@1234 |

Students can change their password from the Student Portal.

---

## 📋 Features

### Admin Dashboard
- 📊 KPI cards, charts, semester-section heatmap
- 👩‍🎓 **Students** — CRUD + bulk CSV/Excel upload
- ⬆️ **Promote Students** — semester promotion with graduation logic
- 👨‍🏫 **Faculty** — CRUD management
- 📚 **Courses** — Core & Elective course management
- 🔗 **Assign Courses** — Faculty-course assignment + elective student upload
- 📋 **Courses Taken** — View/manage enrollments
- 📝 **Forms** — Single & bulk feedback form creation
- 📈 **Analytics** — Per-form analytics with charts and rating distributions

### Student Portal
- 🏠 Dashboard with active courses & pending forms
- 📝 Fill 34-question feedback forms with star ratings
- 🔒 Change password

---

## 🗄️ API Endpoints

| Router | Prefix | Description |
|--------|--------|-------------|
| Auth | /auth | Login, change password |
| Dashboard | /dashboard | Analytics stats |
| Students | /students | Student CRUD |
| Faculty | /faculty | Faculty CRUD |
| Courses | /courses | Course CRUD |
| Assign Faculty | /assign-faculty | Course assignments |
| Courses Taken | /courses-taken | Enrollment records |
| Promote | /promote | Student promotion |
| Forms | /forms | Feedback form management |
| Feedback | /feedback | Submit & analytics |

Full interactive docs: `http://localhost:8000/docs`
