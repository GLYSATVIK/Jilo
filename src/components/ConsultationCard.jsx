// ConsultationCard — summary card for the home screen list
import React from 'react';

function formatDate(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now - d) / 86400000);

  if (diffDays === 0) {
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return d.toLocaleDateString('en-IN', { weekday: 'long' });
  } else {
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
}

function getInitials(name) {
  if (!name || name === 'Unknown') return '?';
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const BG_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-purple-100 text-purple-700',
  'bg-emerald-100 text-emerald-700',
  'bg-orange-100 text-orange-700',
  'bg-pink-100 text-pink-700',
];

export default function ConsultationCard({ consultation, onClick, onDelete }) {
  const { patient_name, chief_complaint, structured_data, created_at, status } = consultation;
  const diagnosis = structured_data?.diagnosis;
  const initials = getInitials(patient_name);
  const colorClass = BG_COLORS[patient_name?.charCodeAt(0) % BG_COLORS.length] || BG_COLORS[0];

  return (
    <div
      id={`consultation-${consultation.id}`}
      className="card flex items-center gap-3.5 cursor-pointer hover:shadow-card-hover transition-all duration-200 active:scale-[0.98]"
      onClick={() => onClick?.(consultation)}
    >
      {/* Avatar */}
      <div className={`flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm ${colorClass}`}>
        {initials}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <h3 className="font-semibold text-slate-800 text-sm truncate pr-2">
            {patient_name || 'Unknown Patient'}
          </h3>
          <span className="text-xs text-slate-400 flex-shrink-0">{formatDate(created_at)}</span>
        </div>
        <p className="text-xs text-slate-500 truncate">
          {chief_complaint || diagnosis || 'No chief complaint noted'}
        </p>
      </div>

      {/* Status badge */}
      <div className="flex flex-col items-end gap-1.5">
        <span
          className={`chip text-[10px] uppercase tracking-wide ${
            status === 'approved'
              ? 'bg-patient-light text-patient-dark'
              : 'bg-amber-50 text-amber-600'
          }`}
        >
          {status === 'approved' ? 'Saved' : 'Draft'}
        </span>
        <button
          id={`delete-${consultation.id}`}
          className="text-slate-300 hover:text-recording transition-colors p-0.5"
          onClick={(e) => { e.stopPropagation(); onDelete?.(consultation.id); }}
          aria-label="Delete consultation"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  );
}
