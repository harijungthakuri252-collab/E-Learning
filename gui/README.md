# 🎓 E-Learning Platform

A comprehensive e-learning management system built with React, Node.js, Express, and MongoDB. Features role-based access control for admins, teachers, and students with complete content management capabilities.

## 🌟 Features

### Admin Features
- 🏫 School structure management (classes, sections, subjects)
- 👥 User management with role-based assignments
- 📚 Store management for learning materials
- 📊 Complete system oversight

### Teacher Features
- 🎥 Video tutorial management (upload or YouTube URLs)
- 📝 Assignment creation and grading
- ❓ Quiz creation with multiple-choice questions
- 🗑️ Delete own content
- 📋 View student submissions
- 🎯 Target specific classes and subjects

### Student Features
- 📖 View and submit assignments
- 🎬 Watch video tutorials
- ✅ Take quizzes and view results
- 🏆 Leaderboard rankings
- 💬 Chat with teachers
- 🛒 Purchase learning materials from store
- 🔍 Filter content by subject

### System Features
- 🔔 Real-time notifications
- 🔐 JWT-based authentication
- 📱 Responsive design
- ♿ Accessibility compliant
- 🎨 Modern UI/UX
- 📊 Content filtering by class subjects

## 🛠️ Tech Stack

### Frontend
- React.js
- React Router
- CSS3
- Fetch API

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- JWT for authentication
- Multer for file uploads
- Bcrypt for password hashing

### Database
- MongoDB Atlas

## 📋 Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- MongoDB Atlas account
- Git

## 🚀 Installation

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/e-learning-platform.git
cd e-learning-platform
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
PORT=5000
```

Start the backend server:

```bash
npm start
```

Backend will run on `http://localhost:5000`

### 3. Frontend Setup

```bash
cd e-learning
npm install
```

Start the frontend:

```bash
npm start
```

Frontend will run on `http://localhost:3000`

## 📁 Project Structure

```
e-learning-platform/
├── backend/
│   ├── config/          # Configuration files (multer)
│   ├── middleware/      # Authentication middleware
│   ├── models/          # MongoDB models
│   ├── routes/          # API routes
│   ├── uploads/         # Uploaded files
│   ├── utils/           # Utility functions
│   └── server.js        # Entry point
├── e-learning/
│   ├── public/          # Static files
│   └── src/
│       ├── components/  # React components
│       │   ├── admin/   # Admin components
│       │   ├── teacher/ # Teacher components
│       │   └── student/ # Student components
│       ├── App.js       # Main app component
│       └── index.js     # Entry point
└── documentation/       # Project documentation
```

## 🔑 Default Credentials

### Admin Account
```
Email: admin@school.com
Password: admin123
```

**⚠️ Important**: Change these credentials after first login!

## 📖 Usage Guide

### For Admins

1. **Setup School Structure**
   - Login as admin
   - Go to School tab
   - Create classes, sections, and subjects
   - Save the structure

2. **Manage Users**
   - Go to Users tab
   - Create teachers and assign subjects
   - Create students and assign to classes/sections

3. **Manage Store**
   - Add learning materials
   - Set prices and descriptions

### For Teachers

1. **Create Content**
   - Upload videos or provide YouTube URLs
   - Create assignments with due dates
   - Create quizzes with questions

2. **Manage Submissions**
   - View student submissions
   - Grade assignments
   - Provide feedback

3. **Delete Content**
   - Remove your own videos
   - Edit assignments and quizzes

### For Students

1. **Access Content**
   - View assignments for your class subjects
   - Watch video tutorials
   - Take quizzes

2. **Submit Work**
   - Submit assignments with file uploads
   - Take quizzes and see results
   - View your ranking on leaderboard

3. **Interact**
   - Chat with teachers
   - Purchase materials from store
   - Receive notifications

## 🔒 Security Features

- Password hashing with bcrypt
- JWT token authentication
- Role-based access control
- Protected API routes
- Input validation
- File upload restrictions

## 📊 API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - User login

### School Structure
- `GET /api/school-structure` - Get school structure
- `POST /api/school-structure` - Create/update structure (admin)

### Assignments
- `GET /api/assignments` - Get assignments (filtered by role)
- `POST /api/assignments` - Create assignment (teacher)
- `POST /api/assignments/:id/submit` - Submit assignment (student)

### Videos
- `GET /api/videos` - Get videos (filtered by role)
- `POST /api/videos` - Upload video (teacher)
- `DELETE /api/videos/:id` - Delete video (teacher/admin)

### Quizzes
- `GET /api/quizzes` - Get quizzes (filtered by role)
- `POST /api/quizzes` - Create quiz (teacher)
- `POST /api/quizzes/:id/submit` - Submit quiz (student)
- `GET /api/quizzes/leaderboard` - Get leaderboard

### Store
- `GET /api/store` - Get store items
- `POST /api/store` - Add item (admin/teacher)
- `POST /api/store/:id/purchase` - Purchase item (student)

### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark as read

## 🧪 Testing

### Manual Testing Checklist

- [ ] Admin can create school structure
- [ ] Admin can assign users to classes/subjects
- [ ] Teachers can create content
- [ ] Teachers can delete their own videos
- [ ] Students see only their class content
- [ ] Students can submit assignments
- [ ] Students can take quizzes
- [ ] Leaderboard displays correctly
- [ ] Notifications work
- [ ] File uploads work

## 📝 Documentation

Comprehensive documentation is available in the project:

- `START_HERE_PHASE_2.md` - Quick start guide
- `QUICK_START_PHASE_2.md` - Step-by-step setup
- `PHASE_2_COMPLETE_SUMMARY.md` - Full feature overview
- `IMPLEMENTATION_STATUS.md` - Current status

## 🐛 Known Issues

None currently. Please report issues on GitHub.

## 🔄 Updates

### Phase 2 (Latest)
- ✅ School structure management
- ✅ Enhanced user assignments
- ✅ Video deletion functionality
- ✅ Subject-based content filtering
- ✅ Leaderboard integration in quizzes
- ✅ Enhanced UI/UX

### Phase 1
- ✅ Basic authentication
- ✅ Role-based dashboards
- ✅ Content management
- ✅ Notification system
- ✅ Accessibility features

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 👥 Authors

- Your Name - Initial work

## 🙏 Acknowledgments

- MongoDB Atlas for database hosting
- React team for the amazing framework
- Express.js for the backend framework
- All contributors and testers

## 📞 Support

For support, email your-email@example.com or open an issue on GitHub.

## 🚀 Deployment

### Backend Deployment (Heroku/Railway/Render)

1. Set environment variables
2. Update MongoDB connection string
3. Deploy backend

### Frontend Deployment (Vercel/Netlify)

1. Build the project: `npm run build`
2. Deploy the build folder
3. Update API endpoints to production URL

## 📈 Future Enhancements

- [ ] Multi-school support
- [ ] Advanced analytics
- [ ] Mobile app
- [ ] Video conferencing
- [ ] Automated grading
- [ ] Parent portal
- [ ] Attendance tracking
- [ ] Report generation

---

**Made with ❤️ for education**
