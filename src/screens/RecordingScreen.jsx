// RecordingScreen — live recording with waveform and live transcript
import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/appStore';
import WaveformIndicator from '../components/WaveformIndicator';
import TranscriptView from '../components/TranscriptView';
import { startRecording, stopRecording, pauseRecording, resumeRecording, cleanup } from '../services/audioRecorder';
import { transcribeAudio, extractMedicalEntities, getGroqApiKey } from '../services/groqClient';
import { createConsultation } from '../services/db';

export default function RecordingScreen() {
  const {
    isRecording, isPaused, liveTranscript, recordingDuration,
    setRecording, setPaused, setAudioLevel, audioLevel, tickDuration,
    setScreen, setTranscript, setStructuredData, setProcessing, setError,
    activeConsultation,
  } = useAppStore();

  const timerRef = useRef(null);
  const audioBlobRef = useRef(null);
  const [started, setStarted] = useState(false);

  // Auto-start recording on mount
  useEffect(() => {
    beginRecording();
    return () => {
      clearInterval(timerRef.current);
      cleanup();
    };
  }, []);

  async function beginRecording() {
    try {
      await startRecording({
        onAudioLevel: (level) => setAudioLevel(level),
      });
      setRecording(true);
      setStarted(true);

      timerRef.current = setInterval(() => {
        tickDuration();
      }, 1000);
    } catch (err) {
      setError(err.message);
      setScreen('home');
    }
  }

  async function handlePause() {
    if (isPaused) {
      resumeRecording();
      setPaused(false);
    } else {
      pauseRecording();
      setPaused(true);
    }
  }

  async function handleEndVisit() {
    clearInterval(timerRef.current);
    setRecording(false);

    try {
      const blob = await stopRecording();
      if (!blob || blob.size < 100) {
        throw new Error('No audio captured. Please speak clearly into the microphone.');
      }
      
      console.log(`Audio captured: ${blob.size} bytes, type: ${blob.type}`);
      audioBlobRef.current = blob;
      setScreen('processing');
      setProcessing(true);

      let rawTranscript;
      try {
        rawTranscript = await transcribeAudio(blob);
        if (!rawTranscript || rawTranscript.trim().length === 0) {
          throw new Error('The transcription was empty. This might be due to low volume or background noise.');
        }
      } catch (err) {
        console.error('RecordingScreen Transcription Error:', err);
        setError('Transcription failed: ' + err.message);
        rawTranscript = `Transcription failed (${err.message}). Please edit note manually.`;
      }

      try {
        const extracted = await extractMedicalEntities(rawTranscript);
        
        // Update both transcript and data from the joint extraction
        if (extracted.diarized_transcript) {
          setTranscript(extracted.diarized_transcript);
        }

        const structuredData = {
          chief_complaint: extracted.chief_complaint,
          symptoms: extracted.symptoms || [],
          vitals: extracted.vitals || {},
          diagnosis: extracted.diagnosis,
          medications: extracted.medications || [],
          advice: extracted.advice,
          duration: extracted.duration,
          severity: extracted.severity,
          follow_up: extracted.follow_up,
        };

        const demographics = {
          patient_name: extracted.patient_name !== 'Unknown' ? extracted.patient_name : '',
          age: extracted.age || '',
          gender: extracted.gender || '',
        };
        
        setStructuredData(structuredData, demographics);
      } catch (err) {
        setError('AI extraction failed: ' + err.message);
        // Fallback for transcript if extraction fails entirely
        setTranscript([{ speaker: 'Doctor', text: rawTranscript }]);
        setStructuredData({ symptoms: [], medications: [], vitals: {} });
      }

      setProcessing(false);
      setScreen('result');
    } catch (err) {
      setError('Something went wrong: ' + err.message);
      setProcessing(false);
      setScreen('result');
    }
  }

  function formatDuration(s) {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  }

  return (
    <div className="flex flex-col min-h-dvh bg-white screen-enter">
      {/* Top bar */}
      <div className="px-5 pt-12 pb-4 flex items-center justify-between border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${isPaused ? 'bg-amber-400' : 'bg-recording animate-pulse'}`} />
          <span className="text-sm font-semibold text-slate-700">
            {isPaused ? 'Paused' : 'Recording'}
          </span>
        </div>
        <span className="font-mono text-sm font-semibold text-slate-500 tabular-nums">
          {formatDuration(recordingDuration)}
        </span>
      </div>

      {/* Waveform area */}
      <div className="flex flex-col items-center justify-center py-10 px-6 bg-gradient-to-b from-white to-recording-light/20">
        <WaveformIndicator audioLevel={audioLevel} isPaused={isPaused} size="lg" />
        <p className="mt-4 text-sm text-slate-400 font-medium">
          {isPaused ? 'Recording paused' : 'Listening to conversation...'}
        </p>
      </div>

      {/* Live transcript */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        <p className="section-label mb-3">Live Transcript</p>
        <TranscriptView segments={liveTranscript} isLive={!isPaused} />
      </div>

      {/* Action buttons */}
      <div className="px-5 pb-10 pt-4 bg-white border-t border-slate-100 flex gap-3">
        <button
          id="pause-btn"
          onClick={handlePause}
          className="btn-secondary flex-1 flex items-center justify-center gap-2"
        >
          {isPaused ? (
            <>
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
              Resume
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
              Pause
            </>
          )}
        </button>

        <button
          id="end-visit-btn"
          onClick={handleEndVisit}
          className="btn-danger flex-[2] flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          End Visit
        </button>
      </div>
    </div>
  );
}
