import { useState, useEffect, useRef, useCallback } from 'react';

export default function useChatLogic(contactId) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [unreadMap, setUnreadMap] = useState({});
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const token = localStorage.getItem('token');

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages]);

  useEffect(() => {
    if (!contactId) return;
    fetchMessages(contactId);
    markAsRead(contactId);
    const interval = setInterval(() => {
      fetchMessages(contactId);
      fetchUnreadBySender();
    }, 3000);
    return () => clearInterval(interval);
  }, [contactId]);

  const fetchMessages = async (id) => {
    if (!id) return;
    try {
      const res = await fetch(`http://localhost:5000/api/messages/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setMessages(data.messages || []);
    } catch (e) { console.error(e); }
  };

  const fetchUnreadBySender = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/messages/unread/by-sender', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setUnreadMap(data.unreadBySender || {});
    } catch (e) { console.error(e); }
  };

  const markAsRead = async (userId) => {
    try {
      await fetch(`http://localhost:5000/api/messages/read/${userId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      setUnreadMap(prev => { const n = { ...prev }; delete n[userId]; return n; });
    } catch (e) { console.error(e); }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { alert('File must be under 50MB'); return; }
    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      setFilePreview({ type: 'image', url: URL.createObjectURL(file), name: file.name });
    } else if (file.type.startsWith('video/')) {
      setFilePreview({ type: 'video', url: URL.createObjectURL(file), name: file.name });
    } else {
      setFilePreview({ type: 'file', name: file.name, size: file.size });
    }
    e.target.value = '';
  };

  const clearFile = () => {
    if (filePreview?.url) URL.revokeObjectURL(filePreview.url);
    setSelectedFile(null);
    setFilePreview(null);
  };

  const sendMessage = async (receiverId) => {
    if ((!newMessage.trim() && !selectedFile) || !receiverId || sending) return;
    setSending(true);
    try {
      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('receiverId', receiverId);
        if (newMessage.trim()) formData.append('message', newMessage.trim());
        await fetch('http://localhost:5000/api/messages/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        });
        clearFile();
      } else {
        await fetch('http://localhost:5000/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ receiverId, message: newMessage.trim() })
        });
      }
      setNewMessage('');
      fetchMessages(receiverId);
    } catch (e) { console.error(e); }
    finally { setSending(false); }
  };

  const formatTime = (date) => new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const formatDate = (date) => {
    const d = new Date(date);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return 'Today';
    const y = new Date(today); y.setDate(today.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    return d.toLocaleDateString();
  };
  const formatSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  const groupedMessages = messages.reduce((g, msg) => {
    const label = formatDate(msg.createdAt);
    if (!g[label]) g[label] = [];
    g[label].push(msg);
    return g;
  }, {});

  return {
    messages, newMessage, setNewMessage, sending,
    unreadMap, fetchUnreadBySender,
    selectedFile, filePreview, fileInputRef,
    handleFileSelect, clearFile, sendMessage,
    messagesEndRef, groupedMessages,
    formatTime, formatSize, uploadProgress
  };
}
