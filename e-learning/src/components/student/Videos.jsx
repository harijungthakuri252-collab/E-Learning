import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './Videos.css';

const BASE = 'http://localhost:5000';

function isYouTube(url) { return url && (url.includes('youtube.com') || url.includes('youtu.be')); }
function toEmbed(url) {
  if (!url) return '';
  if (url.includes('/embed/')) return url + (url.includes('?') ? '&' : '?') + 'rel=0&modestbranding=1';
  const m = url.match(/(?:v=|youtu\.be\/)([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?rel=0&modestbranding=1` : url;
}
function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s/86400)}d ago`;
  return new Date(date).toLocaleDateString();
}

// For locally-stored videos that require auth — fetches with token and creates a blob URL
function AuthenticatedVideoPlayer({ url }) {
  const [blobUrl, setBlobUrl] = React.useState(null);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => {
        if (!res.ok) throw new Error('Failed to load video');
        return res.blob();
      })
      .then(blob => setBlobUrl(URL.createObjectURL(blob)))
      .catch(() => setError(true));
    return () => { if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [url]);

  if (error) return (
    <div className="yt-player-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#94a3b8', fontSize: 14 }}>
      ⚠️ Could not load video
    </div>
  );
  if (!blobUrl) return (
    <div className="yt-player-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#94a3b8', fontSize: 14 }}>
      ⏳ Loading video...
    </div>
  );
  return (
    <video className="yt-player-video" controls autoPlay preload="metadata">
      <source src={blobUrl} type="video/mp4" />
    </video>
  );
}

// Progress-tracking video player for uploaded/CDN videos
function TrackingVideoPlayer({ video, onProgress }) {
  const videoRef = React.useRef(null);
  const saveTimer = React.useRef(null);
  const url = video.videoUrl || '';
  const isExternal = url.startsWith('https://') || url.startsWith('http://');
  const streamUrl = isExternal ? url : `${BASE}${url}`;

  const saveProgress = React.useCallback(() => {
    const el = videoRef.current;
    if (!el || !el.duration) return;
    onProgress(Math.floor(el.currentTime), Math.floor(el.duration));
  }, [onProgress]);

  React.useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const onTime = () => {
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(saveProgress, 5000); // save every 5s of play
    };
    el.addEventListener('timeupdate', onTime);
    el.addEventListener('pause', saveProgress);
    el.addEventListener('ended', saveProgress);
    return () => {
      el.removeEventListener('timeupdate', onTime);
      el.removeEventListener('pause', saveProgress);
      el.removeEventListener('ended', saveProgress);
      clearTimeout(saveTimer.current);
    };
  }, [saveProgress]);

  return (
    <video ref={videoRef} className="yt-player-video" controls autoPlay preload="metadata">
      <source src={streamUrl} type="video/mp4" />
      <source src={streamUrl} type="video/webm" />
    </video>
  );
}

function VideoPlayer({ video, resumeAt, onProgress }) {
  const url = video.videoUrl || '';
  const isExternal = url.startsWith('https://') || url.startsWith('http://');

  if (isYouTube(url)) {
    // YouTube with resume via start parameter
    const embedUrl = toEmbed(url) + (resumeAt > 10 ? `&start=${resumeAt}` : '');
    return (
      <div className="yt-player-wrap">
        <iframe src={embedUrl} title={video.title} frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen className="yt-player-iframe" />
      </div>
    );
  }

  if (isExternal) {
    return <TrackingVideoPlayer video={video} onProgress={onProgress} />;
  }

  return <AuthenticatedVideoPlayer url={`${BASE}${url}`} />;
}

