// MediaRecorder-based audio capture for MediFlow
// Inspired by FreeFlow's AudioRecorder.swift pipeline

let mediaRecorder = null;
let audioStream = null;
let audioChunks = [];
let audioContext = null;
let analyser = null;
let animationFrame = null;

/** Start recording — returns a promise resolving when mic is ready */
export async function startRecording({ onAudioLevel } = {}) {
  try {
    audioStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        sampleRate: 16000, // Optimal for Whisper
        echoCancellation: true,
        noiseSuppression: true,
      }
    });

    audioChunks = [];

    // Set up audio level analyser
    audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(audioStream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    if (onAudioLevel) {
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        onAudioLevel(avg / 128); // 0–1 normalized
        animationFrame = requestAnimationFrame(tick);
      };
      tick();
    }

    // Choose best supported format
    const mimeType = getSupportedMimeType();
    mediaRecorder = new MediaRecorder(audioStream, { mimeType });

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunks.push(e.data);
    };

    mediaRecorder.start(200); // Collect every 200ms for low latency
    return { success: true };
  } catch (error) {
    cleanup();
    if (error.name === 'NotAllowedError') {
      throw new Error('Microphone access denied. Please allow microphone access and try again.');
    }
    throw new Error(`Could not start recording: ${error.message}`);
  }
}

/** Stop recording — returns audio Blob */
export function stopRecording() {
  return new Promise((resolve) => {
    if (!mediaRecorder || mediaRecorder.state === 'inactive') {
      resolve(null);
      return;
    }

    mediaRecorder.onstop = () => {
      const mimeType = getSupportedMimeType();
      const audioBlob = new Blob(audioChunks, { type: mimeType });
      cleanup();
      resolve(audioBlob);
    };

    mediaRecorder.stop();
  });
}

/** Pause recording */
export function pauseRecording() {
  if (mediaRecorder?.state === 'recording') {
    mediaRecorder.pause();
    if (animationFrame) cancelAnimationFrame(animationFrame);
  }
}

/** Resume recording */
export function resumeRecording() {
  if (mediaRecorder?.state === 'paused') {
    mediaRecorder.resume();
  }
}

/** Clean up all resources */
export function cleanup() {
  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }
  if (analyser) {
    analyser.disconnect();
    analyser = null;
  }
  if (audioContext) {
    audioContext.close();
    audioContext = null;
  }
  if (audioStream) {
    audioStream.getTracks().forEach(t => t.stop());
    audioStream = null;
  }
  mediaRecorder = null;
  audioChunks = [];
}

function getSupportedMimeType() {
  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  return types.find(t => MediaRecorder.isTypeSupported(t)) || 'audio/webm';
}

/** Check mic permission status */
export async function checkMicPermission() {
  try {
    const result = await navigator.permissions.query({ name: 'microphone' });
    return result.state; // 'granted' | 'denied' | 'prompt'
  } catch {
    return 'unknown';
  }
}
