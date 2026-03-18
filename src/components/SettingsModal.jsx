// Settings modal — API key, doctor name configuration
import React, { useState } from 'react';
import { useAppStore } from '../store/appStore';

export default function SettingsModal() {
  const { doctorName, setDoctorName, groqApiKey, setGroqApiKey, toggleSettings } = useAppStore();
  const [name, setName] = useState(doctorName);
  const [key, setKey] = useState(groqApiKey);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setDoctorName(name);
    setGroqApiKey(key);
    setSaved(true);
    setTimeout(() => { setSaved(false); toggleSettings(); }, 1000);
  }

  return (
    <>
      <div className="bottom-sheet-overlay" onClick={toggleSettings} />
      <div className="bottom-sheet px-5 py-6 animate-slide-up">
        {/* Handle */}
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-5" />

        <h2 className="font-bold text-slate-800 text-lg mb-5">Settings</h2>

        {/* Doctor name */}
        <div className="mb-4">
          <label className="section-label">Your Name</label>
          <input
            id="doctor-name-input"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Dr. Sharma"
            className="input-field mt-1"
          />
        </div>

        {/* Groq API Key */}
        <div className="mb-5">
          <label className="section-label">Groq API Key</label>
          <div className="relative mt-1">
            <input
              id="groq-key-input"
              type={showKey ? 'text' : 'password'}
              value={key}
              onChange={e => setKey(e.target.value)}
              placeholder="gsk_..."
              className="input-field pr-10"
            />
            <button
              onClick={() => setShowKey(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              {showKey ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Get a free key at{' '}
            <a href="https://console.groq.com" target="_blank" rel="noopener noreferrer" className="text-doctor underline">
              console.groq.com
            </a>
            {' '}· Stored locally on device only
          </p>
        </div>

        {/* LLM info */}
        <div className="bg-doctor-light rounded-xl p-3 mb-5">
          <p className="text-xs text-doctor-dark font-medium">🤖 AI Models in use</p>
          <p className="text-xs text-doctor-dark/70 mt-1">Transcription: Whisper Large v3 (Groq)</p>
          <p className="text-xs text-doctor-dark/70">Extraction: Llama 3.3 70B (Groq)</p>
          <p className="text-xs text-doctor-dark/70 mt-1 italic">Architecture ready for local LLM (Ollama/vLLM)</p>
        </div>

        <button
          id="save-settings-btn"
          onClick={handleSave}
          className={`btn-primary w-full ${saved ? 'bg-patient' : ''}`}
        >
          {saved ? '✓ Saved!' : 'Save Settings'}
        </button>
      </div>
    </>
  );
}
