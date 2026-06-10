import React from 'react';

function WatermarkImage({ src, alt = '', className = '', imageClassName = '' }) {
  return (
    <div className={`watermark-container ${className}`.trim()}>
      <img src={src} alt={alt} className={imageClassName} />
      <div className="watermark-grid" aria-hidden="true" />
      <div className="watermark-text-layer" aria-hidden="true" />
    </div>
  );
}

export default WatermarkImage;
