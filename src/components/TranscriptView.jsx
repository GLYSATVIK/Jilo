// TranscriptView — live scrolling transcript with speaker colors
import React, { useEffect, useRef } from 'react';

export default function TranscriptView({ segments = [], isLive = false }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    if (isLive) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [segments, isLive]);

  if (segments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-slate-400 gap-2">
        <div className="text-3xl">🎙️</div>
        <p className="text-sm font-medium">Listening...</p>
        <p className="text-xs">Transcript will appear here</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 pb-4 animate-fade-in">
      {segments.map((seg, i) => {
        const isDoctor = seg.speaker === 'Doctor';
        return (
          <div key={i} className={`flex gap-2 ${isDoctor ? 'flex-row' : 'flex-row-reverse'}`}>
            {/* Avatar */}
            <div
              className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                isDoctor ? 'bg-doctor' : 'bg-patient'
              }`}
            >
              {isDoctor ? 'Dr' : 'Pt'}
            </div>

            {/* Bubble */}
            <div
              className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                isDoctor
                  ? 'bg-doctor-light text-doctor-dark rounded-tl-sm'
                  : 'bg-patient-light text-patient-dark rounded-tr-sm'
              }`}
            >
              <span className={`text-[10px] font-semibold block mb-0.5 ${isDoctor ? 'text-doctor' : 'text-patient'}`}>
                {seg.speaker}
              </span>
              {seg.text}
            </div>
          </div>
        );
      })}

      {isLive && (
        <div className="flex items-center gap-1.5 pl-9 mt-1">
          <span className="dot-pulse" />
          <span className="dot-pulse" />
          <span className="dot-pulse" />
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
