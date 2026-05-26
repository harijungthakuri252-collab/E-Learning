import React, { useState } from 'react';

const BASE = 'http://localhost:5000';

function ImageLightbox({ src, onClose }) {
  return (
    <div className="lightbox-overlay" onClick={onClose}>
      <div className="lightbox-inner" onClick={e => e.stopPropagation()}>
        <button className="lightbox-close" onClick={onClose}>✕</button>
        <img src={src} alt="Full size" className="lightbox-img" />
      </div>
    </div>
  );
}

// Detect type from mimetype OR filename extension as fallback
function detectType(att) {
  if (!att) return null;
  const mime = att.mimetype || '';
  const name = (att.originalName || att.filename || '').toLowerCase();
  const ext = name.split('.').pop();

  if (att.fileType === 'image' || mime.startsWith('image/') || /^(jpg|jpeg|png|gif|webp|bmp|svg)$/.test(ext)) return 'image';
  if (att.fileType === 'video' || mime.startsWith('video/') || /^(mp4|avi|mov|mkv|webm|flv)$/.test(ext)) return 'video';
  return 'file';
}

function fileIcon(att) {
  const mime = att?.mimetype || '';
  const name = (att?.originalName || att?.filename || '').toLowerCase();
  const ext = name.split('.').pop();
  if (mime.includes('pdf') || ext === 'pdf') return '📕';
  if (mime.includes('word') || /^(doc|docx)$/.test(ext)) return '📘';
  if (mime.includes('presentation') || /^(ppt|pptx)$/.test(ext)) return '📙';
  if (mime.includes('zip') || /^(zip|rar|7z)$/.test(ext)) return '🗜️';
  if (mime.includes('text') || ext === 'txt') return '📄';
  return '📎';
}

function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function MessageBubble({ msg, isMine, formatTime }) {
  const [lightbox, setLightbox] = useState(null);
  const att = msg.attachment;
  const type = detectType(att);
  const displayName = att?.originalName || att?.filename || 'File';
  const fileUrl = att?.url ? `${BASE}${att.url}` : null;

  return (
    <>
      {lightbox && <ImageLightbox src={lightbox} onClose={() => setLightbox(null)} />}

      <div className={`msg-bubble ${isMine ? 'bubble-mine' : 'bubble-theirs'}`}>

        {/* ── IMAGE ── */}
        {att && type === 'image' && fileUrl && (
          <div className="msg-img-wrap" onClick={() => setLightbox(fileUrl)}>
            <img src={fileUrl} alt={displayName} className="msg-img" />
            <div className="msg-img-overlay">🔍</div>
            <a
              href={fileUrl}
              download={displayName}
              className="msg-media-dl"
              onClick={e => e.stopPropagation()}
              title="Download"
            >⬇</a>
          </div>
        )}

        {/* ── VIDEO ── */}
        {att && type === 'video' && fileUrl && (
          <div className="msg-video-wrap">
            <video controls className="msg-video" preload="metadata">
              <source src={fileUrl} type={att.mimetype || 'video/mp4'} />
            </video>
            <div className="msg-video-footer">
              <span className="msg-video-name">🎬 {displayName}</span>
              <a href={fileUrl} download={displayName} className="msg-dl-icon" title="Download">⬇</a>
            </div>
          </div>
        )}

        {/* ── FILE (PDF / DOC / etc.) ── */}
        {att && type === 'file' && fileUrl && (
          <div className={`msg-file-card ${isMine ? 'file-mine' : 'file-theirs'}`}>
            <span className="msg-file-icon">{fileIcon(att)}</span>
            <div className="msg-file-info">
              <span className="msg-file-name">{displayName}</span>
              <span className="msg-file-size">{formatSize(att.size)}</span>
            </div>
            <div className="msg-file-actions">
              {/* View inline for PDF */}
              {(att.mimetype?.includes('pdf') || displayName.endsWith('.pdf')) && (
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="msg-view-btn"
                  title="Open"
                >👁</a>
              )}
              <a
                href={fileUrl}
                download={displayName}
                className="msg-dl-icon"
                title="Download"
              >⬇</a>
            </div>
          </div>
        )}

        {/* ── TEXT / CAPTION ── */}
        {msg.message && msg.message.trim() && (
          <p className="msg-text">{msg.message}</p>
        )}

        <span className="msg-time">{formatTime(msg.createdAt)}</span>
      </div>
    </>
  );
}
