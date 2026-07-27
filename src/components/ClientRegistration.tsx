import React, { useState, useEffect } from 'react';
import { Cliente } from '../types';
import { UserPlus, Search, Edit2, Trash2, Mail, MapPin, FileDigit, Plus, X, ArrowLeft, ShieldAlert, RefreshCw, Check, Phone, LayoutList, LayoutGrid, Grid, User, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLocalStorageState } from '../utils/useLocalStorageState';

function formatCpf(v: string) {
  const r = v.replace(/\D/g, '').slice(0, 11);
  if (r.length <= 3) return r;
  if (r.length <= 6) return `${r.slice(0, 3)}.${r.slice(3)}`;
  if (r.length <= 9) return `${r.slice(0, 3)}.${r.slice(3, 6)}.${r.slice(6)}`;
  return `${r.slice(0, 3)}.${r.slice(3, 6)}.${r.slice(6, 9)}-${r.slice(9)}`;
}

function formatCnpj(v: string) {
  const r = v.replace(/\D/g, '').slice(0, 14);
  if (r.length <= 2) return r;
  if (r.length <= 5) return `${r.slice(0, 2)}.${r.slice(2)}`;
  if (r.length <= 8) return `${r.slice(0, 2)}.${r.slice(2, 5)}.${r.slice(5)}`;
  if (r.length <= 12) return `${r.slice(0, 2)}.${r.slice(2, 5)}.${r.slice(5, 8)}/${r.slice(8)}`;
  return `${r.slice(0, 2)}.${r.slice(2, 5)}.${r.slice(5, 8)}/${r.slice(8, 12)}-${r.slice(12)}`;
}

function formatCpfCnpj(v: string) {
  const clean = v.replace(/\D/g, '');
  if (clean.length <= 11) {
    return formatCpf(v);
  } else {
    return formatCnpj(v);
  }
}

function formatTelefone(v: string) {
  const r = v.replace(/\D/g, '').slice(0, 11);
  if (r.length <= 2) return r;
  if (r.length <= 7) return `(${r.slice(0, 2)})${r.slice(2)}`;
  return `(${r.slice(0, 2)})${r.slice(2, 7)}-${r.slice(7)}`;
}

interface ClientRegistrationProps {
  clientes: Cliente[];
  onAddClient: (cliente: Cliente) => void;
  onUpdateClient: (cliente: Cliente) => void;
  onDeleteClient: (id: string) => void;
}

