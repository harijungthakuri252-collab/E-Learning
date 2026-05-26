# 🚀 Quick Start - Login & Signup Guide

## 🎯 Two Ways to Get Started

### Option 1: Use Existing Admin Account (EASIEST - No OTP needed!)

```
1. Go to: http://localhost:3000/login
2. Email: admin@school.com
3. Password: admin123
4. Click "Login"
✅ Done! You're in!
```

### Option 2: Create New Account with OTP

```
1. Go to: http://localhost:3000/signup
2. Enter email → Click "Send OTP"
3. Look at BACKEND TERMINAL for OTP
4. Enter OTP → Complete signup
✅ Done! You're in!
```

---

## 📧 Where is the OTP?

### The OTP appears in TWO places:

**1. Backend Terminal (Main Location):**
```
E:\FYP\backend> npm run dev

📧 ===== OTP EMAIL =====
To: your-email@example.com
OTP Code: 123456  ← HERE!
Valid for: 5 minutes
========================
```

**2. Browser Success Message (Development Mode):**
```
✅ OTP sent! Your OTP is: 123456 (Development Mode)
```

---

## 🎬 Complete Signup Tutorial

### Step 1: Start Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
Wait for: "Server running on port 5000"

**Terminal 2 - Frontend:**
```bash
cd e-learning
npm start
```
Browser opens automatically

### Step 2: Go to Signup
- URL: http://localhost:3000/signup
- Click "Sign Up" if on home page

### Step 3: Send OTP
- Enter email: `student@test.com`
- Click "Send OTP"

### Step 4: Get OTP
**Look at backend terminal!**
```
📧 ===== OTP EMAIL =====
OTP Code: 456789  ← Copy this!
```

### Step 5: Verify OTP
- Enter: `456789`
- Click "Verify OTP"

### Step 6: Complete Form
- Name: `John Student`
- Password: `MyPass123!` (must meet requirements)
- Confirm Password: `MyPass123!`
- Role: `Student`
- Class: `Grade 10`
- Click "Sign Up"

### Step 7: Success!
✅ Redirected to student dashboard

---

## 🔐 Password Requirements

Your password MUST have:
- ✅ At least 8 characters
- ✅ One uppercase letter (A-Z)
- ✅ One lowercase letter (a-z)
- ✅ One number (0-9)
- ✅ One special character (!@#$%^&*)

**Valid Examples:**
- `MyPass123!`
- `SecureP@ss1`
- `Test1234#`

**Invalid Examples:**
- `password` ❌ (no uppercase, number, special)
- `Password` ❌ (no number, special)
- `Pass1!` ❌ (too short)

---

## 👥 Pre-created Accounts

### Admin Account (Already Created)
```
Email: admin@school.com
Password: admin123
Role: Admin
Access: Everything
```

**Use this to:**
- Login immediately without OTP
- Create other users
- Manage platform
- Test admin features

---

## 🎯 Quick Login Test

### Test 1: Admin Login (30 seconds)
```
1. http://localhost:3000/login
2. admin@school.com / admin123
3. Click "Login"
✅ See admin dashboard
```

### Test 2: Create Student (2 minutes)
```
1. http://localhost:3000/signup
2. Email: student1@test.com
3. Send OTP → Get from terminal
4. Verify OTP
5. Complete form with strong password
6. Login as student
✅ See student dashboard
```

### Test 3: Create Teacher (2 minutes)
```
1. http://localhost:3000/signup
2. Email: teacher1@test.com
3. Send OTP → Get from terminal
4. Verify OTP
5. Role: Teacher, Subject: Mathematics
6. Login as teacher
✅ See teacher dashboard
```

---

## 🚨 Common Issues & Solutions

### Issue: "Failed to fetch"

**Check:**
```bash
# Backend running?
cd backend
npm run dev

# Should see:
Server running on port 5000
MongoDB connected
```

### Issue: "Can't find OTP"

**Look at:**
1. Backend terminal (where you ran `npm run dev`)
2. Find "📧 ===== OTP EMAIL ====="
3. Copy 6-digit number after "OTP Code:"

**Also shows in browser:**
- Success message displays OTP in development mode

### Issue: "Invalid OTP"

**Solutions:**
1. Copy exact 6 digits from terminal
2. OTP expires after 5 minutes
3. Click "Resend OTP" for new code

### Issue: "Password not strong enough"

**Requirements:**
- 8+ characters
- Uppercase + lowercase + number + special
- Example: `MyPass123!`

### Issue: "User already exists"

**Solutions:**
1. Email already registered
2. Use different email
3. Or go to login page

---

## 📱 Different User Roles

### Student Features:
- View assignments
- Submit assignments with files
- Watch videos
- Take quizzes
- View leaderboard
- Chat with teachers
- Buy from store

### Teacher Features:
- Create assignments
- Upload videos (file or YouTube)
- Create quizzes
- Grade submissions
- View students
- Chat with students

### Admin Features:
- All student & teacher features
- Manage users
- Assign classes to teachers
- Manage store
- View statistics

---

## 🎓 Create Test Accounts

### Recommended Test Setup:

**1 Admin (Already exists):**
```
Email: admin@school.com
Password: admin123
```

**2 Teachers:**
```
Teacher 1:
- Email: math.teacher@test.com
- Password: Teacher123!
- Subject: Mathematics

Teacher 2:
- Email: science.teacher@test.com
- Password: Teacher123!
- Subject: Science
```

**3 Students:**
```
Student 1:
- Email: student1@test.com
- Password: Student123!
- Class: Grade 10

Student 2:
- Email: student2@test.com
- Password: Student123!
- Class: Grade 10

Student 3:
- Email: student3@test.com
- Password: Student123!
- Class: Grade 9
```

---

## ✅ Verification Steps

After login, verify you can:

**As Admin:**
- [ ] See admin dashboard
- [ ] View all users
- [ ] Assign classes to teachers
- [ ] Manage store

**As Teacher:**
- [ ] See teacher dashboard
- [ ] Create assignment
- [ ] Upload video
- [ ] Create quiz

**As Student:**
- [ ] See student dashboard
- [ ] View assignments
- [ ] Submit assignment with file
- [ ] Watch videos
- [ ] Take quiz

---

## 🎉 You're Ready!

**Quick Links:**
- Login: http://localhost:3000/login
- Signup: http://localhost:3000/signup
- Home: http://localhost:3000

**Documentation:**
- `OTP_SIGNUP_GUIDE.md` - Detailed OTP guide
- `WHERE_IS_OTP.md` - Visual OTP location guide
- `TEST_OTP_NOW.md` - Quick 2-minute test
- `COMPLETE_GUIDE.md` - Full platform guide

**Need Help?**
- Check backend terminal for OTP
- Use admin account for quick access
- See troubleshooting guides

**Happy Learning! 🚀**
