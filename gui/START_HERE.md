# 🚀 Quick Start Guide

## Step 1: Start Backend (Terminal 1)

```bash
cd backend
npm run dev
```

Wait for: `MongoDB connected` and `Server running on port 5000`

## Step 2: Create Admin Account (Terminal 2)

```bash
cd backend
node scripts/createAdmin.js
```

You'll see:
```
✅ Admin user created successfully!
Email: admin@school.com
Password: admin123
```

## Step 3: Start Frontend (Terminal 3)

```bash
cd e-learning
npm start
```

Browser will open at: http://localhost:3000

## Step 4: Login as Admin

1. Click "Login"
2. Email: `admin@school.com`
3. Password: `admin123`

## Step 5: Create Test Accounts

### Create Teacher:
1. Logout
2. Click "Sign Up"
3. Fill:
   - Name: Test Teacher
   - Email: teacher@test.com
   - Password: teacher123
   - Role: Teacher
   - Subjects: Mathematics
4. Login with teacher credentials

### Create Student:
1. Logout
2. Click "Sign Up"
3. Fill:
   - Name: Test Student
   - Email: student@test.com
   - Password: student123
   - Role: Student
   - Class: Grade 10
4. Login with student credentials

## 🎯 What to Test

### As Admin:
- Go to "Users" → See all users
- Click "Assign Classes" on teacher → Enter "Grade 10" and "Mathematics"
- Go to "Store" → Add a test item

### As Teacher:
- Go to "Videos" → Upload a video (use YouTube embed URL)
- Go to "Assignments" → Create an assignment
- Go to "Quizzes" → Create a quiz with questions

### As Student:
- Go to "Videos" → Watch videos
- Go to "Assignments" → Submit an assignment
- Go to "Quizzes" → Take a quiz
- Go to "Leaderboard" → See rankings
- Go to "Chat" → Message a teacher
- Go to "Store" → Browse items

## ✅ You're All Set!

Your e-learning platform is now running with:
- ✅ Authentication system
- ✅ Role-based dashboards
- ✅ Assignment management
- ✅ Video tutorials
- ✅ Quiz system with leaderboard
- ✅ Chat functionality
- ✅ Store for materials
- ✅ Notification system

## 📖 Need More Help?

See **PROJECT_SETUP.md** for detailed documentation!
