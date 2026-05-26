# 🚀 Quick Test Guide - New Features

## Test All New Features in 5 Minutes!

### Prerequisites
- Backend running: `cd backend && npm run dev`
- Frontend running: `cd e-learning && npm start`

---

## 1️⃣ Test OTP Signup (2 minutes)

**Step 1: Start Signup**
1. Go to http://localhost:3000
2. Click "Sign Up"

**Step 2: Send OTP**
1. Enter email: `newstudent@test.com`
2. Click "Send OTP"
3. ✅ See success message

**Step 3: Get OTP**
1. Check backend terminal/console
2. Look for: `OTP Code: 123456`
3. Copy the 6-digit code

**Step 4: Verify OTP**
1. Enter the OTP code
2. Click "Verify OTP"
3. ✅ See "OTP verified!" message

**Step 5: Complete Registration**
1. Name: `Test Student`
2. Password: Try `weak` first
   - ❌ See red indicators
3. Password: Enter `MyPass123!`
   - ✅ See all green checkmarks
4. Confirm Password: `MyPass123!`
5. Role: Student
6. Class: `Grade 10`
7. Click "Sign Up"
8. ✅ Redirected to student dashboard

---

## 2️⃣ Test Password Strength (30 seconds)

**Try these passwords and watch the indicators:**

| Password | Result |
|----------|--------|
| `test` | ❌ Too short, no uppercase, no number, no special |
| `TestPass` | ❌ No number, no special character |
| `TestPass1` | ❌ No special character |
| `TestPass1!` | ✅ All requirements met! |

---

## 3️⃣ Test Subject Filter (1 minute)

**As Student:**
1. Login as student
2. Go to "Assignments"
3. See subject dropdown at top
4. Select different subjects
5. ✅ Assignments filter by subject

**Create Test Data (As Teacher):**
1. Login as teacher
2. Create assignment for "Mathematics"
3. Create assignment for "Science"
4. Login as student
5. Use dropdown to filter

---

## 4️⃣ Test File Upload - Student Assignment (1 minute)

**Step 1: Go to Assignment**
1. Login as student
2. Click "Assignments"
3. Click "Submit Assignment" on any assignment

**Step 2: Upload File**
1. See file upload box
2. Click "Choose file" or drag and drop
3. Select any file:
   - PDF document
   - Word document
   - Image (JPG/PNG)
   - Video (MP4)
   - Audio (MP3)

**Step 3: Preview and Submit**
1. ✅ See file icon and name
2. ✅ See file size
3. Optionally write text answer
4. Click "Submit Assignment"
5. ✅ Success message

**Supported Files:**
- 📕 PDF, DOC, DOCX, TXT
- 📙 PPT, PPTX
- 🖼️ JPG, JPEG, PNG
- 🎥 MP4, AVI, MOV
- 🎵 MP3, WAV

---

## 5️⃣ Test Video Upload - Teacher (1 minute)

**Step 1: Go to Videos**
1. Login as teacher
2. Click "Manage Videos"
3. Click "Upload Video"

**Step 2: Fill Details**
1. Title: `Test Video`
2. Description: `Testing video upload`
3. Subject: `Mathematics`
4. Class: `Grade 10`
5. Duration: `10:30`

**Step 3: Choose Upload Method**

**Option A: Upload Video File**
1. Click "Choose file" under Option 1
2. Select a video file (MP4, AVI, MOV)
3. ✅ See file preview
4. Click "Upload Video"

**Option B: YouTube URL**
1. Paste YouTube embed URL in Option 2
2. Example: `https://www.youtube.com/embed/dQw4w9WgXcQ`
3. Click "Upload Video"

**Step 4: Verify**
1. ✅ See success message
2. ✅ Video appears in list
3. ✅ Badge shows "📁 Uploaded" or "🔗 YouTube"

---

## 🎯 Quick Verification Checklist

After testing, verify:

- [ ] OTP sent and received
- [ ] OTP verification works
- [ ] Password strength shows real-time
- [ ] Weak passwords rejected
- [ ] Strong passwords accepted
- [ ] Subject dropdown appears
- [ ] Assignments filter by subject
- [ ] File upload box appears
- [ ] Files can be selected
- [ ] File preview shows
- [ ] Assignment submission works
- [ ] Video upload form has 2 options
- [ ] Video file upload works
- [ ] YouTube URL upload works
- [ ] Upload type badge shows correctly

---

## 🐛 Troubleshooting

### OTP not showing?
- Check backend console/terminal
- Look for "📧 ===== OTP EMAIL ====="
- OTP is 6 digits

### File upload fails?
- Check file size (50MB for assignments, 500MB for videos)
- Check file type is supported
- Check backend console for errors

### Subject dropdown empty?
- Create assignments first (as teacher)
- Make sure assignments have subjects
- Refresh the page

### Password strength not updating?
- Type slowly
- Check all 5 requirements
- Must have: 8+ chars, uppercase, lowercase, number, special

---

## 📊 Test Data Suggestions

### Create These Test Accounts:

**Student 1:**
- Email: student1@test.com
- Password: Student123!
- Class: Grade 10

**Student 2:**
- Email: student2@test.com
- Password: Student456!
- Class: Grade 10

**Teacher 1:**
- Email: teacher1@test.com
- Password: Teacher123!
- Subject: Mathematics

**Teacher 2:**
- Email: teacher2@test.com
- Password: Teacher456!
- Subject: Science

### Create Test Assignments:

**As Teacher 1 (Mathematics):**
- Title: "Algebra Homework"
- Subject: Mathematics
- Class: Grade 10

**As Teacher 2 (Science):**
- Title: "Physics Lab Report"
- Subject: Science
- Class: Grade 10

Now students can filter by subject!

---

## 🎉 Success Indicators

**You'll know it's working when:**

1. **OTP Signup:**
   - ✅ OTP appears in backend console
   - ✅ "OTP verified!" message shows
   - ✅ Can complete signup

2. **Password Strength:**
   - ✅ Red indicators for weak password
   - ✅ Green checkmarks for strong password
   - ✅ Can't submit with weak password

3. **Subject Filter:**
   - ✅ Dropdown shows available subjects
   - ✅ Assignments change when selecting subject
   - ✅ "All Subjects" shows everything

4. **File Upload (Student):**
   - ✅ File upload box appears
   - ✅ Can select files
   - ✅ File preview shows with icon
   - ✅ Submission succeeds

5. **Video Upload (Teacher):**
   - ✅ Two upload options visible
   - ✅ Can upload video file
   - ✅ Can paste YouTube URL
   - ✅ Badge shows upload type

---

## 🚀 Next Steps

After testing:
1. Create more test data
2. Test with different file types
3. Test with large files
4. Test subject filtering with multiple subjects
5. Test OTP expiration (wait 5 minutes)

---

**All features are working! 🎉**

For detailed documentation, see:
- `NEW_FEATURES.md` - Complete feature documentation
- `COMPLETE_GUIDE.md` - Full platform guide
- `TROUBLESHOOTING.md` - Fix common issues
