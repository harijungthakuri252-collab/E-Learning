# 🔔 Test Notification System - Quick Guide

## Start the Application

### 1. Start Backend
```cmd
cd backend
npm run dev
```
Wait for: "Server running on port 5000" and "MongoDB connected"

### 2. Start Frontend (New Terminal)
```cmd
cd e-learning
npm start
```
Wait for browser to open at http://localhost:3000

## Test Scenario 1: Student Receives Assignment Notification

### Step 1: Login as Teacher
1. Go to http://localhost:3000
2. Click "Login"
3. Email: `admin@school.com`
4. Password: `admin123`
5. Click Login

### Step 2: Create Assignment
1. Click "Assignments" in navigation
2. Click "Create Assignment"
3. Fill in:
   - Title: "Test Assignment"
   - Description: "This is a test"
   - Subject: "Mathematics"
   - Class: "10A"
   - Due Date: (any future date)
   - Total Marks: 100
4. Click "Create"
5. Logout

### Step 3: Check Notification as Student
1. Click "Signup" to create a student account
2. Fill in:
   - Name: "Test Student"
   - Email: "student@test.com"
   - Class: "10A" (MUST match assignment class)
   - Role: "student"
   - Password: "Test123!" (meets criteria)
3. Complete OTP verification (check backend terminal for OTP)
4. Login with student credentials
5. **Look at top-right corner** → You should see 🔔 with red badge "1"
6. Click the bell icon
7. You should see: "📝 New Assignment - New assignment 'Test Assignment' for Mathematics"

## Test Scenario 2: Mark Notification as Read

### Continuing from above:
1. Click on the notification in the dropdown
2. The blue background should turn white
3. The blue dot should disappear
4. The badge count should decrease to "0"
5. Badge should disappear from bell icon

## Test Scenario 3: Multiple Notifications

### Step 1: Create More Assignments (as Teacher)
1. Login as teacher
2. Create 3-4 more assignments for class "10A"
3. Logout

### Step 2: Check as Student
1. Login as student
2. Bell icon should show badge "4" (or however many you created)
3. Click bell icon
4. All notifications should appear in dropdown
5. Unread ones have blue background
6. Click "Mark all as read" button
7. All should turn white
8. Badge should disappear

## Test Scenario 4: Grade Notification

### Step 1: Submit Assignment (as Student)
1. Login as student
2. Go to "Assignments"
3. Click on an assignment
4. Write some text in "Your Answer"
5. Click "Submit Assignment"
6. Logout

### Step 2: Grade Assignment (as Teacher)
1. Login as teacher
2. Go to "Assignments"
3. Click "View Submissions" on the assignment
4. Click "Review & Grade" on the student's submission
5. Enter marks (e.g., 85)
6. Enter feedback (e.g., "Good work!")
7. Click "Submit Grade"
8. Logout

### Step 3: Check Grade Notification (as Student)
1. Login as student
2. Bell icon should show badge "1"
3. Click bell icon
4. You should see: "📊 Assignment Graded - Your assignment 'Test Assignment' has been graded"
5. Click notification to mark as read

## Visual Indicators

### Bell Icon States
- **No badge**: No unread notifications
- **Badge with number**: Shows unread count (e.g., "5")
- **Badge "99+"**: More than 99 unread notifications

### Notification States
- **Blue background + blue dot**: Unread notification
- **White background**: Read notification
- **Hover effect**: Light gray background on hover

### Timestamps
- "Just now": Less than 1 minute ago
- "5m ago": 5 minutes ago
- "2h ago": 2 hours ago
- "3d ago": 3 days ago
- "Feb 25, 2026": More than 7 days ago

## Notification Icons

When you see notifications, they'll have these icons:
- 📝 Assignment notifications
- ❓ Quiz notifications
- 🎥 Video notifications
- 💬 Message notifications
- 📊 Grade notifications
- 📚 Store notifications
- 🔔 System notifications

## Auto-Refresh Feature

The notification system automatically checks for new notifications every 30 seconds:
1. Leave the dashboard open
2. In another browser/tab, login as teacher and create an assignment
3. Wait up to 30 seconds
4. The student's bell badge should update automatically
5. No page refresh needed!

## Troubleshooting

### Badge Not Showing
- Make sure you're logged in as the correct user
- Check that the assignment class matches student's class
- Refresh the page
- Check backend terminal for errors

### Dropdown Not Opening
- Click directly on the bell icon
- Check browser console for errors (F12)
- Make sure backend is running

### Notifications Not Loading
- Check backend is running on port 5000
- Check MongoDB is connected
- Check browser console for network errors
- Verify token is valid (try logout and login again)

### Badge Not Updating After Mark as Read
- Wait 1-2 seconds for API call to complete
- Refresh the page if needed
- Check backend terminal for errors

## Expected Behavior

### ✅ What Should Work
- Bell icon appears in all dashboards (Admin, Teacher, Student)
- Badge shows correct unread count
- Clicking bell opens dropdown
- Clicking notification marks it as read
- "Mark all as read" marks all as read
- Clicking outside closes dropdown
- Auto-refresh every 30 seconds
- Smooth animations
- Responsive on mobile

### ❌ What Won't Work (Not Implemented)
- Real-time updates (uses polling instead)
- Sound alerts
- Desktop notifications
- Notification filtering
- Notification search

## Quick Verification Checklist

- [ ] Backend running on port 5000
- [ ] Frontend running on port 3000
- [ ] MongoDB connected
- [ ] Can login as teacher
- [ ] Can create assignment
- [ ] Can login as student (same class)
- [ ] Bell icon visible in top-right
- [ ] Badge shows "1" after assignment created
- [ ] Clicking bell opens dropdown
- [ ] Notification appears with correct icon and text
- [ ] Clicking notification marks it as read
- [ ] Badge updates after marking as read
- [ ] "Mark all as read" works
- [ ] Dropdown closes when clicking outside

## Success Criteria

If you can complete all test scenarios above, the notification system is working perfectly! 🎉

---

**Need Help?**
- Check `NOTIFICATION_SYSTEM_GUIDE.md` for detailed documentation
- Check `NOTIFICATION_FEATURE_SUMMARY.md` for implementation details
- Check backend terminal for errors
- Check browser console (F12) for frontend errors
