// WaveformIndicator — animated recording indicator
import React from 'react';

const NUM_BARS = 8;

export default function WaveformIndicator({ audioLevel = 0, isPaused = false, size = 'lg' }) {
  const bars = Array.from({ length: NUM_BARS }, (_, i) => {
    // Each bar gets a different base height driven by audioLevel + animation
    const base = 0.3 + Math.sin((i / NUM_BARS) * Math.PI) * 0.4;
    const height = isPaused ? 4 : Math.max(4, (base + audioLevel * 0.6) * (size === 'lg' ? 48 : 28));
    return height;
  });

  const dotSize = size === 'lg' ? 'w-5 h-5' : 'w-3 h-3';
  const barContainer = size === 'lg' ? 'h-14 gap-1' : 'h-8 gap-0.5';

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Recording dot */}
      <div
        className={`${dotSize} rounded-full bg-recording shadow-recording ${
          isPaused ? 'opacity-50' : 'animate-pulse-recording'
        }`}
      />

      {/* Waveform bars */}
      <div className={`flex items-center ${barContainer}`}>
        {bars.map((h, i) => (
          <div
            key={i}
            className="waveform-bar transition-all duration-75"
            style={{
              height: `${h}px`,
              animationDelay: `${i * 0.07}s`,
              opacity: isPaused ? 0.3 : 1,
            }}
          />
        ))}
      </div>
    </div>
  );
}
