import { useCallback, useEffect, useState } from 'react';
import { applyInputMode, currentEnvironment, readInputMode, resolveInputMode, syncInputMode, writeInputMode } from './input-mode.mjs';
import type { InputMode, InputPreference } from './input-mode.mjs';

const EVENT = 'city-input-mode';

/** Modo de controlos (PC vs toque) reativo, com preferência manual guardada. */
export function useInputMode(): { mode: InputMode; preference: InputPreference; setPreference: (value: InputPreference) => void } {
  const [mode, setMode] = useState<InputMode>(() => (typeof window === 'undefined' ? 'desktop' : syncInputMode(window, document)));
  const [preference, setPreferenceState] = useState<InputPreference>(() => (typeof window === 'undefined' ? 'auto' : readInputMode(window.localStorage)));
  useEffect(() => {
    const sync = () => {
      setMode(resolveInputMode(currentEnvironment(window), window.localStorage));
      setPreferenceState(readInputMode(window.localStorage));
    };
    sync();
    applyInputMode(resolveInputMode(currentEnvironment(window), window.localStorage));
    const queries = ['(pointer: coarse)', '(pointer: fine)', '(hover: hover)'].map((q) => window.matchMedia(q));
    for (const q of queries) q.addEventListener?.('change', sync);
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    window.addEventListener(EVENT, sync);
    return () => {
      for (const q of queries) q.removeEventListener?.('change', sync);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);
  const setPreference = useCallback((value: InputPreference) => {
    writeInputMode(window.localStorage, value);
    const next = resolveInputMode(currentEnvironment(window), window.localStorage);
    applyInputMode(next);
    setPreferenceState(readInputMode(window.localStorage));
    setMode(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return { mode, preference, setPreference };
}