function VideoCard({ video, onClick, horizontal, progress }) {
  const thumb = video.thumbnail
    ? (video.thumbnail.startsWith('/') ? `${BASE}${video.thumbnail}` : video.thumbnail)
    : null;
  const pct = progress?.watchedPercent || 0;
  if (horizontal) {
    return (
      <div className="yt-hcard" onClick={() => onClick(video)}>
        <div className="yt-hcard-thumb">
          {thumb ? <img src={thumb} alt={video.title} /> : <div className="yt-thumb-ph">🎥</div>}
          <span className={`yt-src-tag ${isYouTube(video.videoUrl) ? 'yt' : 'up'}`}>
            {isYouTube(video.videoUrl) ? '▶' : '📁'}
          </span>
          {pct > 0 && (
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, background: 'rgba(0,0,0,0.3)' }}>
              <div style={{ height: '100%', width: `${pct}%`, background: pct >= 90 ? '#059669' : '#2563eb' }} />
            </div>
          )}
        </div>
        <div className="yt-hcard-info">
          <div className="yt-hcard-title">{video.title}</div>
          <div className="yt-hcard-meta">{video.subject}</div>
          <div className="yt-hcard-meta">{video.teacherId?.name} · {video.views} views · {timeAgo(video.createdAt)}</div>
          {pct > 0 && <div style={{ fontSize: 11, color: pct >= 90 ? '#059669' : '#2563eb', fontWeight: 600, marginTop: 2 }}>{pct >= 90 ? '✅ Completed' : `${pct}% watched`}</div>}
        </div>
      </div>
    );
  }
  return (
    <div className="yt-card" onClick={() => onClick(video)}>
      <div className="yt-card-thumb" style={{ position: 'relative' }}>
        {thumb ? <img src={thumb} alt={video.title} /> : <div className="yt-thumb-ph">🎥</div>}
        <div className="yt-play-overlay">▶</div>
        <span className={`yt-src-tag ${isYouTube(video.videoUrl) ? 'yt' : 'up'}`}>
          {isYouTube(video.videoUrl) ? '▶ YouTube' : '📁 Uploaded'}
        </span>
        {pct > 0 && (
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 4, background: 'rgba(0,0,0,0.3)' }}>
            <div style={{ height: '100%', width: `${pct}%`, background: pct >= 90 ? '#059669' : '#2563eb' }} />
          </div>
        )}
      </div>
      <div className="yt-card-info">
        <div className="yt-card-avatar">{video.teacherId?.name?.[0]?.toUpperCase() || 'T'}</div>
        <div className="yt-card-text">
          <div className="yt-card-title">{video.title}</div>
          <div className="yt-card-channel">{video.teacherId?.name}</div>
          <div className="yt-card-meta">{video.views} views · {timeAgo(video.createdAt)}</div>
          {pct > 0 && <div style={{ fontSize: 11, color: pct >= 90 ? '#059669' : '#2563eb', fontWeight: 600, marginTop: 2 }}>{pct >= 90 ? '✅ Completed' : `${pct}% watched`}</div>}
        </div>
      </div>
      <div className="yt-card-subject">{video.subject}</div>
    </div>
  );
}

