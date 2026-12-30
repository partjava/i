'use client';

import React from 'react';

export default function StitchLogo({
  size = 32,
  className = ''
}: {
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <span
        role="img"
        aria-label="禾硙 Unolgy 伴学灵宠"
        className="w-full h-full pointer-events-none drop-shadow-sm"
        style={{
          background: 'url("/images/mascot-pixel-cat.png") center / contain no-repeat',
          imageRendering: 'pixelated',
        }}
      />
    </div>
  );
}
