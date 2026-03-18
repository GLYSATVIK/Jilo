// StructuredNoteView — inline-editable clinical note display
import React, { useState } from 'react';
import { useAppStore } from '../store/appStore';

function EditableField({ value, onChange, placeholder, multiline = false, className = '' }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    const sharedProps = {
      autoFocus: true,
      value: value || '',
      onChange: (e) => onChange(e.target.value),
      onBlur: () => setEditing(false),
      onKeyDown: (e) => { if (!multiline && e.key === 'Enter') setEditing(false); },
      className: `input-field editable-active text-sm ${className}`,
      placeholder,
    };
    return multiline
      ? <textarea {...sharedProps} rows={3} style={{ resize: 'none' }} />
      : <input {...sharedProps} />;
  }

  return (
    <div
      className={`text-sm text-slate-700 cursor-pointer hover:bg-slate-50 px-1.5 py-1 rounded-lg transition-colors min-h-[28px] ${className}`}
      onClick={() => setEditing(true)}
    >
      {value || <span className="text-slate-300 italic">{placeholder}</span>}
    </div>
  );
}

function Section({ title, icon, children }) {
  return (
    <div className="card mb-3 animate-scale-in">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">{icon}</span>
        <h3 className="font-semibold text-slate-700 text-sm">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function TagList({ items, onAdd, onRemove, placeholder }) {
  const [input, setInput] = useState('');

  const handleAdd = () => {
    if (input.trim()) {
      onAdd(input.trim());
      setInput('');
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-2">
        {items.map((item, i) => (
          <span key={i} className="chip bg-slate-100 text-slate-700 gap-1.5 text-xs">
            {item}
            <button onClick={() => onRemove(i)} className="text-slate-400 hover:text-recording leading-none">×</button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          placeholder={placeholder}
          className="input-field text-sm flex-1"
        />
        <button onClick={handleAdd} className="btn-secondary text-sm px-3 py-2">+</button>
      </div>
    </div>
  );
}

export default function StructuredNoteView({ consultation }) {
  const { updateStructuredField, updatePatientField } = useAppStore();
  const sd = consultation?.structured_data || {};

  if (!consultation) return null;

  return (
    <div className="animate-fade-in">
      {/* Patient Info */}
      <Section title="Patient Information" icon="👤">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="section-label">Name</p>
            <EditableField
              value={consultation.patient_name}
              onChange={v => updatePatientField('patient_name', v)}
              placeholder="Patient name"
            />
          </div>
          <div>
            <p className="section-label">Age</p>
            <EditableField
              value={consultation.age}
              onChange={v => updatePatientField('age', v)}
              placeholder="Age"
            />
          </div>
          <div>
            <p className="section-label">Gender</p>
            <EditableField
              value={consultation.gender}
              onChange={v => updatePatientField('gender', v)}
              placeholder="Gender"
            />
          </div>
          <div>
            <p className="section-label">Duration</p>
            <EditableField
              value={sd.duration}
              onChange={v => updateStructuredField('duration', v)}
              placeholder="How long"
            />
          </div>
        </div>
      </Section>

      {/* Chief Complaint */}
      <Section title="Chief Complaint" icon="💬">
        <EditableField
          value={sd.chief_complaint || consultation.chief_complaint}
          onChange={v => updateStructuredField('chief_complaint', v)}
          placeholder="Primary reason for visit"
          multiline
        />
      </Section>

      {/* Symptoms */}
      <Section title="Symptoms" icon="🌡️">
        <TagList
          items={sd.symptoms || []}
          onAdd={s => updateStructuredField('symptoms', [...(sd.symptoms || []), s])}
          onRemove={i => updateStructuredField('symptoms', (sd.symptoms || []).filter((_, idx) => idx !== i))}
          placeholder="Add symptom..."
        />
      </Section>

      {/* Vitals */}
      <Section title="Vitals" icon="📊">
        <div className="grid grid-cols-2 gap-3">
          {[
            ['temperature', 'Temperature', '98.6°F'],
            ['blood_pressure', 'Blood Pressure', '120/80'],
            ['heart_rate', 'Heart Rate', '72 bpm'],
            ['spo2', 'SpO2', '98%'],
          ].map(([key, label, ph]) => (
            <div key={key}>
              <p className="section-label">{label}</p>
              <EditableField
                value={sd.vitals?.[key]}
                onChange={v => updateStructuredField('vitals', { ...sd.vitals, [key]: v })}
                placeholder={ph}
              />
            </div>
          ))}
        </div>
      </Section>

      {/* Diagnosis */}
      <Section title="Diagnosis" icon="🔬">
        <EditableField
          value={sd.diagnosis}
          onChange={v => updateStructuredField('diagnosis', v)}
          placeholder="Doctor's assessment"
          multiline
        />
        <div className="mt-2">
          <p className="section-label">Severity</p>
          <div className="flex gap-2 mt-1">
            {['Mild', 'Moderate', 'Severe'].map(s => (
              <button
                key={s}
                className={`chip text-xs transition-all ${
                  sd.severity === s
                    ? s === 'Severe'
                      ? 'bg-recording text-white'
                      : s === 'Moderate'
                        ? 'bg-amber-100 text-amber-700 ring-2 ring-amber-400'
                        : 'bg-patient-light text-patient-dark ring-2 ring-patient'
                    : 'bg-slate-100 text-slate-500'
                }`}
                onClick={() => updateStructuredField('severity', s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* Prescription */}
      <Section title="Prescription" icon="💊">
        {(sd.medications || []).map((med, i) => (
          <div key={i} className="flex items-start gap-2 mb-3 p-3 bg-slate-50 rounded-xl">
            <div className="flex-1">
              <input
                value={med.name || ''}
                onChange={e => {
                  const meds = [...sd.medications];
                  meds[i] = { ...meds[i], name: e.target.value };
                  updateStructuredField('medications', meds);
                }}
                placeholder="Medicine name"
                className="input-field text-sm font-medium mb-1.5"
              />
              <div className="grid grid-cols-3 gap-1.5">
                {['dose', 'frequency', 'duration'].map(field => (
                  <input
                    key={field}
                    value={med[field] || ''}
                    onChange={e => {
                      const meds = [...sd.medications];
                      meds[i] = { ...meds[i], [field]: e.target.value };
                      updateStructuredField('medications', meds);
                    }}
                    placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                    className="input-field text-xs py-1.5"
                  />
                ))}
              </div>
            </div>
            <button
              onClick={() => updateStructuredField('medications', sd.medications.filter((_, idx) => idx !== i))}
              className="text-slate-300 hover:text-recording mt-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
        <button
          onClick={() => updateStructuredField('medications', [...(sd.medications || []), { name: '', dose: '', frequency: '', duration: '' }])}
          className="btn-ghost text-sm text-doctor w-full"
        >
          + Add Medication
        </button>
      </Section>

      {/* Advice & Follow-up */}
      <Section title="Advice & Follow-up" icon="📋">
        <div>
          <p className="section-label">Advice</p>
          <EditableField
            value={sd.advice}
            onChange={v => updateStructuredField('advice', v)}
            placeholder="Lifestyle and care instructions"
            multiline
          />
        </div>
        <div className="mt-3">
          <p className="section-label">Follow-up</p>
          <EditableField
            value={sd.follow_up}
            onChange={v => updateStructuredField('follow_up', v)}
            placeholder="When to return"
          />
        </div>
      </Section>
    </div>
  );
}
