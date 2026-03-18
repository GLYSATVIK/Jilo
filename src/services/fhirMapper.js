// FHIR Mapper — JS port of whisperflow/backend/fhir_mapper.py
// Maps MediFlow structured_data → FHIR R4 Bundle

function generateFhirId() {
  return crypto.randomUUID();
}

export function mapPatient({ patient_name, age, gender } = {}) {
  const dob = age ? estimateDOBFromAge(parseInt(age)) : undefined;
  return {
    resourceType: 'Patient',
    id: generateFhirId(),
    name: [{ use: 'official', text: patient_name || 'Unknown Patient' }],
    gender: normalizeGender(gender),
    ...(dob ? { birthDate: dob } : {}),
  };
}

export function mapEncounter(patientId) {
  return {
    resourceType: 'Encounter',
    id: generateFhirId(),
    status: 'finished',
    class: {
      system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
      code: 'AMB',
      display: 'ambulatory',
    },
    subject: { reference: `Patient/${patientId}` },
    period: { start: new Date().toISOString() },
  };
}

export function mapCondition(patientId, encounterId, conditionText, isDiagnosis = false) {
  return {
    resourceType: 'Condition',
    id: generateFhirId(),
    clinicalStatus: {
      coding: [{
        system: 'http://terminology.hl7.org/CodeSystem/condition-clinical',
        code: 'active',
      }],
    },
    category: [{
      coding: [{
        system: 'http://terminology.hl7.org/CodeSystem/condition-category',
        code: isDiagnosis ? 'encounter-diagnosis' : 'problem-list-item',
        display: isDiagnosis ? 'Encounter Diagnosis' : 'Problem List Item',
      }],
    }],
    code: { text: conditionText },
    subject: { reference: `Patient/${patientId}` },
    encounter: { reference: `Encounter/${encounterId}` },
    recordedDate: new Date().toISOString(),
  };
}

export function mapObservation(patientId, encounterId, name, value) {
  return {
    resourceType: 'Observation',
    id: generateFhirId(),
    status: 'final',
    code: { text: name },
    subject: { reference: `Patient/${patientId}` },
    encounter: { reference: `Encounter/${encounterId}` },
    valueString: String(value),
    effectiveDateTime: new Date().toISOString(),
  };
}

export function mapMedicationRequest(patientId, encounterId, med) {
  return {
    resourceType: 'MedicationRequest',
    id: generateFhirId(),
    status: 'active',
    intent: 'order',
    medicationCodeableConcept: { text: med.name },
    subject: { reference: `Patient/${patientId}` },
    encounter: { reference: `Encounter/${encounterId}` },
    dosageInstruction: [{
      text: [med.dose, med.frequency, med.duration].filter(Boolean).join(', '),
    }],
    authoredOn: new Date().toISOString(),
  };
}

/** Main mapper: consultation → FHIR Bundle */
export function convertToFHIRBundle(consultation) {
  const { patient_name, age, gender, structured_data = {} } = consultation;
  const { symptoms = [], diagnosis, vitals = {}, medications = [], duration, severity, follow_up } = structured_data;

  const entries = [];

  // 1. Patient
  const patient = mapPatient({ patient_name, age, gender });
  const patientId = patient.id;
  entries.push({ resource: patient });

  // 2. Encounter
  const encounter = mapEncounter(patientId);
  const encounterId = encounter.id;
  entries.push({ resource: encounter });

  // 3. Symptoms as Conditions
  symptoms.forEach(symptom => {
    entries.push({ resource: mapCondition(patientId, encounterId, symptom, false) });
  });

  // 4. Diagnosis as Condition
  if (diagnosis) {
    entries.push({ resource: mapCondition(patientId, encounterId, diagnosis, true) });
  }

  // 5. Vitals as Observations
  Object.entries(vitals).forEach(([name, value]) => {
    if (value) entries.push({ resource: mapObservation(patientId, encounterId, name, value) });
  });

  if (duration) entries.push({ resource: mapObservation(patientId, encounterId, 'Duration of Illness', duration) });
  if (severity) entries.push({ resource: mapObservation(patientId, encounterId, 'Severity', severity) });
  if (follow_up) entries.push({ resource: mapObservation(patientId, encounterId, 'Follow-up Advice', follow_up) });

  // 6. Medications
  medications.forEach(med => {
    if (med.name) entries.push({ resource: mapMedicationRequest(patientId, encounterId, med) });
  });

  return {
    resourceType: 'Bundle',
    id: generateFhirId(),
    type: 'transaction',
    timestamp: new Date().toISOString(),
    entry: entries,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function normalizeGender(gender) {
  if (!gender) return 'unknown';
  const g = gender.toLowerCase();
  if (g.includes('male') && !g.includes('fe')) return 'male';
  if (g.includes('female') || g.includes('fe')) return 'female';
  return 'other';
}

function estimateDOBFromAge(age) {
  if (!age || isNaN(age)) return null;
  const year = new Date().getFullYear() - age;
  return `${year}-01-01`;
}
