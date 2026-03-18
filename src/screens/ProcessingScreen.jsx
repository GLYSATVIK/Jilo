// ProcessingScreen — animated loading state while AI generates note
import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/appStore';

const STEPS = [
  { label: 'Processing audio...', duration: 1500 },
  { label: 'Running transcription...', duration: 2000 },
  { label: 'Extracting clinical data...', duration: 2000 },
  { label: 'Generating clinical note...', duration: 1500 },
];

export default function ProcessingScreen() {
  const { currentScreen } = useAppStore();
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    let i = 0;
    function next() {
      i++;
      if (i < STEPS.length) {
        setStepIdx(i);
        setTimeout(next, STEPS[i].duration);
      }
    }
    const timeout = setTimeout(next, STEPS[0].duration);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-dvh bg-white px-8 screen-enter">
      {/* Medical cross pulse */}
      <div className="relative mb-10">
        <div className="w-24 h-24 rounded-full bg-doctor-light flex items-center justify-center animate-pulse">
          <div className="w-16 h-16 rounded-full bg-doctor/20 flex items-center justify-center">
            <svg className="w-8 h-8 text-doctor" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
        </div>

        {/* Orbiting dot */}
        <div
          className="absolute top-1/2 left-1/2 w-4 h-4 -ml-2 -mt-2"
          style={{
            animation: 'orbit 2s linear infinite',
            transformOrigin: '-24px 0',
          }}
        >
          <div className="w-4 h-4 rounded-full bg-doctor" />
        </div>
      </div>

      <h2 className="text-xl font-bold text-slate-800 mb-2 text-center">
        Generating Clinical Note
      </h2>

      <div className="flex items-center gap-1.5 mb-6">
        <span className="dot-pulse" />
        <span className="dot-pulse" />
        <span className="dot-pulse" />
      </div>

      {/* Step progress */}
      <div className="w-full max-w-xs space-y-2">
        {STEPS.map((step, i) => (
          <div
            key={i}
            className={`flex items-center gap-3 py-2 px-3 rounded-xl transition-all duration-500 ${
              i < stepIdx ? 'opacity-50' : i === stepIdx ? 'bg-doctor-light' : 'opacity-25'
            }`}
          >
            <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
              i < stepIdx ? 'bg-patient' : i === stepIdx ? 'bg-doctor' : 'bg-slate-200'
            }`}>
              {i < stepIdx ? (
                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <div className={`w-2 h-2 rounded-full ${i === stepIdx ? 'bg-white animate-pulse' : 'bg-slate-400'}`} />
              )}
            </div>
            <span className={`text-sm font-medium ${i === stepIdx ? 'text-doctor-dark' : 'text-slate-400'}`}>
              {step.label}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-8 text-xs text-slate-400 text-center">
        Powered by Groq AI · Usually takes &lt;5 seconds
      </p>

      <style>{`
        @keyframes orbit {
          0% { transform: rotate(0deg) translateX(48px); }
          100% { transform: rotate(360deg) translateX(48px); }
        }
      `}</style>
    </div>
  );
}
