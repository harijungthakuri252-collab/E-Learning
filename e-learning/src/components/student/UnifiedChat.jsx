import React, { useState, useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import useChatLogic from './useChatLogic';
import './Chat.css';
import './UnifiedChat.css';

const BASE = 'http://localhost:5000';
const getInitials = (n) => n?.split(' ').map(x => x[0]).join('').toUpperCase().slice(0,2) || '?';
const fmtTime = (d) => new Date(d).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
const fmtDate = (d) => {
  const dt = new Date(d), today = new Date();
  if (dt.toDateString() === today.toDateString()) return 'Today';
  const y = new Date(today); y.setDate(today.getDate()-1);
  if (dt.toDateString() === y.toDateString()) return 'Yesterday';
  return dt.toLocaleDateString();
};
const fmtSize = (b) => !b ? '' : b < 1048576 ? `${(b/1024).toFixed(1)}KB` : `${(b/1048576).toFixed(1)}MB`;

export default function UnifiedChat() {
  const [currentUser, setCurrentUser] = useState(null);
  const [tab, setTab]                 = useState('direct');
  const [search, setSearch]           = useState('');

  // Direct
  const [teachers, setTeachers]               = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  // Groups
  const [groups, setGroups]               = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupMessages, setGroupMessages] = useState([]);
  const [groupUnread, setGroupUnread]     = useState({});
  const [allUsers, setAllUsers]           = useState([]);
  const [showCreate, setShowCreate]       = useState(false);
  const [showMembers, setShowMembers]     = useState(false);
  const [groupForm, setGroupForm]         = useState({ name:'', description:'', memberIds:[] });
  const [groupMsg, setGroupMsg]           = useState('');
  const [groupSending, setGroupSending]   = useState(false);
  const [groupFile, setGroupFile]         = useState(null);
  const [groupFilePrev, setGroupFilePrev] = useState(null);

  const token = localStorage.getItem('token');
  const directInputRef = useRef(null);
  const groupInputRef  = useRef(null);
  const groupFileRef   = useRef(null);
  const groupMsgEnd    = useRef(null);

  const {
    messages, newMessage, setNewMessage, sending,
    selectedFile, filePreview, fileInputRef,
    handleFileSelect, clearFile, sendMessage,
    messagesEndRef, groupedMessages,
  } = useChatLogic(selectedTeacher?._id);

  useEffect(() => {
    const u = JSON.parse(localStorage.getItem('user'));
    setCurrentUser(u);
    fetchTeachers(); fetchGroups(); fetchGroupUnread(); fetchAllUsers();
  }, []);

  useEffect(() => {
    if (!selectedGroup) return;
    fetchGroupMessages(selectedGroup._id);
    const iv = setInterval(() => { fetchGroupMessages(selectedGroup._id); fetchGroupUnread(); }, 3000);
    return () => clearInterval(iv);
  }, [selectedGroup]);

  useEffect(() => { groupMsgEnd.current?.scrollIntoView({ behavior:'smooth' }); }, [groupMessages]);

  const fetchTeachers = async () => {
    try { const r = await fetch(`${BASE}/api/messages/teachers`,{headers:{Authorization:`Bearer ${token}`}}); const d = await r.json(); setTeachers(d.teachers||[]); } catch(e){}
  };
  const fetchGroups = async () => {
    try { const r = await fetch(`${BASE}/api/groups`,{headers:{Authorization:`Bearer ${token}`}}); const d = await r.json(); setGroups(d.groups||[]); } catch(e){}
  };
  const fetchGroupMessages = async (id) => {
    try { const r = await fetch(`${BASE}/api/groups/${id}/messages`,{headers:{Authorization:`Bearer ${token}`}}); const d = await r.json(); setGroupMessages(d.messages||[]); } catch(e){}
  };
  const fetchGroupUnread = async () => {
    try { const r = await fetch(`${BASE}/api/groups/unread/counts`,{headers:{Authorization:`Bearer ${token}`}}); const d = await r.json(); setGroupUnread(d.counts||{}); } catch(e){}
  };
  const fetchAllUsers = async () => {
    try { const r = await fetch(`${BASE}/api/groups/users`,{headers:{Authorization:`Bearer ${token}`}}); const d = await r.json(); setAllUsers(d.users||[]); } catch(e){}
  };

  const selectTeacher = (t) => { setSelectedTeacher(t); setSelectedGroup(null); setTimeout(()=>directInputRef.current?.focus(),100); };
  const selectGroup   = (g) => { setSelectedGroup(g); setSelectedTeacher(null); setGroupUnread(p=>{const n={...p};delete n[g._id];return n;}); setTimeout(()=>groupInputRef.current?.focus(),100); };

  const sendDirect = (e) => { e.preventDefault(); sendMessage(selectedTeacher?._id); };

  const sendGroup = async (e) => {
    e.preventDefault();
    if ((!groupMsg.trim() && !groupFile) || !selectedGroup || groupSending) return;
    setGroupSending(true);
    try {
      if (groupFile) {
        const fd = new FormData(); fd.append('file', groupFile);
        if (groupMsg.trim()) fd.append('message', groupMsg.trim());
        await fetch(`${BASE}/api/groups/${selectedGroup._id}/upload`,{method:'POST',headers:{Authorization:`Bearer ${token}`},body:fd});
        clearGroupFile();
      } else {
        await fetch(`${BASE}/api/groups/${selectedGroup._id}/messages`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({message:groupMsg.trim()})});
      }
      setGroupMsg(''); fetchGroupMessages(selectedGroup._id);
    } catch(e){} finally { setGroupSending(false); }
  };

  const handleGroupFile = (e) => {
    const f = e.target.files[0]; if (!f) return;
    setGroupFile(f);
    if (f.type.startsWith('image/')) setGroupFilePrev({type:'image',url:URL.createObjectURL(f),name:f.name});
    else if (f.type.startsWith('video/')) setGroupFilePrev({type:'video',url:URL.createObjectURL(f),name:f.name});
    else setGroupFilePrev({type:'file',name:f.name,size:f.size});
    e.target.value='';
  };
  const clearGroupFile = () => { if(groupFilePrev?.url) URL.revokeObjectURL(groupFilePrev.url); setGroupFile(null); setGroupFilePrev(null); };

  const createGroup = async (e) => {
    e.preventDefault();
    if (!groupForm.name.trim()) { alert('Group name required'); return; }
    try {
      const r = await fetch(`${BASE}/api/groups`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify(groupForm)});
      const d = await r.json();
      if (!r.ok) { alert(d.message); return; }
      setGroups(p=>[d.group,...p]); setGroupForm({name:'',description:'',memberIds:[]}); setShowCreate(false); selectGroup(d.group);
    } catch(e){}
  };

  const leaveGroup = async () => {
    if (!window.confirm('Leave this group?')) return;
    await fetch(`${BASE}/api/groups/${selectedGroup._id}/members/${currentUser.id}`,{method:'DELETE',headers:{Authorization:`Bearer ${token}`}});
    setGroups(p=>p.filter(g=>g._id!==selectedGroup._id)); setSelectedGroup(null);
  };

  const toggleMember = (id) => setGroupForm(p=>({...p,memberIds:p.memberIds.includes(id)?p.memberIds.filter(m=>m!==id):[...p.memberIds,id]}));

  const groupedGrpMsgs = groupMessages.reduce((acc,msg)=>{
    const l=fmtDate(msg.createdAt); if(!acc[l]) acc[l]=[]; acc[l].push(msg); return acc;
  },{});

  const filteredTeachers = teachers.filter(t=>t.name.toLowerCase().includes(search.toLowerCase()));
  const filteredGroups   = groups.filter(g=>g.name.toLowerCase().includes(search.toLowerCase()));
  const totalGroupUnread = Object.values(groupUnread).reduce((s,v)=>s+v,0);

  return (
    <div className="uc-root">

      {/* ── SIDEBAR ── */}
      <div className="uc-sidebar">
        {/* Header */}
        <div className="uc-sidebar-header">
          <h2 className="uc-sidebar-title">Messages</h2>
          {tab === 'groups' && (
            <button className="uc-new-btn" onClick={()=>setShowCreate(true)} title="New Group">+</button>
          )}
        </div>

        {/* Tab switcher */}
        <div className="uc-tabs">
          <button className={`uc-tab ${tab==='direct'?'active':''}`} onClick={()=>setTab('direct')}>
            💬 Direct
          </button>
          <button className={`uc-tab ${tab==='groups'?'active':''}`} onClick={()=>setTab('groups')}>
            👥 Groups {totalGroupUnread>0 && <span className="uc-tab-badge">{totalGroupUnread}</span>}
          </button>
        </div>

        {/* Search */}
        <div className="uc-search">
          <span>🔍</span>
          <input type="text" placeholder={tab==='direct'?'Search teachers...':'Search groups...'}
            value={search} onChange={e=>setSearch(e.target.value)} />
        </div>

        {/* Contact list */}
        <div className="uc-contacts">
          {tab === 'direct' && (
            filteredTeachers.length === 0
              ? <div className="uc-empty-list">No teachers available</div>
              : filteredTeachers.map(t => (
                <div key={t._id} className={`uc-contact ${selectedTeacher?._id===t._id?'active':''}`}
                  onClick={()=>selectTeacher(t)}>
                  <div className="uc-avatar">{getInitials(t.name)}<div className="uc-online"/></div>
                  <div className="uc-contact-info">
                    <div className="uc-contact-name">{t.name}</div>
                    <div className="uc-contact-sub">{t.subjects?.slice(0,2).join(', ')||'Teacher'}</div>
                  </div>
                </div>
              ))
          )}
          {tab === 'groups' && (
            filteredGroups.length === 0
              ? <div className="uc-empty-list">No groups yet.<br/><button className="uc-link-btn" onClick={()=>setShowCreate(true)}>Create one →</button></div>
              : filteredGroups.map(g => {
                const unread = groupUnread[g._id]||0;
                return (
                  <div key={g._id} className={`uc-contact ${selectedGroup?._id===g._id?'active':''}`}
                    onClick={()=>selectGroup(g)}>
                    <div className="uc-avatar uc-group-avatar">{g.name.slice(0,2).toUpperCase()}</div>
                    <div className="uc-contact-info">
                      <div className="uc-contact-name">
                        {g.isClassGroup && <span className="uc-class-badge">Class</span>}
                        {g.name}
                      </div>
                      <div className="uc-contact-sub">{g.members?.length} members</div>
                    </div>
                    {unread>0 && <span className="uc-unread">{unread}</span>}
                  </div>
                );
              })
          )}
        </div>
      </div>

      {/* ── MAIN PANEL ── */}
      <div className="uc-main">

        {/* Empty state */}
        {!selectedTeacher && !selectedGroup && (
          <div className="uc-empty-state">
            <div className="uc-empty-icon">💬</div>
            <h3>Your Messages</h3>
            <p>Select a teacher for direct chat, or join a group conversation</p>
            <div style={{display:'flex',gap:10,marginTop:16}}>
              <button className="uc-empty-btn" onClick={()=>setTab('direct')}>💬 Direct Chat</button>
              <button className="uc-empty-btn" onClick={()=>{setTab('groups');setShowCreate(true);}}>👥 Create Group</button>
            </div>
          </div>
        )}

        {/* ── DIRECT CHAT ── */}
        {selectedTeacher && (
          <>
            <div className="uc-chat-header">
              <div className="uc-avatar" style={{width:40,height:40,fontSize:15}}>{getInitials(selectedTeacher.name)}<div className="uc-online"/></div>
              <div className="uc-header-info">
                <div className="uc-header-name">{selectedTeacher.name}</div>
                <div className="uc-header-status">● Active now</div>
              </div>
              <div className="uc-header-actions">
                <button className="uc-icon-btn" title="Call">📞</button>
                <button className="uc-icon-btn" title="Video">📹</button>
              </div>
            </div>

            <div className="uc-messages">
              {messages.length===0
                ? <div className="uc-no-msgs"><div>👋</div><p>Say hello to {selectedTeacher.name}!</p></div>
                : Object.entries(groupedMessages).map(([label,msgs])=>(
                  <div key={label}>
                    <div className="uc-date-divider"><span>{label}</span></div>
                    {msgs.map((msg,idx)=>{
                      const isMine = msg.senderId?._id===currentUser?.id||msg.senderId===currentUser?.id;
                      return (
                        <div key={msg._id} className={`uc-msg-row ${isMine?'mine':'theirs'}`}>
                          {!isMine && <div className="uc-msg-avatar">{getInitials(selectedTeacher.name)}</div>}
                          <div className="uc-bubble-wrap">
                            <MessageBubble msg={msg} isMine={isMine} formatTime={fmtTime}/>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              }
              <div ref={messagesEndRef}/>
            </div>

            {filePreview && (
              <div className="uc-file-preview">
                {filePreview.type==='image' && <img src={filePreview.url} alt="preview" className="uc-prev-img"/>}
                {filePreview.type==='video' && <video src={filePreview.url} className="uc-prev-video" controls/>}
                {filePreview.type==='file' && <div className="uc-prev-file"><span>📎</span><span>{filePreview.name}</span></div>}
                <button className="uc-prev-remove" onClick={clearFile}>✕</button>
              </div>
            )}

            <form className="uc-input-bar" onSubmit={sendDirect}>
              <input type="file" ref={fileInputRef} onChange={handleFileSelect} style={{display:'none'}}
                accept="image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.txt,.zip"/>
              <button type="button" className="uc-attach" onClick={()=>fileInputRef.current?.click()}>📎</button>
              <div className="uc-input-wrap">
                <input ref={directInputRef} type="text" value={newMessage}
                  onChange={e=>setNewMessage(e.target.value)}
                  onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendDirect(e);}}}
                  placeholder={filePreview?'Add a caption...':'Message...'}
                  autoComplete="off"/>
              </div>
              {(newMessage.trim()||selectedFile)
                ? <button type="submit" className="uc-send" disabled={sending}>{sending?'···':'➤'}</button>
                : <button type="button" className="uc-attach">👍</button>
              }
            </form>
          </>
        )}

        {/* ── GROUP CHAT ── */}
        {selectedGroup && (
          <>
            <div className="uc-chat-header">
              <div className="uc-avatar uc-group-avatar" style={{width:40,height:40,fontSize:15}}>{selectedGroup.name.slice(0,2).toUpperCase()}</div>
              <div className="uc-header-info">
                <div className="uc-header-name">
                  {selectedGroup.isClassGroup && <span className="uc-class-badge">Class</span>}
                  {selectedGroup.name}
                </div>
                <div className="uc-header-status">{selectedGroup.members?.length} members</div>
              </div>
              <div className="uc-header-actions">
                <button className="uc-icon-btn" onClick={()=>setShowMembers(true)} title="Members">👥</button>
                {!selectedGroup.isClassGroup && (
                  <button className="uc-icon-btn leave" onClick={leaveGroup} title="Leave">🚪</button>
                )}
              </div>
            </div>

            <div className="uc-messages">
              {groupMessages.length===0
                ? <div className="uc-no-msgs"><div>💬</div><p>No messages yet. Say hello!</p></div>
                : Object.entries(groupedGrpMsgs).map(([label,msgs])=>(
                  <div key={label}>
                    <div className="uc-date-divider"><span>{label}</span></div>
                    {msgs.map(msg=>{
                      const isMine = msg.senderId?._id===currentUser?.id||msg.senderId?._id===currentUser?._id;
                      return (
                        <div key={msg._id} className={`uc-msg-row ${isMine?'mine':'theirs'}`}>
                          {!isMine && <div className="uc-msg-avatar">{getInitials(msg.senderId?.name)}</div>}
                          <div className="uc-bubble-wrap">
                            {!isMine && <span className="uc-sender-name">{msg.senderId?.name} <span className="uc-sender-role">{msg.senderId?.role}</span></span>}
                            <MessageBubble msg={msg} isMine={isMine} formatTime={fmtTime}/>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              }
              <div ref={groupMsgEnd}/>
            </div>

            {groupFilePrev && (
              <div className="uc-file-preview">
                {groupFilePrev.type==='image' && <img src={groupFilePrev.url} alt="preview" className="uc-prev-img"/>}
                {groupFilePrev.type==='video' && <video src={groupFilePrev.url} className="uc-prev-video" controls/>}
                {groupFilePrev.type==='file' && <div className="uc-prev-file"><span>📎</span><span>{groupFilePrev.name}</span></div>}
                <button className="uc-prev-remove" onClick={clearGroupFile}>✕</button>
              </div>
            )}

            <form className="uc-input-bar" onSubmit={sendGroup}>
              <input type="file" ref={groupFileRef} onChange={handleGroupFile} style={{display:'none'}}
                accept="image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.txt,.zip"/>
              <button type="button" className="uc-attach" onClick={()=>groupFileRef.current?.click()}>📎</button>
              <div className="uc-input-wrap">
                <input ref={groupInputRef} type="text" value={groupMsg}
                  onChange={e=>setGroupMsg(e.target.value)}
                  onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendGroup(e);}}}
                  placeholder={groupFilePrev?'Add a caption...':`Message ${selectedGroup.name}...`}
                  autoComplete="off"/>
              </div>
              {(groupMsg.trim()||groupFile)
                ? <button type="submit" className="uc-send" disabled={groupSending}>{groupSending?'···':'➤'}</button>
                : <button type="button" className="uc-attach">👍</button>
              }
            </form>
          </>
        )}
      </div>

      {/* ── CREATE GROUP MODAL ── */}
      {showCreate && (
        <div className="uc-modal-overlay" onClick={()=>setShowCreate(false)}>
          <div className="uc-modal" onClick={e=>e.stopPropagation()}>
            <div className="uc-modal-header">
              <h3>Create Group</h3>
              <button className="uc-modal-close" onClick={()=>setShowCreate(false)}>✕</button>
            </div>
            <form onSubmit={createGroup} className="uc-modal-body">
              <div className="form-group">
                <label>Group Name</label>
                <input type="text" placeholder="e.g. Math Study Group" value={groupForm.name}
                  onChange={e=>setGroupForm({...groupForm,name:e.target.value})} required/>
              </div>
              <div className="form-group">
                <label>Description (optional)</label>
                <input type="text" placeholder="What's this group about?" value={groupForm.description}
                  onChange={e=>setGroupForm({...groupForm,description:e.target.value})}/>
              </div>
              <div className="form-group">
                <label>Add Members ({groupForm.memberIds.length} selected)</label>
                <div className="uc-members-list">
                  {allUsers.map(u=>(
                    <label key={u._id} className={`uc-member-opt ${groupForm.memberIds.includes(u._id)?'selected':''}`}>
                      <input type="checkbox" checked={groupForm.memberIds.includes(u._id)}
                        onChange={()=>toggleMember(u._id)} style={{display:'none'}}/>
                      <div className="uc-member-av">{getInitials(u.name)}</div>
                      <div className="uc-member-info">
                        <span className="uc-member-name">{u.name}</span>
                        <span className="uc-member-role">{u.role}{u.class?` · ${u.class}`:''}</span>
                      </div>
                      {groupForm.memberIds.includes(u._id) && <span className="uc-check">✓</span>}
                    </label>
                  ))}
                </div>
              </div>
              <button type="submit" className="auth-btn" style={{marginTop:8}}>Create Group</button>
            </form>
          </div>
        </div>
      )}

      {/* ── MEMBERS MODAL ── */}
      {showMembers && selectedGroup && (
        <div className="uc-modal-overlay" onClick={()=>setShowMembers(false)}>
          <div className="uc-modal" onClick={e=>e.stopPropagation()}>
            <div className="uc-modal-header">
              <h3>👥 {selectedGroup.name}</h3>
              <button className="uc-modal-close" onClick={()=>setShowMembers(false)}>✕</button>
            </div>
            <div className="uc-modal-body">
              {selectedGroup.description && <p style={{fontSize:13,color:'#64748b',marginBottom:12}}>{selectedGroup.description}</p>}
              <p style={{fontSize:12,color:'#94a3b8',marginBottom:10}}>{selectedGroup.members?.length} members</p>
              <div className="uc-members-list">
                {selectedGroup.members?.map(m=>(
                  <div key={m._id||m} className="uc-member-opt" style={{cursor:'default'}}>
                    <div className="uc-member-av">{getInitials(m.name||'?')}</div>
                    <div className="uc-member-info">
                      <span className="uc-member-name">{m.name||'Unknown'}</span>
                      <span className="uc-member-role">{m.role}{m.class?` · ${m.class}`:''}</span>
                    </div>
                    {selectedGroup.admins?.some(a=>(a._id||a).toString()===(m._id||m).toString()) && (
                      <span className="uc-admin-badge">Admin</span>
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
