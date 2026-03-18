// Zustand store for MediFlow
import { create } from 'zustand';
import { getAllConsultations, saveConsultation, deleteConsultation as dbDelete, createConsultation } from '../services/db';

export const useAppStore = create((set, get) => ({
  // ─── State ───────────────────────────────────────────────────────────────
  consultations: [],
  currentScreen: 'home',      // 'home' | 'recording' | 'processing' | 'result'
  activeConsultation: null,
  
  // Recording state
  isRecording: false,
  isPaused: false,
  isProcessing: false,
  recordingDuration: 0,
  audioLevel: 0,
  liveTranscript: [],         // [{ speaker, text }]

  // UI state
  searchQuery: '',
  error: null,
  doctorName: localStorage.getItem('mediflow_doctor_name') || 'Doctor',
  groqApiKey: localStorage.getItem('mediflow_groq_key') || '',
  showSettings: false,
  showFhirSheet: false,

  // ─── Actions ─────────────────────────────────────────────────────────────

  setScreen: (screen) => set({ currentScreen: screen }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
  setAudioLevel: (audioLevel) => set({ audioLevel }),

  setDoctorName: (name) => {
    localStorage.setItem('mediflow_doctor_name', name);
    set({ doctorName: name });
  },

  setGroqApiKey: (key) => {
    localStorage.setItem('mediflow_groq_key', key);
    set({ groqApiKey: key });
  },

  toggleSettings: () => set(s => ({ showSettings: !s.showSettings })),
  toggleFhirSheet: () => set(s => ({ showFhirSheet: !s.showFhirSheet })),

  // Load all consultations from IndexedDB
  loadConsultations: async () => {
    try {
      const consultations = await getAllConsultations();
      set({ consultations });
    } catch (e) {
      set({ error: 'Failed to load consultations: ' + e.message });
    }
  },

  // Start a new consultation session
  beginConsultation: () => {
    const consultation = createConsultation();
    set({
      activeConsultation: consultation,
      isRecording: false,
      isPaused: false,
      isProcessing: false,
      liveTranscript: [],
      recordingDuration: 0,
      audioLevel: 0,
      currentScreen: 'recording',
      error: null,
    });
    return consultation;
  },

  // Update recording state
  setRecording: (isRecording) => set({ isRecording }),
  setPaused: (isPaused) => set({ isPaused }),

  // Add a transcript segment in real time
  addTranscriptSegment: (segment) => set(s => ({
    liveTranscript: [...s.liveTranscript, segment],
  })),

  // Set full transcript after recording
  setTranscript: (transcript) => set(s => ({
    activeConsultation: s.activeConsultation ? { ...s.activeConsultation, transcript } : null,
    liveTranscript: transcript,
  })),

  // Update active consultation with extracted data
  setStructuredData: (structuredData, demographics = {}) => set(s => ({
    activeConsultation: s.activeConsultation
      ? {
          ...s.activeConsultation,
          ...demographics,
          structured_data: structuredData,
          chief_complaint: structuredData.chief_complaint || s.activeConsultation.chief_complaint,
        }
      : null,
  })),

  // Update a single field in structured_data (for inline editing)
  updateStructuredField: (field, value) => set(s => ({
    activeConsultation: s.activeConsultation
      ? {
          ...s.activeConsultation,
          structured_data: { ...s.activeConsultation.structured_data, [field]: value },
        }
      : null,
  })),

  // Update patient demographics directly
  updatePatientField: (field, value) => set(s => ({
    activeConsultation: s.activeConsultation
      ? { ...s.activeConsultation, [field]: value }
      : null,
  })),

  // Tick recording duration every second
  tickDuration: () => set(s => ({ recordingDuration: s.recordingDuration + 1 })),

  // Save approved consultation to DB
  approveAndSave: async () => {
    const { activeConsultation, consultations } = get();
    if (!activeConsultation) return;

    const updated = { ...activeConsultation, status: 'approved', updated_at: new Date().toISOString() };
    await saveConsultation(updated);

    const exists = consultations.find(c => c.id === updated.id);
    set({
      consultations: exists
        ? consultations.map(c => c.id === updated.id ? updated : c)
        : [updated, ...consultations],
      currentScreen: 'home',
      activeConsultation: null,
    });
  },

  // Delete a consultation
  removeConsultation: async (id) => {
    await dbDelete(id);
    set(s => ({ consultations: s.consultations.filter(c => c.id !== id) }));
  },

  // Open an existing consultation for viewing/editing
  openConsultation: (consultation) => set({
    activeConsultation: { ...consultation },
    liveTranscript: consultation.transcript || [],
    currentScreen: 'result',
  }),

  // Search filter
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  getFilteredConsultations: () => {
    const { consultations, searchQuery } = get();
    if (!searchQuery.trim()) return consultations;
    const q = searchQuery.toLowerCase();
    return consultations.filter(c =>
      c.patient_name?.toLowerCase().includes(q) ||
      c.chief_complaint?.toLowerCase().includes(q) ||
      c.structured_data?.diagnosis?.toLowerCase().includes(q)
    );
  },

  setProcessing: (isProcessing) => set({ isProcessing }),

  goHome: () => set({ currentScreen: 'home', activeConsultation: null, liveTranscript: [], error: null }),
}));
