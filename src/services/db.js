// IndexedDB wrapper for MediFlow consultations using idb library
import { openDB } from 'idb';

const DB_NAME = 'mediflow';
const DB_VERSION = 1;
const STORE = 'consultations';

async function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('created_at', 'created_at');
        store.createIndex('patient_name', 'patient_name');
      }
    },
  });
}

/** Save or update a consultation */
export async function saveConsultation(consultation) {
  const db = await getDB();
  await db.put(STORE, {
    ...consultation,
    updated_at: new Date().toISOString(),
  });
  return consultation;
}

/** Get all consultations sorted by date (newest first) */
export async function getAllConsultations() {
  const db = await getDB();
  const all = await db.getAll(STORE);
  return all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

/** Get a single consultation */
export async function getConsultation(id) {
  const db = await getDB();
  return db.get(STORE, id);
}

/** Delete a consultation */
export async function deleteConsultation(id) {
  const db = await getDB();
  await db.delete(STORE, id);
}

/** Create a new consultation object */
export function createConsultation(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    patient_name: '',
    age: '',
    gender: '',
    chief_complaint: '',
    transcript: [],         // Array of { speaker, text }
    structured_data: {      // FHIR-ready structured data
      symptoms: [],
      diagnosis: '',
      vitals: {},
      medications: [],
      advice: '',
      duration: '',
      severity: '',
      follow_up: '',
    },
    audio_blob: null,       // Optional
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    status: 'draft',        // 'draft' | 'approved'
    ...overrides,
  };
}

/** Search consultations by patient name or chief complaint */
export async function searchConsultations(query) {
  const all = await getAllConsultations();
  if (!query.trim()) return all;
  const q = query.toLowerCase();
  return all.filter(c =>
    c.patient_name?.toLowerCase().includes(q) ||
    c.chief_complaint?.toLowerCase().includes(q) ||
    c.structured_data?.diagnosis?.toLowerCase().includes(q)
  );
}
