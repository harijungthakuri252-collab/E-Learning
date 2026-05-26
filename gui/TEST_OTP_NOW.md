# 🧪 Test OTP Right Now - 2 Minute Guide

## ⚡ Quick Test (Follow These Exact Steps)

### Step 1: Check Backend is Running (10 seconds)

Look at your backend terminal. You should see:
```
Server running on port 5000
MongoDB connected
```

✅ If you see this, continue to Step 2
❌ If not, run: `cd backend` then `npm run dev`

---

### Step 2: Open Browser (10 seconds)

1. Open browser
2. Go to: **http://localhost:3000/signup**
3. You should see "Sign Up - Step 1 of 2"

---

### Step 3: Send OTP (20 seconds)

1. **Email field:** Type `test@example.com`
2. **Click:** "Send OTP" button
3. **Wait:** 2-3 seconds

---

### Step 4: GET YOUR OTP (30 seconds)

**NOW LOOK AT YOUR BACKEND TERMINAL!**

You will see something like this:

```
📧 ===== OTP EMAIL =====
To: test@example.com
OTP Code: 456123
Valid for: 5 minutes
========================
```

**YOUR OTP IS: 456123** (your number will be different)

**ALSO** in the browser, you'll see:
```
✅ OTP sent! Your OTP is: 456123 (Development Mode)
```

---

### Step 5: Enter OTP (20 seconds)

1. **In browser:** Type the 6-digit OTP
2. **Click:** "Verify OTP"
3. **See:** "✅ OTP verified! Complete your registration."

---

### Step 6: Complete Signup (30 seconds)

1. **Name:** Test User
2. **Password:** MyPass123!
3. **Confirm Password:** MyPass123!
4. **Role:** Student
5. **Class:** Grade 10
6. **Click:** "Sign Up"

---

### Step 7: Success! (10 seconds)

You should be redirected to: **http://localhost:3000/student**

✅ **You're logged in!**

---

## 🎯 Alternative: Use Existing Admin Account

**Skip OTP entirely:**

1. Go to: http://localhost:3000/login
2. Email: `admin@school.com`
3. Password: `admin123`
4. Click "Login"
5. ✅ Done!

---

## 🔍 Troubleshooting

### Problem: "Failed to fetch"

**Solution:**
```bash
# Check backend is running
# In backend terminal, you should see:
Server running on port 5000
MongoDB connected

# If not, restart:
cd backend
npm run dev
```

### Problem: "Can't see OTP in terminal"

**Solution:**
1. Make sure you're looking at BACKEND terminal (not frontend)
2. Look for "📧 ===== OTP EMAIL ====="
3. The OTP is the 6-digit number below "OTP Code:"

### Problem: "Invalid OTP"

**Solution:**
1. Copy the EXACT 6 digits from terminal
2. OTP expires after 5 minutes
3. Click "Resend OTP" to get a new one

---

## 📸 What You Should See

### Backend Terminal:
```
E:\FYP\backend> npm run dev

Server running on port 5000
MongoDB connected

📧 ===== OTP EMAIL =====
To: test@example.com
OTP Code: 123456  ← COPY THIS!
Valid for: 5 minutes
========================
```

### Browser:
```
┌─────────────────────────────────┐
│ ✅ OTP sent! Your OTP is:       │
│    123456 (Development Mode)    │
│                                 │
│ Email: test@example.com         │
│ Enter OTP: [______]             │
│                                 │
│ [Verify OTP]  [Resend OTP]      │
└─────────────────────────────────┘
```

---

## ✅ Success Checklist

After completing all steps:

- [ ] Backend shows "Server running on port 5000"
- [ ] Frontend opens at http://localhost:3000
- [ ] Clicked "Send OTP"
- [ ] Saw OTP in backend terminal
- [ ] Saw OTP in browser message
- [ ] Entered OTP and verified
- [ ] Completed signup form
- [ ] Logged in successfully

---

## 🎉 You Did It!

Now you can:
- ✅ Create accounts with OTP
- ✅ Login with created accounts
- ✅ Use all platform features

**For detailed guide, see: `OTP_SIGNUP_GUIDE.md`**
**For visual guide, see: `WHERE_IS_OTP.md`**
