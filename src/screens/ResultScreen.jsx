// ResultScreen — structured note with inline editing, FHIR export, approve & save
import React, { useState } from 'react';
import { useAppStore } from '../store/appStore';
import StructuredNoteView from '../components/StructuredNoteView';
import TranscriptView from '../components/TranscriptView';
import { convertToFHIRBundle } from '../services/fhirMapper';

export default function ResultScreen() {
  const {
    activeConsultation, liveTranscript, approveAndSave, goHome,
    showFhirSheet, toggleFhirSheet,
  } = useAppStore();

  const [tab, setTab] = useState('note'); // 'note' | 'transcript'
  const [saved, setSaved] = useState(false);

  async function handleApprove() {
    await approveAndSave();
    setSaved(true);
  }

  const fhirBundle = activeConsultation ? convertToFHIRBundle(activeConsultation) : null;

  return (
    <div className="flex flex-col min-h-dvh bg-surface screen-enter">
      {/* Header */}
      <div className="bg-white border-b border-slate-100 px-5 pt-12 pb-0 sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-3">
          <button
            id="back-btn"
            onClick={goHome}
            className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors"
          >
            <svg className="w-5 h-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex-1">
            <h1 className="font-bold text-slate-800">
              {activeConsultation?.patient_name || 'Clinical Note'}
            </h1>
            <p className="text-xs text-slate-400">
              {activeConsultation?.chief_complaint || activeConsultation?.structured_data?.chief_complaint || 'Review and edit below'}
            </p>
          </div>
          <button
            id="fhir-btn"
            onClick={toggleFhirSheet}
            className="text-xs font-semibold text-doctor bg-doctor-light px-3 py-1.5 rounded-lg hover:bg-doctor/20 transition-colors"
          >
            FHIR
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl mb-0 w-fit">
          {['note', 'transcript'].map(t => (
            <button
              key={t}
              id={`tab-${t}`}
              onClick={() => setTab(t)}
              className={`text-sm font-medium px-4 py-1.5 rounded-lg transition-all ${
                tab === t ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {t === 'note' ? '📋 Note' : '🎙️ Transcript'}
            </button>
          ))}
        </div>
        <div className="h-4" />
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 pb-36">
        {tab === 'note' ? (
          <StructuredNoteView consultation={activeConsultation} />
        ) : (
          <TranscriptView segments={liveTranscript} isLive={false} />
        )}
      </div>

      {/* Bottom actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 px-5 pt-4 pb-10">
        <div className="flex gap-3">
          <button
            id="discard-btn"
            onClick={goHome}
            className="btn-secondary flex-1"
          >
            Discard
          </button>
          <button
            id="approve-save-btn"
            onClick={handleApprove}
            className="btn-primary flex-[2] flex items-center justify-center gap-2"
          >
            {saved ? (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Saved!
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                Approve & Save
              </>
            )}
          </button>
        </div>
      </div>

      {/* FHIR Bottom Sheet */}
      {showFhirSheet && (
        <>
          <div className="bottom-sheet-overlay" onClick={toggleFhirSheet} />
          <div className="bottom-sheet px-5 py-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">FHIR R4 Bundle</h3>
              <button onClick={toggleFhirSheet} className="btn-ghost text-slate-400 p-1.5">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex gap-2 mb-4">
              <span className="chip bg-patient-light text-patient-dark text-xs">
                {fhirBundle?.entry?.length || 0} Resources
              </span>
              <span className="chip bg-doctor-light text-doctor text-xs">R4 Compatible</span>
            </div>

            <div className="bg-slate-900 rounded-xl p-4 overflow-y-auto max-h-80">
              <pre className="text-xs text-slate-300 font-mono whitespace-pre-wrap break-all leading-relaxed">
                {JSON.stringify(fhirBundle, null, 2)}
              </pre>
            </div>

            <button
              id="copy-fhir-btn"
              onClick={() => navigator.clipboard.writeText(JSON.stringify(fhirBundle, null, 2))}
              className="btn-secondary w-full mt-4 flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Copy JSON
            </button>
          </div>
        </>
      )}
    </div>
  );
}
