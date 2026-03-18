// HomeScreen — welcome, recent consultations, search
import React, { useEffect } from 'react';
import { useAppStore } from '../store/appStore';
import ConsultationCard from '../components/ConsultationCard';

export default function HomeScreen() {
  const {
    doctorName, loadConsultations, beginConsultation, removeConsultation,
    openConsultation, searchQuery, setSearchQuery, getFilteredConsultations,
    toggleSettings,
  } = useAppStore();

  useEffect(() => { loadConsultations(); }, []);

  const consultations = getFilteredConsultations();

  return (
    <div className="flex flex-col min-h-dvh bg-surface">
      {/* Header */}
      <div className="bg-white border-b border-slate-100 px-5 pt-12 pb-5 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-1">
          <div>
            <p className="text-xs text-slate-400 font-medium">Good morning,</p>
            <h1 className="text-xl font-bold text-slate-800">Dr. {doctorName} 👋</h1>
          </div>
          <button
            id="settings-btn"
            onClick={toggleSettings}
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors"
          >
            <svg className="w-5 h-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>

        {/* Search */}
        <div className="mt-4 relative">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            id="search-input"
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search patients, diagnoses..."
            className="input-field pl-10 text-sm"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 py-5 pb-32 overflow-y-auto">
        {consultations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center animate-fade-in">
            <div className="text-5xl mb-4">🩺</div>
            <h2 className="text-lg font-semibold text-slate-700 mb-2">
              {searchQuery ? 'No results found' : 'No consultations yet'}
            </h2>
            <p className="text-sm text-slate-400 max-w-xs">
              {searchQuery
                ? `No patients match "${searchQuery}"`
                : 'Tap the button below to start your first consultation'}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {searchQuery ? `${consultations.length} Result${consultations.length !== 1 ? 's' : ''}` : 'Recent Consultations'}
              </h2>
            </div>
            <div className="flex flex-col gap-3 animate-fade-in">
              {consultations.map(c => (
                <ConsultationCard
                  key={c.id}
                  consultation={c}
                  onClick={openConsultation}
                  onDelete={removeConsultation}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* FAB — Start Consultation */}
      <div className="fixed bottom-6 left-0 right-0 px-5 z-20">
        <button
          id="start-consultation-btn"
          onClick={beginConsultation}
          className="btn-primary w-full flex items-center justify-center gap-2.5 py-4 text-base"
        >
          <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
          Start New Consultation
        </button>
      </div>
    </div>
  );
}
