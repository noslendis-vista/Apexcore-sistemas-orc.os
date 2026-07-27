import React, { useState, useEffect } from 'react';
import { Produto } from '../types';
import { ShoppingBag, Search, Edit2, Trash2, Tag, Layers, Settings, Plus, ArrowLeft, HelpCircle, Package } from 'lucide-react';
import { LayoutList, LayoutGrid, Grid, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { safeStorage as localStorage } from '../utils/safeStorage';
import { useLocalStorageState } from '../utils/useLocalStorageState';

const DRONE_NCMS = [
  // --- DRONES & UAVS ---
  { code: '8806.10.00', desc: 'Drones / Aeronaves não tripuladas - Projetadas para transporte de passageiros' },
  { code: '8806.21.00', desc: 'Drones / Aeronaves não tripuladas - Menor ou igual a 250g (Ex: DJI Mini 2/3/4)' },
  { code: '8806.22.00', desc: 'Drones / Aeronaves não tripuladas - Superior a 250g e menor ou igual a 7kg (Ex: Air, Mavic, Phantom)' },
  { code: '8806.23.00', desc: 'Drones / Aeronaves não tripuladas - Superior a 7kg e menor ou igual a 25kg (Ex: Inspire 3, Matrice 300/350)' },
  { code: '8806.24.00', desc: 'Drones / Aeronaves não tripuladas - Superior a 25kg e menor ou igual a 150kg (Ex: Agras T30/T40)' },
  { code: '8806.29.00', desc: 'Drones / Aeronaves não tripuladas - Outros de uso militar ou governamental' },
  { code: '8806.91.00', desc: 'Drones / Aeronaves não tripuladas - Outros, projetadas para transporte de passageiros' },
  { code: '8806.92.00', desc: 'Drones / Aeronaves não tripuladas - Outros, de peso máximo de decolagem inferior ou igual a 250g' },
  { code: '8806.93.00', desc: 'Drones / Aeronaves não tripuladas - Outros, superior a 250g e inferior ou igual a 7kg' },
  { code: '8806.94.00', desc: 'Drones / Aeronaves não tripuladas - Outros, superior a 7kg e inferior ou igual a 25kg' },
  { code: '8806.99.00', desc: 'Drones / Aeronaves não tripuladas - Outras aeronaves e drones em geral' },

  // --- PARTES E PEÇAS DE DRONES ---
  { code: '8807.30.00', desc: 'Hélices, rotores e suas partes (Ex: hélices de reposição, hubs, adaptadores)' },
  { code: '8807.90.00', desc: 'Outras partes de drones (Ex: braços, trens de pouso, carcaças, eixos de motor)' },

  // --- BATERIAS & ACUMULADORES ---
  { code: '8507.60.00', desc: 'Acumuladores de íons de lítio (Baterias Inteligentes LiPo / Li-ion para Drones)' },
  { code: '8507.80.00', desc: 'Outros acumuladores elétricos (Baterias de NiMH, LiFePO4, etc.)' },

  // --- SISTEMAS DE RÁDIO CONTROLE E TELEMETRIA ---
  { code: '8526.92.00', desc: 'Aparelhos de radiotelemeânica (Rádio Controles, Controles Remotos DJI RC, RC-N1, RC Pro)' },
  { code: '8517.62.77', desc: 'Transmissores/receptores de dados (Módulos de telemetria, módulos de transmissão de vídeo, FPV, OcuSync)' },

  // --- CÂMERAS, GIMBALS E SENSORES ---
  { code: '8525.89.29', desc: 'Câmeras digitais de vídeo e fotografia (Câmeras FPV, Gimbals integrados, câmeras multispectrais/RGB)' },
  { code: '8525.89.13', desc: 'Câmeras de infravermelho e térmicas (Câmeras Térmicas XT2 / H20T / Zenmuse)' },
  { code: '9015.80.90', desc: 'Instrumentos e aparelhos de geodésia, topografia e agrimensura (Sensores LiDAR de mapeamento aéreo)' },
  { code: '9031.80.99', desc: 'Instrumentos e aparelhos de medição ou controle (Sensores de obstáculos, telêmetros)' },

  // --- MOTORES E DRIVES ELETRÔNICOS ---
  { code: '8501.10.19', desc: 'Motores elétricos brushless de potência não superior a 37,5W (Motores de drones mini e intermediários)' },
  { code: '8501.20.00', desc: 'Motores universais de potência superior a 37,5W (Motores brushless de drones profissionais/agrícolas)' },
  { code: '8504.40.40', desc: 'Conversores estáticos (Controladores Eletrônicos de Velocidade - ESCs, BECs)' },
  { code: '8542.31.90', desc: 'Circuitos integrados eletrônicos (Processadores principais, placas controladoras de voo, módulos GPS)' },

  // --- CABOS E CARREGADORES ---
  { code: '8504.40.10', desc: 'Carregadores de acumuladores (Hubs de recarga inteligente, fontes de alimentação de baterias)' },
  { code: '8544.42.00', desc: 'Condutores elétricos para tensão não superior a 1000V, com peças de conexão (Cabos USB-C, cabos de bateria)' },
  { code: '8544.49.00', desc: 'Outros condutores elétricos sem peças de conexão (Fiação interna de drones)' },

  // --- ARMAZENAMENTO E CARTÕES DE MEMÓRIA ---
  { code: '8523.51.10', desc: 'Cartão de memória de estado sólido (MicroSD, SDHC, SDXC para gravação de fotos e vídeos)' },
  { code: '8523.51.90', desc: 'Dispositivos de armazenamento não volátil (SSDs internos, cartões de memória de alta velocidade)' },

  // --- CASES, EMBALAGENS E PROTEÇÕES ---
  { code: '4202.92.00', desc: 'Malas, maletas, mochilas e estojos com superfície exterior de plástico ou têxteis (Cases rígidos, mochilas de drone)' },
  { code: '3926.90.90', desc: 'Outras obras de plástico (Protetores de hélice, suportes para tablet, tampas de gimbal)' },
  { code: '7318.15.90', desc: 'Parafusos e pinos roscados de fixação (Parafusos especiais de fixação de motores e hélices)' },

  // --- MONITORES E DISPLAYS FPV ---
  { code: '8528.59.20', desc: 'Monitores a cores (Displays integrados de rádio controle, telas de visualização FPV)' },
  { code: '8528.59.00', desc: 'Outros aparelhos de visualização (Óculos FPV, DJI Goggles, Headsets de realidade virtual)' },

  // --- SERVIÇOS, MÃO DE OBRA E ASSISTÊNCIA TÉCNICA (NBS / Classificação Comum) ---
  { code: '9901.12.00', desc: 'Serviço de manutenção preventiva, corretiva e calibração de drones (Mão de Obra Geral)' },
  { code: '9902.00.00', desc: 'Serviços de engenharia, emissão de laudo técnico, ART, homologação ANATEL e registro DECEA' },
  { code: '9903.00.00', desc: 'Serviços de instrução prática, treinamento de pilotos e cursos de operação de UAVs' },
  { code: '9904.00.00', desc: 'Serviços de captação de imagens aéreas, filmagens profissionais e inspeção visual com drone' },
  { code: '9905.00.00', desc: 'Serviços de processamento de dados, fotogrametria, mapeamento aéreo, topografia e curvas de nível' }
];

const PRODUCT_CATALOG = [
  // DJI Drones from Budgets Tab
  { brand: 'DJI', model: 'Phantom 4' },
  { brand: 'DJI', model: 'Phantom 4 Advanced' },
  { brand: 'DJI', model: 'Phantom 4 Pro' },
  { brand: 'DJI', model: 'Phantom 4 Pro V2.0' },
  { brand: 'DJI', model: 'Mavic Pro' },
  { brand: 'DJI', model: 'Mavic Pro Platinum' },
  { brand: 'DJI', model: 'Mavic Air 2' },
  { brand: 'DJI', model: 'Mavic 2 Zoom' },
  { brand: 'DJI', model: 'Mavic 2 Pro' },
  { brand: 'DJI', model: 'Mavic Mini' },
  { brand: 'DJI', model: 'Mavic 3' },
  { brand: 'DJI', model: 'Mavic 3 Cine' },
  { brand: 'DJI', model: 'Mavic 3 Classic' },
  { brand: 'DJI', model: 'Mavic 3 Pro' },
  { brand: 'DJI', model: 'Mavic 4 Pro' },
  { brand: 'DJI', model: 'Air' },
  { brand: 'DJI', model: 'Air 2S' },
  { brand: 'DJI', model: 'Air 3' },
  { brand: 'DJI', model: 'Air 3S' },
  { brand: 'DJI', model: 'Mini SE' },
  { brand: 'DJI', model: 'Mini 2' },
  { brand: 'DJI', model: 'Mini 2 SE' },
  { brand: 'DJI', model: 'Mini 3' },
  { brand: 'DJI', model: 'Mini 3 Pro' },
  { brand: 'DJI', model: 'Mini 4K' },
  { brand: 'DJI', model: 'Mini 4 Pro' },
  { brand: 'DJI', model: 'Mini 5 Pro' },
  { brand: 'DJI', model: 'DJI FPV' },
  { brand: 'DJI', model: 'Avata' },
  { brand: 'DJI', model: 'Avata 2' },
  { brand: 'DJI', model: 'Neo' },
  { brand: 'DJI', model: 'Neo 2' },
  { brand: 'DJI', model: 'Flip' },
  { brand: 'DJI', model: 'Lito 1' },
  { brand: 'DJI', model: 'Lito X1' },

  // Outras / Outra
  { brand: 'Outras', model: 'Outro Equipamento' },
  { brand: 'Outras', model: 'Radiomaster Boxer' },
  { brand: 'Outras', model: 'Radiomaster TX16S' },
  { brand: 'Outras', model: 'FatShark Dominator' },
  { brand: 'Outras', model: 'Skyzone Cobra' },
  { brand: 'Outra', model: 'Outro Equipamento' },
  { brand: 'Outra', model: 'Radiomaster Boxer' },
  { brand: 'Outra', model: 'Radiomaster TX16S' },
  { brand: 'Outra', model: 'FatShark Dominator' },
  { brand: 'Outra', model: 'Skyzone Cobra' },
];

interface ProductRegistrationProps {
  produtos: Produto[];
  onAddProduct: (produto: Produto) => void;
  onUpdateProduct: (produto: Produto) => void;
  onDeleteProduct: (id: string) => void;
}

export default function ProductRegistration({
  produtos,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
}: ProductRegistrationProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Produto | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<'todos' | 'nome' | 'marca' | 'modelo'>('todos');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [activeListTab, setActiveListTab] = useState<'produtos' | 'servicos'>('produtos');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showNcmSuggestions, setShowNcmSuggestions] = useState(false);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('#product-search-container')) {
        setShowSuggestions(false);
      }
      if (!target.closest('#product-filter-container')) {
        setShowFilterDropdown(false);
      }
      if (!target.closest('#ncm-search-container')) {
        setShowNcmSuggestions(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // Use the database-backed products list from props directly to maintain consistency and prevent local storage desynchronization
  const filteredProducts = (produtos || []).filter((p) => {
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    
    if (searchFilter === 'nome') return p.nome?.toLowerCase().includes(q);
    if (searchFilter === 'marca') return p.marca?.toLowerCase().includes(q);
    if (searchFilter === 'modelo') return p.modelo?.toLowerCase().includes(q);

    const nomeOk = p.nome ? p.nome.toLowerCase().includes(q) : false;
    const marcaOk = p.marca ? p.marca.toLowerCase().includes(q) : false;
    const modeloOk = p.modelo ? p.modelo.toLowerCase().includes(q) : false;
    return nomeOk || marcaOk || modeloOk;
  });

  const productsOnly = filteredProducts.filter(p => !p.tipo || p.tipo === 'Produto');
  const servicesOnly = filteredProducts.filter(p => p.tipo === 'Servico');

  const [viewMode, setViewMode] = useLocalStorageState<'lista' | 'icones_grandes' | 'icones_pequenos'>('pr_viewMode', 'lista');

  // Formulário
  const [tipo, setTipo] = useLocalStorageState<'Produto' | 'Servico'>('pr_tipo', 'Produto');
  const [nome, setNome] = useLocalStorageState('pr_nome', '');
  const [marca, setMarca] = useLocalStorageState('pr_marca', '');
  const [modelo, setModelo] = useLocalStorageState('pr_modelo', '');
  const [condicao, setCondicao] = useLocalStorageState<'Novo' | 'Seminovo' | 'Usado' | 'Recondicionado'>('pr_condicao', 'Novo');
  const [ncm, setNcm] = useLocalStorageState('pr_ncm', '');
  const [tipoServico, setTipoServico] = useLocalStorageState('pr_tipoServico', '');
  const [ncmDescription, setNcmDescription] = useState('');
  const [isSearchingNcm, setIsSearchingNcm] = useState(false);
  const [valor, setValor] = useLocalStorageState<number>('pr_valor', 0);

  const searchNcm = async () => {
    if (!ncm) return;
    setIsSearchingNcm(true);
    setNcmDescription('Buscando...');
    try {
      const response = await fetch(`/api/ncm/${ncm.replace('.', '')}`);
      if (response.ok) {
        const data = await response.json();
        setNcmDescription(data.descricao || 'NCM não encontrado');
      } else {
        setNcmDescription('NCM não encontrado');
      }
    } catch (error) {
      setNcmDescription('Erro ao buscar NCM');
    } finally {
      setIsSearchingNcm(false);
    }
  };

  const startEdit = (prod: Produto) => {
    setEditingProduct(prod);
    setTipo(prod.tipo || 'Produto');
    setNome(prod.nome);
    setMarca(prod.marca || '');
    setModelo(prod.modelo || '');
    setCondicao(prod.condicao || 'Novo');
    setNcm(prod.ncm || '');
    setValor(prod.valor || 0);
    setTipoServico(prod.tipoServico || '');
    setIsAdding(true);
    setFormError(null);
  };

  const closeForm = () => {
    setIsAdding(false);
    setEditingProduct(null);
    setTipo('Produto');
    setNome('');
    setMarca('');
    setModelo('');
    setCondicao('Novo');
    setNcm('');
    setValor(0);
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!nome) {
      setFormError('Por favor, digite o nome do produto ou serviço.');
      return;
    }

    // Se for Produto, marca, modelo e Valor são exigidos
    if (tipo === 'Produto' && (!marca || !modelo || valor === 0)) {
      setFormError('Por favor, preencha todos os campos obrigatórios do produto (Marca, Modelo e Valor).');
      return;
    }

    const finalMarca = tipo === 'Servico' ? (marca.trim() || '') : marca;
    const finalModelo = tipo === 'Servico' ? (modelo.trim() || '') : modelo;
    const finalNcm = tipo === 'Servico' ? (ncm.trim() || '') : ncm.trim();
    const finalCondicao = tipo === 'Servico' ? 'Novo' : condicao;

    const payload: Produto = {
      id: editingProduct ? editingProduct.id : Math.random().toString(36).substr(2, 9),
      nome,
      marca: finalMarca,
      modelo: finalModelo,
      condicao: finalCondicao,
      ncm: finalNcm,
      valor: valor,
      tipo,
      tipoServico: tipo === 'Servico' ? tipoServico : undefined,
    };

    if (editingProduct) {
      onUpdateProduct(payload);
    } else {
      onAddProduct(payload);
    }
    closeForm();
  };

  const renderItem = (p: Produto, tipoItem: 'Produto' | 'Servico') => {
    const isService = tipoItem === 'Servico';
    const tagColor = isService ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : 'bg-sky-50 text-sky-600 border-sky-100';
    const iconColor = isService ? 'text-indigo-500 bg-indigo-50' : 'text-sky-500 bg-sky-50';
    const isExpanded = expandedId === p.id;

    if (viewMode === 'lista') {
      return (
        <motion.div
          key={p.id}
          layout
          onClick={() => setExpandedId(isExpanded ? null : p.id)}
          className={`cursor-pointer bg-transparent py-2.5 px-2 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors overflow-hidden ${isExpanded ? 'bg-slate-50' : ''}`}
        >
          <div className="flex items-center justify-between space-x-3">
            <div className="flex-1 min-w-0 flex items-center space-x-2">
              <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md border ${tagColor} flex-shrink-0`}>
                {isService ? 'SRV' : 'PRD'}
              </span>
              <h4 className={`font-bold text-slate-850 text-xs truncate ${isExpanded ? 'text-sm text-sky-700' : ''}`}>{p.nome}</h4>
            </div>
            
            <div className="flex items-center space-x-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
              {p.valor && p.valor > 0 ? (
                <span className={`text-[10px] font-bold font-mono px-1.5 py-0.5 rounded ${isService ? 'text-indigo-600 bg-indigo-50' : 'text-sky-600 bg-sky-50'}`}>
                  {p.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              ) : (
                <span className="text-[9px] text-slate-400">Sem valor</span>
              )}
              {renderActions(p)}
            </div>
          </div>
          
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="pt-3 mt-2 border-t border-slate-100 space-y-1"
              >
                <p className="text-[11px] text-slate-500 font-semibold">
                  <span className="text-slate-400 uppercase text-[9px] tracking-wider font-bold">Marca:</span> {p.marca || '-'} • 
                  <span className="text-slate-400 uppercase text-[9px] tracking-wider font-bold ml-1">Modelo:</span> {p.modelo || '-'}
                </p>
                {!isService && (
                  <p className="text-[11px] text-slate-500 font-semibold">
                    <span className="text-slate-400 uppercase text-[9px] tracking-wider font-bold">Condição:</span> {p.condicao || '-'} • 
                    <span className="text-slate-400 uppercase text-[9px] tracking-wider font-bold ml-1">NCM:</span> {p.ncm || '-'}
                  </p>
                )}
                {p.descricao && (
                  <p className="text-[10px] text-slate-400 mt-1 leading-snug bg-slate-50 p-2 rounded-lg border border-slate-100">
                    {p.descricao}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      );
    } else if (viewMode === 'icones_grandes') {
      return (
        <div
          key={p.id}
          className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-between relative overflow-hidden space-y-3"
        >
          <div className={`absolute top-0 left-0 right-0 h-1.5 ${isService ? 'bg-indigo-500' : 'bg-sky-500'}`} />
          <div className={`p-3 rounded-full mt-2 ${iconColor}`}>
            {isService ? <Settings size={24} /> : <Package size={24} />}
          </div>
          <h4 className="font-bold text-slate-800 text-xs text-center line-clamp-2 leading-snug" title={p.nome}>
            {p.nome}
          </h4>
          <p className="text-[10px] text-slate-400 text-center font-semibold">{p.marca || 'Sem marca'} • {p.modelo || 'Sem modelo'}</p>
          {p.valor && p.valor > 0 && (
            <div className="font-black text-slate-800 text-sm">
              {p.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </div>
          )}
          <div className="w-full pt-2 border-t border-slate-50 flex justify-center mt-auto">
            {renderActions(p)}
          </div>
        </div>
      );
    } else {
      return (
        <div
          key={p.id}
          className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-between relative space-y-2 hover:border-slate-300 transition"
        >
          <div className="flex justify-between items-start">
            <div className={`p-1.5 rounded-lg ${iconColor}`}>
              {isService ? <Settings size={16} /> : <Package size={16} />}
            </div>
            {p.valor && p.valor > 0 && (
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${isService ? 'text-indigo-700 bg-indigo-50' : 'text-sky-700 bg-sky-50'}`}>
                {p.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            )}
          </div>
          <div className="space-y-0.5 mt-2">
            <h4 className="font-bold text-slate-800 text-[11px] line-clamp-2 leading-tight" title={p.nome}>{p.nome}</h4>
          </div>
          <div className="flex justify-end pt-1">
            {renderActions(p)}
          </div>
        </div>
      );
    }
  };

  const renderActions = (p: Produto) => (
    <div className="flex items-center space-x-1.5 flex-shrink-0">
      {deletingId === p.id ? (
        <div className="flex items-center space-x-1 bg-red-50 border border-red-100 rounded-xl p-1 animate-pulse">
          <span className="text-[9px] text-red-700 font-bold px-1 uppercase">Excluir?</span>
          <button
            onClick={() => {
              onDeleteProduct(p.id);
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
            onClick={() => startEdit(p)}
            className="p-1.5 bg-white text-slate-500 hover:text-slate-800 rounded-lg border border-slate-200 transition shadow-sm"
          >
            <Edit2 size={12} />
          </button>
          <button
            onClick={() => setDeletingId(p.id)}
            className="p-1.5 bg-red-50 text-red-500 hover:text-red-700 rounded-lg border border-red-100 transition"
          >
            <Trash2 size={12} />
          </button>
        </>
      )}
    </div>
  );

  return (
    <div className="w-full max-w-6xl mx-auto bg-slate-50 min-h-[70vh]" id="products-tab">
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
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm gap-3">
              <div>
                <h2 className="text-lg font-black tracking-tight text-slate-800">REGISTROS</h2>
                <p className="text-xs text-slate-500">{produtos.length} cadastrados no inventário unificado</p>
              </div>
              <div className="flex items-center space-x-2 w-full sm:w-auto">
                <button
                  onClick={() => {
                    setTipo('Produto');
                    setIsAdding(true);
                  }}
                  className="flex-1 sm:flex-none flex items-center justify-center space-x-1 px-3 py-2 bg-sky-600 hover:bg-sky-750 text-white rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm text-center"
                >
                  <Plus size={14} />
                  <span>Produto</span>
                </button>
                <button
                  onClick={() => {
                    setTipo('Servico');
                    setIsAdding(true);
                  }}
                  className="flex-1 sm:flex-none flex items-center justify-center space-x-1 px-3 py-2 bg-sky-600 hover:bg-sky-750 text-white rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm text-center"
                >
                  <Plus size={14} />
                  <span>Serviço</span>
                </button>
              </div>
            </div>

            {/* Tab Bar */}
            <div className="flex bg-white rounded-xl border border-slate-100 shadow-sm p-1">
              <button
                onClick={() => setActiveListTab('produtos')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeListTab === 'produtos' ? 'bg-sky-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                Produtos
              </button>
              <button
                onClick={() => setActiveListTab('servicos')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeListTab === 'servicos' ? 'bg-sky-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                Serviços
              </button>
            </div>

            {/* Barra de Pesquisa com Filtro */}
            <div className="flex space-x-2">
              <div className="relative flex-1" id="product-search-container">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Search size={18} />
                </span>
                <input
                  type="text"
                  placeholder={
                    searchFilter === 'nome' ? "Pesquisar por nome..." :
                    searchFilter === 'marca' ? "Pesquisar por marca..." :
                    searchFilter === 'modelo' ? "Pesquisar por modelo..." :
                    "Pesquisar produtos/serviços..."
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

                {/* Dynamic Product/Service Autocomplete suggestions layer */}
                {showSuggestions && searchQuery && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden max-h-48 divide-y divide-slate-100">
                    <div className="px-3 py-1.5 bg-slate-50 text-[10px] text-slate-500 font-extrabold tracking-wider uppercase flex justify-between items-center">
                      <span>Sugestões de Produtos / Serviços</span>
                      <button
                        type="button"
                        onClick={() => setShowSuggestions(false)}
                        className="text-slate-400 hover:text-slate-600 font-bold p-0.5"
                      >
                        X
                      </button>
                    </div>
                    {filteredProducts.length > 0 ? (
                      filteredProducts.map((p) => (
                        <div
                          key={p.id}
                          onClick={() => {
                            setSearchQuery(p.nome);
                            setShowSuggestions(false);
                          }}
                          className="px-3 py-2 text-xs flex justify-between items-center hover:bg-slate-50 cursor-pointer transition"
                        >
                          <div className="font-semibold text-slate-700 truncate">{p.nome}</div>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 font-mono">
                            {p.marca || p.tipo}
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
              <div className="relative" id="product-filter-container">
                <button
                  type="button"
                  onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                  className={`h-full px-3.5 bg-white border rounded-xl flex items-center justify-center transition-colors ${showFilterDropdown || searchFilter !== 'todos' ? 'border-sky-300 text-sky-600 bg-sky-50' : 'border-slate-200 text-slate-500 hover:bg-slate-50 shadow-sm'}`}
                  title="Filtrar pesquisa"
                >
                  <Filter size={18} />
                </button>
                
                {showFilterDropdown && (
                  <div className="absolute right-0 top-full mt-1.5 w-36 bg-white border border-slate-200 shadow-lg rounded-xl z-50 py-1 text-xs text-slate-700 overflow-hidden">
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
                      onClick={() => { setSearchFilter('marca'); setShowFilterDropdown(false); }}
                      className={`w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors ${searchFilter === 'marca' ? 'font-bold text-sky-600' : ''}`}
                    >
                      Marca
                    </button>
                    <button
                      onClick={() => { setSearchFilter('modelo'); setShowFilterDropdown(false); }}
                      className={`w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors ${searchFilter === 'modelo' ? 'font-bold text-sky-600' : ''}`}
                    >
                      Modelo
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

            {/* SEÇÃO 1: PRODUTOS E MERCADORIAS (Visibilidade Condicional) */}
            {activeListTab === 'produtos' && (
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <ShoppingBag size={15} className="text-sky-500" />
                    Produtos / Mercadorias
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400 font-bold bg-slate-50 px-2 py-0.5 rounded-md">
                    {productsOnly.length} itens
                  </span>
                </div>

                <div className={`max-h-[700px] overflow-y-auto pr-1 ${viewMode === 'lista' ? 'space-y-2' : viewMode === 'icones_grandes' ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3' : 'grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2'}`}>
                  {productsOnly.length > 0 ? (
                    productsOnly.map((p) => renderItem(p, 'Produto'))
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-xl bg-white col-span-full">
                      Nenhum produto cadastrado que corresponda à busca.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* SEÇÃO 2: SERVIÇOS PRESTADOS (Visibilidade Condicional) */}
            {activeListTab === 'servicos' && (
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <h3 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Settings size={15} className="text-indigo-500" />
                    Serviços Prestados
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400 font-bold bg-slate-50 px-2 py-0.5 rounded-md">
                    {servicesOnly.length} cadastrados
                  </span>
                </div>

                <div className={`max-h-[700px] overflow-y-auto pr-1 ${viewMode === 'lista' ? 'space-y-2' : viewMode === 'icones_grandes' ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3' : 'grid grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2'}`}>
                  {servicesOnly.length > 0 ? (
                    servicesOnly.map((p) => renderItem(p, 'Servico'))
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-xl bg-white col-span-full">
                      Nenhum serviço cadastrado que corresponda à busca.
                    </p>
                  )}
                </div>
              </div>
            )}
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
                  {editingProduct ? 'Editar Item' : 'Cadastrar Produto/Serviço'}
                </h2>
                <p className="text-[11px] text-slate-400">Insira as especificações no banco local</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs font-semibold flex items-center space-x-1.5 mb-2 animate-pulse">
                  <span>⚠️ {formError}</span>
                </div>
              )}
              <div className="space-y-3">
                {/* Tipo de Cadastro - Exibição Fixa */}
                <div className="text-right">
                  <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    tipo === 'Produto' ? 'bg-sky-50 text-sky-600 border border-sky-100' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                  }`}>
                    {tipo === 'Produto' ? '📦 Cadastrando Produto' : '🛠️ Cadastrando Serviço'}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {tipo === 'Produto' ? 'Nome do Produto / Item (Venda) *' : 'Nome do Serviço / Atividade prestada *'}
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

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {tipo === 'Produto' ? 'Marca / Fabricante *' : 'Marca / Fornecedor (Opcional)'}
                    </label>
                    <select
                      value={marca}
                      onChange={(e) => {
                        setMarca(e.target.value);
                        setModelo(''); // Reset model when brand changes
                      }}
                      required={tipo === 'Produto'}
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all font-medium text-slate-800"
                    >
                      <option value="">Selecione...</option>
                      <option value="DJI">DJI</option>
                      <option value="Outras">Outras</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {tipo === 'Produto' ? 'Modelo *' : 'Modelo / Equipamento (Opcional)'}
                    </label>
                    <select
                      value={modelo}
                      onChange={(e) => setModelo(e.target.value)}
                      required={tipo === 'Produto'}
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all font-medium text-slate-800"
                    >
                      <option value="">Selecione o modelo...</option>
                      {Array.from(new Set(
                        PRODUCT_CATALOG.filter(item => 
                          !marca || 
                          item.brand === marca || 
                          ((marca === 'Outras' || marca === 'Outra') && (item.brand === 'Outras' || item.brand === 'Outra'))
                        ).map(item => item.model)
                      )).map(model => (
                        <option key={model} value={model}>{model}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {tipo === 'Produto' ? (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Condição *</label>
                      <select
                        value={condicao}
                        onChange={(e) => setCondicao(e.target.value as any)}
                        className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none font-medium text-slate-800"
                      >
                        <option value="Novo">Novo</option>
                        <option value="Seminovo">Seminovo</option>
                        <option value="Usado">Usado</option>
                        <option value="Recondicionado">Recondicionado</option>
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tipo de Serviço</label>
                      <input
                        type="text"
                        value={tipoServico}
                        onChange={(e) => setTipoServico(e.target.value)}
                        placeholder=""
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Valor *
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-sm font-bold text-slate-400 pointer-events-none select-none">
                        R$
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder=""
                        value={valor === 0 ? '' : valor}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setValor(isNaN(val) ? 0 : val);
                        }}
                        className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 font-medium text-slate-700 transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Campo NCM com busca automática */}
                {tipo === 'Produto' && (
                  <div className="relative" id="ncm-search-container">
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      NCM (Nomenclatura Comum do Mercosul)
                    </label>
                    <input
                      type="text"
                      value={ncm}
                      onChange={(e) => {
                        setNcm(e.target.value);
                        setShowNcmSuggestions(true);
                        setNcmDescription('');
                      }}
                      onFocus={() => setShowNcmSuggestions(true)}
                      placeholder=""
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
                    />
                    <div className="flex items-center gap-2 mt-1">
                      <button
                        type="button"
                        onClick={searchNcm}
                        disabled={isSearchingNcm || !ncm}
                        className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded"
                      >
                        {isSearchingNcm ? 'Buscando...' : 'Buscar NCM'}
                      </button>
                      <span className="text-[10px] text-slate-400">{ncmDescription}</span>
                    </div>
                    
                    {showNcmSuggestions && (
                      <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden max-h-48 divide-y divide-slate-100">
                        <div className="px-3 py-1.5 bg-slate-50 text-[10px] text-slate-500 font-extrabold tracking-wider uppercase flex justify-between items-center">
                          <span>Sugestões de NCM (Drones)</span>
                          <button
                            type="button"
                            onClick={() => setShowNcmSuggestions(false)}
                            className="p-1 hover:bg-slate-200 rounded text-slate-500"
                          >
                            X
                          </button>
                        </div>
                        <div className="overflow-y-auto max-h-[144px]">
                          {DRONE_NCMS.filter(s => 
                            s.code.includes(ncm) || 
                            s.desc.toLowerCase().includes(ncm.toLowerCase())
                          ).map((suggestion, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setNcm(suggestion.code);
                                setShowNcmSuggestions(false);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-sky-50 focus:bg-sky-50 focus:outline-none transition-colors"
                            >
                              <div className="font-mono text-sm font-bold text-slate-800">{suggestion.code}</div>
                              <div className="text-[11px] text-slate-500 leading-tight">{suggestion.desc}</div>
                            </button>
                          ))}
                          {DRONE_NCMS.filter(s => 
                            s.code.includes(ncm) || 
                            s.desc.toLowerCase().includes(ncm.toLowerCase())
                          ).length === 0 && (
                            <div className="px-3 py-3 text-center text-xs text-slate-500">
                              Nenhum NCM sugerido encontrado.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex space-x-3 pt-2">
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
                  {editingProduct ? 'Salvar Edições' : 'Salvar no Catálogo'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
