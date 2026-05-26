import React, { useState, useEffect, useRef } from 'react';

const BASE = 'http://localhost:5000';
const tok = () => localStorage.getItem('token');

function isYouTube(url) { return url && (url.includes('youtube.com') || url.includes('youtu.be')); }
function toEmbed(url) {
  if (!url) return '';
  if (url.includes('/embed/')) return url + (url.includes('?') ? '&' : '?') + 'rel=0&modestbranding=1';
  const m = url.match(/(?:v=|youtu\.be\/)([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?rel=0&modestbranding=1` : url;
}

// ── Video preview modal ──
function VideoPreviewModal({ video, onClose }) {
  const url = video.videoUrl || '';
  const isExternal = url.startsWith('https://') || url.startsWith('http://');
  const streamUrl = isExternal ? url : `${BASE}${url}`;
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={onClose}>
      <div style={{ width: '100%', maxWidth: 900 }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <div style={{ color: 'white', fontWeight: 700, fontSize: 18 }}>{video.title}</div>
            <div style={{ color: '#94a3b8', fontSize: 13 }}>{video.subject} · {video.class}</div>
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', borderRadius: 8, padding: '8px 16px', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>✕ Close</button>
        </div>
        {isYouTube(url) ? (
          <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, borderRadius: 12, overflow: 'hidden' }}>
            <iframe src={toEmbed(url)} title={video.title} frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} />
          </div>
        ) : (
          <video controls autoPlay style={{ width: '100%', borderRadius: 12, maxHeight: '70vh', background: '#000' }}>
            <source src={streamUrl} type="video/mp4" />
            <source src={streamUrl} type="video/webm" />
          </video>
        )}
        <div style={{ color: '#94a3b8', fontSize: 13, marginTop: 10 }}>{video.description}</div>
      </div>
    </div>
  );
}

// ── Edit video modal ──
function EditVideoModal({ video, schoolStructure, onSave, onClose }) {
  const [form, setForm] = useState({
    title: video.title || '',
    description: video.description || '',
    subject: video.subject || '',
    class: video.class || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.title.trim()) { alert('Title is required'); return; }
    if (!form.description.trim()) { alert('Description is required'); return; }
    setSaving(true);
    try {
      const res = await fetch(`${BASE}/api/videos/${video._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) { alert(data.message || 'Failed to update'); return; }
      onSave();
    } catch (e) { alert('Failed to update video'); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={onClose}>
      <div style={{ background: 'white', borderRadius: 18, padding: 28, maxWidth: 520, width: '100%', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}
        onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>✏️ Edit Video</h3>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 13 }}>✕</button>
        </div>
        <div className="form-group">
          <label>Title</label>
          <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ resize: 'vertical' }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Subject</label>
            <select value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}>
              <option value="">Select</option>
              {schoolStructure.allSubjects?.map((s, i) => <option key={i} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label>Class</label>
            <select value={form.class} onChange={e => setForm({ ...form, class: e.target.value })}>
              <option value="">Select</option>
              {schoolStructure.classes?.map((c, i) => <option key={i} value={c.name}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button onClick={onClose} style={{ flex: 1, padding: 11, background: '#f1f5f9', border: '1.5px solid #e2e8f0', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit' }}>Cancel</button>
          <button onClick={handleSave} disabled={saving}
            style={{ flex: 2, padding: 11, background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: 'white', border: 'none', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontFamily: 'inherit' }}>
            {saving ? 'Saving...' : '💾 Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ManageVideos() {
  const [videos, setVideos] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [previewVideo, setPreviewVideo] = useState(null);
  const [editingVideo, setEditingVideo] = useState(null);
  const [formData, setFormData] = useState({ title: '', description: '', subject: '', class: '', videoUrl: '' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState('');
  const [schoolStructure, setSchoolStructure] = useState({ classes: [], allSubjects: [] });
  const [teacherSubjects, setTeacherSubjects] = useState([]);
  const [filterClass, setFilterClass] = useState('all');
  const thumbInputRef = useRef(null);

  useEffect(() => { fetchVideos(); fetchSchoolStructure(); }, []);

  const fetchSchoolStructure = async () => {
    try {
      const res = await fetch(`${BASE}/api/school-structure`, { headers: { Authorization: `Bearer ${tok()}` } });
      const data = await res.json();
      setSchoolStructure({ classes: data.structure?.classes || [], allSubjects: data.structure?.allSubjects || [] });
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const assigned = user.subjects || [];
      setTeacherSubjects(assigned.length > 0 ? assigned : data.structure?.allSubjects || []);
    } catch (e) { console.error(e); }
  };

  const fetchVideos = async () => {
    try {
      const res = await fetch(`${BASE}/api/videos`, { headers: { Authorization: `Bearer ${tok()}` } });
      if (!res.ok) throw new Error('Failed to load videos');
      const data = await res.json();
      setVideos(data.videos || []);
    } catch (e) {
      console.error('fetchVideos error:', e.message);
    }
  };

  const handleVideoFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.name.match(/\.(mp4|avi|mov|wmv|mkv|webm)$/i)) { alert('Please upload a valid video file (MP4, AVI, MOV, WMV, MKV)'); return; }
    setSelectedFile(file);
    setFormData(prev => ({ ...prev, videoUrl: '' }));
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert('Thumbnail must be under 5MB'); return; }
    if (!file.type.startsWith('image/')) { alert('Thumbnail must be an image'); return; }
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
    e.target.value = '';
  };

  const removeThumbnail = () => {
    if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    setThumbnailFile(null);
    setThumbnailPreview('');
  };

  const isValidYouTubeUrl = (url) => /^https:\/\/(www\.)?(youtube\.com\/embed\/|youtu\.be\/)[\w-]{11}/.test(url);
  const getYouTubeThumbnail = (url) => { const m = url.match(/(?:embed\/|youtu\.be\/)([\w-]{11})/); return m ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : ''; };

  const uploadDirectToCloudinary = async (file) => {
    const sigRes = await fetch(`${BASE}/api/videos/upload-signature`, { headers: { Authorization: `Bearer ${tok()}` } });
    if (!sigRes.ok) throw new Error('Failed to get upload signature');
    const { signature, timestamp, folder, apiKey, uploadUrl } = await sigRes.json();
    const fd = new FormData();
    fd.append('file', file);
    fd.append('signature', signature);
    fd.append('timestamp', timestamp);
    fd.append('folder', folder);
    fd.append('api_key', apiKey);
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', uploadUrl);
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100)); };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve(JSON.parse(xhr.responseText));
        else { try { reject(new Error(JSON.parse(xhr.responseText).error?.message || 'Upload failed')); } catch { reject(new Error('Upload failed')); } }
      };
      xhr.onerror = () => reject(new Error('Network error'));
      xhr.send(fd);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) { alert('Title is required'); return; }
    if (!formData.description.trim()) { alert('Description is required'); return; }
    if (!formData.subject) { alert('Please select a subject'); return; }
    if (!formData.class) { alert('Please select a class'); return; }
    if (!selectedFile && !formData.videoUrl.trim()) { alert('Please upload a video or provide a YouTube URL'); return; }
    if (formData.videoUrl.trim() && !isValidYouTubeUrl(formData.videoUrl.trim())) { alert('Invalid YouTube URL.\nUse: https://www.youtube.com/embed/VIDEO_ID'); return; }

    setLoading(true);
    setUploadProgress(0);
    try {
      let finalVideoUrl = formData.videoUrl.trim();
      let cloudinaryPublicId = null;
      let thumbnailUrl = '';

      if (selectedFile) {
        setUploadStage('uploading');
        const result = await uploadDirectToCloudinary(selectedFile);
        finalVideoUrl = result.secure_url;
        cloudinaryPublicId = result.public_id;
        setUploadProgress(100);
      }

      if (thumbnailFile) {
        setUploadStage('saving');
        const sigRes = await fetch(`${BASE}/api/videos/upload-signature`, { headers: { Authorization: `Bearer ${tok()}` } });
        const { signature, timestamp, apiKey, cloudName } = await sigRes.json();
        const fd2 = new FormData();
        fd2.append('file', thumbnailFile);
        fd2.append('signature', signature);
        fd2.append('timestamp', timestamp);
        fd2.append('folder', 'elearning/thumbnails');
        fd2.append('api_key', apiKey);
        const thumbRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: fd2 });
        if (thumbRes.ok) thumbnailUrl = (await thumbRes.json()).secure_url;
      }

      if (!thumbnailUrl && formData.videoUrl && isValidYouTubeUrl(formData.videoUrl)) {
        thumbnailUrl = getYouTubeThumbnail(formData.videoUrl);
      }

      setUploadStage('saving');
      const saveRes = await fetch(`${BASE}/api/videos/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok()}` },
        body: JSON.stringify({ title: formData.title.trim(), description: formData.description.trim(), subject: formData.subject, class: formData.class, videoUrl: finalVideoUrl, thumbnailUrl, cloudinaryPublicId, duration: 'Auto-detected' })
      });
      if (!saveRes.ok) { const err = await saveRes.json(); throw new Error(err.message || 'Failed to save video'); }

      setShowForm(false);
      setFormData({ title: '', description: '', subject: '', class: '', videoUrl: '' });
      setSelectedFile(null);
      setUploadProgress(0);
      setUploadStage('');
      removeThumbnail();
      fetchVideos();
    } catch (err) {
      alert(err.message || 'Failed to upload video');
    } finally {
      setLoading(false);
      setUploadProgress(0);
      setUploadStage('');
    }
  };

  const handleDelete = async (videoId) => {
    if (!window.confirm('Delete this video? This will also remove it from Cloudinary.')) return;
    try {
      const res = await fetch(`${BASE}/api/videos/${videoId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${tok()}` }
      });
      if (!res.ok) throw new Error('Delete failed');
      fetchVideos();
    } catch (e) {
      alert('Failed to delete video. Please try again.');
    }
  };

  const formThumbPreview = thumbnailPreview || (formData.videoUrl && isValidYouTubeUrl(formData.videoUrl) ? getYouTubeThumbnail(formData.videoUrl) : '');
  const progressLabel = () => {
    if (uploadStage === 'uploading') return uploadProgress < 100 ? `Uploading to CDN... ${uploadProgress}%` : '✅ Upload complete — saving...';
    if (uploadStage === 'saving') return '💾 Saving video details...';
    return '';
  };

  return (
    <div className="dashboard-content">
      {previewVideo && <VideoPreviewModal video={previewVideo} onClose={() => setPreviewVideo(null)} />}
      {editingVideo && (
        <EditVideoModal
          video={editingVideo}
          schoolStructure={{ ...schoolStructure, allSubjects: teacherSubjects }}
          onSave={() => { setEditingVideo(null); fetchVideos(); }}
          onClose={() => setEditingVideo(null)}
        />
      )}

      <div className="section-header">
        <h3>Manage Videos</h3>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {/* Class filter */}
          {[...new Set(videos.map(v => v.class).filter(Boolean))].length > 0 && (
            <select value={filterClass} onChange={e => setFilterClass(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e2e8f0', fontSize: 13, fontFamily: 'inherit' }}>
              <option value="all">All Classes</option>
              {[...new Set(videos.map(v => v.class).filter(Boolean))].sort().map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
          <button onClick={() => setShowForm(!showForm)} className="create-btn">
            {showForm ? '✕ Cancel' : '+ Upload Video'}
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="create-form">
          <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label htmlFor="video-title">Video Title</label>
              <input id="video-title" type="text" placeholder="Enter video title"
                value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required />
            </div>
            <div className="form-group">
              <label htmlFor="video-subject">Subject</label>
              <select id="video-subject" value={formData.subject} onChange={e => setFormData({ ...formData, subject: e.target.value })} required>
                <option value="">Select Subject</option>
                {teacherSubjects.map((s, i) => <option key={i} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group">
              <label htmlFor="video-class">Class</label>
              <select id="video-class" value={formData.class} onChange={e => setFormData({ ...formData, class: e.target.value })} required>
                <option value="">Select Class</option>
                {schoolStructure.classes?.map((c, i) => <option key={i} value={c.name}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="video-description">Description</label>
              <textarea id="video-description" placeholder="Describe this video"
                value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} rows={2} required />
            </div>
          </div>
          <div className="form-group">
            <label>Thumbnail <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional — auto-generated from video)</span></label>
            <div className="thumb-upload-row">
              {formThumbPreview ? (
                <div className="thumb-preview-wrap">
                  <img src={formThumbPreview} alt="Thumbnail preview" className="thumb-preview-img" />
                  {thumbnailFile && <button type="button" className="thumb-remove-btn" onClick={removeThumbnail}>✕</button>}
                </div>
              ) : (
                <div className="thumb-placeholder" onClick={() => thumbInputRef.current?.click()}>
                  <span>🖼️</span><span>Click to upload thumbnail</span><small>JPG, PNG, WEBP — max 5MB</small>
                </div>
              )}
              <input ref={thumbInputRef} type="file" accept="image/*" onChange={handleThumbnailChange} style={{ display: 'none' }} />
              {!thumbnailFile && <button type="button" className="thumb-choose-btn" onClick={() => thumbInputRef.current?.click()}>📷 Choose Image</button>}
            </div>
          </div>
          <div className="upload-options">
            <h4>Video Source</h4>
            <div className="upload-option">
              <label>Option 1: Upload Video File <span style={{ color: '#059669', fontSize: 12, fontWeight: 600 }}>⚡ Direct to CDN</span></label>
              <div className="file-upload-box">
                <input type="file" id="video-upload" onChange={handleVideoFileChange} accept="video/*" disabled={!!formData.videoUrl} />
                <label htmlFor="video-upload" className="file-upload-label">
                  {selectedFile ? (
                    <div className="file-selected">
                      <span>🎥</span><span>{selectedFile.name}</span>
                      <span className="file-size">({selectedFile.size >= 1073741824 ? (selectedFile.size / 1073741824).toFixed(2) + ' GB' : (selectedFile.size / 1048576).toFixed(1) + ' MB'})</span>
                    </div>
                  ) : (
                    <div className="file-placeholder">
                      <span className="upload-icon">🎬</span><span>Click to upload video</span>
                      <small>MP4, AVI, MOV, WMV, MKV — uploads directly to Cloudinary CDN</small>
                    </div>
                  )}
                </label>
                {selectedFile && <button type="button" onClick={() => setSelectedFile(null)} className="remove-file-btn">✕ Remove</button>}
              </div>
            </div>
            <div className="divider">OR</div>
            <div className="upload-option">
              <label htmlFor="youtube-url">Option 2: YouTube URL</label>
              <input id="youtube-url" type="url" placeholder="https://www.youtube.com/embed/VIDEO_ID or watch URL"
                value={formData.videoUrl}
                onChange={e => {
                  let val = e.target.value;
                  const m = val.match(/youtube\.com\/watch\?v=([\w-]{11})/);
                  if (m) val = `https://www.youtube.com/embed/${m[1]}`;
                  setFormData({ ...formData, videoUrl: val });
                }}
                disabled={!!selectedFile} />
              <small style={{ color: formData.videoUrl && !isValidYouTubeUrl(formData.videoUrl) ? '#dc2626' : '#94a3b8' }}>
                {formData.videoUrl && !isValidYouTubeUrl(formData.videoUrl) ? '⚠ Invalid URL — must be youtube.com/embed/ID' : 'Watch URLs are auto-converted to embed format'}
              </small>
            </div>
          </div>
          <button type="submit" className="create-btn" disabled={loading} style={{ marginTop: 16, width: '100%' }}>
            {loading ? progressLabel() : '🎬 Upload Video'}
          </button>
          {loading && uploadStage === 'uploading' && (
            <div className="upload-progress-wrap">
              <div className="upload-progress-bar" style={{ width: `${uploadProgress}%` }} />
              <span className="upload-progress-label">{progressLabel()}</span>
            </div>
          )}
          {loading && uploadStage === 'saving' && (
            <div style={{ textAlign: 'center', padding: 12, color: '#059669', fontSize: 14, fontWeight: 600 }}>💾 Saving video details...</div>
          )}
        </form>
      )}

      <div className="items-grid">
        {videos.filter(v => filterClass === 'all' || v.class === filterClass).length === 0 && (
          <p className="no-data">{filterClass !== 'all' ? `No videos for ${filterClass}` : 'No videos uploaded yet'}</p>
        )}
        {videos
          .filter(v => filterClass === 'all' || v.class === filterClass)
          .map(video => (
          <div key={video._id} className="item-card video-manage-card">
            {/* Clickable thumbnail */}
            <div className="vmc-thumb" onClick={() => setPreviewVideo(video)}
              style={{ cursor: 'pointer', position: 'relative' }}>
              {video.thumbnail
                ? <img src={video.thumbnail.startsWith('/') ? `${BASE}${video.thumbnail}` : video.thumbnail} alt={video.title} />
                : <div className="vmc-thumb-placeholder">🎥</div>}
              {/* Play overlay */}
              <div style={{
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'rgba(0,0,0,0.35)', opacity: 0, transition: 'opacity 0.2s',
                borderRadius: 'inherit'
              }} className="vmc-play-overlay">
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>▶</div>
              </div>
              <span className={`vmc-badge ${video.isUploaded ? 'up' : 'yt'}`}>
                {video.isUploaded ? '☁️ CDN' : '▶ YouTube'}
              </span>
            </div>
            <div className="vmc-info">
              <h4 title={video.title}>{video.title}</h4>
              <p>{video.subject} · <strong>{video.class}</strong></p>
              <p style={{ fontSize: 12, color: '#94a3b8' }}>👁 {video.views || 0} views · {new Date(video.createdAt).toLocaleDateString()}</p>
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <button onClick={() => setPreviewVideo(video)} className="review-btn" style={{ flex: 1 }}>▶ Play</button>
              <button onClick={() => setEditingVideo(video)} className="review-btn" title="Edit video details">✏️</button>
              <button onClick={() => handleDelete(video._id)} className="delete-btn" title="Delete video">🗑️</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
