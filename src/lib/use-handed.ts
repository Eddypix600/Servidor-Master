import { useCallback, useEffect, useState } from 'react';
import { applyHanded, HANDED_EVENT, readHanded, syncHanded, writeHanded } from './handed.mjs';
import type { Handed } from './handed.mjs';

/** Lado dos controlos táteis (destro/canhoto), reativo e guardado. */
export function useHanded(): { handed: Handed; setHanded: (value: Handed) => void } {
  const [handed, setState] = useState<Handed>(() => (typeof window === 'undefined' ? 'right' : syncHanded(window, document)));
  useEffect(() => {
    const sync = () => { const next = readHanded(window.localStorage); applyHanded(next); setState(next); };
    sync();
    window.addEventListener(HANDED_EVENT, sync);
    return () => window.removeEventListener(HANDED_EVENT, sync);
  }, []);
  const setHanded = useCallback((value: Handed) => {
    const next = writeHanded(window.localStorage, value);
    applyHanded(next);
    setState(next);
    window.dispatchEvent(new Event(HANDED_EVENT));
  }, []);
  return { handed, setHanded };
}