export default function ClientRegistration({
  clientes,
  onAddClient,
  onUpdateClient,
  onDeleteClient,
}: ClientRegistrationProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingClient, setEditingClient] = useState<Cliente | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<'todos' | 'nome' | 'cpfCnpj' | 'telefone'>('todos');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [viewMode, setViewMode] = useLocalStorageState<'lista' | 'icones_grandes' | 'icones_pequenos'>('cr_viewMode', 'lista');

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('#client-search-container')) {
        setShowSuggestions(false);
      }
      if (!target.closest('#client-filter-container')) {
        setShowFilterDropdown(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // Estados dos inputs do formulário
  const [nome, setNome] = useLocalStorageState('cr_nome', '');
  const [cpfCnpj, setCpfCnpj] = useLocalStorageState('cr_cpfCnpj', '');
  const [endereco, setEndereco] = useLocalStorageState('cr_endereco', '');
  const [email, setEmail] = useLocalStorageState('cr_email', '');
  const [inscricaoEstadual, setInscricaoEstadual] = useLocalStorageState('cr_inscricaoEstadual', '');
  const [rg, setRg] = useLocalStorageState('cr_rg', '');
  const [telefone, setTelefone] = useLocalStorageState('cr_telefone', '');

  // Structured address fields for CEP autocomplete
  const [cep, setCep] = useLocalStorageState('cr_cep', '');
  const [rua, setRua] = useLocalStorageState('cr_rua', '');
  const [numero, setNumero] = useLocalStorageState('cr_numero', '');
  const [complemento, setComplemento] = useLocalStorageState('cr_complemento', '');
  const [bairro, setBairro] = useLocalStorageState('cr_bairro', '');
  const [cidade, setCidade] = useLocalStorageState('cr_cidade', '');
  const [estado, setEstado] = useLocalStorageState('cr_estado', '');
  const [loadingCep, setLoadingCep] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);

  // Estados adicionais para carregamento automatizado de CNPJ
  const [loadingCnpj, setLoadingCnpj] = useState(false);
  const [cnpjError, setCnpjError] = useState<string | null>(null);
  const [cnpjSearchSuccess, setCnpjSearchSuccess] = useState(false);

  const formatCep = (value: string) => {
    const raw = value.replace(/\D/g, '').slice(0, 8);
    if (raw.length <= 5) return raw;
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  };

  const buscarCEP = async (cepValue: string) => {
    const cleaned = cepValue.replace(/\D/g, '');
    if (cleaned.length !== 8) {
      return;
    }

    setLoadingCep(true);
    setCepError(null);

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleaned}/json/`);
      if (!response.ok) {
        throw new Error('Erro ao consultar CEP');
      }
      const data = await response.json();
      if (data.erro) {
        setCepError('CEP não encontrado.');
        return;
      }

      setRua(data.logradouro || '');
      setBairro(data.bairro || '');
      setCidade(data.localidade || '');
      setEstado(data.uf || '');
      setComplemento(data.complemento || '');

      // Focus on the number field dynamically after loading cep
      setTimeout(() => {
        const numInput = document.getElementById('client-numero-field');
        if (numInput) {
          numInput.focus();
        }
      }, 100);

    } catch (err) {
      console.error(err);
      setCepError('Falha ao conectar para busca do CEP.');
    } finally {
      setLoadingCep(false);
    }
  };

  const buscarCNPJ = async (cnpjValue: string) => {
    const cleaned = cnpjValue.replace(/\D/g, '');
    if (cleaned.length !== 14) {
      setCnpjError('Insira um CNPJ válido com 14 dígitos.');
      return;
    }

    setLoadingCnpj(true);
    setCnpjError(null);
    setCnpjSearchSuccess(false);

    try {
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cleaned}`);
      if (!response.ok) {
        throw new Error('Erro ao consultar CNPJ');
      }
      const data = await response.json();

      if (data.razao_social) {
        setNome(data.razao_social);
      } else if (data.nome_fantasia) {
        setNome(data.nome_fantasia);
      }

      if (data.email) {
        setEmail(data.email);
      }

      const parts = [
        data.logradouro,
        data.numero ? `Nº ${data.numero}` : '',
        data.complemento ? `(${data.complemento})` : '',
        data.bairro,
        data.municipio ? `${data.municipio}/${data.uf}` : '',
        data.cep ? `CEP: ${data.cep}` : ''
      ].filter(Boolean);

      if (parts.length > 0) {
        setEndereco(parts.join(' - '));
      }

      // Populate structured fields too!
      if (data.cep) {
        setCep(formatCep(data.cep));
      }
      if (data.logradouro) setRua(data.logradouro);
      if (data.numero) {
        setNumero(data.numero);
      } else {
        setNumero('S/N');
      }
      if (data.complemento) {
        setComplemento(data.complemento);
      } else {
        setComplemento('');
      }
      if (data.bairro) setBairro(data.bairro);
      if (data.municipio) setCidade(data.municipio);
      if (data.uf) setEstado(data.uf);

      setCnpjSearchSuccess(true);
      setTimeout(() => setCnpjSearchSuccess(false), 2500);
    } catch (_) {
      setCnpjError('CNPJ não encontrado. Verifique os dígitos.');
    } finally {
      setLoadingCnpj(false);
    }
  };

  // Preenche formulário para edição
  const startEdit = (cliente: Cliente) => {
    setEditingClient(cliente);
    setNome(cliente.nome);
    setCpfCnpj(cliente.cpfCnpj);
    setEndereco(cliente.endereco);
    setEmail(cliente.email);
    setInscricaoEstadual(cliente.inscricaoEstadual);
    setRg(cliente.rg);
    setTelefone(cliente.telefone || '');
    
    // Set individual address fields
    setCep(cliente.cep || '');
    setRua(cliente.rua || '');
    setNumero(cliente.numero || '');
    setComplemento(cliente.complemento || '');
    setBairro(cliente.bairro || '');
    setCidade(cliente.cidade || '');
    setEstado(cliente.estado || '');
    
    setIsAdding(true);
    setFormError(null);
  };

  const closeForm = () => {
    setIsAdding(false);
    setEditingClient(null);
    // Limpar campos
    setNome('');
    setCpfCnpj('');
    setEndereco('');
    setEmail('');
    setInscricaoEstadual('');
    setRg('');
    setTelefone('');
    setCep('');
    setRua('');
    setNumero('');
    setComplemento('');
    setBairro('');
    setCidade('');
    setEstado('');
    setLoadingCep(false);
    setCepError(null);
    setCnpjError(null);
    setLoadingCnpj(false);
    setCnpjSearchSuccess(false);
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!nome || !cpfCnpj || !email || !cep || !rua || !numero || !bairro || !cidade || !estado) {
      setFormError('Por favor, preencha todos os campos obrigatórios (Nome, CPF/CNPJ, E-mail e o Endereço estruturado completo).');
      return;
    }

    if (!telefone) {
      setFormError('Por favor, preencha o campo de Telefone.');
      return;
    }

    const cleanTel = telefone.replace(/\D/g, '');
    if (cleanTel.length !== 11 || telefone.length !== 14) {
      setFormError('O número de telefone deve ter o formato estrito de máscara (XX)XXXXX-XXXX.');
      return;
    }

    const finalEndereco = `${rua}, ${numero}${complemento ? ` - ${complemento}` : ''} - ${bairro}, ${cidade} - ${estado}, CEP: ${cep}`;

    const payload: Cliente = {
      id: editingClient ? editingClient.id : Math.random().toString(36).substr(2, 9),
      nome,
      cpfCnpj,
      endereco: finalEndereco,
      email,
      inscricaoEstadual: inscricaoEstadual || 'Isento',
      rg: rg || 'Não informado',
      telefone,
      cep,
      rua,
      numero,
      complemento,
      bairro,
      cidade,
      estado,
    };

    if (editingClient) {
      onUpdateClient(payload);
    } else {
      onAddClient(payload);
    }
    closeForm();
  };

  // Filtra clientes
  const filteredClients = (clientes || []).filter((c) => {
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    
    if (searchFilter === 'nome') return c.nome?.toLowerCase().includes(q);
    if (searchFilter === 'cpfCnpj') return c.cpfCnpj?.includes(searchQuery);
    if (searchFilter === 'telefone') return c.telefone?.includes(searchQuery);

    const nomeOk = c.nome?.toLowerCase().includes(q);
    const cpfCnpjOk = c.cpfCnpj?.includes(searchQuery);
    const emailOk = c.email?.toLowerCase().includes(q);
    const telefoneOk = c.telefone?.includes(searchQuery);
    
    return nomeOk || cpfCnpjOk || emailOk || telefoneOk;
  });

  const renderClientActions = (cliente: Cliente) => (
    <div className="flex items-center space-x-1.5 flex-shrink-0">
      {deletingId === cliente.id ? (
        <div className="flex items-center space-x-1 bg-red-50 border border-red-100 rounded-xl p-1 animate-pulse">
          <span className="text-[9px] text-red-700 font-bold px-1 uppercase">Excluir?</span>
          <button
            onClick={() => {
              onDeleteClient(cliente.id);
              setDeletingId(null);
            }}
            className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white font-black text-[9px] rounded-lg shadow-sm cursor-pointer"
          >
            Sim
          </button>
          <button
            onClick={() => setDeletingId(null)}
            className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[9px] rounded-lg cursor-pointer"
          >
            Não
          </button>
        </div>
      ) : (
        <>
          <button
            onClick={() => startEdit(cliente)}
            className="p-1.5 bg-white text-slate-500 hover:text-slate-800 rounded-lg border border-slate-200 transition shadow-sm"
          >
            <Edit2 size={12} />
          </button>
          <button
            onClick={() => setDeletingId(cliente.id)}
            className="p-1.5 bg-red-50 text-red-500 hover:text-red-700 rounded-lg border border-red-100 transition"
          >
            <Trash2 size={12} />
          </button>
        </>
      )}
    </div>
  );

  const renderClient = (cliente: Cliente) => {
    if (viewMode === 'lista') {
      return (
        <motion.div
          key={cliente.id}
          layoutId={cliente.id}
          className="bg-transparent py-3 px-2 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors flex flex-col justify-between space-y-2"
        >
          <div className="flex justify-between items-start">
            <div className="space-y-1 pr-6">
              <h3 className="font-bold text-slate-800 text-sm sm:text-base leading-tight">
                {cliente.nome}
              </h3>
              <div className="flex items-center space-x-2 text-xs text-slate-500">
                <span className="font-semibold px-2 py-0.5 bg-slate-100 rounded-md">
                  CPF/CNPJ: {cliente.cpfCnpj}
                </span>
              </div>
            </div>
            {renderClientActions(cliente)}
          </div>
          <div className="pt-3 border-t border-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-500">
            {cliente.email && (
              <div className="flex items-center space-x-1.5">
                <Mail size={12} className="text-slate-400" />
                <span className="truncate">{cliente.email}</span>
              </div>
            )}
            {cliente.telefone && (
              <div className="flex items-center space-x-1.5">
                <Phone size={12} className="text-slate-400" />
                <span>{cliente.telefone}</span>
              </div>
            )}
          </div>
        </motion.div>
      );
    } else if (viewMode === 'icones_grandes') {
      return (
        <motion.div
          key={cliente.id}
          layoutId={cliente.id}
          className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-between relative overflow-hidden space-y-3 hover:border-slate-300 transition"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-indigo-500" />
          <div className="p-3 bg-indigo-50 text-indigo-500 rounded-full mt-2">
            <User size={24} />
          </div>
          <h3 className="font-bold text-slate-800 text-xs text-center line-clamp-2 leading-snug" title={cliente.nome}>
            {cliente.nome}
          </h3>
          <span className="font-semibold px-2 py-0.5 bg-slate-100 text-slate-500 text-[10px] rounded-md">
            {cliente.cpfCnpj}
          </span>
          <div className="w-full pt-2 border-t border-slate-50 flex justify-center mt-auto">
            {renderClientActions(cliente)}
          </div>
        </motion.div>
      );
    } else {
      // icones_pequenos
      return (
        <motion.div
          key={cliente.id}
          layoutId={cliente.id}
          className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-between relative space-y-2 hover:border-slate-300 transition"
        >
          <div className="flex justify-between items-start">
            <div className="p-1.5 bg-indigo-50 text-indigo-500 rounded-lg">
              <User size={16} />
            </div>
          </div>
          <div className="space-y-0.5 mt-2">
            <h3 className="font-bold text-slate-800 text-[11px] line-clamp-2 leading-tight" title={cliente.nome}>{cliente.nome}</h3>
            <span className="font-semibold text-slate-400 text-[9px]">
              {cliente.cpfCnpj}
            </span>
          </div>
          <div className="flex justify-end pt-1">
            {renderClientActions(cliente)}
          </div>
        </motion.div>
      );
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto bg-slate-50 min-h-[70vh]" id="clients-tab">
      <AnimatePresence mode="wait">
        {!isAdding ? (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-4"
          >
            {/* Header da Seção */}
            <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Clientes cadastrados</h2>
                <p className="text-xs text-slate-500">{clientes.length} clientes na memória local</p>
              </div>
              <button
                onClick={() => setIsAdding(true)}
                className="flex items-center space-x-1 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer"
              >
                <Plus size={16} />
                <span>Novo Cliente</span>
              </button>
            </div>

            {/* Barra de Pesquisa com Filtro */}
            <div className="flex space-x-2">
              <div className="relative flex-1" id="client-search-container">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Search size={18} />
                </span>
                <input
                  type="text"
                  placeholder={
                    searchFilter === 'nome' ? "Pesquisar por nome..." :
                    searchFilter === 'cpfCnpj' ? "Pesquisar por CPF/CNPJ..." :
                    searchFilter === 'telefone' ? "Pesquisar por telefone..." :
                    "Pesquisar clientes..."
                  }
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  autoCorrect="on"
                  spellCheck={true}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all shadow-sm"
                />

                {/* Dynamic Search Autocomplete Suggestion List Layer overlay */}
                {showSuggestions && searchQuery && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden max-h-48 divide-y divide-slate-100">
                    <div className="px-3 py-1.5 bg-slate-50 text-[10px] text-slate-500 font-extrabold tracking-wider uppercase flex justify-between items-center">
                      <span>Sugestões encontradas</span>
                      <button
                        type="button"
                        onClick={() => setShowSuggestions(false)}
                        className="text-slate-400 hover:text-slate-600 font-bold p-0.5"
                      >
                        X
                      </button>
                    </div>
                    {filteredClients.length > 0 ? (
                      filteredClients.map((c) => (
                        <div
                          key={c.id}
                          onClick={() => {
                            setSearchQuery(c.nome);
                            setShowSuggestions(false);
                          }}
                          className="px-3 py-2 text-xs flex justify-between items-center hover:bg-slate-50 cursor-pointer transition"
                        >
                          <div className="font-semibold text-slate-700 truncate">{c.nome}</div>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-600 font-mono">
                            {c.cpfCnpj}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-xs text-slate-400 text-center">
                        Nenhuma correspondência
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {/* Botão de Filtro Discreto */}
              <div className="relative" id="client-filter-container">
                <button
                  type="button"
                  onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                  className={`h-full px-3.5 bg-white border rounded-xl flex items-center justify-center transition-colors ${showFilterDropdown || searchFilter !== 'todos' ? 'border-sky-300 text-sky-600 bg-sky-50' : 'border-slate-200 text-slate-500 hover:bg-slate-50 shadow-sm'}`}
                  title="Filtrar pesquisa"
                >
                  <Filter size={18} />
                </button>
                
                {showFilterDropdown && (
                  <div className="absolute right-0 top-full mt-1.5 w-40 bg-white border border-slate-200 shadow-lg rounded-xl z-50 py-1 text-xs text-slate-700 overflow-hidden">
                    <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Buscar por</div>
                    <button
                      onClick={() => { setSearchFilter('todos'); setShowFilterDropdown(false); }}
                      className={`w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors ${searchFilter === 'todos' ? 'font-bold text-sky-600' : ''}`}
                    >
                      Todos
                    </button>
                    <button
                      onClick={() => { setSearchFilter('nome'); setShowFilterDropdown(false); }}
                      className={`w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors ${searchFilter === 'nome' ? 'font-bold text-sky-600' : ''}`}
                    >
                      Nome
                    </button>
                    <button
                      onClick={() => { setSearchFilter('cpfCnpj'); setShowFilterDropdown(false); }}
                      className={`w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors ${searchFilter === 'cpfCnpj' ? 'font-bold text-sky-600' : ''}`}
                    >
                      CPF / CNPJ
                    </button>
                    <button
                      onClick={() => { setSearchFilter('telefone'); setShowFilterDropdown(false); }}
                      className={`w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors ${searchFilter === 'telefone' ? 'font-bold text-sky-600' : ''}`}
                    >
                      Telefone
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Seletor de modo de visualização */}
            <div className="flex justify-end items-center bg-white p-1 rounded-xl border border-slate-100 shadow-sm space-x-1 mt-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2">Visualização:</span>
              <button
                onClick={() => setViewMode('lista')}
                className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === 'lista'
                    ? 'bg-sky-50 text-sky-600'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <LayoutList size={13} />
                <span>Lista</span>
              </button>
              <button
                onClick={() => setViewMode('icones_grandes')}
                className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === 'icones_grandes'
                    ? 'bg-sky-50 text-sky-600'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <LayoutGrid size={13} />
                <span>Ícones Grandes</span>
              </button>
              <button
                onClick={() => setViewMode('icones_pequenos')}
                className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  viewMode === 'icones_pequenos'
                    ? 'bg-sky-50 text-sky-600'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Grid size={13} />
                <span>Ícones Pequenos</span>
              </button>
            </div>

            {/* Lista dos Clientes */}
            <div className={`max-h-[700px] overflow-y-auto pr-1 ${viewMode === 'lista' ? 'space-y-3' : viewMode === 'icones_grandes' ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3' : 'grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2'}`}>
              {filteredClients.length > 0 ? (
                filteredClients.map((cliente) => renderClient(cliente))
              ) : (
                <div className="bg-white rounded-2xl p-8 border border-slate-100 text-center space-y-2 shadow-sm col-span-full">
                  <ShieldAlert className="mx-auto text-slate-300" size={32} />
                  <p className="text-sm font-semibold text-slate-700">Nenhum cliente disponível</p>
                  <p className="text-xs text-slate-500">
                    {searchQuery ? 'Tente ajustar sua pesquisa.' : 'Comece cadastrando um cliente acima.'}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4"
          >
            {/* Header de Criação/Edição */}
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
              <button
                onClick={closeForm}
                className="p-2 bg-slate-50 text-slate-400 hover:text-slate-700 rounded-xl transition"
              >
                <ArrowLeft size={16} />
              </button>
              <div>
                <h2 className="text-base font-bold text-slate-800">
                  {editingClient ? 'Editar Cliente' : 'Cadastrar Clientes'}
                </h2>
                <p className="text-[11px] text-slate-400">Insira as informações do cliente</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs font-semibold flex items-center space-x-1.5 mb-2 animate-pulse">
                  <span>⚠️ {formError}</span>
                </div>
              )}
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nome Completo / Razão Social *
                  </label>
                  <input
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    required
                    autoCorrect="on"
                    spellCheck={true}
                    placeholder=""
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-semibold text-slate-600">
                        CPF ou CNPJ *
                      </label>
                      {cpfCnpj.replace(/\D/g, '').length === 14 && (
                        <button
                          type="button"
                          onClick={() => buscarCNPJ(cpfCnpj)}
                          disabled={loadingCnpj}
                          className="text-[10px] font-extrabold text-sky-600 hover:text-sky-800 flex items-center space-x-1 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100 transition"
                        >
                          {loadingCnpj ? (
                            <RefreshCw size={10} className="animate-spin" />
                          ) : cnpjSearchSuccess ? (
                            <Check size={10} className="text-emerald-600" />
                          ) : (
                            <span>Auto-preencher</span>
                          )}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        value={cpfCnpj}
                        onChange={(e) => {
                          const formatted = formatCpfCnpj(e.target.value);
                          setCpfCnpj(formatted);
                          const cleaned = formatted.replace(/\D/g, '');
                          if (cleaned.length === 14) {
                            buscarCNPJ(cleaned);
                          }
                        }}
                        required
                        autoCorrect="on"
                        spellCheck={true}
                        placeholder=""
                        className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all pr-10"
                      />
                      {loadingCnpj && (
                        <span className="absolute right-3.5 top-2.5 text-sky-500 animate-spin">
                          <RefreshCw size={14} />
                        </span>
                      )}
                      {cnpjSearchSuccess && (
                        <span className="absolute right-3.5 top-2.5 text-emerald-500">
                          <Check size={14} />
                        </span>
                      )}
                    </div>
                    {cnpjError && (
                      <p className="text-[10px] font-medium text-red-500 mt-1">{cnpjError}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      E-mail do Cliente *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoCorrect="on"
                      spellCheck={true}
                      placeholder=""
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Telefone / WhatsApp *
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Phone size={15} />
                    </span>
                    <input
                      type="text"
                      value={telefone}
                      onChange={(e) => {
                        const formatted = formatTelefone(e.target.value);
                        setTelefone(formatted);
                      }}
                      required
                      placeholder="(XX)XXXXX-XXXX"
                      className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">Formato estrito obrigatório: (XX)XXXXX-XXXX</p>
                </div>

                {/* ENDEREÇO ESTRUTURADO COM AUTOCOMPLETE CEP */}
                <div className="space-y-3 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="block text-xs font-bold text-slate-700 uppercase tracking-wide">Endereço Comercial / Residencial</span>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        CEP *
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={cep}
                          onChange={(e) => {
                            const formatted = formatCep(e.target.value);
                            setCep(formatted);
                            const cleaned = formatted.replace(/\D/g, '');
                            if (cleaned.length === 8) {
                              buscarCEP(cleaned);
                            }
                          }}
                          required
                          placeholder=""
                          className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all pr-8"
                        />
                        {loadingCep && (
                          <span className="absolute right-2.5 top-2.5 text-sky-500 animate-spin">
                            <RefreshCw size={13} />
                          </span>
                        )}
                      </div>
                      {cepError && (
                        <p className="text-[10px] text-red-500 mt-1 font-semibold">{cepError}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Estado (UF) *
                      </label>
                      <input
                        type="text"
                        maxLength={2}
                        value={estado}
                        onChange={(e) => setEstado(e.target.value.toUpperCase())}
                        required
                        placeholder=""
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Rua / Logradouro *
                      </label>
                      <input
                        type="text"
                        value={rua}
                        onChange={(e) => setRua(e.target.value)}
                        required
                        placeholder=""
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Número *
                      </label>
                      <input
                        type="text"
                        id="client-numero-field"
                        value={numero}
                        onChange={(e) => setNumero(e.target.value)}
                        required
                        placeholder=""
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Bairro *
                      </label>
                      <input
                        type="text"
                        value={bairro}
                        onChange={(e) => setBairro(e.target.value)}
                        required
                        placeholder=""
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Cidade *
                      </label>
                      <input
                        type="text"
                        value={cidade}
                        onChange={(e) => setCidade(e.target.value)}
                        required
                        placeholder=""
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Complemento (Opcional)
                    </label>
                    <input
                      type="text"
                      value={complemento}
                      onChange={(e) => setComplemento(e.target.value)}
                      placeholder="Ex: Bloco B, Apto 301, Sala 4"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Inscrição Estadual
                    </label>
                    <input
                      type="text"
                      value={inscricaoEstadual}
                      onChange={(e) => setInscricaoEstadual(e.target.value)}
                      autoCorrect="on"
                      spellCheck={true}
                      placeholder=""
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1"> RG </label>
                    <input
                      type="text"
                      value={rg}
                      onChange={(e) => setRg(e.target.value)}
                      autoCorrect="on"
                      spellCheck={true}
                      placeholder=""
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="flex space-x-3 pt-3">
                <button
                  type="button"
                  onClick={closeForm}
                  className="w-1/2 py-2.5 border border-slate-200 text-slate-700 bg-white rounded-xl font-semibold text-xs active:scale-95 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 bg-slate-800 text-white rounded-xl font-bold text-xs active:scale-95 transition"
                >
                  {editingClient ? 'Salvar Edições' : 'Salvar Cadastro'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
