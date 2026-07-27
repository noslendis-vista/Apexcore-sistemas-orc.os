import { useState, useEffect } from 'react';
import { safeStorage } from './safeStorage';

export function useLocalStorageState<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    try {
      const item = safeStorage.getItem(key);
      if (item !== null) {
        return JSON.parse(item);
      }
    } catch (e) {
      console.warn("Error reading localStorage", e);
    }
    return initialValue;
  });

  useEffect(() => {
    try {
      safeStorage.setItem(key, JSON.stringify(state));
    } catch (e) {
      console.warn("Error setting localStorage", e);
    }
  }, [key, state]);

  return [state, setState];
}