export default function Videos() {
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [videoProgress, setVideoProgress] = useState({});
  const [notes, setNotes] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [noteSaving, setNoteSaving] = useState(false);
  const currentTimeRef = useRef(0); // track current playback time for timestamped notes
  const [schoolStructure, setSchoolStructure] = useState({ classes: [], allSubjects: [] });
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [userClass, setUserClass] = useState('');
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [liked, setLiked] = useState({});

  const toggleLike = (videoId) => {
    setLiked(prev => ({ ...prev, [videoId]: !prev[videoId] }));
  };
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    setUserClass(user?.class || '');
    fetchSchoolStructure();
  }, []);

  useEffect(() => { if (schoolStructure !== null) fetchVideos(); }, [selectedSubject, schoolStructure]);

  const fetchSchoolStructure = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/school-structure', { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setSchoolStructure(data.structure || { classes: [], allSubjects: [] });
    } catch (e) { setSchoolStructure({ classes: [], allSubjects: [] }); }
  };

  const getClassSubjects = () => {
    if (!schoolStructure || !userClass) return [];
    return schoolStructure.classes?.find(c => c.name === userClass)?.subjects || [];
  };

  const fetchVideos = async () => {
    try {
      const token = localStorage.getItem('token');
      const url = selectedSubject === 'all' ? 'http://localhost:5000/api/videos' : `http://localhost:5000/api/videos?subject=${selectedSubject}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      const list = data.videos || [];
      setVideos(list);
      // Fetch progress for all videos
      fetchAllProgress(list);
    } catch (e) { console.error(e); }
  };

  const fetchAllProgress = async (list) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/videos/history/me', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data = await res.json();
      const map = {};
      (data.history || []).forEach(h => {
        if (h.videoId?._id) map[h.videoId._id] = { watchedSeconds: h.watchedSeconds, watchedPercent: h.watchedPercent, completed: h.completed };
      });
      setVideoProgress(map);
    } catch (e) {}
  };

  const saveProgress = async (videoId, watchedSeconds, duration) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`http://localhost:5000/api/videos/${videoId}/progress`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ watchedSeconds, duration })
      });
      const pct = duration > 0 ? Math.round((watchedSeconds / duration) * 100) : 0;
      setVideoProgress(prev => ({ ...prev, [videoId]: { watchedSeconds, watchedPercent: pct, completed: pct >= 90 } }));
    } catch (e) {}
  };

  const handleVideoClick = async (video) => {
    setSelectedVideo(video);
    setNotes([]);
    setNoteText('');
    setShowNotes(false);
    window.scrollTo(0, 0);
    // Fetch notes for this video
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/videos/${video._id}/notes`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) { const d = await res.json(); setNotes(d.notes || []); }
    } catch (e) {}
    // Increment view count
    try {
      const token = localStorage.getItem('token');
      await fetch(`http://localhost:5000/api/videos/${video._id}/view`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` } });
      setVideos(prev => prev.map(v => v._id === video._id ? { ...v, views: (v.views || 0) + 1 } : v));
    } catch (e) {}
  };

  const addNote = async () => {
    if (!noteText.trim() || !selectedVideo) return;
    
    setNoteSaving(true);
    const newNote = { 
      timestamp: Math.floor(currentTimeRef.current), 
      text: noteText.trim(), 
      createdAt: new Date().toISOString() 
    };
    
    // Optimistically update UI
    const updated = [...notes, newNote].sort((a, b) => a.timestamp - b.timestamp);
    setNotes(updated);
    setNoteText('');
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/videos/${selectedVideo._id}/notes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ notes: updated })
      });
      
      if (!response.ok) {
        // Revert on failure
        setNotes(notes);
        alert('Failed to save note. Please try again.');
      }
    } catch (e) {
      // Revert on failure
      setNotes(notes);
      alert('Network error. Note could not be saved.');
    }
    finally { setNoteSaving(false); }
  };

  const deleteNote = async (idx) => {
    const updated = notes.filter((_, i) => i !== idx);
    setNotes(updated);
    try {
      const token = localStorage.getItem('token');
      await fetch(`http://localhost:5000/api/videos/${selectedVideo._id}/notes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ notes: updated })
      });
    } catch (e) {}
  };

  const formatTime = (secs) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

  const filtered = videos.filter(v =>
    v.title.toLowerCase().includes(search.toLowerCase()) ||
    v.subject?.toLowerCase().includes(search.toLowerCase()) ||
    v.teacherId?.name?.toLowerCase().includes(search.toLowerCase())
  );

  const subjects = getClassSubjects();
  const related = selectedVideo ? videos.filter(v => v._id !== selectedVideo._id && v.subject === selectedVideo.subject).slice(0, 6) : [];
  const others  = selectedVideo ? videos.filter(v => v._id !== selectedVideo._id && v.subject !== selectedVideo.subject).slice(0, 4) : [];

  // ── WATCH PAGE ──
  if (selectedVideo) {
    const thumb = selectedVideo.thumbnail
      ? (selectedVideo.thumbnail.startsWith('/') ? `${BASE}${selectedVideo.thumbnail}` : selectedVideo.thumbnail)
      : null;
    return (
      <div className="yt-root">
        {/* Top bar */}
        <div className="yt-topbar">
          <button className="yt-back-btn" onClick={() => setSelectedVideo(null)}>← My School</button>
          <div className="yt-topbar-logo">🎓 My School</div>
          <div className="yt-topbar-search">
            <input type="text" placeholder="Search videos..." value={search}
              onChange={e => setSearch(e.target.value)}
              onFocus={() => setSearchFocused(true)} onBlur={() => setTimeout(() => setSearchFocused(false), 200)} />
            <span>🔍</span>
          </div>
        </div>

        <div className="yt-watch-layout">
          {/* Left: player + info */}
          <div className="yt-watch-main">
            <VideoPlayer
              video={selectedVideo}
              resumeAt={videoProgress[selectedVideo._id]?.watchedSeconds || 0}
              onProgress={(secs, dur) => saveProgress(selectedVideo._id, secs, dur)}
            />

            {/* Resume banner */}
            {videoProgress[selectedVideo._id]?.watchedPercent > 5 && !videoProgress[selectedVideo._id]?.completed && (
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '8px 14px', margin: '8px 0', fontSize: 13, color: '#92400e', display: 'flex', alignItems: 'center', gap: 8 }}>
                ▶ Resuming from {Math.floor((videoProgress[selectedVideo._id]?.watchedSeconds || 0) / 60)}m {(videoProgress[selectedVideo._id]?.watchedSeconds || 0) % 60}s
                <span style={{ marginLeft: 'auto', background: '#fde68a', borderRadius: 6, padding: '2px 8px', fontWeight: 700 }}>
                  {videoProgress[selectedVideo._id]?.watchedPercent}% watched
                </span>
              </div>
            )}
            {videoProgress[selectedVideo._id]?.completed && (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '8px 14px', margin: '8px 0', fontSize: 13, color: '#065f46' }}>
                ✅ You've completed this video
              </div>
            )}

            <div className="yt-watch-info">
              <h1 className="yt-watch-title">{selectedVideo.title}</h1>
              <div className="yt-watch-meta-row">
                <div className="yt-watch-stats">
                  <span>{selectedVideo.views?.toLocaleString()} views</span>
                  <span>·</span>
                  <span>{timeAgo(selectedVideo.createdAt)}</span>
                  <span className={`yt-src-pill ${isYouTube(selectedVideo.videoUrl) ? 'yt' : 'up'}`}>
                    {isYouTube(selectedVideo.videoUrl) ? '▶ YouTube' : '📁 Uploaded'}
                  </span>
                </div>
                <div className="yt-watch-actions">
                  <button className={`yt-action-btn ${liked[selectedVideo._id] ? 'liked' : ''}`}
                    onClick={() => toggleLike(selectedVideo._id)}>
                    {liked[selectedVideo._id] ? '👍' : '👍'} {liked[selectedVideo._id] ? 'Liked' : 'Like'}
                  </button>
                  <button className="yt-action-btn">📤 Share</button>
                  <button className="yt-action-btn">🔖 Save</button>
                </div>
              </div>

              <div className="yt-watch-channel">
                <div className="yt-channel-avatar">{selectedVideo.teacherId?.name?.[0]?.toUpperCase() || 'T'}</div>
                <div className="yt-channel-info">
                  <div className="yt-channel-name">{selectedVideo.teacherId?.name}</div>
                  <div className="yt-channel-sub">Teacher · {selectedVideo.subject}</div>
                </div>
                <span className="yt-subject-chip">{selectedVideo.subject}</span>
              </div>

              <div className="yt-watch-desc">
                <p>{selectedVideo.description}</p>
              </div>

              {/* Notes panel */}
              <div style={{ background: 'white', borderRadius: 14, border: '1.5px solid #e2e8f0', marginTop: 16, overflow: 'hidden' }}>
                <button
                  onClick={() => setShowNotes(v => !v)}
                  style={{ width: '100%', padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'inherit', fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
                  <span>📝 My Notes {notes.length > 0 && <span style={{ background: '#dbeafe', color: '#1d4ed8', borderRadius: 8, padding: '1px 8px', fontSize: 12, marginLeft: 6 }}>{notes.length}</span>}</span>
                  <span>{showNotes ? '▲' : '▼'}</span>
                </button>
                {showNotes && (
                  <div style={{ padding: '0 16px 16px' }}>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                      <input
                        type="text"
                        value={noteText}
                        onChange={e => setNoteText(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addNote()}
                        placeholder="Add a note at current timestamp..."
                        style={{ flex: 1, padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, outline: 'none', fontFamily: 'inherit' }}
                      />
                      <button onClick={addNote} disabled={!noteText.trim() || noteSaving}
                        style={{ padding: '9px 16px', background: '#2563eb', color: 'white', border: 'none', borderRadius: 9, cursor: 'pointer', fontWeight: 600, fontSize: 13, fontFamily: 'inherit' }}>
                        + Add
                      </button>
                    </div>
                    {notes.length === 0 ? (
                      <p style={{ fontSize: 13, color: '#94a3b8', textAlign: 'center', padding: '12px 0' }}>No notes yet. Add notes while watching!</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 240, overflow: 'auto' }}>
                        {notes.map((n, i) => (
                          <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: '#f8fafc', borderRadius: 9, padding: '9px 12px' }}>
                            <span style={{ background: '#dbeafe', color: '#1d4ed8', borderRadius: 6, padding: '2px 7px', fontSize: 11, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>
                              ⏱ {formatTime(n.timestamp)}
                            </span>
                            <span style={{ flex: 1, fontSize: 13, color: '#334155', lineHeight: 1.5 }}>{n.text}</span>
                            <button onClick={() => deleteNote(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', fontSize: 14, padding: 0, flexShrink: 0 }}>✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: sidebar */}
          <div className="yt-watch-sidebar">
            {related.length > 0 && (
              <>
                <div className="yt-sidebar-section-title">More from {selectedVideo.subject}</div>
                {related.map(v => <VideoCard key={v._id} video={v} onClick={handleVideoClick} horizontal progress={videoProgress[v._id]} />)}
              </>
            )}
            {others.length > 0 && (
              <>
                <div className="yt-sidebar-section-title" style={{ marginTop: 16 }}>Other Videos</div>
                {others.map(v => <VideoCard key={v._id} video={v} onClick={handleVideoClick} horizontal progress={videoProgress[v._id]} />)}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── HOME PAGE ──
  return (
    <div className="yt-root">
      {/* Top bar */}
      <div className="yt-topbar">
        <button className="yt-back-btn" onClick={() => navigate('/student')}>← Dashboard</button>
        <div className="yt-topbar-logo">🎓 My School</div>
        <div className="yt-topbar-search">
          <input type="text" placeholder="Search videos, subjects, teachers..."
            value={search} onChange={e => setSearch(e.target.value)} />
          <span>🔍</span>
        </div>
      </div>

      {/* Subject chips */}
      <div className="yt-chips-bar">
        <button className={`yt-chip ${selectedSubject === 'all' ? 'active' : ''}`} onClick={() => setSelectedSubject('all')}>All</button>
        {subjects.map(s => (
          <button key={s} className={`yt-chip ${selectedSubject === s ? 'active' : ''}`} onClick={() => setSelectedSubject(s)}>{s}</button>
        ))}
      </div>

      <div className="yt-home-content">
        {/* Continue watching section */}
        {Object.keys(videoProgress).length > 0 && (() => {
          const inProgress = videos.filter(v => videoProgress[v._id]?.watchedPercent > 5 && !videoProgress[v._id]?.completed);
          if (inProgress.length === 0) return null;
          return (
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>▶ Continue Watching</div>
              <div className="yt-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
                {inProgress.slice(0, 4).map(v => <VideoCard key={v._id} video={v} onClick={handleVideoClick} progress={videoProgress[v._id]} />)}
              </div>
            </div>
          );
        })()}

        {filtered.length === 0 ? (
          <div className="yt-empty">
            <div style={{ fontSize: 56 }}>🎥</div>
            <h3>No videos found</h3>
            <p>Try a different subject or search term</p>
          </div>
        ) : (
          <div className="yt-grid">
            {filtered.map(video => <VideoCard key={video._id} video={video} onClick={handleVideoClick} progress={videoProgress[video._id]} />)}
          </div>
        )}
      </div>
    </div>
  );
}
