import { db, storage, auth } from '../firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  getDoc 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { CompanySettings, Cliente, Produto, Orcamento, OrdemServico } from '../types';

// Company logo upload helper
export const uploadCompanyLogo = async (logoData: File | Blob | string, userId?: string): Promise<string> => {
  if (!storage) {
    throw new Error("Firebase Storage não está inicializado.");
  }
  let blob: Blob;
  if (typeof logoData === 'string') {
    if (logoData.startsWith('data:')) {
      const arr = logoData.split(',');
      const mime = arr[0].match(/:(.*?);/)![1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      blob = new Blob([u8arr], { type: mime });
    } else {
      // It is already a remote URL
      return logoData;
    }
  } else {
    blob = logoData;
  }
  const timestamp = Date.now();
  const uid = userId || auth?.currentUser?.uid || 'anonymous';
  const storageRef = ref(storage, `users/${uid}/company/logo_${timestamp}.png`);
  const snapshot = await uploadBytes(storageRef, blob);
  const downloadUrl = await getDownloadURL(snapshot.ref);
  return downloadUrl;
};

// Helper to recursively remove undefined properties from objects before saving to Firestore
function cleanUndefined<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => cleanUndefined(item)) as any;
  }
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const key of Object.keys(obj)) {
      const value = (obj as any)[key];
      if (value !== undefined) {
        cleaned[key] = cleanUndefined(value);
      }
    }
    return cleaned;
  }
  return obj;
}

// Company
export const saveCompanySettings = async (userId: string, settings: CompanySettings) => {
  if (!userId) throw new Error("ID do usuário não fornecido para gravação.");
  await setDoc(doc(db, 'users', userId, 'settings', 'company'), cleanUndefined(settings));
};

export const getCompanySettings = async (userId: string): Promise<CompanySettings | null> => {
  if (!userId) return null;
  const docRef = doc(db, 'users', userId, 'settings', 'company');
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return docSnap.data() as CompanySettings;
  }
  return null;
};

// Clientes
export const saveCliente = async (userId: string, cliente: Cliente) => {
  if (!userId) throw new Error("ID do usuário não fornecido para gravação.");
  await setDoc(doc(db, 'users', userId, 'clientes', cliente.id), cleanUndefined(cliente));
};

export const getClientes = async (userId: string): Promise<Cliente[]> => {
  if (!userId) return [];
  const querySnapshot = await getDocs(collection(db, 'users', userId, 'clientes'));
  return querySnapshot.docs.map(doc => doc.data() as Cliente);
};

export const deleteCliente = async (userId: string, id: string) => {
  if (!userId) throw new Error("ID do usuário não fornecido para exclusão.");
  await deleteDoc(doc(db, 'users', userId, 'clientes', id));
};

// Produtos
export const saveProduto = async (userId: string, produto: Produto) => {
  if (!userId) throw new Error("ID do usuário não fornecido para gravação.");
  await setDoc(doc(db, 'users', userId, 'produtos', produto.id), cleanUndefined(produto));
};

export const getProdutos = async (userId: string): Promise<Produto[]> => {
  if (!userId) return [];
  const querySnapshot = await getDocs(collection(db, 'users', userId, 'produtos'));
  return querySnapshot.docs.map(doc => doc.data() as Produto);
};

export const deleteProduto = async (userId: string, id: string) => {
  if (!userId) throw new Error("ID do usuário não fornecido para exclusão.");
  await deleteDoc(doc(db, 'users', userId, 'produtos', id));
};

// Orcamentos
export const saveOrcamento = async (userId: string, orcamento: Orcamento) => {
  if (!userId) throw new Error("ID do usuário não fornecido para gravação.");
  await setDoc(doc(db, 'users', userId, 'orcamentos', orcamento.id), cleanUndefined(orcamento));
};

export const getOrcamentos = async (userId: string): Promise<Orcamento[]> => {
  if (!userId) return [];
  const querySnapshot = await getDocs(collection(db, 'users', userId, 'orcamentos'));
  return querySnapshot.docs.map(doc => doc.data() as Orcamento);
};

export const deleteOrcamento = async (userId: string, id: string) => {
  if (!userId) throw new Error("ID do usuário não fornecido para exclusão.");
  await deleteDoc(doc(db, 'users', userId, 'orcamentos', id));
};

// Ordens de Servico
export const saveOrdemServico = async (userId: string, os: OrdemServico) => {
  if (!userId) throw new Error("ID do usuário não fornecido para gravação.");
  await setDoc(doc(db, 'users', userId, 'ordens_servico', os.id), cleanUndefined(os));
};

export const getOrdensServico = async (userId: string): Promise<OrdemServico[]> => {
  if (!userId) return [];
  const querySnapshot = await getDocs(collection(db, 'users', userId, 'ordens_servico'));
  return querySnapshot.docs.map(doc => doc.data() as OrdemServico);
};

export const deleteOrdemServico = async (userId: string, id: string) => {
  if (!userId) throw new Error("ID do usuário não fornecido para exclusão.");
  await deleteDoc(doc(db, 'users', userId, 'ordens_servico', id));
};
