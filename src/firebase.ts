import { initializeApp } from 'firebase/app';
import { getFirestore, doc } from 'firebase/firestore';
import { getAuth, initializeAuth, inMemoryPersistence } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

let app: any;
let db: any = null;
let auth: any = null;
let storage: any = null;

try {
  app = initializeApp(firebaseConfig);
  // Acessa o Firestore utilizando o database ID específico configurado
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId); /* CRITICAL: The app will break without this line */
  storage = getStorage(app);
} catch (e) {
  console.error("Failed to initialize Firebase app or Firestore/Storage:", e);
  db = {};
  storage = {};
}

try {
  if (app) {
    let storageRestricted = false;
    try {
      const test = window.localStorage;
      if (!test) {
        storageRestricted = true;
      } else {
        const testKey = '__storage_test_auth__';
        test.setItem(testKey, testKey);
        test.removeItem(testKey);
      }
    } catch (_) {
      storageRestricted = true;
    }

    if (storageRestricted) {
      console.warn("Detected storage restrictions. Initializing Firebase Auth with in-memory persistence directly.");
      auth = initializeAuth(app, {
        persistence: inMemoryPersistence
      });
    } else {
      try {
        // Tenta inicializar o Auth normalmente (usa localStorage por padrão)
        auth = getAuth(app);
      } catch (authErr) {
        console.warn("Standard Firebase Auth failed. Falling back to in-memory persistence:", authErr);
        auth = initializeAuth(app, {
          persistence: inMemoryPersistence
        });
      }
    }
  }
} catch (e) {
  console.error("Critical failure during Firebase Auth initialization. Creating clean fallback object:", e);
}

// Se o auth não foi inicializado (por exemplo, app é nulo ou outra falha), cria o mock de segurança
if (!auth) {
  auth = {
    currentUser: null,
    onAuthStateChanged: (callback: any) => {
      // Executa o callback de forma assíncrona para não quebrar o ciclo do React
      const timer = setTimeout(() => callback(null), 0);
      return () => clearTimeout(timer);
    },
    signOut: () => Promise.resolve(),
  };
}

if (!db) {
  db = {};
}

export { db, auth, storage };



export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

