# E-Learning Platform - Complete Setup Guide

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud)
- npm or yarn

---

## 📦 Backend Setup

### Step 1: Install Backend Dependencies
```bash
cd backend
npm install
```

### Step 2: Configure Environment Variables
```bash
# Copy the example file
copy .env.example .env
```

Edit `.env` file with your settings:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/elearning
JWT_SECRET=your_super_secret_jwt_key_change_this
NODE_ENV=development
```

### Step 3: Start MongoDB
Make sure MongoDB is running:
- **Local MongoDB**: Start MongoDB service
- **MongoDB Atlas**: Use your cloud connection string in `.env`

### Step 4: Create Admin Account
```bash
node scripts/createAdmin.js
```

This creates an admin user:
- Email: `admin@school.com`
- Password: `admin123`

⚠️ **Change these credentials after first login!**

### Step 5: Start Backend Server
```bash
npm run dev
```

✅ Backend running at: http://localhost:5000

---

## 🎨 Frontend Setup

### Step 1: Install Frontend Dependencies
```bash
cd e-learning
npm install
```

### Step 2: Start React Development Server
```bash
npm start
```

✅ Frontend running at: http://localhost:3000

---

## 🧪 Testing the Application

### 1. Access Landing Page
Open http://localhost:3000

### 2. Test Admin Login
- Click "Login"
- Email: `admin@school.com`
- Password: `admin123`
- You'll be redirected to Admin Dashboard

### 3. Create Teacher Account
- Logout from admin
- Click "Sign Up"
- Fill form with role "Teacher"
- Add subject (e.g., "Mathematics")
- Login with new credentials

### 4. Create Student Account
- Click "Sign Up"
- Fill form with role "Student"
- Add class (e.g., "Grade 10")
- Login with new credentials

---

## 📁 Project Structure

```
e-learning-platform/
│
├── backend/                    # Node.js Backend
│   ├── models/
│   │   └── User.js            # User model with roles
│   ├── routes/
│   │   ├── auth.js            # Login/Signup
│   │   ├── admin.js           # Admin routes
│   │   ├── teacher.js         # Teacher routes
│   │   └── student.js         # Student routes
│   ├── middleware/
│   │   └── auth.js            # JWT authentication
│   ├── scripts/
│   │   └── createAdmin.js     # Admin creation script
│   ├── .env.example
│   ├── server.js
│   └── package.json
│
└── e-learning/                 # React Frontend
    ├── src/
    │   ├── components/
    │   │   ├── Login.jsx
    │   │   ├── Signup.jsx
    │   │   ├── AdminDashboard.jsx
    │   │   ├── TeacherDashboard.jsx
    │   │   ├── StudentDashboard.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   ├── Auth.css
    │   │   └── Dashboard.css
    │   ├── App.js             # Routing
    │   ├── LandingPage.jsx
    │   └── index.js
    └── package.json
```

---

## 🔐 Authentication Flow

1. **Signup**: User registers with role (student/teacher)
2. **Login**: User logs in with email/password
3. **JWT Token**: Server returns JWT token
4. **Storage**: Token stored in localStorage
5. **Protected Routes**: Token verified on protected routes
6. **Role-Based Access**: Routes restricted by user role

---

## 👥 User Roles & Permissions

### Admin
- ✅ View all users
- ✅ Edit user details
- ✅ Delete users
- ✅ View system statistics
- ✅ Manage platform

### Teacher
- ✅ View student list
- ✅ Upload videos (placeholder)
- ✅ Create assignments (placeholder)
- ✅ Create quizzes (placeholder)
- ✅ Live chat (placeholder)

### Student
- ✅ View videos (placeholder)
- ✅ Submit assignments (placeholder)
- ✅ Take quizzes (placeholder)
- ✅ View leaderboard (placeholder)
- ✅ Chat with teachers (placeholder)

---

## 🛠️ Common Issues & Solutions

### Backend won't start
- Check if MongoDB is running
- Verify `.env` file exists and has correct values
- Check if port 5000 is available

### Frontend won't start
- Run `npm install` in e-learning folder
- Check if port 3000 is available
- Clear npm cache: `npm cache clean --force`

### Login fails
- Ensure backend is running
- Check browser console for errors
- Verify MongoDB connection

### CORS errors
- Backend has CORS enabled by default
- If issues persist, check backend server.js

---

## 🔄 Next Development Steps

1. **Video Upload Module**
   - File upload functionality
   - Video storage (AWS S3 or local)
   - Video player integration

2. **Assignment System**
   - Create assignment form
   - File upload for submissions
   - Grading interface

3. **Quiz Module**
   - Question bank
   - Quiz creation interface
   - Auto-grading system

4. **Leaderboard**
   - Points calculation
   - Ranking system
   - Performance tracking

5. **Live Chat**
   - Socket.io integration
   - Real-time messaging
   - Chat rooms by class

6. **Notifications**
   - Email notifications
   - In-app notifications
   - Assignment reminders

---

## 📝 API Testing with Postman

### Login Request
```
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "admin@school.com",
  "password": "admin123"
}
```

### Get Users (Admin)
```
GET http://localhost:5000/api/admin/users
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## 🤝 Contributing

This is a final year project. Feel free to extend functionality!

---

## 📄 License

Educational project - Free to use and modify
