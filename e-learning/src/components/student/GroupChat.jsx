import React, { useState, useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import '../student/Chat.css';
import './GroupChat.css';

const BASE = 'http://localhost:5000';

export default function GroupChat({ backPath = '/student' }) {
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [showCreate, setShowCreate] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [groupForm, setGroupForm] = useState({ name: '', description: '', memberIds: [] });
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [search, setSearch] = useState('');
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const inputRef = useRef(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setCurrentUser(user);
    fetchGroups();
    fetchUnreadCounts();
    fetchAllUsers();
  }, []);

  useEffect(() => {
    if (!selectedGroup) return;
    fetchMessages(selectedGroup._id);
    const interval = setInterval(() => {
      fetchMessages(selectedGroup._id);
      fetchUnreadCounts();
    }, 3000);
    return () => clearInterval(interval);
  }, [selectedGroup]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchGroups = async () => {
    try {
      const res = await fetch(`${BASE}/api/groups`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setGroups(data.groups || []);
    } catch (e) { console.error(e); }
  };

  const fetchAllUsers = async () => {
    try {
      const res = await fetch(`${BASE}/api/groups/users`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setAllUsers(data.users || []);
    } catch (e) { console.error(e); }
  };

  const fetchMessages = async (groupId) => {
    try {
      const res = await fetch(`${BASE}/api/groups/${groupId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setMessages(data.messages || []);
    } catch (e) { console.error(e); }
  };

  const fetchUnreadCounts = async () => {
    try {
      const res = await fetch(`${BASE}/api/groups/unread/counts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setUnreadCounts(data.counts || {});
    } catch (e) { console.error(e); }
  };

  const handleSelectGroup = (group) => {
    setSelectedGroup(group);
    setMessages([]);
    setUnreadCounts(prev => { const n = { ...prev }; delete n[group._id]; return n; });
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedFile) || !selectedGroup || sending) return;
    setSending(true);
    try {
      if (selectedFile) {
        const fd = new FormData();
        fd.append('file', selectedFile);
        if (newMessage.trim()) fd.append('message', newMessage.trim());
        await fetch(`${BASE}/api/groups/${selectedGroup._id}/upload`, {
          method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd
        });
        clearFile();
      } else {
        await fetch(`${BASE}/api/groups/${selectedGroup._id}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ message: newMessage.trim() })
        });
      }
      setNewMessage('');
      fetchMessages(selectedGroup._id);
    } catch (e) { console.error(e); }
    finally { setSending(false); }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { alert('File must be under 50MB'); return; }
    setSelectedFile(file);
    if (file.type.startsWith('image/')) setFilePreview({ type: 'image', url: URL.createObjectURL(file), name: file.name });
    else if (file.type.startsWith('video/')) setFilePreview({ type: 'video', url: URL.createObjectURL(file), name: file.name });
    else setFilePreview({ type: 'file', name: file.name, size: file.size });
    e.target.value = '';
  };

  const clearFile = () => {
    if (filePreview?.url) URL.revokeObjectURL(filePreview.url);
    setSelectedFile(null); setFilePreview(null);
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupForm.name.trim()) { alert('Group name is required'); return; }
    if (groupForm.memberIds.length === 0) { alert('Add at least one member'); return; }
    try {
      const res = await fetch(`${BASE}/api/groups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(groupForm)
      });
      const data = await res.json();
      if (!res.ok) { alert(data.message); return; }
      setGroups(prev => [data.group, ...prev]);
      setGroupForm({ name: '', description: '', memberIds: [] });
      setShowCreate(false);
      setSelectedGroup(data.group);
    } catch (e) { console.error(e); }
  };

  const toggleMember = (id) => {
    setGroupForm(prev => ({
      ...prev,
      memberIds: prev.memberIds.includes(id)
        ? prev.memberIds.filter(m => m !== id)
        : [...prev.memberIds, id]
    }));
  };

  const handleLeave = async () => {
    if (!window.confirm('Leave this group?')) return;
    try {
      await fetch(`${BASE}/api/groups/${selectedGroup._id}/members/${currentUser.id}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${token}` }
      });
      setGroups(prev => prev.filter(g => g._id !== selectedGroup._id));
      setSelectedGroup(null);
    } catch (e) { console.error(e); }
  };

  const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
  const formatTime = (date) => new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const formatDate = (date) => {
    const d = new Date(date), today = new Date();
    if (d.toDateString() === today.toDateString()) return 'Today';
    const y = new Date(today); y.setDate(today.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    return d.toLocaleDateString();
  };
  const formatSize = (b) => !b ? '' : b < 1024 ? `${b}B` : b < 1048576 ? `${(b/1024).toFixed(1)}KB` : `${(b/1048576).toFixed(1)}MB`;

  const groupedMessages = messages.reduce((g, msg) => {
    const label = formatDate(msg.createdAt);
    if (!g[label]) g[label] = [];
    g[label].push(msg);
    return g;
  }, {});

  const filteredGroups = groups.filter(g => g.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="chat-page">
      {/* SIDEBAR */}
      <div className="chat-sidebar">
        <div className="chat-sidebar-header" style={{ background: 'linear-gradient(135deg,#7c3aed,#6d28d9)' }}>
          <h2>👥 Groups</h2>
          <button className="gc-create-btn" onClick={() => setShowCreate(true)} title="Create Group">+</button>
        </div>
        <div className="chat-search-bar">
          <span className="search-icon">🔍</span>
          <input type="text" placeholder="Search groups..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="chat-contacts">
          {filteredGroups.length === 0 && (
            <div className="no-contacts">
              No groups yet.<br />
              <button className="gc-new-link" onClick={() => setShowCreate(true)}>Create one →</button>
            </div>
          )}
          {filteredGroups.map(group => {
            const unread = unreadCounts[group._id] || 0;
            return (
              <div key={group._id}
                className={`contact-item ${selectedGroup?._id === group._id ? 'active' : ''}`}
                onClick={() => handleSelectGroup(group)}>
                <div className="contact-avatar gc-avatar">
                  {group.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="contact-info">
                  <div className="contact-name">{group.name}</div>
                  <div className="contact-sub">{group.members?.length} members</div>
                </div>
                {unread > 0 && <span className="unread-badge">{unread}</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* MAIN */}
      <div className="chat-main">
        {!selectedGroup ? (
          <div className="chat-empty-state">
            <div className="empty-icon">👥</div>
            <h3>Group Chats</h3>
            <p>Select a group or create a new one to start chatting</p>
            <button className="gc-create-big-btn" onClick={() => setShowCreate(true)}>+ Create Group</button>
          </div>
        ) : (
          <>
            <div className="chat-main-header">
              <div className="contact-avatar gc-avatar" style={{ width: 44, height: 44, fontSize: 16 }}>
                {selectedGroup.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="chat-header-info">
                <h3>{selectedGroup.name}</h3>
                <span className="online-status">{selectedGroup.members?.length} members</span>
              </div>
              <div className="gc-header-actions">
                <button className="gc-icon-btn" onClick={() => setShowMembers(true)} title="Members">👥</button>
                <button className="gc-icon-btn leave" onClick={handleLeave} title="Leave group">🚪</button>
              </div>
            </div>

            <div className="chat-messages-area">
              {messages.length === 0 ? (
                <div className="chat-no-messages">
                  <div className="no-msg-icon">💬</div>
                  <p>No messages yet. Say hello!</p>
                </div>
              ) : (
                Object.entries(groupedMessages).map(([label, msgs]) => (
                  <div key={label}>
                    <div className="date-divider"><span>{label}</span></div>
                    {msgs.map(msg => {
                      const isMine = msg.senderId?._id === currentUser?.id || msg.senderId?._id === currentUser?._id;
                      return (
                        <div key={msg._id} className={`msg-row ${isMine ? 'mine' : 'theirs'}`}>
                          {!isMine && (
                            <div className="msg-avatar gc-msg-avatar" title={msg.senderId?.name}>
                              {getInitials(msg.senderId?.name)}
                            </div>
                          )}
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: isMine ? 'flex-end' : 'flex-start', maxWidth: '65%' }}>
                            {!isMine && (
                              <span className="gc-sender-name">{msg.senderId?.name}
                                <span className="gc-sender-role">{msg.senderId?.role}</span>
                              </span>
                            )}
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

            {filePreview && (
              <div className="chat-file-preview">
                {filePreview.type === 'image' && <img src={filePreview.url} alt="preview" className="preview-img" />}
                {filePreview.type === 'video' && <video src={filePreview.url} className="preview-video" controls />}
                {filePreview.type === 'file' && (
                  <div className="preview-file">
                    <span className="preview-file-icon">📎</span>
                    <span className="preview-file-name">{filePreview.name}</span>
                    <span className="preview-file-size">{formatSize(selectedFile?.size)}</span>
                  </div>
                )}
                <button className="preview-remove" onClick={clearFile}>✕</button>
              </div>
            )}

            <form className="chat-input-bar" onSubmit={handleSend}>
              <input type="file" ref={fileInputRef} onChange={handleFileSelect} style={{ display: 'none' }}
                accept="image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.txt,.zip" />
              <button type="button" className="attach-btn" onClick={() => fileInputRef.current?.click()}>📎</button>
              <input ref={inputRef} type="text" value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); } }}
                placeholder={filePreview ? 'Add a caption...' : `Message ${selectedGroup.name}...`}
                autoComplete="off" />
              <button type="submit" className="send-btn"
                disabled={(!newMessage.trim() && !selectedFile) || sending}>
                {sending ? '···' : '➤'}
              </button>
            </form>
          </>
        )}
      </div>

      {/* CREATE GROUP MODAL */}
      {showCreate && (
        <div className="gc-modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="gc-modal" onClick={e => e.stopPropagation()}>
            <div className="gc-modal-header">
              <h3>Create Group</h3>
              <button className="gc-modal-close" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateGroup} className="gc-modal-body">
              <div className="form-group">
                <label>Group Name</label>
                <input type="text" placeholder="e.g. Math Study Group"
                  value={groupForm.name} onChange={e => setGroupForm({ ...groupForm, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Description (optional)</label>
                <input type="text" placeholder="What's this group about?"
                  value={groupForm.description} onChange={e => setGroupForm({ ...groupForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Add Members ({groupForm.memberIds.length} selected)</label>
                <div className="gc-members-list">
                  {allUsers.map(u => (
                    <label key={u._id} className={`gc-member-option ${groupForm.memberIds.includes(u._id) ? 'selected' : ''}`}>
                      <input type="checkbox" checked={groupForm.memberIds.includes(u._id)}
                        onChange={() => toggleMember(u._id)} style={{ display: 'none' }} />
                      <div className="gc-member-avatar">{getInitials(u.name)}</div>
                      <div className="gc-member-info">
                        <span className="gc-member-name">{u.name}</span>
                        <span className="gc-member-role">{u.role}{u.class ? ` · ${u.class}` : ''}</span>
                      </div>
                      {groupForm.memberIds.includes(u._id) && <span className="gc-check">✓</span>}
                    </label>
                  ))}
                </div>
              </div>
              <button type="submit" className="auth-btn" style={{ marginTop: 8 }}>Create Group</button>
            </form>
          </div>
        </div>
      )}

      {/* MEMBERS MODAL */}
      {showMembers && selectedGroup && (
        <div className="gc-modal-overlay" onClick={() => setShowMembers(false)}>
          <div className="gc-modal" onClick={e => e.stopPropagation()}>
            <div className="gc-modal-header">
              <h3>👥 {selectedGroup.name}</h3>
              <button className="gc-modal-close" onClick={() => setShowMembers(false)}>✕</button>
            </div>
            <div className="gc-modal-body">
              {selectedGroup.description && <p className="gc-group-desc">{selectedGroup.description}</p>}
              <p className="gc-members-count">{selectedGroup.members?.length} members</p>
              <div className="gc-members-list">
                {selectedGroup.members?.map(m => (
                  <div key={m._id || m} className="gc-member-option" style={{ cursor: 'default' }}>
                    <div className="gc-member-avatar">{getInitials(m.name || '?')}</div>
                    <div className="gc-member-info">
                      <span className="gc-member-name">{m.name || 'Unknown'}</span>
                      <span className="gc-member-role">{m.role}{m.class ? ` · ${m.class}` : ''}</span>
                    </div>
                    {selectedGroup.admins?.some(a => (a._id || a).toString() === (m._id || m).toString()) && (
                      <span className="gc-admin-badge">Admin</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
