import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useChatLogic from '../student/useChatLogic';
import MessageBubble from '../student/MessageBubble';
import '../student/Chat.css';

export default function TeacherChat() {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [search, setSearch] = useState('');
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [filterClass, setFilterClass] = useState('all');
  const inputRef = useRef(null);
  const typingTimerRef = useRef(null);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const {
    messages, newMessage, setNewMessage, sending,
    unreadMap, fetchUnreadBySender,
    selectedFile, filePreview, fileInputRef,
    handleFileSelect, clearFile, sendMessage,
    messagesEndRef, groupedMessages,
    formatTime, formatSize
  } = useChatLogic(selectedStudent?._id);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setCurrentUser(user);
    fetchStudents();
    fetchUnreadBySender();
  }, []);

  const fetchStudents = async () => {
    setLoadingStudents(true);
    try {
      const res = await fetch('http://localhost:5000/api/messages/students', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setStudents(data.students || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleSelect = (student) => {
    setSelectedStudent(student);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleSend = (e) => {
    e.preventDefault();
    sendMessage(selectedStudent?._id);
    clearTimeout(typingTimerRef.current);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  const handleInputChange = (e) => {
    setNewMessage(e.target.value);
  };

  const getInitials = (name) =>
    name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  const totalUnread = Object.values(unreadMap).reduce((a, b) => a + b, 0);

  // Get unique classes for filter
  const uniqueClasses = [...new Set(students.map(s => s.class).filter(Boolean))].sort();

  // Filter students by search + class
  const filtered = students.filter(s => {
    const matchSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.class?.toLowerCase().includes(search.toLowerCase());
    const matchClass = filterClass === 'all' || s.class === filterClass;
    return matchSearch && matchClass;
  });

  // Sort: unread first, then alphabetical
  const sorted = [...filtered].sort((a, b) => {
    const ua = unreadMap[a._id] || 0;
    const ub = unreadMap[b._id] || 0;
    if (ub !== ua) return ub - ua;
    return a.name.localeCompare(b.name);
  });

  const lastMsg = (student) => {
    if (selectedStudent?._id === student._id && messages.length > 0) {
      const last = messages[messages.length - 1];
      if (last.attachment) {
        if (last.attachment.fileType === 'image') return '📷 Photo';
        if (last.attachment.fileType === 'video') return '🎥 Video';
        return '📎 File';
      }
      return last.message?.substring(0, 30) || '';
    }
    return student.class
      ? `Class ${student.class}${student.section ? ' · ' + student.section : ''}`
      : 'Student';
  };

  return (
    <div className="msn-root">
      {/* ── SIDEBAR ── */}
      <div className="msn-sidebar">
        <div className="msn-sidebar-top">
          <div className="msn-sidebar-title-row">
            <div className="msn-title-group">
              <span className="msn-sidebar-title">Messages</span>
              {totalUnread > 0 && (
                <span className="msn-total-unread">{totalUnread}</span>
              )}
            </div>
            <button
              className="msn-back-btn"
              onClick={() => navigate('/teacher')}
              title="Back to Dashboard"
            >
              ←
            </button>
          </div>

          {/* Search */}
          <div className="msn-search-wrap">
            <span className="msn-search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search students..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className="msn-search-clear" onClick={() => setSearch('')}>✕</button>
            )}
          </div>

          {/* Class filter chips */}
          {uniqueClasses.length > 0 && (
            <div className="msn-class-filter">
              <button
                className={`msn-class-chip ${filterClass === 'all' ? 'active' : ''}`}
                onClick={() => setFilterClass('all')}
              >
                All
              </button>
              {uniqueClasses.map(cls => (
                <button
                  key={cls}
                  className={`msn-class-chip ${filterClass === cls ? 'active' : ''}`}
                  onClick={() => setFilterClass(cls)}
                >
                  {cls}
                </button>
              ))}
            </div>
          )}

          {/* Student count */}
          {!loadingStudents && (
            <div className="msn-student-count">
              {sorted.length} student{sorted.length !== 1 ? 's' : ''}
              {filterClass !== 'all' && ` in Class ${filterClass}`}
            </div>
          )}
        </div>

        <div className="msn-contacts">
          {loadingStudents ? (
            [1, 2, 3, 4].map(i => (
              <div key={i} className="msn-contact-skeleton">
                <div className="skeleton-avatar"></div>
                <div className="skeleton-info">
                  <div className="skeleton-line short"></div>
                  <div className="skeleton-line long"></div>
                </div>
              </div>
            ))
          ) : sorted.length === 0 ? (
            <div className="msn-no-contacts">
              <span>👨‍🎓</span>
              <p>{search ? 'No students match your search' : 'No students available'}</p>
            </div>
          ) : (
            sorted.map(student => {
              const unread = unreadMap[student._id] || 0;
              const isActive = selectedStudent?._id === student._id;
              return (
                <div
                  key={student._id}
                  className={`msn-contact ${isActive ? 'active' : ''} ${unread > 0 ? 'has-unread' : ''}`}
                  onClick={() => handleSelect(student)}
                >
                  <div className="msn-avatar-wrap">
                    <div
                      className="msn-avatar"
                      style={{ background: 'linear-gradient(135deg,#059669,#10b981)' }}
                    >
                      {getInitials(student.name)}
                    </div>
                    <div className="msn-online-dot" />
                  </div>
                  <div className="msn-contact-info">
                    <div className="msn-contact-name-row">
                      <span className="msn-contact-name">{student.name}</span>
                    </div>
                    <div className={`msn-contact-preview ${unread > 0 ? 'unread' : ''}`}>
                      {lastMsg(student)}
                    </div>
                  </div>
                  <div className="msn-contact-right">
                    {unread > 0 && (
                      <div className="msn-unread-dot">{unread > 9 ? '9+' : unread}</div>
                    )}
                    {student.class && (
                      <span className="msn-class-tag">
                        {student.class}{student.section ? student.section : ''}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── MAIN ── */}
      <div className="msn-main">
        {!selectedStudent ? (
          <div className="msn-empty">
            <div className="msn-empty-icon">💬</div>
            <h3>Student Messages</h3>
            <p>Select a student to view and reply to their messages</p>
            {!loadingStudents && students.length > 0 && (
              <p className="msn-empty-hint">
                {totalUnread > 0
                  ? `You have ${totalUnread} unread message${totalUnread > 1 ? 's' : ''}`
                  : `${students.length} student${students.length > 1 ? 's' : ''} in your list`}
              </p>
            )}
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="msn-chat-header">
              <div
                className="msn-header-avatar"
                style={{ background: 'linear-gradient(135deg,#059669,#10b981)' }}
              >
                {getInitials(selectedStudent.name)}
                <div className="msn-header-online" />
              </div>
              <div className="msn-header-info">
                <div className="msn-header-name">{selectedStudent.name}</div>
                <div className="msn-header-status">
                  {selectedStudent.class
                    ? `🎓 Class ${selectedStudent.class}${selectedStudent.section ? ' · Section ' + selectedStudent.section : ''}`
                    : '● Student'}
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="msn-messages">
              {messages.length === 0 ? (
                <div className="msn-no-msgs">
                  <div className="msn-no-msgs-icon">👋</div>
                  <p>No messages yet with {selectedStudent.name}</p>
                  <p className="msn-no-msgs-hint">Send a message to start the conversation</p>
                </div>
              ) : (
                Object.entries(groupedMessages).map(([label, msgs]) => (
                  <div key={label}>
                    <div className="msn-date-divider"><span>{label}</span></div>
                    {msgs.map((msg, idx) => {
                      const isMine =
                        msg.senderId?._id === currentUser?.id ||
                        msg.senderId === currentUser?.id;
                      const prevMsg = msgs[idx - 1];
                      const prevIsMine = prevMsg
                        ? (prevMsg.senderId?._id === currentUser?.id || prevMsg.senderId === currentUser?.id)
                        : null;
                      const showAvatar = !isMine && prevIsMine !== false;
                      return (
                        <div key={msg._id} className={`msn-msg-row ${isMine ? 'mine' : 'theirs'}`}>
                          {!isMine && (
                            <div
                              className="msn-msg-avatar"
                              style={{
                                background: 'linear-gradient(135deg,#059669,#10b981)',
                                opacity: showAvatar ? 1 : 0
                              }}
                            >
                              {getInitials(selectedStudent.name)}
                            </div>
                          )}
                          <div className="msn-bubble-wrap">
                            <MessageBubble msg={msg} isMine={isMine} formatTime={formatTime} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* File preview */}
            {filePreview && (
              <div className="msn-file-preview">
                {filePreview.type === 'image' && (
                  <img src={filePreview.url} alt="preview" className="msn-preview-img" />
                )}
                {filePreview.type === 'video' && (
                  <video src={filePreview.url} className="msn-preview-video" controls />
                )}
                {filePreview.type === 'file' && (
                  <div className="msn-preview-file">
                    <span>📎</span>
                    <div>
                      <span className="preview-file-name">{filePreview.name}</span>
                      <span className="preview-file-size">{formatSize(selectedFile?.size)}</span>
                    </div>
                  </div>
                )}
                <button className="msn-preview-remove" onClick={clearFile} title="Remove">✕</button>
              </div>
            )}

            {/* Input bar */}
            <form className="msn-input-bar" onSubmit={handleSend}>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                style={{ display: 'none' }}
                accept="image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.txt,.zip,.py,.js,.java,.c,.cpp"
              />
              <button
                type="button"
                className="msn-input-action"
                onClick={() => fileInputRef.current?.click()}
                title="Attach file"
              >
                📎
              </button>
              <div className="msn-input-wrap">
                <input
                  ref={inputRef}
                  type="text"
                  value={newMessage}
                  onChange={handleInputChange}
                  onKeyDown={handleKey}
                  placeholder={filePreview ? 'Add a caption...' : 'Type a message...'}
                  autoComplete="off"
                  disabled={sending}
                />
              </div>
              {(newMessage.trim() || selectedFile) ? (
                <button
                  type="submit"
                  className="msn-send-btn"
                  disabled={sending}
                  aria-label="Send message"
                >
                  {sending ? <span className="send-spinner"></span> : '➤'}
                </button>
              ) : (
                <button type="button" className="msn-input-action" title="Like">👍</button>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
}
