const memoryStore = new Map<string, string>();

function checkStorage(): boolean {
  try {
    const testKey = '__storage_test__';
    window.localStorage.setItem(testKey, testKey);
    window.localStorage.removeItem(testKey);
    return true;
  } catch (e) {
    return false;
  }
}

const isStorageAvailable = checkStorage();

export const safeStorage = {
  getItem(key: string): string | null {
    if (isStorageAvailable) {
      try {
        return window.localStorage.getItem(key);
      } catch (e) {
        // Fall through
      }
    }
    return memoryStore.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    // Implement safeguard for heavy data (such as base64 images or strings > 150KB)
    // To protect local storage quota (5MB) from filling up and causing errors.
    const isHeavy = value.length > 150 * 1024 || value.includes('data:image/');

    if (isHeavy) {
      console.warn(`[SafeStorage] Key "${key}" has heavy data (${Math.round(value.length / 1024)} KB). Storing in memory only to prevent QuotaExceededError.`);
      memoryStore.set(key, String(value));
      // Remove from physical localStorage to free up space
      if (isStorageAvailable) {
        try {
          window.localStorage.removeItem(key);
        } catch (_) {}
      }
      return;
    }

    if (isStorageAvailable) {
      try {
        window.localStorage.setItem(key, value);
        return;
      } catch (e) {
        console.warn(`[SafeStorage] localStorage setItem failed for "${key}". Storing in memory.`, e);
      }
    }
    memoryStore.set(key, String(value));
  },
  removeItem(key: string): void {
    if (isStorageAvailable) {
      try {
        window.localStorage.removeItem(key);
        return;
      } catch (e) {
        // Fall through
      }
    }
    memoryStore.delete(key);
  },
  clear(): void {
    if (isStorageAvailable) {
      try {
        window.localStorage.clear();
        return;
      } catch (e) {
        // Fall through
      }
    }
    memoryStore.clear();
  }
};

/**
 * Clears temporary cached form state keys (starting with os_form_, bg_, app_)
 * without logging out the user or clearing company settings.
 */
export function limparCacheTemporario(): { clearedCount: number } {
  let clearedCount = 0;

  if (isStorageAvailable) {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && (key.startsWith('os_form_') || key.startsWith('bg_') || key.startsWith('app_'))) {
          // Explicitly preserve company settings or user session
          if (!key.startsWith('orcaplus_')) {
            keysToRemove.push(key);
          }
        }
      }
      keysToRemove.forEach(key => {
        window.localStorage.removeItem(key);
        clearedCount++;
      });
    } catch (e) {
      console.warn("Error cleaning physical localStorage cache:", e);
    }
  }

  // Also clean memoryStore
  for (const key of Array.from(memoryStore.keys())) {
    if (key.startsWith('os_form_') || key.startsWith('bg_') || key.startsWith('app_')) {
      if (!key.startsWith('orcaplus_')) {
        memoryStore.delete(key);
        clearedCount++;
      }
    }
  }

  return { clearedCount };
}
