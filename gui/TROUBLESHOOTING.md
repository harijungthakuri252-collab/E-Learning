# 🔧 Troubleshooting Guide

## Common Issues and Solutions

### 🔴 Backend Issues

#### Issue: "MongoDB connection error"
**Solution:**
```bash
# Check your .env file has correct MongoDB URI
# Your URI should be:
mongodb+srv://admin:admin123@cluster0.pw7de7q.mongodb.net/elearning?retryWrites=true&w=majority&appName=Cluster0

# Make sure you have internet connection (MongoDB Atlas is cloud-based)
```

#### Issue: "Port 5000 already in use"
**Solution:**
```bash
# Windows - Kill process on port 5000
netstat -ano | findstr :5000
taskkill /PID <PID_NUMBER> /F

# Or change port in backend/.env
PORT=5001
```

#### Issue: "JWT_SECRET is not defined"
**Solution:**
```bash
# Make sure backend/.env exists and has:
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
```

#### Issue: "Admin already exists"
**Solution:**
```bash
# This is normal if you already created admin
# You can login with: admin@school.com / admin123
# Or delete the admin from MongoDB and recreate
```

---

### 🔴 Frontend Issues

#### Issue: "Port 3000 already in use"
**Solution:**
```bash
# Kill process or use different port
# When prompted, type 'Y' to run on different port
```

#### Issue: "Module not found: react-router-dom"
**Solution:**
```bash
cd e-learning
npm install react-router-dom
```

#### Issue: "Failed to fetch" or "Network Error"
**Solution:**
```bash
# Make sure backend is running on port 5000
# Check browser console for exact error
# Verify API URL in components: http://localhost:5000
```

#### Issue: "Login not working"
**Solution:**
1. Check backend is running
2. Check MongoDB is connected
3. Verify credentials
4. Check browser console for errors
5. Clear browser cache and cookies

---

### 🔴 Authentication Issues

#### Issue: "Invalid credentials"
**Solution:**
- Verify email and password are correct
- Check if user exists in database
- Try creating new account via signup

#### Issue: "Token is not valid"
**Solution:**
```bash
# Clear localStorage
# In browser console:
localStorage.clear()
# Then login again
```

#### Issue: "Redirected to login after successful login"
**Solution:**
```bash
# Check if token is being saved
# In browser console:
console.log(localStorage.getItem('token'))
# Should show a JWT token
```

---

### 🔴 Feature-Specific Issues

