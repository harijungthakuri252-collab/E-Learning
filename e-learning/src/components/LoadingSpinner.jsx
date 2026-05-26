import React from 'react';
import './LoadingSpinner.css';

export default function LoadingSpinner({ 
  size = 'medium', 
  color = '#2563eb', 
  text = '', 
  overlay = false,
  className = '' 
}) {
  const sizeClasses = {
    small: 'spinner-small',
    medium: 'spinner-medium', 
    large: 'spinner-large'
  };

  const spinner = (
    <div className={`loading-spinner ${sizeClasses[size]} ${className}`}>
      <div 
        className="spinner-circle" 
        style={{ borderTopColor: color, borderRightColor: color }}
      />
      {text && <div className="spinner-text">{text}</div>}
    </div>
  );

  if (overlay) {
    return (
      <div className="spinner-overlay">
        {spinner}
      </div>
    );
  }

  return spinner;
}

// Inline loading for buttons
export function ButtonSpinner({ size = 16, color = 'currentColor' }) {
  return (
    <div 
      className="button-spinner"
      style={{ 
        width: size, 
        height: size,
        borderTopColor: color,
        borderRightColor: color
      }}
    />
  );
}

// Page loading component
export function PageLoader({ message = 'Loading...' }) {
  return (
    <div className="page-loader">
      <LoadingSpinner size="large" text={message} />
    </div>
  );
}