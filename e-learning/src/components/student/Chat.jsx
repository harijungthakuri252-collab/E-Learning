import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useChatLogic from './useChatLogic';
import MessageBubble from './MessageBubble';
import './Chat.css';

export default function Chat() {
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [search, setSearch] = useState('');
  const [loadingTeachers, setLoadingTeachers] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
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
  } = useChatLogic(selectedTeacher?._id);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setCurrentUser(user);
    fetchTeachers();
    fetchUnreadBySender();
  }, []);

  const fetchTeachers = async () => {
    setLoadingTeachers(true);
    try {
      const res = await fetch('http://localhost:5000/api/messages/teachers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setTeachers(data.teachers || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingTeachers(false);
    }
  };

  const handleSelect = (teacher) => {
    setSelectedTeacher(teacher);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleSend = (e) => {
    e.preventDefault();
    sendMessage(selectedTeacher?._id);
    // Clear typing indicator on send
    setIsTyping(false);
    clearTimeout(typingTimerRef.current);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  // Show typing indicator while user is typing
  const handleInputChange = (e) => {
    setNewMessage(e.target.value);
    setIsTyping(true);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => setIsTyping(false), 1500);
  };

  const getInitials = (name) =>
    name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  const filtered = teachers.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.subjects?.join(' ').toLowerCase().includes(search.toLowerCase())
  );

  const lastMsg = (teacher) => {
    if (selectedTeacher?._id === teacher._id && messages.length > 0) {
      const last = messages[messages.length - 1];
      if (last.attachment) {
        if (last.attachment.fileType === 'image') return '📷 Photo';
        if (last.attachment.fileType === 'video') return '🎥 Video';
        return '📎 File';
      }
      return last.message?.substring(0, 30) || '';
    }
    return teacher.subjects?.slice(0, 2).join(', ') || 'Teacher';
  };

  const totalUnread = Object.values(unreadMap).reduce((a, b) => a + b, 0);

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
            <button className="msn-back-btn" onClick={() => navigate('/student')} title="Back to Dashboard">
              ←
            </button>
          </div>
          <div className="msn-search-wrap">
            <span className="msn-search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search teachers..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className="msn-search-clear" onClick={() => setSearch('')}>✕</button>
            )}
          </div>
        </div>

        <div className="msn-contacts">
          {loadingTeachers ? (
            /* Skeleton loading */
            [1, 2, 3].map(i => (
              <div key={i} className="msn-contact-skeleton">
                <div className="skeleton-avatar"></div>
                <div className="skeleton-info">
                  <div className="skeleton-line short"></div>
                  <div className="skeleton-line long"></div>
                </div>
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="msn-no-contacts">
              <span>👨‍🏫</span>
              <p>{search ? 'No teachers match your search' : 'No teachers available'}</p>
            </div>
          ) : (
            filtered.map(teacher => {
              const unread = unreadMap[teacher._id] || 0;
              const isActive = selectedTeacher?._id === teacher._id;
              return (
                <div
                  key={teacher._id}
                  className={`msn-contact ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelect(teacher)}
                >
                  <div className="msn-avatar-wrap">
                    <div className="msn-avatar">{getInitials(teacher.name)}</div>
                    <div className="msn-online-dot" />
                  </div>
                  <div className="msn-contact-info">
                    <div className="msn-contact-name-row">
                      <span className="msn-contact-name">{teacher.name}</span>
                    </div>
                    <div className={`msn-contact-preview ${unread > 0 ? 'unread' : ''}`}>
                      {lastMsg(teacher)}
                    </div>
                  </div>
                  <div className="msn-contact-right">
                    {unread > 0 && (
                      <div className="msn-unread-dot">{unread > 9 ? '9+' : unread}</div>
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
        {!selectedTeacher ? (
          <div className="msn-empty">
            <div className="msn-empty-icon">💬</div>
            <h3>Your Messages</h3>
            <p>Select a teacher from the list to start a conversation</p>
            {teachers.length === 0 && !loadingTeachers && (
              <p className="msn-empty-hint">No teachers are available yet</p>
            )}
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="msn-chat-header">
              <div className="msn-header-avatar">
                {getInitials(selectedTeacher.name)}
                <div className="msn-header-online" />
              </div>
              <div className="msn-header-info">
                <div className="msn-header-name">{selectedTeacher.name}</div>
                <div className="msn-header-status">
                  {selectedTeacher.subjects?.length > 0
                    ? `📚 ${selectedTeacher.subjects.slice(0, 2).join(', ')}`
                    : '● Active now'}
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="msn-messages">
              {messages.length === 0 ? (
                <div className="msn-no-msgs">
                  <div className="msn-no-msgs-icon">👋</div>
                  <p>Say hello to {selectedTeacher.name}!</p>
                  <p className="msn-no-msgs-hint">Messages are private between you and your teacher</p>
                </div>
              ) : (
                Object.entries(groupedMessages).map(([label, msgs]) => (
                  <div key={label}>
                    <div className="msn-date-divider"><span>{label}</span></div>
                    {msgs.map((msg, idx) => {
                      const isMine = msg.senderId?._id === currentUser?.id || msg.senderId === currentUser?.id;
                      const prevMsg = msgs[idx - 1];
                      const prevIsMine = prevMsg
                        ? (prevMsg.senderId?._id === currentUser?.id || prevMsg.senderId === currentUser?.id)
                        : null;
                      const showAvatar = !isMine && prevIsMine !== false;
                      return (
                        <div key={msg._id} className={`msn-msg-row ${isMine ? 'mine' : 'theirs'}`}>
                          {!isMine && (
                            <div className="msn-msg-avatar" style={{ opacity: showAvatar ? 1 : 0 }}>
                              {getInitials(selectedTeacher.name)}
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
                <button className="msn-preview-remove" onClick={clearFile} title="Remove file">✕</button>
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
                  {sending ? (
                    <span className="send-spinner"></span>
                  ) : (
                    '➤'
                  )}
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
