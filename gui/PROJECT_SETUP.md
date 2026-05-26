# E-Learning Platform - Complete Setup Guide

## 🎓 Project Overview

A full-featured e-learning platform with:
- **Students**: View videos, submit assignments, take quizzes, chat with teachers, buy materials
- **Teachers**: Upload videos, create assignments/quizzes, grade submissions
- **Admin**: Manage users, assign classes to teachers, manage store

## 🚀 Quick Start

### Prerequisites
- Node.js (v14+)
- MongoDB Atlas account (already configured)
- npm or yarn

---

## 📦 Backend Setup

### Step 1: Install Dependencies
```bash
cd backend
npm install
```

### Step 2: Environment is Already Configured
Your `.env` file is already set with MongoDB Atlas:
```
MONGODB_URI=mongodb+srv://admin:admin123@cluster0.pw7de7q.mongodb.net/elearning
```

### Step 3: Create Admin Account
```bash
node scripts/createAdmin.js
```

**Default Admin Credentials:**
- Email: `admin@school.com`
- Password: `admin123`

### Step 4: Start Backend Server
```bash
npm run dev
```

✅ Backend running at: **http://localhost:5000**

---

## 🎨 Frontend Setup

### Step 1: Install Dependencies
```bash
cd e-learning
npm install
```

### Step 2: Start React App
```bash
npm start
```

✅ Frontend running at: **http://localhost:3000**

---

## 🧪 Testing the Platform

### 1. Admin Login
- Go to http://localhost:3000
- Click "Login"
- Email: `admin@school.com`
- Password: `admin123`

**Admin Can:**
- View dashboard statistics
- Manage all users (students/teachers)
- Assign classes and subjects to teachers
- Manage store items (add/delete PDFs, books, research papers)

### 2. Create Teacher Account
- Logout from admin
- Click "Sign Up"
- Fill form:
  - Name: John Teacher
  - Email: teacher@school.com
  - Password: teacher123
  - Role: Teacher
  - Subjects: Mathematics (or any subject)
- Login with teacher credentials

**Teacher Can:**
- Upload video tutorials (YouTube embed URLs)
- Create assignments with due dates
- View and grade student submissions
- Create quizzes with multiple choice questions
- View students in their classes

### 3. Create Student Account
- Click "Sign Up"
- Fill form:
  - Name: Jane Student
  - Email: student@school.com
  - Password: student123
  - Role: Student
  - Class: Grade 10 (or any class)
- Login with student credentials

**Student Can:**
- Watch video tutorials by subject
- View and submit assignments
- Take quizzes and see results
- View leaderboard rankings
- Chat with teachers in real-time
- Buy books/PDFs from store
- Receive notifications for new content

---

## 📁 Project Structure

```
e-learning-platform/
│
├── backend/
│   ├── models/
│   │   ├── User.js              # User authentication
│   │   ├── Assignment.js        # Assignments
│   │   ├── Submission.js        # Student submissions
│   │   ├── Video.js             # Video tutorials
│   │   ├── Quiz.js              # Quizzes
│   │   ├── QuizResult.js        # Quiz scores
│   │   ├── Message.js           # Chat messages
│   │   ├── Notification.js      # Notifications
│   │   ├── StoreItem.js         # Store products
│   │   └── Purchase.js          # Student purchases
│   │
│   ├── routes/
│   │   ├── auth.js              # Login/Signup
│   │   ├── admin.js             # Admin operations
│   │   ├── assignments.js       # Assignment CRUD
│   │   ├── videos.js            # Video CRUD
│   │   ├── quizzes.js           # Quiz CRUD & leaderboard
│   │   ├── messages.js          # Chat system
│   │   ├── notifications.js     # Notifications
│   │   └── store.js             # Store management
│   │
│   ├── middleware/
│   │   └── auth.js              # JWT authentication
│   │
│   ├── scripts/
│   │   └── createAdmin.js       # Admin creation
│   │
│   ├── .env                     # Environment variables
│   ├── server.js                # Entry point
│   └── package.json
│
└── e-learning/
    ├── src/
    │   ├── components/
    │   │   ├── Login.jsx
    │   │   ├── Signup.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   │
    │   │   ├── student/
    │   │   │   ├── StudentDashboard.jsx
    │   │   │   ├── Assignments.jsx
    │   │   │   ├── Videos.jsx
    │   │   │   ├── Quizzes.jsx
    │   │   │   ├── Chat.jsx
    │   │   │   ├── Store.jsx
    │   │   │   ├── Leaderboard.jsx
    │   │   │   └── Student.css
    │   │   │
    │   │   ├── teacher/
    │   │   │   ├── TeacherDashboard.jsx
    │   │   │   ├── ManageAssignments.jsx
    │   │   │   ├── ManageVideos.jsx
    │   │   │   ├── ManageQuizzes.jsx
    │   │   │   └── Teacher.css
    │   │   │
    │   │   └── admin/
    │   │       ├── AdminDashboard.jsx
    │   │       ├── ManageUsers.jsx
    │   │       ├── ManageStore.jsx
    │   │       └── Admin.css
    │   │
    │   ├── App.js               # Routing
    │   ├── LandingPage.jsx
    │   └── index.js
    │
    └── package.json
```

---

## 🔑 Key Features Implemented

### ✅ Authentication & Authorization
- JWT-based authentication
- Role-based access control (Admin, Teacher, Student)
- Protected routes
- Secure password hashing