#### Issue: "Videos not playing"
**Solution:**
- Use YouTube embed URLs (format: https://www.youtube.com/embed/VIDEO_ID)
- NOT regular YouTube watch URLs
- Example: https://www.youtube.com/embed/dQw4w9WgXcQ

#### Issue: "Quiz not submitting"
**Solution:**
- Make sure all questions are answered
- Check browser console for errors
- Verify backend is running

#### Issue: "Chat messages not updating"
**Solution:**
- Messages update every 3 seconds
- Wait a few seconds
- Refresh the page
- Check if both users are logged in

#### Issue: "Notifications not showing"
**Solution:**
- Refresh the page
- Check if backend is running
- Verify notification API endpoint

#### Issue: "Store purchase failing"
**Solution:**
- Check if item exists
- Verify you haven't already purchased it
- Check browser console for errors

---

### 🔴 Database Issues

#### Issue: "Cannot connect to MongoDB"
**Solution:**
```bash
# Check internet connection
# Verify MongoDB Atlas credentials
# Check if IP is whitelisted in MongoDB Atlas
# Try this connection string:
mongodb+srv://admin:admin123@cluster0.pw7de7q.mongodb.net/elearning?retryWrites=true&w=majority&appName=Cluster0
```

#### Issue: "Data not saving"
**Solution:**
- Check MongoDB connection
- Verify backend logs for errors
- Check if validation is passing

---

### 🔴 Installation Issues

#### Issue: "npm install fails"
**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

#### Issue: "Node version error"
**Solution:**
```bash
# Check Node version
node --version

# Should be v14 or higher
# Update Node.js if needed
```

---

### 🔴 CORS Issues

#### Issue: "CORS policy error"
**Solution:**
```bash
# Backend already has CORS enabled
# If still getting error, check backend/server.js has:
app.use(cors());

# Or specify origin:
app.use(cors({ origin: 'http://localhost:3000' }));
```

---

### 🔴 Role-Based Access Issues

#### Issue: "Access denied" or "Insufficient permissions"
**Solution:**
- Verify you're logged in with correct role
- Admin can access everything
- Teachers can't access admin routes
- Students can't access teacher/admin routes

#### Issue: "Can't access teacher features"
**Solution:**
- Make sure you signed up as teacher
- Check user role in localStorage:
```javascript
JSON.parse(localStorage.getItem('user')).role
```

---

### 🔴 Assignment Issues

#### Issue: "Can't submit assignment"
**Solution:**
- Make sure you filled in the content
- Check if assignment exists
- Verify you haven't already submitted

#### Issue: "Can't grade submission"
**Solution:**
- Make sure you're logged in as teacher
- Verify submission exists
- Enter both marks and feedback

---

### 🔴 Quiz Issues

#### Issue: "Can't create quiz"
**Solution:**
- Add at least one question
- Fill all question fields
- Select correct answer for each question

#### Issue: "Leaderboard empty"
**Solution:**
- Students need to take quizzes first
- Check if quizzes exist
- Verify quiz submissions are working

---

### 🔴 Performance Issues

#### Issue: "App is slow"
**Solution:**
- Check internet connection
- Clear browser cache
- Close unnecessary tabs
- Restart backend server

#### Issue: "Page not loading"
**Solution:**
- Check if backend is running
- Verify MongoDB connection
- Check browser console for errors
- Try hard refresh (Ctrl + Shift + R)

---

## 🛠️ Debugging Tips

### Check Backend Logs
```bash
# Backend terminal shows all API requests
# Look for error messages
# Check MongoDB connection status
```

### Check Browser Console
```bash
# Press F12 in browser
# Go to Console tab
# Look for red error messages
# Check Network tab for failed requests
```

### Verify API Endpoints
```bash
# Test backend directly
# Open browser and go to:
http://localhost:5000

# Should show: {"message":"E-Learning Platform API"}
```

### Check Database
```bash
# Login to MongoDB Atlas
# Go to Collections
# Verify data is being saved
```

---

## 📞 Still Having Issues?

### Checklist:
- [ ] Backend is running (port 5000)
- [ ] Frontend is running (port 3000)
- [ ] MongoDB is connected
- [ ] Admin account created
- [ ] .env file exists in backend
- [ ] All npm packages installed
- [ ] Internet connection working
- [ ] Browser cache cleared

### Quick Reset:
```bash
# Stop all servers
# Clear everything
localStorage.clear() # In browser console

# Restart backend
cd backend
npm run dev

# Restart frontend
cd e-learning
npm start

# Login again
```

---

## 🔍 Common Error Messages

### "Cannot read property 'map' of undefined"
**Cause**: Data not loaded yet
**Solution**: Add loading state or check if data exists

### "401 Unauthorized"
**Cause**: Not logged in or token expired
**Solution**: Login again

### "403 Forbidden"
**Cause**: Insufficient permissions
**Solution**: Check user role

### "404 Not Found"
**Cause**: Wrong API endpoint or resource doesn't exist
**Solution**: Verify URL and check if resource exists

### "500 Internal Server Error"
**Cause**: Backend error
**Solution**: Check backend logs for details

---

## ✅ Verification Steps

### Test Backend:
```bash
# Should see these messages:
MongoDB connected
Server running on port 5000
```

### Test Frontend:
```bash
# Should see:
Compiled successfully!
webpack compiled with 0 warnings
```

### Test Login:
1. Go to http://localhost:3000
2. Click Login
3. Enter: admin@school.com / admin123
4. Should redirect to admin dashboard

---

**If none of these solutions work, check the browser console and backend terminal for specific error messages!**
