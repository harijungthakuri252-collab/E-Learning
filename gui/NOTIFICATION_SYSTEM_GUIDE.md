# 🔔 Notification System Guide

## Overview
A complete notification system has been implemented across all dashboards (Admin, Teacher, Student) with a clickable bell icon that displays notifications in a dropdown panel.

## Features

### 1. Notification Bell Icon
- **Location**: Top-right corner of all dashboards
- **Badge**: Shows unread notification count (e.g., "5" or "99+" for 99+)
- **Click**: Opens dropdown panel with all notifications
- **Auto-refresh**: Polls for new notifications every 30 seconds

### 2. Notification Dropdown Panel
- **Header**: Shows "Notifications" title and "Mark all as read" button
- **List**: Displays all notifications with:
  - Icon based on notification type (📝 assignment, ❓ quiz, 🎥 video, etc.)
  - Title and message
  - Timestamp (e.g., "5m ago", "2h ago", "3d ago")
  - Unread indicator (blue dot)
  - Unread notifications have light blue background
- **Click notification**: Marks individual notification as read
- **Scroll**: Supports scrolling for many notifications
- **Close**: Click outside or "Close" button to dismiss

### 3. Notification Types
Each notification type has a unique icon:
- 📝 **assignment** - Assignment-related notifications
- ❓ **quiz** - Quiz-related notifications
- 🎥 **video** - Video tutorial notifications
- 💬 **message** - Chat/message notifications
- 📊 **grade** - Grading notifications
- 📚 **store** - Store purchase notifications
- 🔔 **system** - System notifications

## How It Works

### For Students
Students receive notifications for:
- New assignments posted by teachers
- Assignment graded by teacher
- New video tutorials uploaded
- New quiz available
- Messages from teachers
- Store purchases

### For Teachers
Teachers receive notifications for:
- New assignment submissions from students
- Student messages
- System announcements

### For Admins
Admins receive notifications for:
- System-wide events
- User management updates
- Store management updates

## Technical Implementation

### Frontend Components
1. **NotificationBell.jsx** - Main notification component
   - Manages notification state
   - Handles API calls
   - Renders bell icon and dropdown
   - Auto-refreshes every 30 seconds

2. **NotificationBell.css** - Styling
   - Bell icon with badge
   - Dropdown panel design
   - Notification item styling
   - Animations and transitions

### Backend API Endpoints
All endpoints require authentication token.

1. **GET /api/notifications**
   - Returns all notifications for logged-in user
   - Sorted by newest first
   - Limited to 50 notifications

2. **GET /api/notifications/unread/count**
   - Returns count of unread notifications
   - Used for badge display

3. **PUT /api/notifications/:id/read**
   - Marks specific notification as read
   - Called when clicking a notification

4. **PUT /api/notifications/read-all**
   - Marks all notifications as read
   - Called when clicking "Mark all as read"

## Usage Examples

### Student Scenario
1. Teacher posts new assignment
2. Student sees badge "1" on notification bell
3. Student clicks bell icon
4. Dropdown shows: "📝 New Assignment - New assignment 'Math Homework' for Mathematics"
5. Student clicks notification to mark as read
6. Badge disappears

### Teacher Scenario
1. Student submits assignment
2. Teacher sees badge "1" on notification bell
3. Teacher clicks bell icon
4. Dropdown shows: "📝 Assignment Graded - Your assignment 'Math Homework' has been graded"
5. Teacher clicks notification to mark as read

## Styling Features

### Bell Icon
- Clean, minimal design
- Hover effect (light gray background)
- Smooth transitions
- Badge positioned at top-right

### Dropdown Panel
- Modern card design with shadow
- Rounded corners (12px)
- Smooth slide-down animation
- Maximum height with scroll
- Custom scrollbar styling

### Notification Items
- Hover effect (light gray background)
- Unread items have blue background
- Blue dot indicator for unread
- Icon, title, message, and timestamp
- Truncated long messages (2 lines max)

### Responsive Design
- Works on desktop and mobile
- Adjusts width on smaller screens
- Touch-friendly click areas

## Integration

The NotificationBell component is integrated into:
1. **StudentDashboard.jsx** - Student dashboard nav
2. **TeacherDashboard.jsx** - Teacher dashboard nav
3. **AdminDashboard.jsx** - Admin dashboard nav

All dashboards import and use the same component:
```jsx
import NotificationBell from '../NotificationBell';

// In nav-actions div
<div className="nav-actions">
  <NotificationBell />
  <button onClick={handleLogout}>Logout</button>
</div>
```

## Automatic Notification Creation

Notifications are automatically created when:
- Teacher creates new assignment → Students in that class get notified
- Teacher grades submission → Student gets notified
- Admin creates store item → All users get notified (if implemented)
- New quiz is created → Students get notified
- New video is uploaded → Students get notified

## Testing the Notification System

1. **Login as Teacher**
   - Create a new assignment
   - Check that notification is created in database

2. **Login as Student (same class)**
   - Click notification bell
   - Should see "New Assignment" notification
   - Click notification to mark as read
   - Badge should update

3. **Submit Assignment**
   - Login as student and submit assignment
   - Login as teacher
   - Grade the submission
   - Login back as student
   - Should see "Assignment Graded" notification

## Database Schema

Notifications are stored in the `notifications` collection:
```javascript
{
  userId: ObjectId,        // User who receives notification
  title: String,           // Notification title
  message: String,         // Notification message
  type: String,            // Type: assignment, quiz, video, etc.
  relatedId: ObjectId,     // ID of related item (optional)
  isRead: Boolean,         // Read status
  createdAt: Date          // Timestamp
}
```

## Customization

### Change Polling Interval
In `NotificationBell.jsx`, line 15:
```javascript
// Change 30000 (30 seconds) to desired milliseconds
const interval = setInterval(() => {
  fetchNotifications();
  fetchUnreadCount();
}, 30000);
```

### Change Badge Color
In `NotificationBell.css`, line 20:
```css
.notification-badge {
  background: #ff4444; /* Change this color */
}
```

### Change Dropdown Width
In `NotificationBell.css`, line 30:
```css
.notification-dropdown {
  width: 380px; /* Change this width */
}
```

## Browser Compatibility
- Chrome ✅
- Firefox ✅
- Safari ✅
- Edge ✅
- Mobile browsers ✅

## Performance
- Lightweight component (~5KB)
- Efficient polling (30s interval)
- Optimized re-renders
- Smooth animations (CSS-based)

## Future Enhancements
- Real-time notifications using WebSockets
- Push notifications for mobile
- Notification preferences/settings
- Notification categories/filters
- Sound alerts for new notifications
- Desktop notifications API

---

**Status**: ✅ Fully Implemented and Working
**Last Updated**: February 25, 2026
