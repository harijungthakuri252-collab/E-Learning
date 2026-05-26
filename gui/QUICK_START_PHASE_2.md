# Quick Start Guide - Phase 2 Features

## 🚀 Getting Started

### Prerequisites
- MongoDB Atlas connection active
- Backend running on port 5000
- Frontend running on port 3000
- Admin account: admin@school.com / admin123

---

## Step 1: Setup School Structure (Admin)

1. Login as admin
2. Go to Admin Dashboard → **School** tab
3. Click "Add Class"
4. Enter class name: `Grade 10`
5. Add sections: `A, B, C`
6. Add subjects: `Mathematics, Science, English, History`
7. Click "Save Class"
8. Repeat for other grades

**Example Structure:**
```
Grade 10
  Sections: A, B, C
  Subjects: Mathematics, Science, English, History

Grade 11
  Sections: A, B
  Subjects: Mathematics, Physics, Chemistry, English

Grade 12
  Sections: A, B, C
  Subjects: Mathematics, Physics, Chemistry, Biology, English
```

---

## Step 2: Create Users (Admin)

### Create a Teacher
1. Go to **Users** tab
2. Click "Add User"
3. Fill in:
   - Name: `John Smith`
   - Email: `john@school.com`
   - Password: `teacher123`
   - Role: `Teacher`
   - Subjects: Select `Mathematics, Science`
4. Click "Create User"

### Create a Student
1. Click "Add User"
2. Fill in:
   - Name: `Jane Doe`
   - Email: `jane@school.com`
   - Password: `student123`
   - Role: `Student`
   - Class: Select `Grade 10`
   - Section: Select `A`
3. Click "Create User"

---

## Step 3: Create Content (Teacher)

### Upload a Video
1. Login as teacher (john@school.com / teacher123)
2. Go to **Videos** tab
3. Click "Add Video"
4. Fill in:
   - Title: `Introduction to Algebra`
   - Description: `Basic algebra concepts`
   - Class: Select `Grade 10`
   - Subject: Select `Mathematics`
   - Video URL: `https://www.youtube.com/embed/VIDEO_ID`
   - OR upload a video file
5. Click "Upload Video"

**Note**: Duration is auto-detected for uploaded files!

### Create an Assignment
1. Go to **Assignments** tab
2. Click "Create Assignment"
3. Fill in:
   - Title: `Algebra Homework`
   - Description: `Solve problems 1-10`
   - Class: Select `Grade 10`
   - Subject: Select `Mathematics`
   - Due Date: Select date
   - Total Marks: `100`
4. Click "Create Assignment"

### Create a Quiz
1. Go to **Quizzes** tab
2. Click "Create Quiz"
3. Fill in:
   - Title: `Algebra Quiz 1`
   - Class: Select `Grade 10`
   - Subject: Select `Mathematics`
   - Duration: `30` minutes
4. Add questions:
   - Question: `What is 2 + 2?`
   - Options: `2, 3, 4, 5`
   - Correct Answer: Select `4`
   - Marks: `5`
5. Click "Create Quiz"

---

## Step 4: Student Experience

### Login as Student
1. Login (jane@school.com / student123)
2. You'll see the dashboard with 5 feature boxes

### View Assignments
1. Click **Assignments**
2. You'll see a dropdown with only YOUR class subjects:
   - Mathematics
   - Science
   - English
   - History
3. Select a subject to filter
4. Click "Submit Assignment" to submit work

### Watch Videos
1. Click **Video Tutorials**
2. Filter by subject (only your class subjects shown)
3. Click a video to watch

### Take Quizzes
1. Click **Quizzes**
2. You'll see two tabs: **Quizzes** | **Leaderboard**
3. In Quizzes tab:
   - Filter by subject
   - Click "Start Quiz"
   - Answer questions
   - Submit to see results
4. In Leaderboard tab:
   - View rankings
   - See top performers with gold/silver/bronze styling

### Browse Store
1. Click **Store**
2. Filter by subject (only your class subjects)
3. Purchase items

---

## Key Features to Test

### ✅ Subject Filtering
- Students only see subjects from their class
- Dropdowns show: Mathematics, Science, English, History (for Grade 10)
- Content is automatically filtered

### ✅ Leaderboard
- No longer on home page
- Now in Quizzes section as a tab
- Beautiful design with rankings

### ✅ Video Management
- Teachers can delete their own videos
- No manual duration entry needed
- Physical files are cleaned up on delete

### ✅ Content Isolation
- Grade 10 students don't see Grade 11 content
- Students only see content for their class subjects

---

## Common Tasks

### Add More Subjects to a Class
1. Login as admin
2. Go to School tab
3. Find the class
4. Click "Edit"
5. Add subjects in the subjects field (comma-separated)
6. Click "Update Class"

### Assign Student to Different Class
1. Login as admin
2. Go to Users tab
3. Find the student
4. Click "Edit"
5. Change class and section
6. Click "Update User"

### Delete a Video (Teacher)
1. Login as teacher
2. Go to Videos tab
3. Find your video
4. Click "Delete"
5. Confirm deletion
6. Video and file are removed

### View Leaderboard (Student)
1. Login as student
2. Go to Quizzes
3. Click "Leaderboard" tab
4. View rankings

---

## Troubleshooting

### "No subjects in dropdown"
- Check if school structure is created
- Verify student is assigned to a class
- Check if class has subjects defined

### "No content showing"
- Verify content exists for student's class
- Check if content is tagged with correct class and subject
- Try "All Subjects" filter

### "Can't delete video"
- Only teachers can delete their own videos
- Admins can delete any video
- Check if you're the video creator

### "Leaderboard is empty"
- Students need to take quizzes first
- Leaderboard shows data after quiz submissions

---

## Quick Reference

### Admin Credentials
```
Email: admin@school.com
Password: admin123
```

### Test Teacher
```
Email: john@school.com
Password: teacher123
Subjects: Mathematics, Science
```

### Test Student
```
Email: jane@school.com
Password: student123
Class: Grade 10
Section: A
```

### API Endpoints
```
School Structure: GET /api/school-structure
Assignments: GET /api/assignments?subject=Mathematics
Videos: GET /api/videos?subject=Science
Quizzes: GET /api/quizzes?subject=English
Store: GET /api/store?subject=History
Leaderboard: GET /api/quizzes/leaderboard
```

---

## What's New in Phase 2

### Phase 2A (Admin)
- School structure management
- Class, section, subject definition
- User assignment to classes/subjects

### Phase 2B (Teacher)
- Video deletion
- Auto duration detection
- Class/subject dropdowns everywhere

### Phase 2C (Student)
- Leaderboard in Quizzes section
- Subject-based filtering
- Content isolation by class subjects
- Enhanced UI styling

---

## Next Steps

1. ✅ Create school structure
2. ✅ Add users (teachers and students)
3. ✅ Create content (videos, assignments, quizzes)
4. ✅ Test as student
5. ✅ Verify filtering works
6. ✅ Check leaderboard

**System is ready to use!** 🎉

---

For detailed documentation, see:
- `PHASE_2_COMPLETE_SUMMARY.md` - Full overview
- `PHASE_2A_ADMIN_COMPLETE.md` - Admin features
- `PHASE_2B_COMPLETE.md` - Teacher features
- `PHASE_2C_COMPLETE.md` - Student features
