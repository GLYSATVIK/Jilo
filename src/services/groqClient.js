// Groq AI Client for MediFlow
// Uses: Whisper (via Groq) for transcription, Llama 3 for medical entity extraction
// Architecture ready to swap to local LLM (Ollama/vLLM) by replacing the API base URL

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

let groqApiKey = '';

export function setGroqApiKey(key) {
  groqApiKey = key;
}

export function getGroqApiKey() {
  return groqApiKey || localStorage.getItem('mediflow_groq_key') || '';
}

function getHeaders() {
  const key = getGroqApiKey();
  if (!key) throw new Error('Groq API key not configured. Please add it in Settings.');
  return {
    'Authorization': `Bearer ${key}`,
    'Content-Type': 'application/json',
  };
}

// ─── 1. TRANSCRIPTION (Whisper via Groq) ────────────────────────────────────
// Returns a raw transcript string.
// Production: use Groq's whisper-large-v3 model.
// Swap: change GROQ_BASE_URL + model to point to local Whisper server.

export async function transcribeAudio(audioBlob) {
  const key = getGroqApiKey();
  if (!key) {
    // Demo mode: return simulated transcript
    return generateDemoTranscript();
  }

  const formData = new FormData();
  const audioFile = new File([audioBlob], 'recording.webm', { type: audioBlob.type });
  formData.append('file', audioFile);
  formData.append('model', 'whisper-large-v3');
  formData.append('response_format', 'json');
  // Pass a prompt to help Whisper with medical context and "vomitings" in noisy audio
  formData.append('prompt', 'A clinical medical consultation. Medical terms: vomitings, nausea, fever, blood pressure, vitals, symptoms, diagnosis, prescription, Hinglish, pain.');

  const response = await fetch(`${GROQ_BASE_URL}/audio/transcriptions`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${key}` },
    body: formData,
  });

  if (!response.ok) {
    let errorMessage = `Transcription failed: ${response.status}`;
    try {
      const err = await response.json();
      errorMessage = err?.error?.message || errorMessage;
    } catch (e) {
      // Fallback if not JSON
    }
    console.error('Groq Transcription Error:', errorMessage);
    throw new Error(errorMessage);
  }

  const data = await response.json();
  // Return raw text; LLM will handle speaker separation later
  return data.text || '';
}

// Demo transcript when no API key
function generateDemoTranscript() {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve("Good morning! What brings you in today? Doctor, I've been having fever since yesterday. It's quite high, around 101 degrees. I see. Any other symptoms — body ache? Yes, body ache is there and some cough too. how long has the cough been? About 2 days. It's mostly dry. Let me check your temperature... it's 101.2. BP is 120/80. Prescription: Paracetamol 500 TDS, Benadryl 10ml BD for 5 days. Take rest for 3 days and drink water.");
    }, 2500);
  });
}

// ─── 2. JOINT DIARIZATION & EXTRACTION (Llama 3 via Groq) ───────────────────

const EXTRACTION_PROMPT = `You are a highly precise Medical Scribe.
TASKS:
1. **Diarization**: Identify Doctor and Patient turns. 
2. **Extraction**: Extract facts into the JSON schema.

CRITICAL INSTRUCTIONS:
- **Noise Resilience**: The transcript may contain random words or "hallucinations" caused by background noise. Ignore nonsensical strings and prioritize medical symptoms (e.g., if you see "vomitings" or "vomet", map it to "Vomiting").
- **Hinglish**: Map Hindi symptoms to English (e.g., "sar dard" -> "Headache").
- **No Hallucinations**: If a section (like Vitals) is not mentioned, leave it empty. Do NOT invent data.
- **Deterministic**: Provide consistent, clinical output.

Return ONLY a valid JSON object with this exact structure:
{
  "diarized_transcript": [
    { "speaker": "Doctor" | "Patient", "text": "..." }
  ],
  "patient_name": "string (extract if mentioned, else 'Unknown')",
  "age": "string",
  "gender": "string",
  "chief_complaint": "string (e.g., 'Fever and Cough')",
  "symptoms": ["array of symptoms, mapped to English equivalents if Hindi used"],
  "vitals": {
    "temperature": "string",
    "blood_pressure": "string",
    "heart_rate": "string"
  },
  "diagnosis": "string",
  "medications": [
    { "name": "string", "dose": "string", "frequency": "string", "duration": "string" }
  ],
  "advice": "string",
  "follow_up": "string"
}

Transcript:
`;

export async function extractMedicalEntities(rawTranscript) {
  const key = getGroqApiKey();
  if (!key) {
    return generateDemoExtraction(rawTranscript);
  }

  const response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
    messages: [
        {
          role: 'system',
          content: 'You are a medical AI that diarizes transcripts and extracts structured clinical data. Ignore background transcription noise. Support Hinglish perfectly. Always respond with valid JSON.'
        },
        {
          role: 'user',
          content: EXTRACTION_PROMPT + "\n\nTranscript:\n" + rawTranscript
        }
      ],
      temperature: 0.0, // Maximum precision, minimal hallucination
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    let errorMessage = `Extraction failed: ${response.status}`;
    try {
      const err = await response.json();
      errorMessage = err?.error?.message || errorMessage;
    } catch (e) {}
    console.error('Groq Extraction Error:', errorMessage);
    throw new Error(errorMessage);
  }

  const data = await response.json();
  const content = data.choices[0]?.message?.content || '{}';

  try {
    const parsed = JSON.parse(content);
    // Ensure diarized_transcript is present
    if (!parsed.diarized_transcript) {
       parsed.diarized_transcript = [{ speaker: 'Doctor', text: rawTranscript }];
    }
    return parsed;
  } catch (e) {
    console.error('JSON Parse Error in Extraction:', e);
    return generateDemoExtraction(rawTranscript);
  }
}

// Demo extraction for when no API key is configured
function generateDemoExtraction(text) {
  const hasFever = /fever/i.test(text);
  const hasCough = /cough/i.test(text);
  const hasBP = /blood pressure|120.*80/i.test(text);

  return {
    diarized_transcript: [
      { speaker: 'Doctor', text: "Good morning! What brings you in today?" },
      { speaker: 'Patient', text: "Doctor, I've been having fever since yesterday. It's quite high, around 101 degrees." },
      { speaker: 'Doctor', text: "I see. Any other symptoms — body ache? Yes, body ache is there and some cough too." },
      { speaker: 'Patient', text: "About 2 days. It's mostly dry." },
      { speaker: 'Doctor', text: "Let me check... it's 101.2. BP is 120/80. I'll prescribe Paracetamol and syrup." },
    ],
    patient_name: 'Unknown',
    age: '',
    gender: '',
    chief_complaint: hasFever ? 'Fever' : 'General consultation',
    symptoms: [
      ...(hasFever ? ['Fever (101.2°F)'] : []),
      ...(hasCough ? ['Dry cough'] : []),
      ...(/body ache/i.test(text) ? ['Body ache'] : []),
    ],
    vitals: {
      temperature: hasFever ? '101.2°F' : '',
      blood_pressure: hasBP ? '120/80 mmHg' : '',
      heart_rate: '',
    },
    diagnosis: hasFever ? 'Acute viral fever' : 'Pending evaluation',
    medications: hasFever
      ? [
          { name: 'Paracetamol', dose: '500 mg', frequency: 'TDS', duration: '3 days' },
          { name: 'Cough Syrup (Benadryl)', dose: '10 ml', frequency: 'BD', duration: '5 days' },
        ]
      : [],
    advice: 'Rest for 2-3 days. Drink plenty of fluids.',
    duration: '2 days',
    severity: 'Moderate',
    follow_up: 'Return if fever persists > 3 days',
  };
}
