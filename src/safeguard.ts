// Safeguards for Sandboxed iframe environments (to prevent SecurityError/DOMExceptions/Script errors)
const memoryStore = new Map<string, string>();

function checkStorage() {
  try {
    const testKey = '__storage_test__';
    window.localStorage.setItem(testKey, testKey);
    window.localStorage.removeItem(testKey);
    return true;
  } catch (e) {
    return false;
  }
}

const mockStorage = {
  getItem(key: string): string | null {
    return memoryStore.has(key) ? memoryStore.get(key)! : null;
  },
  setItem(key: string, value: string): void {
    memoryStore.set(key, String(value));
  },
  removeItem(key: string): void {
    memoryStore.delete(key);
  },
  clear(): void {
    memoryStore.clear();
  },
  key(index: number): string | null {
    return Array.from(memoryStore.keys())[index] || null;
  },
  get length(): number {
    return memoryStore.size;
  }
};

if (!checkStorage()) {
  console.warn("localStorage is blocked or restricted in this sandbox. Implementing safe in-memory fallbacks on Window prototype and window instance.");

  // Patch Window.prototype (where properties are normally defined as getters)
  try {
    Object.defineProperty(Window.prototype, 'localStorage', {
      get() { return mockStorage; },
      set() {},
      configurable: true
    });
    Object.defineProperty(Window.prototype, 'sessionStorage', {
      get() { return mockStorage; },
      set() {},
      configurable: true
    });
  } catch (e) {
    console.warn("Could not define storage on Window.prototype:", e);
  }

  // Patch window directly
  try {
    Object.defineProperty(window, 'localStorage', {
      get() { return mockStorage; },
      set() {},
      configurable: true
    });
    Object.defineProperty(window, 'sessionStorage', {
      get() { return mockStorage; },
      set() {},
      configurable: true
    });
  } catch (e) {
    console.warn("Could not define storage directly on window instance:", e);
  }

  // Patch Storage.prototype as a double fallback
  try {
    Storage.prototype.getItem = function(key: string) {
      return memoryStore.get(key) ?? null;
    };
    Storage.prototype.setItem = function(key: string, value: string) {
      memoryStore.set(key, String(value));
    };
    Storage.prototype.removeItem = function(key: string) {
      memoryStore.delete(key);
    };
    Storage.prototype.clear = function() {
      memoryStore.clear();
    };
    Object.defineProperty(Storage.prototype, 'length', {
      get() {
        return memoryStore.size;
      },
      configurable: true
    });
  } catch (prototypeErr) {
    console.error("Failed to patch Storage.prototype:", prototypeErr);
  }
}

// Ensure indexedDB is handled safely in case browser sandbox blocks it
try {
  // Define on Window.prototype first
  Object.defineProperty(Window.prototype, 'indexedDB', {
    get() { return undefined; },
    configurable: true
  });
} catch (e) {
  console.warn("Could not define indexedDB on Window.prototype:", e);
}

try {
  // Define on window directly
  Object.defineProperty(window, 'indexedDB', {
    get() { return undefined; },
    configurable: true
  });
} catch (e) {
  console.warn("Could not define indexedDB directly on window instance:", e);
}

// Intercept and handle global uncaught errors and unhandled rejections to prevent SecurityError/DOMException/Script errors from breaking the preview
window.onerror = function (message, source, lineno, colno, error) {
  const msgStr = typeof message === 'string' ? message : '';
  
  // 1. Classic cross-origin Script error fingerprint (exact message match, empty source, line/col 0)
  const isClassicScriptError = 
    msgStr === 'Script error.' &&
    (!source || source === '') &&
    (lineno === 0 || lineno === undefined) &&
    (colno === 0 || colno === undefined);

  if (isClassicScriptError) {
    console.warn('Ignored classic cross-origin Script error via window.onerror:', message);
    return true; // Silence the error
  }

  // 2. SecurityError/DOMException related specifically to sandboxed storage
  if (error && (error instanceof DOMException || error instanceof Error || (typeof error === 'object' && 'name' in error))) {
    const errName = (error as any).name;
    const errMsg = (error as any).message || '';
    if (errName === 'SecurityError') {
      const lowerMsg = errMsg.toLowerCase();
      if (lowerMsg.includes('localstorage') || lowerMsg.includes('sessionstorage') || lowerMsg.includes('indexeddb')) {
        console.warn('Ignored sandbox storage SecurityError via window.onerror:', errMsg);
        return true; // Silence the error
      }
    }
  }

  return false;
};

window.addEventListener('error', (event) => {
  const message = event.message || '';
  const source = event.filename || '';
  const lineno = event.lineno;
  const colno = event.colno;
  const errorObj = event.error;

  // 1. Classic cross-origin Script error fingerprint
  const isClassicScriptError = 
    message === 'Script error.' &&
    (!source || source === '') &&
    (lineno === 0 || lineno === undefined) &&
    (colno === 0 || colno === undefined);

  if (isClassicScriptError) {
    console.warn('Ignored classic cross-origin Script error via event listener:', message);
    event.preventDefault();
    event.stopPropagation();
    return;
  }

  // 2. SecurityError/DOMException related specifically to sandboxed storage
  if (errorObj && (errorObj instanceof DOMException || errorObj instanceof Error || (typeof errorObj === 'object' && 'name' in errorObj))) {
    const errName = (errorObj as any).name;
    const errMsg = (errorObj as any).message || '';
    if (errName === 'SecurityError') {
      const lowerMsg = errMsg.toLowerCase();
      if (lowerMsg.includes('localstorage') || lowerMsg.includes('sessionstorage') || lowerMsg.includes('indexeddb')) {
        console.warn('Ignored sandbox storage SecurityError via event listener:', errMsg);
        event.preventDefault();
        event.stopPropagation();
        return;
      }
    }
  }
}, true);

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  if (!reason) return;

  // 1. DOMException with name 'SecurityError'
  let isSecurityError = false;
  if (reason instanceof DOMException && reason.name === 'SecurityError') {
    isSecurityError = true;
  } else if (reason && typeof reason === 'object' && 'name' in reason && (reason as any).name === 'SecurityError') {
    isSecurityError = true;
  }

  // 2. Specific exact error strings from Firebase Auth in iframes
  let isSpecificAuthError = false;
  const reasonMessage = reason instanceof Error ? reason.message : String(reason);
  if (reasonMessage === 'auth/popup-blocked' || reasonMessage === 'auth/operation-not-supported-in-this-environment') {
    isSpecificAuthError = true;
  }

  // Check exact custom properties for Firebase auth error codes
  if (reason && typeof reason === 'object') {
    const code = (reason as any).code;
    const msg = (reason as any).message;
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment' ||
        msg === 'auth/popup-blocked' || msg === 'auth/operation-not-supported-in-this-environment') {
      isSpecificAuthError = true;
    }
  }

  if (isSecurityError || isSpecificAuthError) {
    console.warn('Ignored sandbox/unhandled rejection:', reason);
    event.preventDefault();
    event.stopPropagation();
  }
}, true);
