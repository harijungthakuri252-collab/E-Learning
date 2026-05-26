import React, { useState, useEffect } from 'react';
import './FileViewer.css';

export default function FileViewer({ fileUrl, fileName, fileType, onClose }) {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (fileUrl) {
      loadFileContent();
    }
  }, [fileUrl]);

  const loadFileContent = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(fileUrl, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!response.ok) {
        throw new Error('Failed to load file');
      }
      
      const fileExtension = fileName.split('.').pop().toLowerCase();
      
      // Handle different file types
      if (isTextFile(fileExtension)) {
        const text = await response.text();
        setContent(text);
      } else if (isImageFile(fileExtension)) {
        // For images, we'll use the URL directly
        setContent(fileUrl);
      } else {
        // For binary files, show file info
        setContent('Binary file - cannot display content');
      }
    } catch (err) {
      setError('Failed to load file content');
    } finally {
      setLoading(false);
    }
  };

  const isTextFile = (extension) => {
    const textExtensions = [
      'txt', 'md', 'json', 'xml', 'html', 'htm', 'css', 'js', 'jsx', 'ts', 'tsx',
      'py', 'java', 'c', 'cpp', 'h', 'hpp', 'cs', 'rb', 'php', 'go', 'r', 'sql',
      'sh', 'bat', 'ps1', 'yaml', 'yml', 'csv', 'log', 'ini', 'cfg', 'toml',
      'swift', 'kt', 'scala', 'clj', 'hs', 'elm', 'dart', 'vue', 'svelte'
    ];
    return textExtensions.includes(extension);
  };

  const isImageFile = (extension) => {
    const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'];
    return imageExtensions.includes(extension);
  };

  const isPDFFile = (extension) => {
    return extension === 'pdf';
  };

  const getLanguageFromExtension = (extension) => {
    const languageMap = {
      'js': 'javascript', 'jsx': 'javascript', 'ts': 'typescript', 'tsx': 'typescript',
      'py': 'python', 'java': 'java', 'c': 'c', 'cpp': 'cpp', 'h': 'c', 'hpp': 'cpp',
      'cs': 'csharp', 'rb': 'ruby', 'php': 'php', 'go': 'go', 'r': 'r',
      'html': 'html', 'htm': 'html', 'css': 'css', 'json': 'json', 'xml': 'xml',
      'sql': 'sql', 'sh': 'bash', 'yaml': 'yaml', 'yml': 'yaml'
    };
    return languageMap[extension] || 'text';
  };

  const downloadFile = () => {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName;
    link.click();
  };

  const fileExtension = fileName.split('.').pop().toLowerCase();

  return (
    <div className="file-viewer-overlay">
      <div className="file-viewer-modal">
        <div className="file-viewer-header">
          <div className="file-info">
            <span className="file-icon">{getFileIcon(fileName)}</span>
            <div>
              <h3>{fileName}</h3>
              <span className="file-meta">{fileType} • {fileExtension.toUpperCase()}</span>
            </div>
          </div>
          <div className="file-actions">
            <button onClick={downloadFile} className="download-btn" title="Download file">
              ⬇️ Download
            </button>
            <button onClick={onClose} className="close-btn" title="Close viewer">
              ✕
            </button>
          </div>
        </div>

        <div className="file-viewer-content">
          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading file content...</p>
            </div>
          ) : error ? (
            <div className="error-state">
              <span className="error-icon">⚠️</span>
              <p>{error}</p>
              <button onClick={loadFileContent} className="retry-btn">Try Again</button>
            </div>
          ) : isPDFFile(fileExtension) ? (
            <div className="pdf-viewer">
              <iframe 
                src={`${fileUrl}#toolbar=1&navpanes=1&scrollbar=1`}
                title={fileName}
                width="100%" 
                height="100%"
                style={{ border: 'none' }}
              />
            </div>
          ) : isImageFile(fileExtension) ? (
            <div className="image-viewer">
              {!imageError ? (
                <img 
                  src={fileUrl} 
                  alt={fileName}
                  onError={() => setImageError(true)}
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              ) : (
                <div className="image-error">
                  <span>🖼️</span>
                  <p>Cannot display image</p>
                </div>
              )}
            </div>
          ) : isTextFile(fileExtension) ? (
            <div className="code-viewer">
              <div className="code-header">
                <span className="language-tag">{getLanguageFromExtension(fileExtension)}</span>
                <span className="line-count">{content.split('\n').length} lines</span>
              </div>
              <pre className={`code-content language-${getLanguageFromExtension(fileExtension)}`}>
                <code>{content}</code>
              </pre>
            </div>
          ) : (
            <div className="unsupported-file">
              <div className="unsupported-icon">📄</div>
              <h3>Preview not available</h3>
              <p>This file type cannot be previewed in the browser.</p>
              <p>File: {fileName}</p>
              <p>Type: {fileType}</p>
              <button onClick={downloadFile} className="download-btn-large">
                ⬇️ Download to view
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getFileIcon(fileName) {
  const ext = fileName.split('.').pop().toLowerCase();
  const icons = {
    // Documents
    'pdf': '📕', 'doc': '📘', 'docx': '📘', 'ppt': '📙', 'pptx': '📙', 'txt': '📄', 'md': '📝',
    
    // Images
    'jpg': '🖼️', 'jpeg': '🖼️', 'png': '🖼️', 'gif': '🖼️', 'webp': '🖼️', 'svg': '🖼️',
    
    // Code files
    'c': '⚙️', 'cpp': '⚙️', 'h': '⚙️', 'hpp': '⚙️', 'cs': '🔷', 'java': '☕', 'py': '🐍',
    'js': '🟨', 'jsx': '⚛️', 'ts': '🔷', 'tsx': '⚛️', 'rb': '💎', 'php': '🐘', 'go': '🐹',
    'html': '🌐', 'css': '🎨', 'json': '📋', 'xml': '📋', 'sql': '🗃️',
    
    // Archives
    'zip': '🗜️', 'rar': '🗜️', '7z': '🗜️',
    
    // Others
    'ipynb': '📓', 'csv': '📊', 'xlsx': '📊'
  };
  return icons[ext] || '📄';
}