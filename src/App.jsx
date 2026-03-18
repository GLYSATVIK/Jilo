// App.jsx — root with screen routing via Zustand state
import React, { useEffect } from 'react';
import { useAppStore } from './store/appStore';
import HomeScreen from './screens/HomeScreen';
import RecordingScreen from './screens/RecordingScreen';
import ProcessingScreen from './screens/ProcessingScreen';
import ResultScreen from './screens/ResultScreen';
import SettingsModal from './components/SettingsModal';

// Error banner component
function ErrorBanner() {
  const { error, clearError } = useAppStore();
  if (!error) return null;
  return (
    <div className="fixed top-4 left-4 right-4 z-50 bg-recording-light border border-recording/30 text-recording-dark rounded-2xl px-4 py-3 flex items-start gap-2.5 shadow-card animate-slide-up">
      <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
      <p className="flex-1 text-sm font-medium">{error}</p>
      <button onClick={clearError} className="text-recording hover:text-recording-dark">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

function ScreenRouter() {
  const currentScreen = useAppStore(s => s.currentScreen);
  switch (currentScreen) {
    case 'home':       return <HomeScreen />;
    case 'recording':  return <RecordingScreen />;
    case 'processing': return <ProcessingScreen />;
    case 'result':     return <ResultScreen />;
    default:           return <HomeScreen />;
  }
}

export default function App() {
  const showSettings = useAppStore(s => s.showSettings);

  return (
    <div className="relative max-w-md mx-auto">
      <ErrorBanner />
      <ScreenRouter />
      {showSettings && <SettingsModal />}
    </div>
  );
}
