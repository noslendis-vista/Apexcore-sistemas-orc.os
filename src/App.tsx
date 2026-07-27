import React, { useState, useEffect, useRef } from 'react';
import { CompanySettings, Cliente, Produto, Orcamento, OrdemServico } from './types';
import { INITIAL_COMPANY_SETTINGS } from './utils/initialData';
import { 
  getCompanySettings, 
  saveCompanySettings,
  getClientes,
  saveCliente,
  deleteCliente,
  getProdutos,
  saveProduto,
  deleteProduto,
  getOrcamentos,
  saveOrcamento,
  deleteOrcamento,
  getOrdensServico,
  saveOrdemServico,
  deleteOrdemServico
} from './lib/firestore';

import CompanySettingsForm from './components/CompanySettingsForm';
import ClientRegistration from './components/ClientRegistration';
import ProductRegistration from './components/ProductRegistration';
import BudgetGenerator from './components/BudgetGenerator';
import OrdemServicoModule from './components/OrdemServicoModule';
import Dashboard from './components/Dashboard';
import AuthScreen from './components/AuthScreen';
import UserManagement from './components/UserManagement';
import { useLocalStorageState } from './utils/useLocalStorageState';

import { FileText, Users, ShoppingBag, Building, Cpu, RefreshCw, LogOut, ShieldCheck, Plus, X, Search, Wrench, LayoutDashboard } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { getDoc, doc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore';

function isPermissionError(err: any): boolean {
  if (!err) return false;
  const msg = (err.message || String(err)).toLowerCase();
  const code = err.code;
  return code === 'permission-denied' || msg.includes('permission') || msg.includes('insufficient');
}

function isMockClient(id?: string, nome?: string): boolean {
  return !!id && !!nome && (id === 'c1' || id === 'c2' || nome === 'AgroForte Soluções Agrícolas Ltda' || nome === 'Ana Clara Souza Silveira');
}

function isMockProduct(id?: string, nome?: string): boolean {
  const mockIds = ['p1', 'p2', 'p3', 'p4', 'p5'];
  const mockNames = [
    'Bateria drone DJI Mavic 3 Enterprise',
    'Drone DJI Mini 4 Pro Fly More Combo Plus',
    'Serviço de Substituição de Braço Motor Traseiro Esquerdo',
    'Módulo GPS de reposição - DJI Phantom 4 Pro v2.0',
    'Remapeamento e Calibração Avançada de IMU & Gimbal'
  ];
  return !!id && !!nome && (mockIds.includes(id) || mockNames.includes(nome));
}

function isMockBudget(id?: string): boolean {
  return !!id && id === 'o1';
}

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orcamentos' | 'clientes' | 'produtos' | 'empresa' | 'gerenciamento' | 'ordens_servico'>('dashboard');

  // Toast Notification State
  const [toastNotification, setToastNotification] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null);

  const showToast = (message: string, type: 'error' | 'success' | 'info' = 'info') => {
    setToastNotification({ message, type });
  };

  useEffect(() => {
    if (toastNotification) {
      const t = setTimeout(() => {
        setToastNotification(null);
      }, 7000);
      return () => clearTimeout(t);
    }
  }, [toastNotification]);

  // Ref to hold real-time user document snapshot subscription
  const userDocUnsubscribeRef = useRef<(() => void) | null>(null);

  // Authentication state
  const [currentUser, setCurrentUser] = useState<any | null>(() => {
    const saved = localStorage.getItem('orcaplus_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (_) {
        return null;
      }
    }
    return null;
  });

  // Core App States
  const [dbLoading, setDbLoading] = useState(true);
  const [empresa, setEmpresa] = useState<CompanySettings>(INITIAL_COMPANY_SETTINGS);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([]);
  const [ordensServico, setOrdensServico] = useState<OrdemServico[]>([]);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  const emailLower = currentUser?.email?.trim().toLowerCase();
  const isAdmin = emailLower === 'contato@vistaaereavix.com.br' || emailLower === 'vistaaereavix@gmail.com';

  const isTabAllowed = (tab: 'dashboard' | 'clientes' | 'produtos' | 'orcamentos' | 'empresa' | 'gerenciamento' | 'ordens_servico') => {
    if (tab === 'dashboard') return true;
    if (tab === 'gerenciamento') {
      return isAdmin;
    }
    if (isAdmin) return true;
    
    const allowed = currentUser?.allowedTabs || ['clientes', 'produtos', 'orcamentos', 'empresa', 'ordens_servico'];
    return allowed.includes(tab);
  };

  useEffect(() => {
    if (currentUser) {
      if (!isTabAllowed(activeTab)) {
        const tabs: ('dashboard' | 'clientes' | 'produtos' | 'orcamentos' | 'empresa' | 'gerenciamento' | 'ordens_servico')[] = ['dashboard', 'clientes', 'produtos', 'orcamentos', 'empresa', 'ordens_servico'];
        const firstAllowed = tabs.find(t => isTabAllowed(t));
        if (firstAllowed) {
          setActiveTab(firstAllowed);
        }
      }
    }
  }, [currentUser, activeTab]);

  // Floating Action Button Quick Add Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useLocalStorageState('app_isAddModalOpen', false);
  const [modalType, setModalType] = useLocalStorageState<'cliente' | 'produto' | 'orcamento' | 'ordem_servico'>('app_modalType', 'cliente');

  // Ordem de Serviço Quick Add Form States
  const [osClienteId, setOsClienteId] = useLocalStorageState('app_osClienteId', '');
  const [osEquipamentoMarca, setOsEquipamentoMarca] = useLocalStorageState('app_osEquipamentoMarca', '');
  const [osEquipamentoModelo, setOsEquipamentoModelo] = useLocalStorageState('app_osEquipamentoModelo', '');
  const [osEquipamentoSerialNumber, setOsEquipamentoSerialNumber] = useLocalStorageState('app_osEquipamentoSerialNumber', '');
  const [osDefeitoRelatado, setOsDefeitoRelatado] = useLocalStorageState('app_osDefeitoRelatado', '');
  const [osObsEstadoEstetico, setOsObsEstadoEstetico] = useLocalStorageState('app_osObsEstadoEstetico', '');
  const [osResponsavelTecnico, setOsResponsavelTecnico] = useLocalStorageState('app_osResponsavelTecnico', '');

  // Additional O.S. fields to match full form
  const [osEquipamentoControleRemoto, setOsEquipamentoControleRemoto] = useLocalStorageState('app_osEquipamentoControleRemoto', '');
  const [osEquipamentoAcessorios, setOsEquipamentoAcessorios] = useLocalStorageState('app_osEquipamentoAcessorios', '');
  const [osEquipamentoQtdeBaterias, setOsEquipamentoQtdeBaterias] = useLocalStorageState('app_osEquipamentoQtdeBaterias', 0);

  // Checkboxes & Extra items for quick OS add
  const [osEquipamentoCarregador, setOsEquipamentoCarregador] = useLocalStorageState('app_osEquipamentoCarregador', false);
  const [osEquipamentoHelices, setOsEquipamentoHelices] = useLocalStorageState('app_osEquipamentoHelices', false);
  const [osEquipamentoProtetorGimbal, setOsEquipamentoProtetorGimbal] = useLocalStorageState('app_osEquipamentoProtetorGimbal', false);
  const [osEquipamentoCase, setOsEquipamentoCase] = useLocalStorageState('app_osEquipamentoCase', false);
  const [osEquipamentoCartaoMemoria, setOsEquipamentoCartaoMemoria] = useLocalStorageState('app_osEquipamentoCartaoMemoria', false);
  const [osEquipamentoHubCarga, setOsEquipamentoHubCarga] = useLocalStorageState('app_osEquipamentoHubCarga', false);
  const [osEquipamentoCaboUsb, setOsEquipamentoCaboUsb] = useLocalStorageState('app_osEquipamentoCaboUsb', false);
  const [osEquipamentoAeronave, setOsEquipamentoAeronave] = useLocalStorageState('app_osEquipamentoAeronave', false);
  const [osEquipamentoBateria, setOsEquipamentoBateria] = useLocalStorageState('app_osEquipamentoBateria', false);
  const [osEquipamentoItensAdicionais, setOsEquipamentoItensAdicionais] = useLocalStorageState<string[]>('app_osEquipamentoItensAdicionais', []);
  const [tempOsItemAdicional, setTempOsItemAdicional] = useState('');
  const [osDiagnosticoCausa, setOsDiagnosticoCausa] = useLocalStorageState('app_osDiagnosticoCausa', '');
  const [osDiagnosticoTestes, setOsDiagnosticoTestes] = useLocalStorageState('app_osDiagnosticoTestes', '');
  const [osServicosExecutados, setOsServicosExecutados] = useLocalStorageState('app_osServicosExecutados', '');
  const [osValorMaoDeObra, setOsValorMaoDeObra] = useLocalStorageState('app_osValorMaoDeObra', '');
  const [osValorDesconto, setOsValorDesconto] = useLocalStorageState('app_osValorDesconto', '');
  const [osGarantiaPrazo, setOsGarantiaPrazo] = useLocalStorageState('app_osGarantiaPrazo', '90 dias');
  const [osGarantiaObservacoes, setOsGarantiaObservacoes] = useLocalStorageState('app_osGarantiaObservacoes', '');
  const [osObsAdicionais, setOsObsAdicionais] = useLocalStorageState('app_osObsAdicionais', '');
  const [osSituacao, setOsSituacao] = useLocalStorageState<'Aguardando diagnóstico' | 'Aguardando aprovação' | 'Em reparo' | 'Aguardando peça' | 'Pronto para retirada' | 'Entregue' | 'Cancelada'>('app_osSituacao', 'Aguardando diagnóstico');
  const [osResponsavelRecebido, setOsResponsavelRecebido] = useLocalStorageState('app_osResponsavelRecebido', '');
  const [osResponsavelEntregue, setOsResponsavelEntregue] = useLocalStorageState('app_osResponsavelEntregue', '');

  // Dynamic default technician setting based on logged-in account
  useEffect(() => {
    if (currentUser?.email === 'vistaaereavix@gmail.com') {
      setOsResponsavelTecnico('Paulo Eduardo Silva Ferrari');
    } else {
      setOsResponsavelTecnico('');
    }
  }, [currentUser]);

  // Client Quick Add Form States
  const [cliNome, setCliNome] = useLocalStorageState('app_cliNome', '');
  const [cliCpfCnpj, setCliCpfCnpj] = useLocalStorageState('app_cliCpfCnpj', '');
  const [cliEmail, setCliEmail] = useLocalStorageState('app_cliEmail', '');
  const [cliTelefone, setCliTelefone] = useLocalStorageState('app_cliTelefone', '');
  const [cliCep, setCliCep] = useLocalStorageState('app_cliCep', '');
  const [cliRua, setCliRua] = useLocalStorageState('app_cliRua', '');
  const [cliNumero, setCliNumero] = useLocalStorageState('app_cliNumero', '');
  const [cliBairro, setCliBairro] = useLocalStorageState('app_cliBairro', '');
  const [cliCidade, setCliCidade] = useLocalStorageState('app_cliCidade', '');
  const [cliEstado, setCliEstado] = useLocalStorageState('app_cliEstado', '');
  const [cliInscricaoEstadual, setCliInscricaoEstadual] = useLocalStorageState('app_cliInscricaoEstadual', '');
  const [cliRg, setCliRg] = useLocalStorageState('app_cliRg', '');
  const [cliComplemento, setCliComplemento] = useLocalStorageState('app_cliComplemento', '');
  const [cliLoadingCep, setCliLoadingCep] = useState(false);
  const [cliCepError, setCliCepError] = useState('');
  const [cliLoadingCnpj, setCliLoadingCnpj] = useState(false);
  const [cliCnpjError, setCliCnpjError] = useState('');

  // Product Quick Add Form States
  const [prodTipo, setProdTipo] = useLocalStorageState<'Produto' | 'Servico'>('app_prodTipo', 'Produto');
  const [prodNome, setProdNome] = useLocalStorageState('app_prodNome', '');
  const [prodMarca, setProdMarca] = useLocalStorageState('app_prodMarca', '');
  const [prodModelo, setProdModelo] = useLocalStorageState('app_prodModelo', '');
  const [prodValor, setProdValor] = useLocalStorageState('app_prodValor', '');
  const [prodCondicao, setProdCondicao] = useLocalStorageState<'Novo' | 'Seminovo' | 'Usado' | 'Recondicionado'>('app_prodCondicao', 'Novo');
  const [prodNcm, setProdNcm] = useLocalStorageState('app_prodNcm', '');
  const [prodDescricao, setProdDescricao] = useLocalStorageState('app_prodDescricao', '');
  const [prodTipoServico, setProdTipoServico] = useLocalStorageState('app_prodTipoServico', '');

  // Budget Quick Add Form States
  const [budgetClienteId, setBudgetClienteId] = useLocalStorageState('app_budgetClienteId', '');
  const [selectedQuickProducts, setSelectedQuickProducts] = useLocalStorageState<Record<string, { selected: boolean; quantity: number }>>('app_selectedQuickProducts', {});
  const [budgetPagamento, setBudgetPagamento] = useLocalStorageState('app_budgetPagamento', 'Pix');
  const [budgetGarantia, setBudgetGarantia] = useLocalStorageState('app_budgetGarantia', '90 dias');
  const [budgetExecucao, setBudgetExecucao] = useLocalStorageState('app_budgetExecucao', 'A combinar');
  const [budgetObservacoes, setBudgetObservacoes] = useLocalStorageState('app_budgetObservacoes', '');
  const [budgetDescricaoPermuta, setBudgetDescricaoPermuta] = useLocalStorageState('app_budgetDescricaoPermuta', '');

  // Carga inicial do Firestore
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log("Auth state changed, user:", user?.email);
      
      // Clean up previous snapshot listener if any
      if (userDocUnsubscribeRef.current) {
        userDocUnsubscribeRef.current();
        userDocUnsubscribeRef.current = null;
      }

      if (user) {
        const emailLower = user.email?.trim().toLowerCase();
        const isSuperAdmin = emailLower === 'contato@vistaaereavix.com.br' || emailLower === 'vistaaereavix@gmail.com';
        
        if (!user.emailVerified && !isSuperAdmin && user.providerData.some(p => p.providerId === 'password')) {
          console.log("Usuário com e-mail não confirmado detectado no App. Bloqueando entrada no painel.");
          setCurrentUser(null);
          localStorage.removeItem('orcaplus_user');
          return;
        }

        // Usuário está autenticado
        try {
          setDbLoading(true);

          // Check if blocked in real-time by setting up an onSnapshot listener
          const userDocRef = doc(db, 'users', user.uid);
          
          userDocUnsubscribeRef.current = onSnapshot(userDocRef, async (userDoc) => {
            try {
              const nowIso = new Date().toISOString();
              if (userDoc.exists()) {
                const userData = userDoc.data();
                if (userData.blocked) {
                  // If blocked, unsubscribe first and log out immediately!
                  if (userDocUnsubscribeRef.current) {
                    userDocUnsubscribeRef.current();
                    userDocUnsubscribeRef.current = null;
                  }
                  await signOut(auth);
                  setCurrentUser(null);
                  localStorage.removeItem('orcaplus_user');
                  showToast("Sua conta foi desativada ou bloqueada por um administrador.", "error");
                  return;
                }
                
                const updatedDetails = {
                  uid: user.uid,
                  email: user.email || '',
                  displayName: userData.displayName || user.displayName || user.email?.split('@')[0] || 'Usuário',
                  blocked: !!userData.blocked,
                  allowedTabs: userData.allowedTabs || ['clientes', 'produtos', 'orcamentos', 'empresa', 'ordens_servico'],
                  createdAt: userData.createdAt || nowIso,
                  lastAccess: userData.lastAccess || nowIso
                };
                setCurrentUser(updatedDetails);
                localStorage.setItem('orcaplus_user', JSON.stringify(updatedDetails));
              } else {
                if (isSuperAdmin) {
                  const fallbackName = user.displayName || user.email?.split('@')[0] || 'Admin';
                  const defaultUserObj = {
                    email: user.email || '',
                    displayName: fallbackName,
                    createdAt: nowIso,
                    lastAccess: nowIso,
                    blocked: false,
                    allowedTabs: ['clientes', 'produtos', 'orcamentos', 'empresa', 'ordens_servico', 'gerenciamento']
                  };
                  await setDoc(userDocRef, defaultUserObj);
                  
                  const updatedDetails = {
                    uid: user.uid,
                    ...defaultUserObj
                  };
                  setCurrentUser(updatedDetails);
                  localStorage.setItem('orcaplus_user', JSON.stringify(updatedDetails));
                } else {
                  // Se o documento foi excluído por um administrador no Firestore, deslogar imediatamente
                  if (userDocUnsubscribeRef.current) {
                    userDocUnsubscribeRef.current();
                    userDocUnsubscribeRef.current = null;
                  }
                  await signOut(auth);
                  setCurrentUser(null);
                  localStorage.removeItem('orcaplus_user');
                  showToast("Sua conta foi removida ou não existe no sistema.", "error");
                  return;
                }
              }
            } catch (errSnap) {
              console.error("Erro ao tratar snapshot do usuário:", errSnap);
            }
          }, (err) => {
            console.error("Erro no listener de usuário real-time:", err);
          });

          // Registrar último acesso de forma assíncrona sem travar o carregamento inicial
          const nowIso = new Date().toISOString();
          updateDoc(userDocRef, {
            lastAccess: nowIso
          }).catch(e => console.warn("Erro ao registrar lastAccess:", e));

          // 1. CARREGAR DADOS EM PARALELO
          const [
            savedEmpresa,
            loadedClientes,
            loadedProdutos,
            loadedOrcamentos,
            loadedOrdensServico
          ] = await Promise.all([
            getCompanySettings(user.uid),
            getClientes(user.uid),
            getProdutos(user.uid),
            getOrcamentos(user.uid),
            getOrdensServico(user.uid)
          ]);
          
          if (savedEmpresa) {
            setEmpresa(savedEmpresa);
          } else {
            setEmpresa(INITIAL_COMPANY_SETTINGS);
          }
          setClientes(loadedClientes);
          setProdutos(loadedProdutos);
          setOrcamentos(loadedOrcamentos);
          setOrdensServico(loadedOrdensServico || []);

        } catch (err) {
          console.error("Erro geral ao carregar dados do Firestore:", err);
        } finally {
          setDbLoading(false);
        }
      } else {
        // Usuário não está autenticado
        setCurrentUser(null);
        localStorage.removeItem('orcaplus_user');
        setEmpresa(INITIAL_COMPANY_SETTINGS);
        setClientes([]);
        setProdutos([]);
        setOrcamentos([]);
        setOrdensServico([]);
        setDbLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (userDocUnsubscribeRef.current) {
        userDocUnsubscribeRef.current();
      }
    };
  }, []);

  // Salvar Empresa
  const handleSaveEmpresa = async (newSettings: CompanySettings) => {
    const oldSettings = empresa;
    try {
      setEmpresa(newSettings);
      await saveCompanySettings(currentUser?.uid || 'anonymous', newSettings);
    } catch (e) {
      setEmpresa(oldSettings);
      console.error("Erro ao salvar configuração da empresa:", e);
      showToast(`Erro ao salvar configurações da empresa no banco de dados. Alterações revertidas.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  // Clientes
  const handleAddClient = async (cli: Cliente) => {
    try {
      setClientes(prev => [cli, ...prev]);
      await saveCliente(currentUser?.uid || 'anonymous', cli);
    } catch (e) {
      setClientes(prev => prev.filter(c => c.id !== cli.id));
      console.error("Erro ao adicionar cliente:", e);
      showToast(`Erro ao adicionar cliente no banco de dados. Alterações revertidas.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  const handleUpdateClient = async (updatedCli: Cliente) => {
    const oldCli = clientes.find(c => c.id === updatedCli.id);
    try {
      setClientes(prev => prev.map(c => c.id === updatedCli.id ? updatedCli : c));
      await saveCliente(currentUser?.uid || 'anonymous', updatedCli);
    } catch (e) {
      if (oldCli) {
        setClientes(prev => prev.map(c => c.id === updatedCli.id ? oldCli : c));
      }
      console.error("Erro ao atualizar cliente:", e);
      showToast(`Erro ao atualizar cliente no banco de dados. Alterações revertidas.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  const handleDeleteClient = async (id: string) => {
    const oldCli = clientes.find(c => c.id === id);
    try {
      setClientes(prev => prev.filter(c => c.id !== id));
      await deleteCliente(currentUser?.uid || 'anonymous', id);
    } catch (e) {
      if (oldCli) {
        setClientes(prev => [oldCli, ...prev]);
      }
      console.error("Erro ao remover cliente:", e);
      showToast(`Erro ao remover cliente no banco de dados.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  // Produtos
  const handleAddProduct = async (prod: Produto) => {
    try {
      setProdutos(prev => [prod, ...prev]);
      await saveProduto(currentUser?.uid || 'anonymous', prod);
    } catch (e) {
      setProdutos(prev => prev.filter(p => p.id !== prod.id));
      console.error("Erro ao adicionar produto:", e);
      showToast(`Erro ao adicionar produto no banco de dados. Alterações revertidas.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  const handleUpdateProduct = async (updatedProd: Produto) => {
    const oldProd = produtos.find(p => p.id === updatedProd.id);
    try {
      setProdutos(prev => prev.map(p => p.id === updatedProd.id ? updatedProd : p));
      await saveProduto(currentUser?.uid || 'anonymous', updatedProd);
    } catch (e) {
      if (oldProd) {
        setProdutos(prev => prev.map(p => p.id === updatedProd.id ? oldProd : p));
      }
      console.error("Erro ao atualizar produto:", e);
      showToast(`Erro ao atualizar produto no banco de dados. Alterações revertidas.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const oldProd = produtos.find(p => p.id === id);
    try {
      setProdutos(prev => prev.filter(p => p.id !== id));
      await deleteProduto(currentUser?.uid || 'anonymous', id);
    } catch (e) {
      if (oldProd) {
        setProdutos(prev => [oldProd, ...prev]);
      }
      console.error("Erro ao remover produto:", e);
      showToast(`Erro ao remover produto no banco de dados.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  // Orçamentos
  const handleAddOrcamento = async (orc: Orcamento) => {
    try {
      setOrcamentos(prev => [orc, ...prev]);
      await saveOrcamento(currentUser?.uid || 'anonymous', orc);
    } catch (e) {
      setOrcamentos(prev => prev.filter(o => o.id !== orc.id));
      console.error("Erro ao gerar orçamento:", e);
      showToast(`Erro ao salvar orçamento no banco de dados. Alterações revertidas.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  const handleDeleteOrcamento = async (id: string) => {
    const oldOrc = orcamentos.find(o => o.id === id);
    try {
      setOrcamentos(prev => prev.filter(o => o.id !== id));
      await deleteOrcamento(currentUser?.uid || 'anonymous', id);
    } catch (e) {
      if (oldOrc) {
        setOrcamentos(prev => [oldOrc, ...prev]);
      }
      console.error("Erro ao excluir orçamento:", e);
      showToast(`Erro ao excluir orçamento no banco de dados.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  // Ordens de Serviço
  const handleAddOrdemServico = async (os: OrdemServico) => {
    try {
      setOrdensServico(prev => [os, ...prev]);
      await saveOrdemServico(currentUser?.uid || 'anonymous', os);
    } catch (e) {
      setOrdensServico(prev => prev.filter(o => o.id !== os.id));
      console.error("Erro ao adicionar ordem de serviço:", e);
      showToast(`Erro ao adicionar ordem de serviço no banco de dados. Alterações revertidas.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  const handleUpdateOrdemServico = async (os: OrdemServico) => {
    const oldOs = ordensServico.find(o => o.id === os.id);
    try {
      setOrdensServico(prev => prev.map(o => o.id === os.id ? os : o));
      await saveOrdemServico(currentUser?.uid || 'anonymous', os);
    } catch (e) {
      if (oldOs) {
        setOrdensServico(prev => prev.map(o => o.id === os.id ? oldOs : o));
      }
      console.error("Erro ao atualizar ordem de serviço:", e);
      showToast(`Erro ao atualizar ordem de serviço no banco de dados. Alterações revertidas.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  const handleDeleteOrdemServico = async (id: string) => {
    const oldOs = ordensServico.find(o => o.id === id);
    try {
      setOrdensServico(prev => prev.filter(o => o.id !== id));
      await deleteOrdemServico(currentUser?.uid || 'anonymous', id);
    } catch (e) {
      if (oldOs) {
        setOrdensServico(prev => [oldOs, ...prev]);
      }
      console.error("Erro ao excluir ordem de serviço:", e);
      showToast(`Erro ao excluir ordem de serviço no banco de dados.\nDetalhes: ${e instanceof Error ? e.message : String(e)}`, 'error');
    }
  };

  const triggerQuickCepSearch = async (forcedVal?: string) => {
    const valToUse = forcedVal !== undefined ? forcedVal : cliCep;
    const clean = valToUse.replace(/\D/g, '');
    if (clean.length !== 8) {
      setCliCepError('CEP inválido (deve conter 8 dígitos).');
      return;
    }
    setCliLoadingCep(true);
    setCliCepError('');
    try {
      const response = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      if (response.ok) {
        const data = await response.json();
        if (!data.erro) {
          setCliRua(data.logradouro || '');
          setCliBairro(data.bairro || '');
          setCliCidade(data.localidade || '');
          setCliEstado(data.uf || '');
          setCliCepError('');
        } else {
          setCliCepError('CEP não encontrado.');
        }
      } else {
        setCliCepError('Erro ao consultar CEP.');
      }
    } catch (err) {
      setCliCepError('Erro de conexão ao buscar CEP.');
    } finally {
      setCliLoadingCep(false);
    }
  };

  const triggerQuickCnpjSearch = async (forcedVal?: string) => {
    const valToUse = forcedVal !== undefined ? forcedVal : cliCpfCnpj;
    const clean = valToUse.replace(/\D/g, '');
    if (clean.length !== 14) {
      setCliCnpjError('CNPJ inválido (deve conter 14 dígitos).');
      return;
    }
    setCliLoadingCnpj(true);
    setCliCnpjError('');
    try {
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${clean}`);
      if (response.ok) {
        const data = await response.json();
        if (data.razao_social) {
          setCliNome(data.razao_social);
        } else if (data.nome_fantasia) {
          setCliNome(data.nome_fantasia);
        }
        if (data.email) {
          setCliEmail(data.email);
        }
        if (data.cep) {
          const cleanCep = data.cep.replace(/\D/g, '');
          setCliCep(cleanCep.length <= 5 ? cleanCep : `${cleanCep.slice(0, 5)}-${cleanCep.slice(5)}`);
        }
        if (data.logradouro) setCliRua(data.logradouro);
        if (data.bairro) setCliBairro(data.bairro);
        if (data.municipio) setCliCidade(data.municipio);
        if (data.uf) setCliEstado(data.uf);
        if (data.numero) setCliNumero(data.numero);
        
        setCliCnpjError('');
      } else {
        setCliCnpjError('CNPJ não cadastrado ou não encontrado.');
      }
    } catch (err) {
      setCliCnpjError('Erro de conexão ao buscar CNPJ.');
    } finally {
      setCliLoadingCnpj(false);
    }
  };

  const handleQuickCepChange = (val: string) => {
    const formatted = val.replace(/\D/g, '').slice(0, 8);
    setCliCep(formatted.length <= 5 ? formatted : `${formatted.slice(0, 5)}-${formatted.slice(5)}`);
    
    if (formatted.length === 8) {
      triggerQuickCepSearch(formatted);
    }
  };

  const handleQuickCpfCnpjChange = (val: string) => {
    const clean = val.replace(/\D/g, '');
    let formatted = '';
    if (clean.length <= 11) {
      // Format as CPF
      const r = clean.slice(0, 11);
      if (r.length <= 3) formatted = r;
      else if (r.length <= 6) formatted = `${r.slice(0, 3)}.${r.slice(3)}`;
      else if (r.length <= 9) formatted = `${r.slice(0, 3)}.${r.slice(3, 6)}.${r.slice(6)}`;
      else formatted = `${r.slice(0, 3)}.${r.slice(3, 6)}.${r.slice(6, 9)}-${r.slice(9)}`;
    } else {
      // Format as CNPJ
      const r = clean.slice(0, 14);
      if (r.length <= 2) formatted = r;
      else if (r.length <= 5) formatted = `${r.slice(0, 2)}.${r.slice(2)}`;
      else if (r.length <= 8) formatted = `${r.slice(0, 2)}.${r.slice(2, 5)}.${r.slice(5)}`;
      else if (r.length <= 12) formatted = `${r.slice(0, 2)}.${r.slice(2, 5)}.${r.slice(5, 8)}/${r.slice(8)}`;
      else formatted = `${r.slice(0, 2)}.${r.slice(2, 5)}.${r.slice(5, 8)}/${r.slice(8, 12)}-${r.slice(12)}`;
    }

    setCliCpfCnpj(formatted);

    if (clean.length === 14) {
      triggerQuickCnpjSearch(clean);
    }
  };

  const handleQuickTelefoneChange = (val: string) => {
    const r = val.replace(/\D/g, '').slice(0, 11);
    if (r.length <= 2) setCliTelefone(r);
    else if (r.length <= 7) setCliTelefone(`(${r.slice(0, 2)})${r.slice(2)}`);
    else setCliTelefone(`(${r.slice(0, 2)})${r.slice(2, 7)}-${r.slice(7)}`);
  };

  const submitQuickClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cliNome.trim()) {
      showToast("Por favor, informe o nome do cliente.", "error");
      return;
    }
    const newClient: Cliente = {
      id: 'c_' + Date.now().toString(),
      nome: cliNome,
      cpfCnpj: cliCpfCnpj,
      email: cliEmail,
      telefone: cliTelefone,
      cep: cliCep,
      rua: cliRua,
      numero: cliNumero,
      bairro: cliBairro,
      cidade: cliCidade,
      estado: cliEstado,
      complemento: cliComplemento,
      inscricaoEstadual: cliInscricaoEstadual,
      rg: cliRg,
      endereco: `${cliRua}${cliNumero ? ', ' + cliNumero : ''}${cliComplemento ? ' (' + cliComplemento + ')' : ''}${cliBairro ? ' - ' + cliBairro : ''}${cliCidade ? ' - ' + cliCidade : ''}${cliEstado ? '/' + cliEstado : ''}`
    };
    await handleAddClient(newClient);
    
    // Reset client state
    setCliNome('');
    setCliCpfCnpj('');
    setCliEmail('');
    setCliTelefone('');
    setCliCep('');
    setCliRua('');
    setCliNumero('');
    setCliBairro('');
    setCliCidade('');
    setCliEstado('');
    setCliInscricaoEstadual('');
    setCliRg('');
    setCliComplemento('');
    
    setIsAddModalOpen(false);
  };

  const submitQuickProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodNome.trim()) {
      showToast("Por favor, informe o nome do serviço ou produto.", "error");
      return;
    }
    const newProd: Produto = {
      id: 'p_' + Date.now().toString(),
      tipo: prodTipo,
      nome: prodNome,
      marca: prodMarca,
      modelo: prodModelo,
      valor: prodValor ? parseFloat(prodValor) : 0,
      condicao: prodCondicao,
      ncm: prodNcm,
      descricao: prodDescricao,
      tipoServico: prodTipoServico
    };
    await handleAddProduct(newProd);

    // Reset product state
    setProdNome('');
    setProdMarca('');
    setProdModelo('');
    setProdValor('');
    setProdCondicao('Novo');
    setProdNcm('');
    setProdDescricao('');
    setProdTipoServico('');

    setIsAddModalOpen(false);
  };

  const submitQuickBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetClienteId) {
      showToast("Por favor, selecione um cliente.", "error");
      return;
    }
    const selectedCli = clientes.find(c => c.id === budgetClienteId);
    if (!selectedCli) {
      showToast("Cliente inválido.", "error");
      return;
    }

    // Build items
    const itemsToCreate = Object.entries(selectedQuickProducts)
      .filter(([_, data]) => data.selected && data.quantity > 0)
      .map(([id, data]) => {
        const prod = produtos.find(p => p.id === id);
        return {
          id: 'item_' + id + '_' + Date.now().toString(),
          produtoId: id,
          nome: prod?.nome || 'Item Manual',
          marca: prod?.marca || '',
          modelo: prod?.modelo || '',
          condicao: prod?.condicao || 'Novo',
          ncm: prod?.ncm || '',
          quantidade: data.quantity,
          precoUnitario: prod?.valor || 0,
          tipo: prod?.tipo || 'Produto'
        };
      });

    if (itemsToCreate.length === 0) {
      showToast("Por favor, adicione pelo menos um item ao orçamento.", "error");
      return;
    }

    // Get next sequential number (e.g. 0001, 0002)
    const baseNum = empresa.numeroInicial || 1;
    const maxExisting = orcamentos.length > 0 
      ? Math.max(...orcamentos.map(o => parseInt(o.numero, 10) || 0))
      : 0;
    const sequentialNum = Math.max(baseNum, maxExisting + 1);
    const numeroStr = String(sequentialNum).padStart(4, '0');

    const totalVal = itemsToCreate.reduce((sum, item) => sum + (item.quantidade * item.precoUnitario), 0);

    const newBudget: Orcamento = {
      id: 'o_' + Date.now().toString(),
      numero: numeroStr,
      clienteId: budgetClienteId,
      clienteNome: selectedCli.nome,
      clienteDocumento: selectedCli.cpfCnpj,
      clienteEndereco: selectedCli.endereco,
      clienteEmail: selectedCli.email,
      items: itemsToCreate,
      tempoGarantia: budgetGarantia,
      tempoExecucao: budgetExecucao,
      condicoesPagamento: budgetPagamento,
      observacoes: budgetObservacoes,
      descricaoPermuta: budgetDescricaoPermuta,
      dataCriacao: new Date().toLocaleDateString('pt-BR'),
      valorTotal: totalVal
    };

    await handleAddOrcamento(newBudget);

    // Reset budget state
    setBudgetClienteId('');
    setSelectedQuickProducts({});
    setBudgetPagamento('Pix');
    setBudgetGarantia('90 dias');
    setBudgetExecucao('A combinar');
    setBudgetObservacoes('');
    setBudgetDescricaoPermuta('');

    setIsAddModalOpen(false);
  };

  const submitQuickOrdemServico = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!osClienteId) {
      showToast("Por favor, selecione um cliente.", "error");
      return;
    }
    const selectedCli = clientes.find(c => c.id === osClienteId);
    if (!selectedCli) {
      showToast("Cliente inválido.", "error");
      return;
    }
    if (!osEquipamentoMarca.trim() || !osEquipamentoModelo.trim()) {
      showToast("Marca e modelo do equipamento são obrigatórios.", "error");
      return;
    }

    // Auto generate next random and sequential code (xxx-x)
    const randomThree = Math.floor(100 + Math.random() * 900); // 3-digit random number (100 to 999)
    let maxSeq = 0;
    ordensServico.forEach(os => {
      if (os.numero && os.numero.includes('-')) {
        const parts = os.numero.split('-');
        const seqStr = parts[parts.length - 1];
        const seq = parseInt(seqStr, 10);
        if (!isNaN(seq) && seq > maxSeq) {
          maxSeq = seq;
        }
      }
    });
    const nextSeq = maxSeq > 0 ? maxSeq + 1 : ordensServico.length + 1;
    const osNumero = `${randomThree}-${nextSeq}`;

    const today = new Date().toISOString().split('T')[0];
    
    // Default estimated delivery (3 days from today)
    const estDelivery = new Date();
    estDelivery.setDate(estDelivery.getDate() + 3);
    const dataPrevista = estDelivery.toISOString().split('T')[0];

    const finalMaoDeObra = osValorMaoDeObra ? parseFloat(osValorMaoDeObra) : 0;
    const finalDesconto = osValorDesconto ? parseFloat(osValorDesconto) : 0;

    const listItens: string[] = [];
    if (osEquipamentoAeronave) listItens.push('Aeronave');
    if (osEquipamentoBateria) {
      listItens.push(`Bateria (x${osEquipamentoQtdeBaterias || 1})`);
    }
    if (osEquipamentoCarregador) listItens.push('Carregador');
    if (osEquipamentoHelices) listItens.push('Hélices');
    if (osEquipamentoProtetorGimbal) listItens.push('Protetor de Gimbal');
    if (osEquipamentoCase) listItens.push('Case/Bolsa');
    if (osEquipamentoCartaoMemoria) listItens.push('Cartão de Memória');
    if (osEquipamentoHubCarga) listItens.push('Hub de Carga');
    if (osEquipamentoCaboUsb) listItens.push('Cabo USB');
    if (osEquipamentoItensAdicionais && osEquipamentoItensAdicionais.length > 0) {
      listItens.push(...osEquipamentoItensAdicionais);
    }
    
    let compiledAcessorios = listItens.join(', ');
    if (osEquipamentoAcessorios.trim() && !osEquipamentoAcessorios.includes(compiledAcessorios)) {
      if (compiledAcessorios) {
        compiledAcessorios += `, Outros: ${osEquipamentoAcessorios.trim()}`;
      } else {
        compiledAcessorios = osEquipamentoAcessorios.trim();
      }
    }

    const newOS: OrdemServico = {
      id: `os_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      numero: osNumero,
      dataEntrada: today,
      dataPrevista: dataPrevista,
      clienteId: osClienteId,
      clienteNome: selectedCli.nome,
      clienteCpfCnpj: selectedCli.cpfCnpj || '',
      clienteTelefone: selectedCli.telefone || '',
      clienteWhatsapp: selectedCli.telefone || '',
      clienteEmail: selectedCli.email || '',
      equipamentoMarca: osEquipamentoMarca,
      equipamentoModelo: osEquipamentoModelo,
      equipamentoSerialNumber: osEquipamentoSerialNumber,
      equipamentoControleRemoto: '', // Retirado campo controle remoto
      equipamentoAcessorios: compiledAcessorios,
      equipamentoQtdeBaterias: osEquipamentoBateria ? (osEquipamentoQtdeBaterias || 1) : 0,
      equipamentoCarregador: osEquipamentoCarregador,
      equipamentoHelices: osEquipamentoHelices,
      equipamentoProtetorGimbal: osEquipamentoProtetorGimbal,
      equipamentoCase: osEquipamentoCase,
      equipamentoCartaoMemoria: osEquipamentoCartaoMemoria,
      equipamentoHubCarga: osEquipamentoHubCarga,
      equipamentoCaboUsb: osEquipamentoCaboUsb,
      equipamentoAeronave: osEquipamentoAeronave,
      equipamentoBateria: osEquipamentoBateria,
      equipamentoItensAdicionais: osEquipamentoItensAdicionais,
      defeitoRelatado: osDefeitoRelatado,
      diagnosticoCausa: osDiagnosticoCausa,
      diagnosticoTestes: osDiagnosticoTestes,
      servicosExecutados: osServicosExecutados,
      pecasSubstituidas: [],
      valorPecas: 0,
      valorMaoDeObra: finalMaoDeObra,
      valorDesconto: finalDesconto,
      valorTotal: Math.max(0, finalMaoDeObra - finalDesconto),
      garantiaPrazo: osGarantiaPrazo,
      garantiaObservacoes: osGarantiaObservacoes,
      obsEstadoEstetico: osObsEstadoEstetico,
      obsAdicionais: osObsAdicionais,
      situacao: osSituacao,
      responsavelTecnico: osResponsavelTecnico,
      responsavelRecebido: osResponsavelRecebido || currentUser?.displayName || '',
      responsavelEntregue: osResponsavelEntregue,
      dataCriacao: new Date().toISOString(),
      dataAlteracao: new Date().toISOString()
    };

    await handleAddOrdemServico(newOS);

    // Reset O.S. state
    setOsClienteId('');
    setOsEquipamentoMarca('');
    setOsEquipamentoModelo('');
    setOsEquipamentoSerialNumber('');
    setOsEquipamentoControleRemoto('');
    setOsEquipamentoAcessorios('');
    setOsEquipamentoQtdeBaterias(0);
    setOsEquipamentoCarregador(false);
    setOsEquipamentoHelices(false);
    setOsEquipamentoProtetorGimbal(false);
    setOsEquipamentoCase(false);
    setOsEquipamentoCartaoMemoria(false);
    setOsEquipamentoHubCarga(false);
    setOsEquipamentoCaboUsb(false);
    setOsEquipamentoAeronave(false);
    setOsEquipamentoBateria(false);
    setOsEquipamentoItensAdicionais([]);
    setTempOsItemAdicional('');
    setOsDefeitoRelatado('');
    setOsDiagnosticoCausa('');
    setOsDiagnosticoTestes('');
    setOsServicosExecutados('');
    setOsValorMaoDeObra('');
    setOsValorDesconto('');
    setOsGarantiaPrazo('90 dias');
    setOsGarantiaObservacoes('');
    setOsObsEstadoEstetico('');
    setOsObsAdicionais('');
    setOsSituacao('Aguardando diagnóstico');
    setOsResponsavelRecebido('');
    setOsResponsavelEntregue('');
    setOsResponsavelTecnico(currentUser?.email === 'vistaaereavix@gmail.com' ? 'Paulo Eduardo Silva Ferrari' : '');

    setIsAddModalOpen(false);
  };

  if (dbLoading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6 space-y-6">
        <div className="relative">
          <div className="p-4 bg-sky-500/10 rounded-2xl border border-sky-500/20 text-sky-400">
            <Cpu size={40} className="animate-pulse" />
          </div>
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-500"></span>
          </span>
        </div>
        <div className="space-y-2 text-center max-w-xs">
          <h2 className="text-base font-bold tracking-wider uppercase text-slate-100">Apex Core Sistemas</h2>
          <p className="text-xs text-sky-400 font-mono">Sincronizando com Banco Cloud Firebase...</p>
        </div>
        <div className="flex items-center space-x-2 text-slate-500 text-xs">
          <RefreshCw size={14} className="animate-spin" />
          <span>Aguarde um instante</span>
        </div>
      </div>
    );
  }

  // Mandatory Login Screen Flow
  if (!currentUser) {
    return (
      <AuthScreen 
        onSuccess={(user) => {
          setCurrentUser(user);
          localStorage.setItem('orcaplus_user', JSON.stringify(user));
        }} 
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans pb-20 select-text">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white px-4 pt-4 pb-3 shadow-sm border-b border-slate-800 flex flex-col space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {empresa.logo ? (
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-slate-700 flex items-center justify-center p-1 flex-shrink-0 shadow-md">
                <img src={empresa.logo} alt="Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-slate-700 flex items-center justify-center p-1 flex-shrink-0 shadow-md">
                <img src="/assets/logo.png" alt="Apex Core Sistemas" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
              </div>
            )}
            <div>
              <h1 className="text-sm md:text-base font-extrabold tracking-tight text-slate-100 leading-tight">
                {empresa.nomeFantasia || 'Apex Core Sistemas'}
              </h1>
              <p className="text-[9px] text-sky-400 font-mono tracking-wider font-semibold uppercase">
                SISTEMA DE PROPOSTAS COMERCIAIS
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {isOfflineMode ? (
              <div className="flex items-center space-x-1.5 bg-amber-950 border border-amber-850 px-2.5 py-1 rounded-full text-[9px] font-bold text-amber-400">
                <span className="relative flex h-1.5 w-1.5 select-none">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500"></span>
                </span>
                <span>OFFLINE</span>
              </div>
            ) : (
              <div className="flex items-center space-x-1.5 bg-sky-950 border border-sky-800 px-2.5 py-1 rounded-full text-[9px] font-bold text-sky-400">
                <span className="relative flex h-1.5 w-1.5 select-none">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-sky-500"></span>
                </span>
                <span>NUVEM</span>
              </div>
            )}

            <button
              onClick={async () => {
                try {
                  if (auth && typeof auth.signOut === 'function' && !auth.app) {
                    await auth.signOut();
                  } else {
                    await signOut(auth);
                  }
                } catch (err) {
                  console.warn("Sign out failed, clearing session anyway:", err);
                }
                setCurrentUser(null);
                localStorage.removeItem('orcaplus_user');
              }}
              className="p-1 px-2.5 rounded-xl bg-slate-800 hover:bg-rose-950 border border-slate-700 hover:border-rose-900 text-slate-300 hover:text-white transition flex items-center space-x-1 cursor-pointer"
              title="Sair da Conta"
            >
              <LogOut size={12} />
              <span className="text-[9px] font-bold uppercase tracking-wider">Sair</span>
            </button>
          </div>
        </div>

        {/* Top Navigation Tabs Bar */}
        <div className="flex items-center space-x-1.5 overflow-x-auto scrollbar-none py-0.5 -mx-4 px-4 border-t border-slate-800/65 pt-2.5">
          {/* Dashboard/Início Tab */}
          {isTabAllowed('dashboard') && (
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold tracking-wide transition flex items-center space-x-2 flex-shrink-0 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <LayoutDashboard size={14} />
              <span>Início</span>
            </button>
          )}

          {/* Clientes Tab */}
          {isTabAllowed('clientes') && (
            <button
              onClick={() => setActiveTab('clientes')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold tracking-wide transition flex items-center space-x-2 flex-shrink-0 cursor-pointer ${
                activeTab === 'clientes'
                  ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <Users size={14} />
              <span>Clientes</span>
            </button>
          )}

          {/* Catalog/Produtos Tab */}
          {isTabAllowed('produtos') && (
            <button
              onClick={() => setActiveTab('produtos')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold tracking-wide transition flex items-center space-x-2 flex-shrink-0 cursor-pointer ${
                activeTab === 'produtos'
                  ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <ShoppingBag size={14} />
              <span>Registros</span>
            </button>
          )}

          {/* Orçamentos Tab */}
          {isTabAllowed('orcamentos') && (
            <button
              onClick={() => setActiveTab('orcamentos')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold tracking-wide transition flex items-center space-x-2 flex-shrink-0 cursor-pointer ${
                activeTab === 'orcamentos'
                  ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <FileText size={14} />
              <span>Propostas</span>
            </button>
          )}

          {/* Ordem de Serviço Tab */}
          {isTabAllowed('ordens_servico') && (
            <button
              onClick={() => setActiveTab('ordens_servico')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold tracking-wide transition flex items-center space-x-2 flex-shrink-0 cursor-pointer ${
                activeTab === 'ordens_servico'
                  ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <Wrench size={14} />
              <span>O.S.</span>
            </button>
          )}

          {/* Empresa Tab */}
          {isTabAllowed('empresa') && (
            <button
              onClick={() => setActiveTab('empresa')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold tracking-wide transition flex items-center space-x-2 flex-shrink-0 cursor-pointer ${
                activeTab === 'empresa'
                  ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <Building size={14} />
              <span>Empresa</span>
            </button>
          )}
        </div>
      </header>


      <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 pt-4 pb-24">
        <div style={{ display: activeTab === 'dashboard' ? 'block' : 'none' }}>
          <Dashboard
            orcamentos={orcamentos}
            ordensServico={ordensServico}
            onTabChange={(tabId) => setActiveTab(tabId as any)}
            userName={currentUser?.nome || currentUser?.email || 'Operador'}
          />
        </div>

        <div style={{ display: activeTab === 'clientes' ? 'block' : 'none' }}>
          <ClientRegistration
            clientes={clientes}
            onAddClient={handleAddClient}
            onUpdateClient={handleUpdateClient}
            onDeleteClient={handleDeleteClient}
          />
        </div>

        <div style={{ display: activeTab === 'produtos' ? 'block' : 'none' }}>
          <ProductRegistration
            produtos={produtos}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        </div>

        <div style={{ display: activeTab === 'orcamentos' ? 'block' : 'none' }}>
          <BudgetGenerator
            clientes={clientes}
            produtos={produtos}
            orcamentos={orcamentos}
            empresa={empresa}
            onAddOrcamento={handleAddOrcamento}
            onDeleteOrcamento={handleDeleteOrcamento}
          />
        </div>

        <div style={{ display: activeTab === 'ordens_servico' ? 'block' : 'none' }}>
          <OrdemServicoModule
            clientes={clientes}
            produtos={produtos}
            empresa={empresa}
            ordensServico={ordensServico}
            onAddOrdemServico={handleAddOrdemServico}
            onUpdateOrdemServico={handleUpdateOrdemServico}
            onDeleteOrdemServico={handleDeleteOrdemServico}
            currentUser={currentUser}
          />
        </div>

        <div style={{ display: activeTab === 'empresa' ? 'block' : 'none' }}>
          <CompanySettingsForm
            settings={empresa}
            onSave={handleSaveEmpresa}
            isAdmin={isAdmin}
          />
        </div>

        {isAdmin && (
          <div style={{ display: activeTab === 'gerenciamento' ? 'block' : 'none' }}>
            <UserManagement />
          </div>
        )}
      </main>

      {/* iOS styled Premium bottom Navigation Tab Bar */}
      <nav id="navbar-iphone-dock" className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-100 flex justify-center py-2 px-6 items-center shadow-lg h-16">
        <div className="flex items-center space-x-6 sm:space-x-10">
          {/* Left Side: Início */}
          <div className="flex items-center space-x-3 sm:space-x-5">
            {isTabAllowed('dashboard') && (
              <button
                id="footer-tab-dashboard"
                onClick={() => setActiveTab('dashboard')}
                className={`flex flex-col items-center justify-center space-y-1 py-1 px-2.5 rounded-xl transition cursor-pointer ${
                  activeTab === 'dashboard' ? 'text-sky-600 font-bold' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <LayoutDashboard size={18} />
                <span className="text-[9px] leading-none uppercase tracking-tight font-black text-center">Início</span>
              </button>
            )}
          </div>

          {/* Center: Floating '+' Action Button */}
          <div className="relative -mt-6 z-50">
            <button
              id="footer-quick-add-btn"
              onClick={() => {
                setIsAddModalOpen(true);
              }}
              className="w-14 h-14 bg-sky-500 hover:bg-sky-600 text-white rounded-full flex items-center justify-center shadow-lg hover:shadow-sky-500/40 transition-all duration-300 hover:scale-112 active:scale-95 cursor-pointer border-4 border-white"
              title="Abas do Sistema"
            >
              <Plus size={26} className={`transition-transform duration-300 ${isAddModalOpen ? 'rotate-45' : ''}`} />
            </button>
          </div>

          {/* Right Side: Usuários */}
          {isTabAllowed('gerenciamento') && (
            <button
              id="footer-tab-gerenciamento"
              onClick={() => setActiveTab('gerenciamento')}
              className={`flex flex-col items-center justify-center space-y-1 py-1 px-3 rounded-xl transition cursor-pointer ${
                activeTab === 'gerenciamento' ? 'text-sky-600 font-bold' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <ShieldCheck size={18} />
              <span className="text-[9px] leading-none uppercase tracking-tight font-black text-center">Usuários</span>
            </button>
          )}
        </div>
      </nav>

      {/* Quick Add Floating Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddModalOpen(false)}
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs cursor-pointer"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ y: "100%", opacity: 0.5 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: "100%", opacity: 0.5 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="relative bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[85vh] sm:max-h-[90vh] border border-slate-100 z-10"
            >
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-slate-100 bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Navegação por Abas</h3>
                  <p className="text-[10px] text-sky-400 font-mono uppercase">Selecione para onde deseja ir</p>
                </div>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Grid of Tabs */}
              <div className="p-5 bg-slate-50 grid grid-cols-2 gap-3.5 border-b border-slate-100">
                {[
                  { id: 'dashboard', label: 'Início (Dashboard)', icon: LayoutDashboard, color: 'bg-sky-50 text-sky-600 border-sky-100 hover:bg-sky-100/70 hover:scale-102 hover:border-sky-300' },
                  { id: 'clientes', label: 'Clientes', icon: Users, color: 'bg-slate-50 text-slate-600 border-slate-100 hover:bg-slate-100/70 hover:scale-102 hover:border-slate-300' },
                  { id: 'produtos', label: 'Registros', icon: ShoppingBag, color: 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100/70 hover:scale-102 hover:border-emerald-300' },
                  { id: 'orcamentos', label: 'Propostas (Orçamentos)', icon: FileText, color: 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100/70 hover:scale-102 hover:border-amber-300' },
                  { id: 'ordens_servico', label: 'Ordens de Serviço (O.S.)', icon: Wrench, color: 'bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-100/70 hover:scale-102 hover:border-indigo-300' },
                  { id: 'empresa', label: 'Dados da Empresa', icon: Building, color: 'bg-purple-50 text-purple-600 border-purple-100 hover:bg-purple-100/70 hover:scale-102 hover:border-purple-300' },
                  { id: 'gerenciamento', label: 'Controle de Usuários', icon: ShieldCheck, color: 'bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100/70 hover:scale-102 hover:border-rose-300' },
                ].filter(tab => isTabAllowed(tab.id as any)).map((tab) => {
                  const Icon = tab.icon;
                  const isCurrent = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id as any);
                        setIsAddModalOpen(false);
                      }}
                      className={`flex flex-col items-center justify-center p-4 rounded-2xl border text-center transition-all duration-250 cursor-pointer ${tab.color} ${isCurrent ? 'ring-2 ring-sky-500 font-extrabold scale-102 shadow-sm' : ''}`}
                    >
                      <div className="p-2.5 rounded-xl bg-white shadow-xs mb-2">
                        <Icon size={20} />
                      </div>
                      <span className="text-xs font-bold tracking-tight text-slate-700">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Modal Scrollable Forms (Hidden) */}
              <div className="hidden">
                {modalType === 'cliente' && (
                  <form onSubmit={submitQuickClient} className="space-y-3.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nome Completo / Razão Social *</label>
                      <input
                        type="text"
                        required
                        value={cliNome}
                        onChange={(e) => setCliNome(e.target.value)}
                        placeholder="Ex: Drone Solutions Ltda"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">CPF / CNPJ</label>
                        <div className="relative">
                          <input
                            type="text"
                            value={cliCpfCnpj}
                            onChange={(e) => handleQuickCpfCnpjChange(e.target.value)}
                            placeholder="00.000.000/0001-00"
                            className="w-full pr-8 px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => triggerQuickCnpjSearch()}
                            disabled={cliLoadingCnpj || cliCpfCnpj.replace(/\D/g, '').length !== 14}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-sky-600 disabled:opacity-30 disabled:hover:text-slate-400 transition cursor-pointer"
                            title="Buscar CNPJ automaticamente"
                          >
                            <Search size={14} className={cliLoadingCnpj ? "animate-spin" : ""} />
                          </button>
                        </div>
                        {cliLoadingCnpj && <p className="text-[9px] text-sky-500 mt-0.5 animate-pulse">Buscando CNPJ...</p>}
                        {cliCnpjError && <p className="text-[9px] text-rose-500 mt-0.5">{cliCnpjError}</p>}
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Telefone / WhatsApp</label>
                        <input
                          type="text"
                          value={cliTelefone}
                          onChange={(e) => handleQuickTelefoneChange(e.target.value)}
                          placeholder="(27) 99999-9999"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">E-mail</label>
                      <input
                        type="email"
                        value={cliEmail}
                        onChange={(e) => setCliEmail(e.target.value)}
                        placeholder="contato@empresa.com"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Inscrição Estadual</label>
                        <input
                          type="text"
                          value={cliInscricaoEstadual}
                          onChange={(e) => setCliInscricaoEstadual(e.target.value)}
                          placeholder="Isento ou Nº"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">RG</label>
                        <input
                          type="text"
                          value={cliRg}
                          onChange={(e) => setCliRg(e.target.value)}
                          placeholder="Nº do documento"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-3 space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Endereço (Via CEP)</h4>
                      
                      <div className="grid grid-cols-3 gap-3">
                        <div className="col-span-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">CEP</label>
                          <div className="relative">
                            <input
                              type="text"
                              value={cliCep}
                              onChange={(e) => handleQuickCepChange(e.target.value)}
                              placeholder="29000-000"
                              className="w-full pr-8 px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                            />
                            <button
                              type="button"
                              onClick={() => triggerQuickCepSearch()}
                              disabled={cliLoadingCep || cliCep.replace(/\D/g, '').length !== 8}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-sky-600 disabled:opacity-30 disabled:hover:text-slate-400 transition cursor-pointer"
                              title="Buscar CEP automaticamente"
                            >
                              <Search size={14} className={cliLoadingCep ? "animate-spin" : ""} />
                            </button>
                          </div>
                          {cliLoadingCep && <p className="text-[9px] text-sky-500 mt-0.5 animate-pulse">Buscando...</p>}
                          {cliCepError && <p className="text-[9px] text-rose-500 mt-0.5">{cliCepError}</p>}
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Rua / Logradouro</label>
                          <input
                            type="text"
                            value={cliRua}
                            onChange={(e) => setCliRua(e.target.value)}
                            placeholder="Av. Principal"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Número</label>
                          <input
                            type="text"
                            value={cliNumero}
                            onChange={(e) => setCliNumero(e.target.value)}
                            placeholder="123"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Complem.</label>
                          <input
                            type="text"
                            value={cliComplemento}
                            onChange={(e) => setCliComplemento(e.target.value)}
                            placeholder="Apt 101"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Bairro</label>
                          <input
                            type="text"
                            value={cliBairro}
                            onChange={(e) => setCliBairro(e.target.value)}
                            placeholder="Centro"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">UF</label>
                          <input
                            type="text"
                            maxLength={2}
                            value={cliEstado}
                            onChange={(e) => setCliEstado(e.target.value.toUpperCase())}
                            placeholder="ES"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 text-center"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Cidade</label>
                        <input
                          type="text"
                          value={cliCidade}
                          onChange={(e) => setCliCidade(e.target.value)}
                          placeholder="Vitória"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                    </div>

                    {/* Footer Actions inside the form container to avoid floating action issues */}
                    <div className="flex items-center space-x-3 justify-end pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setIsAddModalOpen(false)}
                        className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-sky-500/20 transition cursor-pointer"
                      >
                        Salvar Cliente
                      </button>
                    </div>
                  </form>
                )}

                {modalType === 'produto' && (
                  <form onSubmit={submitQuickProduct} className="space-y-3.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tipo de Registro</label>
                      <div className="flex bg-slate-100 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setProdTipo('Produto')}
                          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                            prodTipo === 'Produto'
                              ? 'bg-white text-sky-600 shadow-sm'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Produto
                        </button>
                        <button
                          type="button"
                          onClick={() => setProdTipo('Servico')}
                          className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                            prodTipo === 'Servico'
                              ? 'bg-white text-sky-600 shadow-sm'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Serviço
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nome do Item *</label>
                      <input
                        type="text"
                        required
                        value={prodNome}
                        onChange={(e) => setProdNome(e.target.value)}
                        placeholder={prodTipo === 'Produto' ? "Ex: Carregador Inteligente" : "Ex: Mapeamento de Solo com Drone"}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Marca</label>
                        <input
                          type="text"
                          value={prodMarca}
                          onChange={(e) => setProdMarca(e.target.value)}
                          placeholder="Ex: DJI"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Modelo</label>
                        <input
                          type="text"
                          value={prodModelo}
                          onChange={(e) => setProdModelo(e.target.value)}
                          placeholder="Ex: Mavic 3 Enterprise"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Valor Unitário (R$)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={prodValor}
                          onChange={(e) => setProdValor(e.target.value)}
                          placeholder="Ex: 1250.00"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Condição</label>
                        <select
                          value={prodCondicao}
                          onChange={(e) => setProdCondicao(e.target.value as any)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        >
                          <option value="Novo">Novo</option>
                          <option value="Seminovo">Seminovo</option>
                          <option value="Usado">Usado</option>
                          <option value="Recondicionado">Recondicionado</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">NCM</label>
                        <input
                          type="text"
                          value={prodNcm}
                          onChange={(e) => setProdNcm(e.target.value)}
                          placeholder="Ex: 8525.80.29"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                      {prodTipo === 'Servico' && (
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tipo de Serviço</label>
                          <input
                            type="text"
                            value={prodTipoServico}
                            onChange={(e) => setProdTipoServico(e.target.value)}
                            placeholder="Ex: Manutenção, Consultoria..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Descrição</label>
                      <textarea
                        value={prodDescricao}
                        onChange={(e) => setProdDescricao(e.target.value)}
                        placeholder="Detalhes opcionais sobre o serviço ou especificações técnicas..."
                        rows={2}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                      />
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center space-x-3 justify-end pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setIsAddModalOpen(false)}
                        className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-sky-500/20 transition cursor-pointer"
                      >
                        Salvar Item
                      </button>
                    </div>
                  </form>
                )}

                {modalType === 'orcamento' && (
                  <form onSubmit={submitQuickBudget} className="space-y-3.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Selecionar Cliente *</label>
                      {clientes.length === 0 ? (
                        <div className="text-center p-3 bg-rose-50 border border-dashed border-rose-100 rounded-xl text-xs text-rose-600 font-medium">
                          Nenhum cliente cadastrado. Por favor, adicione um cliente primeiro.
                        </div>
                      ) : (
                        <select
                          required
                          value={budgetClienteId}
                          onChange={(e) => setBudgetClienteId(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        >
                          <option value="">-- Selecione o Cliente --</option>
                          {clientes.map(c => (
                            <option key={c.id} value={c.id}>{c.nome}</option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">Escolher Itens do Catálogo *</label>
                      {produtos.length === 0 ? (
                        <div className="text-center p-3 bg-amber-50 border border-dashed border-amber-100 rounded-xl text-xs text-amber-600 font-medium">
                          Nenhum serviço ou produto cadastrado. Adicione-os primeiro.
                        </div>
                      ) : (
                        <div className="max-h-36 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-100 bg-slate-50 p-2 space-y-1">
                          {produtos.map(prod => {
                            const quickProd = selectedQuickProducts[prod.id] || { selected: false, quantity: 1 };
                            return (
                              <div key={prod.id} className="flex items-center justify-between py-1 px-1.5 text-xs">
                                <label className="flex items-center space-x-2 font-medium text-slate-700 cursor-pointer flex-1 mr-2 select-none">
                                  <input
                                    type="checkbox"
                                    checked={quickProd.selected}
                                    onChange={(e) => {
                                      setSelectedQuickProducts(prev => ({
                                        ...prev,
                                        [prod.id]: {
                                          ...quickProd,
                                          selected: e.target.checked
                                        }
                                      }));
                                    }}
                                    className="rounded border-slate-300 text-sky-500 focus:ring-sky-500"
                                  />
                                  <div className="truncate text-[11px]">
                                    <span className="font-bold text-slate-800">{prod.nome}</span>
                                    {prod.valor ? (
                                      <span className="text-sky-600 font-semibold ml-1">
                                        R$ {prod.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                      </span>
                                    ) : null}
                                  </div>
                                </label>
                                {quickProd.selected && (
                                  <div className="flex items-center space-x-1">
                                    <span className="text-[9px] text-slate-400">Qtd:</span>
                                    <input
                                      type="number"
                                      min="1"
                                      value={quickProd.quantity}
                                      onChange={(e) => {
                                        const qty = parseInt(e.target.value) || 1;
                                        setSelectedQuickProducts(prev => ({
                                          ...prev,
                                          [prod.id]: {
                                            ...quickProd,
                                            quantity: qty
                                          }
                                        }));
                                      }}
                                      className="w-10 text-center p-0.5 border border-slate-200 rounded bg-white text-slate-700 text-xs font-bold"
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Garantia</label>
                        <input
                          type="text"
                          value={budgetGarantia}
                          onChange={(e) => setBudgetGarantia(e.target.value)}
                          placeholder="Ex: 90 dias"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Prazo de Execução</label>
                        <input
                          type="text"
                          value={budgetExecucao}
                          onChange={(e) => setBudgetExecucao(e.target.value)}
                          placeholder="Ex: 5 dias úteis"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Condições de Pagamento</label>
                        <select
                          value={budgetPagamento}
                          onChange={(e) => setBudgetPagamento(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        >
                          <option value="Pix">À Vista via Pix</option>
                          <option value="Crédito 12x">Cartão de Crédito até 12x</option>
                          <option value="Boleto">Boleto Bancário</option>
                          <option value="Permuta">Permuta Comercial</option>
                          <option value="50% Entrada + 50% Entrega">50% Entrada + 50% Entrega</option>
                        </select>
                      </div>
                    </div>

                    {budgetPagamento === 'Permuta' && (
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Descrição da Permuta *</label>
                        <input
                          type="text"
                          required
                          value={budgetDescricaoPermuta}
                          onChange={(e) => setBudgetDescricaoPermuta(e.target.value)}
                          placeholder="Descreva o item ou serviço recebido em permuta..."
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Observações do Orçamento</label>
                      <textarea
                        value={budgetObservacoes}
                        onChange={(e) => setBudgetObservacoes(e.target.value)}
                        placeholder="Observações adicionais ou notas para o cliente..."
                        rows={2}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                      />
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center space-x-3 justify-end pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setIsAddModalOpen(false)}
                        className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-sky-500/20 transition cursor-pointer"
                      >
                        Gerar Orçamento
                      </button>
                    </div>
                  </form>
                )}

                {modalType === 'ordem_servico' && (
                  <form onSubmit={submitQuickOrdemServico} className="space-y-3.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Selecionar Cliente *</label>
                      {clientes.length === 0 ? (
                        <div className="text-center p-3 bg-rose-50 border border-dashed border-rose-100 rounded-xl text-xs text-rose-600 font-medium">
                          Nenhum cliente cadastrado. Por favor, adicione um cliente primeiro.
                        </div>
                      ) : (
                        <select
                          required
                          value={osClienteId}
                          onChange={(e) => setOsClienteId(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        >
                          <option value="">-- Selecione o Cliente --</option>
                          {clientes.map(c => (
                            <option key={c.id} value={c.id}>{c.nome}</option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Marca *</label>
                        <input
                          type="text"
                          required
                          list="quick-os-marca-list"
                          value={osEquipamentoMarca}
                          onChange={(e) => setOsEquipamentoMarca(e.target.value)}
                          placeholder="Ex: DJI"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                        <datalist id="quick-os-marca-list">
                          <option value="DJI" />
                          <option value="Outras" />
                        </datalist>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Modelo *</label>
                        <input
                          type="text"
                          required
                          list="quick-os-modelo-list"
                          value={osEquipamentoModelo}
                          onChange={(e) => setOsEquipamentoModelo(e.target.value)}
                          placeholder="Ex: Mavic 3 Enterprise"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                        <datalist id="quick-os-modelo-list">
                          {/* Drones */}
                          <option value="Phantom 4" />
                          <option value="Phantom 4 Advanced" />
                          <option value="Phantom 4 Pro" />
                          <option value="Phantom 4 Pro V2.0" />
                          <option value="Mavic Pro" />
                          <option value="Mavic Pro Platinum" />
                          <option value="Mavic Air 2" />
                          <option value="Mavic 2 Zoom" />
                          <option value="Mavic 2 Pro" />
                          <option value="Mavic Mini" />
                          <option value="Mavic 3" />
                          <option value="Mavic 3 Cine" />
                          <option value="Mavic 3 Classic" />
                          <option value="Mavic 3 Pro" />
                          <option value="Mavic 4 Pro" />
                          <option value="Air" />
                          <option value="Air 2S" />
                          <option value="Air 3" />
                          <option value="Air 3S" />
                          <option value="Mini SE" />
                          <option value="Mini 2" />
                          <option value="Mini 2 SE" />
                          <option value="Mini 3" />
                          <option value="Mini 3 Pro" />
                          <option value="Mini 4K" />
                          <option value="Mini 4 Pro" />
                          <option value="Mini 5 Pro" />
                          <option value="DJI FPV" />
                          <option value="Avata" />
                          <option value="Avata 2" />
                          <option value="Neo" />
                          <option value="Neo 2" />
                          <option value="Flip" />
                          <option value="Lito 1" />
                          <option value="Lito X1" />

                          {/* Controles */}
                          <option value="Phantom 4 Controller" />
                          <option value="Mavic Pro Controller" />
                          <option value="Mavic 2 Controller" />
                          <option value="DJI RC-N1" />
                          <option value="DJI RC-N2" />
                          <option value="DJI RC-N3" />
                          <option value="DJI Smart Controller" />
                          <option value="DJI RC" />
                          <option value="DJI RC Pro" />
                          <option value="DJI RC 2" />
                          <option value="DJI RC Pro 2" />
                          <option value="DJI FPV Remote Controller (V1)" />
                          <option value="DJI FPV Remote Controller 2" />
                          <option value="DJI FPV Remote Controller 3" />
                          <option value="DJI Motion Controller" />
                          <option value="DJI RC Motion 2" />
                          <option value="DJI RC Motion 3" />

                          {/* Baterias */}
                          <option value="Bateria - Phantom 3" />
                          <option value="Bateria - Phantom 4" />
                          <option value="Bateria - Phantom 4 Pro" />
                          <option value="Bateria - Mavic" />
                          <option value="Bateria - Spark" />
                          <option value="Bateria - Mavic Air (primeira versão )" />
                          <option value="Bateria - Mavic 2" />
                          <option value="Bateria - Mavic Mini" />
                          <option value="Bateria - Mini 2" />
                          <option value="Bateria - Mini 5 Pro" />
                          <option value="Bateria - Air 2 / Air 2s" />
                          <option value="Bateria - DJI FPV" />
                          <option value="Bateria - Mavic 3" />
                          <option value="Bateria - Mini 3 /3 Pro /Mini 4 Pro" />
                          <option value="Bateria - Mini 3 / 3 Pro / Mini 4 Pro Plus" />
                          <option value="Bateria - Avata (primeira versão )" />
                          <option value="Bateria - Avata 2" />
                          <option value="Bateria - Air 3 / 3S" />
                          <option value="Bateria - Neo (Primeira Versão )" />
                          <option value="Bateria - Neo 2" />
                          <option value="Bateria - Flip" />
                          <option value="Bateria - Mavic 4 Pro" />
                        </datalist>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Número de Série (S/N)</label>
                        <input
                          type="text"
                          value={osEquipamentoSerialNumber}
                          onChange={(e) => setOsEquipamentoSerialNumber(e.target.value)}
                          placeholder="Ex: 1581F4HG30012X"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Estado Estético</label>
                      <input
                        type="text"
                        list="quick-os-estado-estetico-list"
                        value={osObsEstadoEstetico}
                        onChange={(e) => setOsObsEstadoEstetico(e.target.value)}
                        placeholder="Ex: Ótimo - Preventiva, Bom - Pequenas avarias..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                      />
                      <datalist id="quick-os-estado-estetico-list">
                        <option value="Ótimo - Preventiva" />
                        <option value="Bom - Pequenas avarias" />
                        <option value="Bom - avarias moderadas" />
                        <option value="Ruim - Peças quebradas e muito sujo" />
                        <option value="Ruim - Avarias consideráveis" />
                        <option value="Péssimo - Perda total" />
                      </datalist>
                    </div>

                     {/* Section: Acessórios Deixados */}
                     <div className="border-t border-slate-100 pt-3 space-y-3">
                       <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Itens / Acessórios Deixados</h4>
                       
                       {/* Checkbox Checklist */}
                       <div className="space-y-1.5">
                         <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Selecione os Itens Deixados</span>
                         <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                           <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                             <input 
                               type="checkbox" 
                               checked={osEquipamentoAeronave} 
                               onChange={(e) => setOsEquipamentoAeronave(e.target.checked)}
                               className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                             />
                             <span>Aeronave</span>
                           </label>
                           <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                             <input 
                               type="checkbox" 
                               checked={osEquipamentoBateria} 
                               onChange={(e) => {
                                 const val = e.target.checked;
                                 setOsEquipamentoBateria(val);
                                 if (val && osEquipamentoQtdeBaterias === 0) {
                                   setOsEquipamentoQtdeBaterias(1);
                                 } else if (!val) {
                                   setOsEquipamentoQtdeBaterias(0);
                                 }
                               }}
                               className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                             />
                             <span>Bateria</span>
                           </label>
                           <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                             <input 
                               type="checkbox" 
                               checked={osEquipamentoCarregador} 
                               onChange={(e) => setOsEquipamentoCarregador(e.target.checked)}
                               className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                             />
                             <span>Carregador</span>
                           </label>
                           <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                             <input 
                               type="checkbox" 
                               checked={osEquipamentoHelices} 
                               onChange={(e) => setOsEquipamentoHelices(e.target.checked)}
                               className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                             />
                             <span>Hélices</span>
                           </label>
                           <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                             <input 
                               type="checkbox" 
                               checked={osEquipamentoProtetorGimbal} 
                               onChange={(e) => setOsEquipamentoProtetorGimbal(e.target.checked)}
                               className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                             />
                             <span>Protetor Gimbal</span>
                           </label>
                           <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                             <input 
                               type="checkbox" 
                               checked={osEquipamentoCase} 
                               onChange={(e) => setOsEquipamentoCase(e.target.checked)}
                               className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                             />
                             <span>Case / Bolsa</span>
                           </label>
                           <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                             <input 
                               type="checkbox" 
                               checked={osEquipamentoCartaoMemoria} 
                               onChange={(e) => setOsEquipamentoCartaoMemoria(e.target.checked)}
                               className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                             />
                             <span>Cartão Memória</span>
                           </label>
                           <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                             <input 
                               type="checkbox" 
                               checked={osEquipamentoHubCarga} 
                               onChange={(e) => setOsEquipamentoHubCarga(e.target.checked)}
                               className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                             />
                             <span>Hub de Carga</span>
                           </label>
                           <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none col-span-2">
                             <input 
                               type="checkbox" 
                               checked={osEquipamentoCaboUsb} 
                               onChange={(e) => setOsEquipamentoCaboUsb(e.target.checked)}
                               className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                             />
                             <span>Cabo USB</span>
                           </label>
                         </div>
                       </div>

                       {osEquipamentoBateria && (
                         <div className="flex items-center space-x-3 bg-sky-50/40 p-3 rounded-xl border border-sky-100/50">
                           <span className="text-xs font-bold text-sky-700">Quantidade de Baterias:</span>
                           <input 
                             type="number"
                             min="1"
                             value={osEquipamentoQtdeBaterias || 1}
                             onChange={(e) => setOsEquipamentoQtdeBaterias(parseInt(e.target.value) || 1)}
                             className="w-20 px-2.5 py-1 bg-white text-slate-800 text-xs font-bold rounded-lg border border-sky-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition font-mono"
                           />
                         </div>
                       )}

                       {/* Add Custom items dynamic */}
                       <div className="space-y-1.5">
                         <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Outros Itens Personalizados</span>
                         <div className="flex gap-2">
                           <input 
                             type="text"
                             value={tempOsItemAdicional}
                             onChange={(e) => setTempOsItemAdicional(e.target.value)}
                             onKeyDown={(e) => {
                               if (e.key === 'Enter') {
                                 e.preventDefault();
                                 if (tempOsItemAdicional.trim()) {
                                   setOsEquipamentoItensAdicionais([...osEquipamentoItensAdicionais, tempOsItemAdicional.trim()]);
                                   setTempOsItemAdicional('');
                                 }
                               }
                             }}
                             placeholder="Adicione item (ex: Filtro ND)"
                             className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                           />
                           <button
                             type="button"
                             onClick={() => {
                               if (tempOsItemAdicional.trim()) {
                                 setOsEquipamentoItensAdicionais([...osEquipamentoItensAdicionais, tempOsItemAdicional.trim()]);
                                 setTempOsItemAdicional('');
                               }
                             }}
                             className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-600 hover:text-sky-700 text-xs font-bold rounded-xl transition"
                           >
                             Add
                           </button>
                         </div>

                         {osEquipamentoItensAdicionais.length > 0 && (
                           <div className="flex flex-wrap gap-1 pt-1">
                             {osEquipamentoItensAdicionais.map((item, idx) => (
                               <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-100">
                                 <span>{item}</span>
                                 <button
                                   type="button"
                                   onClick={() => setOsEquipamentoItensAdicionais(osEquipamentoItensAdicionais.filter((_, i) => i !== idx))}
                                   className="ml-1 text-sky-450 hover:text-sky-600 font-bold focus:outline-none"
                                 >
                                   &times;
                                 </button>
                               </span>
                             ))}
                           </div>
                         )}
                       </div>
                     </div>

                    {/* Section: Defeito & Diagnóstico */}
                    <div className="border-t border-slate-100 pt-3 space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Defeito & Diagnóstico</h4>
                      
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Defeito Informado pelo Cliente</label>
                        <textarea
                          value={osDefeitoRelatado}
                          onChange={(e) => setOsDefeitoRelatado(e.target.value)}
                          placeholder="Descreva o problema relatado..."
                          rows={2}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Causa Provável (Diagnóstico)</label>
                          <input
                            type="text"
                            value={osDiagnosticoCausa}
                            onChange={(e) => setOsDiagnosticoCausa(e.target.value)}
                            placeholder="Ex: Curto-circuito na placa"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Testes Realizados</label>
                          <input
                            type="text"
                            value={osDiagnosticoTestes}
                            onChange={(e) => setOsDiagnosticoTestes(e.target.value)}
                            placeholder="Ex: Teste de voo e bancada"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Serviços Executados</label>
                        <input
                          type="text"
                          value={osServicosExecutados}
                          onChange={(e) => setOsServicosExecutados(e.target.value)}
                          placeholder="Ex: Substituição do braço frontal direito e calibração do IMU"
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                    </div>

                    {/* Section: Financeiro & Garantia */}
                    <div className="border-t border-slate-100 pt-3 space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Valores & Garantia</h4>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Mão de Obra (R$)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={osValorMaoDeObra}
                            onChange={(e) => setOsValorMaoDeObra(e.target.value)}
                            placeholder="Ex: 250.00"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Desconto (R$)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={osValorDesconto}
                            onChange={(e) => setOsValorDesconto(e.target.value)}
                            placeholder="Ex: 20.00"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Prazo de Garantia</label>
                          <input
                            type="text"
                            value={osGarantiaPrazo}
                            onChange={(e) => setOsGarantiaPrazo(e.target.value)}
                            placeholder="Ex: 90 dias"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Observações da Garantia</label>
                          <input
                            type="text"
                            value={osGarantiaObservacoes}
                            onChange={(e) => setOsGarantiaObservacoes(e.target.value)}
                            placeholder="Ex: Garantia apenas para peças trocadas"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Section: Status & Responsáveis */}
                    <div className="border-t border-slate-100 pt-3 space-y-3">
                      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status & Responsáveis</h4>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Situação Inicial *</label>
                          <select
                            required
                            value={osSituacao}
                            onChange={(e) => setOsSituacao(e.target.value as any)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          >
                            <option value="Aguardando diagnóstico">Aguardando diagnóstico</option>
                            <option value="Em reparo">Em reparo</option>
                            <option value="Aguardando aprovação">Aguardando aprovação</option>
                            <option value="Pronto para retirada">Pronto para retirada</option>
                            <option value="Entregue">Entregue</option>
                            <option value="Cancelada">Cancelada</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Técnico Responsável</label>
                          <input
                            type="text"
                            list="quick-os-tecnicos-list"
                            value={osResponsavelTecnico}
                            onChange={(e) => setOsResponsavelTecnico(e.target.value)}
                            placeholder="Nome do técnico"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                          <datalist id="quick-os-tecnicos-list">
                            <option value="Paulo Eduardo Silva Ferrari" />
                          </datalist>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Recebido por</label>
                          <input
                            type="text"
                            value={osResponsavelRecebido}
                            onChange={(e) => setOsResponsavelRecebido(e.target.value)}
                            placeholder="Quem recebeu"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Entregue por</label>
                          <input
                            type="text"
                            value={osResponsavelEntregue}
                            onChange={(e) => setOsResponsavelEntregue(e.target.value)}
                            placeholder="Quem entregou"
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Observações Adicionais</label>
                        <input
                          type="text"
                          value={osObsAdicionais}
                          onChange={(e) => setOsObsAdicionais(e.target.value)}
                          placeholder="Outras observações gerais sobre esta OS..."
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
                        />
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex items-center space-x-3 justify-end pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setIsAddModalOpen(false)}
                        className="px-4 py-2 border border-slate-200 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-sky-500/20 transition cursor-pointer"
                      >
                        Criar Ordem de Serviço
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Elegant System Toast Notifications */}
      <AnimatePresence>
        {toastNotification && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 right-6 z-[100] max-w-sm md:max-w-md p-4 rounded-2xl shadow-2xl border flex items-start space-x-3 backdrop-blur-md ${
              toastNotification.type === 'error'
                ? 'bg-red-950/90 border-red-800 text-red-200'
                : toastNotification.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-800 text-emerald-200'
                : 'bg-slate-900/95 border-slate-800 text-slate-100'
            }`}
          >
            <div className="flex-1 min-w-0">
              <p className={`text-[10px] font-black uppercase tracking-wider ${
                toastNotification.type === 'error' ? 'text-red-400' : toastNotification.type === 'success' ? 'text-emerald-400' : 'text-sky-400'
              }`}>
                {toastNotification.type === 'error' ? '⚠️ Notificação de Erro' : toastNotification.type === 'success' ? '✅ Sucesso' : 'ℹ️ Informação'}
              </p>
              <p className="text-xs font-semibold mt-1 leading-relaxed text-white whitespace-pre-line">{toastNotification.message}</p>
            </div>
            <button
              onClick={() => setToastNotification(null)}
              className="text-slate-400 hover:text-white transition duration-150 p-1 rounded-lg hover:bg-white/10"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