### ✅ Assignments System
- Teachers create assignments with due dates
- Students submit assignments
- Teachers grade submissions with feedback
- Automatic notifications

### ✅ Video Tutorials
- Teachers upload videos (YouTube embed)
- Filter by subject
- View count tracking
- Class-specific content

### ✅ Quiz System
- Teachers create multiple-choice quizzes
- Students take quizzes
- Automatic grading
- Leaderboard by subject
- Performance tracking

### ✅ Chat System
- Students can message teachers
- Real-time message updates
- Teacher list with subjects
- Unread message indicators

### ✅ Store
- Admin/Teachers add items (PDFs, books, research)
- Students purchase and download
- Purchase history
- Download tracking

### ✅ Notifications
- New assignment notifications
- New video notifications
- New quiz notifications
- Grading notifications
- Unread count display

### ✅ Admin Features
- View platform statistics
- Manage all users
- Assign classes to teachers
- Manage store items
- Delete users

---

## 🎯 Usage Examples

### Teacher: Create an Assignment
1. Login as teacher
2. Go to "Assignments"
3. Click "Create Assignment"
4. Fill in:
   - Title: "Chapter 5 Homework"
   - Description: "Complete exercises 1-10"
   - Subject: "Mathematics"
   - Class: "Grade 10"
   - Due Date: Select date
   - Total Marks: 100
5. Click "Create"
6. Students in Grade 10 receive notification

### Teacher: Upload Video
1. Go to "Videos"
2. Click "Upload Video"
3. Fill in:
   - Title: "Algebra Basics"
   - Description: "Introduction to algebra"
   - Subject: "Mathematics"
   - Class: "Grade 10"
   - Video URL: YouTube embed URL (e.g., https://www.youtube.com/embed/VIDEO_ID)
   - Duration: "15:30"
4. Click "Upload"

### Teacher: Create Quiz
1. Go to "Quizzes"
2. Click "Create Quiz"
3. Fill quiz details
4. Add questions:
   - Question text
   - 4 options
   - Select correct answer
   - Marks per question
5. Click "Add Question" for each
6. Click "Create Quiz"

### Student: Take Quiz
1. Go to "Quizzes"
2. Click "Start Quiz" on any quiz
3. Answer all questions
4. Click "Submit Quiz"
5. See immediate results and score

### Student: Chat with Teacher
1. Go to "Chat"
2. Select a teacher from list
3. Type message and send
4. Messages update every 3 seconds

### Admin: Assign Classes to Teacher
1. Go to "Users"
2. Filter by "Teachers"
3. Click "Assign Classes" on a teacher
4. Enter classes: "Grade 9, Grade 10"
5. Enter subjects: "Mathematics, Physics"

---

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/signup` - Register
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Assignments
- `GET /api/assignments` - Get assignments
- `POST /api/assignments` - Create assignment (teacher)
- `POST /api/assignments/:id/submit` - Submit assignment (student)
- `GET /api/assignments/:id/submissions` - Get submissions (teacher)
- `PUT /api/assignments/submissions/:id/grade` - Grade submission (teacher)

### Videos
- `GET /api/videos` - Get videos
- `POST /api/videos` - Upload video (teacher)
- `PUT /api/videos/:id/view` - Increment views

### Quizzes
- `GET /api/quizzes` - Get quizzes
- `POST /api/quizzes` - Create quiz (teacher)
- `POST /api/quizzes/:id/submit` - Submit quiz (student)
- `GET /api/quizzes/leaderboard` - Get leaderboard

### Messages
- `GET /api/messages/teachers` - Get teacher list
- `GET /api/messages/:userId` - Get conversation
- `POST /api/messages` - Send message

### Store
- `GET /api/store` - Get store items
- `POST /api/store` - Add item (admin/teacher)
- `POST /api/store/:id/purchase` - Purchase item (student)
- `GET /api/store/my-purchases` - Get purchases (student)

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `GET /api/notifications/unread/count` - Get unread count

### Admin
- `GET /api/admin/users` - Get all users
- `PUT /api/admin/teachers/:id/assign-classes` - Assign classes
- `DELETE /api/admin/users/:id` - Delete user
- `GET /api/admin/stats` - Get statistics

---

## 🛠️ Common Issues

### Backend won't start
- Check MongoDB Atlas connection string
- Ensure port 5000 is available
- Run `npm install` in backend folder

### Frontend won't start
- Run `npm install` in e-learning folder
- Check port 3000 is available
- Clear browser cache

### Login fails
- Ensure backend is running
- Check browser console for errors
- Verify credentials

### Videos not playing
- Use YouTube embed URLs (format: https://www.youtube.com/embed/VIDEO_ID)
- Not regular YouTube watch URLs

---

## 📝 Next Steps

1. **File Upload**: Implement actual file upload for assignments (currently text-only)
2. **Real-time Chat**: Add Socket.io for instant messaging
3. **Email Notifications**: Send email alerts
4. **Payment Integration**: Add payment gateway for store
5. **Analytics**: Add detailed performance analytics
6. **Mobile App**: Create React Native version

---

## 🤝 Support

This is a final year project. All features are functional and ready for demonstration.

**Test Accounts:**
- Admin: admin@school.com / admin123
- Create teacher and student accounts via signup

---

## 📄 License

Educational project - Free to use and modify
