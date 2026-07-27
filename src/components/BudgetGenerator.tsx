import React, { useState } from 'react';
import { Cliente, Produto, Orcamento, OrcamentoItem, CompanySettings } from '../types';
import { FilePlus, FileText, Download, Trash, User, ShoppingCart, Plus, HelpCircle, LayoutList, LayoutGrid, Grid, Edit2, Calendar, DollarSign, Clock, ShieldCheck, Clipboard, AlertCircle, Search, Eye, Check, X, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { gerarOrcamentoPDF } from '../utils/pdfGenerator';
import BudgetPreviewModal from './BudgetPreviewModal';
import { useLocalStorageState } from '../utils/useLocalStorageState';

interface BudgetGeneratorProps {
  clientes: Cliente[];
  produtos: Produto[];
  orcamentos: Orcamento[];
  empresa: CompanySettings;
  onAddOrcamento: (orcamento: Orcamento) => void;
  onDeleteOrcamento: (id: string) => void;
}

export default function BudgetGenerator({
  clientes,
  produtos,
  orcamentos,
  empresa,
  onAddOrcamento,
  onDeleteOrcamento,
}: BudgetGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<'todos' | 'nome' | 'numero'>('todos');
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Estado para controlar a exibição da visualização prévia
  const [previewOrcamento, setPreviewOrcamento] = useState<Orcamento | null>(null);

  // Estados do formulário de novo orçamento
  const [clienteId, setClienteId] = useLocalStorageState('bg_clienteId', '');
  
  // Itens atualmente adicionados ao orçamento ativo
  const [activeItems, setActiveItems] = useLocalStorageState<OrcamentoItem[]>('bg_activeItems', []);

  // Estados para edição inline de valor unitário e quantidade
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editPrecoValue, setEditPrecoValue] = useState<string>('');
  const [editQtyValue, setEditQtyValue] = useState<string>('');

  const handleSaveItemPriceAndQty = (itemId: string, originalPrice: number, originalQty: number) => {
    let finalPrice = originalPrice;
    let finalQty = originalQty;

    const trimmedPrice = editPrecoValue.trim();
    if (trimmedPrice !== "") {
      const priceVal = parseFloat(trimmedPrice.replace(',', '.'));
      if (!isNaN(priceVal) && priceVal >= 0) {
        finalPrice = priceVal;
      }
    }

    const trimmedQty = editQtyValue.trim();
    if (trimmedQty !== "") {
      const qtyVal = parseInt(trimmedQty, 10);
      if (!isNaN(qtyVal) && qtyVal > 0) {
        finalQty = qtyVal;
      }
    }

    setActiveItems(prev => prev.map(it => it.id === itemId ? { ...it, precoUnitario: finalPrice, quantidade: finalQty } : it));
    setEditingItemId(null);
  };

  // Calcula o total parcial
  const totalParcial = activeItems.reduce((acc, item) => acc + (item.quantidade * item.precoUnitario), 0);
  
  // Seleção temporária de item para adicionar
  const [selectedProdutoId, setSelectedProdutoId] = useLocalStorageState('bg_selectedProdutoId', '');
  const [addItemTab, setAddItemTab] = useState<'produtos' | 'servicos'>('produtos');
  const [tempQuantidade, setTempQuantidade] = useLocalStorageState<number | ''>('bg_tempQuantidade', '');
  const [tempPrecoUnitario, setTempPrecoUnitario] = useLocalStorageState<number>('bg_tempPrecoUnitario', 0);
  const [tempDesconto, setTempDesconto] = useLocalStorageState<number>('bg_tempDesconto', 0);

  const handleDescontoChange = (discountVal: number) => {
    setTempDesconto(discountVal);
    const prod = produtos.find(p => p.id === selectedProdutoId);
    const basePrice = prod ? (prod.valor || 0) : 0;
    const finalPrice = Math.max(0, basePrice - discountVal);
    setTempPrecoUnitario(finalPrice);
  };

  const handlePrecoUnitarioChange = (newPrice: number) => {
    setTempPrecoUnitario(newPrice);
    const prod = produtos.find(p => p.id === selectedProdutoId);
    const basePrice = prod ? (prod.valor || 0) : 0;
    if (basePrice > 0) {
      const diff = basePrice - newPrice;
      setTempDesconto(diff > 0 ? Math.round(diff * 100) / 100 : 0);
    } else {
      setTempDesconto(0);
    }
  };
  
  // Controla se a lista de orçamentos está minimizada (visualização de ícones pequenos/lista)
  const [viewMode, setViewMode] = useLocalStorageState<'lista' | 'icones_grandes' | 'icones_pequenos'>('bg_viewMode', 'lista');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Campos de texto adicionais
  const [tempoGarantiaOption, setTempoGarantiaOption] = useLocalStorageState('bg_tempoGarantiaOption', '90 dias');
  const [tempoGarantiaManual, setTempoGarantiaManual] = useLocalStorageState('bg_tempoGarantiaManual', '');
  const [tempoExecucao, setTempoExecucao] = useLocalStorageState('bg_tempoExecucao', '');
  const [selectedMetodos, setSelectedMetodos] = useLocalStorageState<string[]>('bg_selectedMetodos', ['Pix']);
  const [valoresMetodos, setValoresMetodos] = useLocalStorageState<Record<string, string>>('bg_valoresMetodos', {});
  const [observacoes, setObservacoes] = useLocalStorageState('bg_observacoes', '');
  const [descricaoPermuta, setDescricaoPermuta] = useLocalStorageState('bg_descricaoPermuta', '');
  const [creditCardInstallments, setCreditCardInstallments] = useLocalStorageState('bg_creditCardInstallments', 1);

  // Sincroniza e auto-calcula o resto se houver 2 formas de pagamento ou apenas 1
  const handleMetodoValueChange = (editedMethod: string, newValueStr: string) => {
    let val = parseFloat(newValueStr);
    if (isNaN(val)) val = 0;

    if (selectedMetodos.length === 1) {
      setValoresMetodos({
        [editedMethod]: totalParcial.toFixed(2)
      });
    } else if (selectedMetodos.length === 2) {
      const otherMethod = selectedMetodos.find(m => m !== editedMethod)!;
      const cappedVal = val > totalParcial ? totalParcial : val;
      const remainingVal = totalParcial - cappedVal;

      setValoresMetodos({
        [editedMethod]: newValueStr,
        [otherMethod]: remainingVal.toFixed(2)
      });
    }
  };

  const handleMetodoCheckboxChange = (method: string, checked: boolean) => {
    if (checked) {
      if (selectedMetodos.includes(method)) return;
      if (selectedMetodos.length >= 2) {
        alert('Por favor, selecione no máximo 2 formas de pagamento.');
        return;
      }

      const nextSelected = [...selectedMetodos, method];
      setSelectedMetodos(nextSelected);

      if (nextSelected.length === 1) {
        setValoresMetodos({
          [method]: totalParcial.toFixed(2)
        });
      } else if (nextSelected.length === 2) {
        const firstMethod = nextSelected[0];
        const valFirst = parseFloat(valoresMetodos[firstMethod]) || 0;

        if (valFirst === totalParcial) {
          const half = (totalParcial / 2).toFixed(2);
          setValoresMetodos({
            [firstMethod]: half,
            [method]: half
          });
        } else {
          const remaining = (totalParcial - valFirst).toFixed(2);
          setValoresMetodos({
            [firstMethod]: valFirst.toFixed(2),
            [method]: remaining
          });
        }
      }
    } else {
      const nextSelected = selectedMetodos.filter(m => m !== method);
      setSelectedMetodos(nextSelected);

      if (nextSelected.length === 1) {
        setValoresMetodos({
          [nextSelected[0]]: totalParcial.toFixed(2)
        });
      } else {
        setValoresMetodos({});
      }
    }
  };

  // Efeito para sincronizar os valores das formas de pagamento quando o total parcial mudar
  React.useEffect(() => {
    setValoresMetodos((prev) => {
      if (selectedMetodos.length === 1) {
        return {
          [selectedMetodos[0]]: totalParcial.toFixed(2)
        };
      } else if (selectedMetodos.length === 2) {
        const methodA = selectedMetodos[0];
        const methodB = selectedMetodos[1];
        const valA = parseFloat(prev[methodA]) || 0;

        const cappedA = valA > totalParcial ? totalParcial : valA;
        const remainingB = totalParcial - cappedA;

        return {
          [methodA]: cappedA.toFixed(2),
          [methodB]: remainingB.toFixed(2)
        };
      } else {
        return {};
      }
    });
  }, [totalParcial, selectedMetodos.join(',')]);

  React.useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('#budget-filter-container')) {
        setShowFilterDropdown(false);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  // Busca o cliente selecionado
  const activeCliente = clientes.find(c => c.id === clienteId);

  // Filtra orçamentos com base no texto inserido
  const filteredOrcamentos = orcamentos.filter((orc) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    
    if (searchFilter === 'nome') return orc.clienteNome.toLowerCase().includes(query);
    if (searchFilter === 'numero') return orc.numero.toLowerCase().includes(query);

    const nomeMatch = orc.clienteNome.toLowerCase().includes(query);
    const numeroMatch = orc.numero.toLowerCase().includes(query);
    
    try {
      const dataFormatada = new Date(orc.dataCriacao).toLocaleDateString('pt-BR');
      const dataMatch = dataFormatada.toLowerCase().includes(query);
      return nomeMatch || numeroMatch || dataMatch;
    } catch (e) {
      return nomeMatch || numeroMatch;
    }
  });

  // Quando o usuário seleciona um produto no dropdown, preenchemos o valor unitário estimado
  const handleProdutoSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedProdutoId(val);
    setTempDesconto(0);
    
    const prod = produtos.find(p => p.id === val);
    if (prod) {
      setTempPrecoUnitario(prod.valor || 0);
    } else {
      setTempPrecoUnitario(0);
    }
  };

  // Adiciona o item na lista do orçamento que está sendo criado
  const handleAddItem = () => {
    if (!selectedProdutoId) {
      alert('Selecione um produto/serviço do catálogo antes de adicionar.');
      return;
    }
    const prod = produtos.find(p => p.id === selectedProdutoId);
    if (!prod) return;

    const finalQty = tempQuantidade === '' ? 1 : tempQuantidade;
    if (finalQty <= 0) {
      alert('A quantidade deve ser maior do que zero.');
      return;
    }

    if (tempPrecoUnitario < 0) {
      alert('O preço unitário não pode ser negativo.');
      return;
    }

    const newItem: OrcamentoItem = {
      id: Math.random().toString(36).substr(2, 9),
      produtoId: prod.id,
      nome: prod.nome,
      marca: prod.marca,
      modelo: prod.modelo,
      condicao: prod.condicao,
      ncm: prod.ncm,
      tipo: prod.tipo,
      tipoServico: prod.tipoServico,
      quantidade: finalQty,
      precoUnitario: tempPrecoUnitario,
    };

    setActiveItems((prev) => [...prev, newItem]);
    
    // Reseta inputs temporários
    setSelectedProdutoId('');
    setTempQuantidade('');
    setTempPrecoUnitario(0);
    setTempDesconto(0);
  };

  // Remove um item adicionado temporariamente
  const handleRemoveItem = (itemId: string) => {
    setActiveItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  // Emite e salva o Orçamento
  const handleEmitirOrcamento = () => {
    console.log("handleEmitirOrcamento called");

    if (!clienteId || !activeCliente) {
      alert('Selecione o Cliente para o orçamento.');
      return;
    }

    if (activeItems.length === 0) {
      alert('Adicione pelo menos um produto ou serviço ao orçamento antes de emitir.');
      return;
    }
    
    console.log("Validations passed");
    
    // Calcula próximo número sequencial e incremental único (começando em 1 ou no número inicial configurado, com preenchimento de zeros ex. 0001)
    const startNum = empresa.numeroInicial || 1;
    const maxExisting = orcamentos.length > 0 
      ? Math.max(...orcamentos.map(o => parseInt(o.numero, 10) || 0))
      : 0;
    const numSeq = String(Math.max(startNum, maxExisting + 1)).padStart(4, '0');
    console.log("Next number:", numSeq);

    if (selectedMetodos.length === 0) {
      alert('Por favor, selecione pelo menos uma forma de pagamento.');
      return;
    }
    console.log("Selected metodos length:", selectedMetodos.length);

    const finalCondicoesPagamento = selectedMetodos.map(m => {
      const val = parseFloat(valoresMetodos[m]) || 0;
      let text = `${m} (R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;
      if (m === 'Cartão de Crédito' && creditCardInstallments > 1) {
        text += ` em ${creditCardInstallments}x`;
      }
      if (m === 'Permuta') {
        text = `Permuta (${descricaoPermuta})`;
      }
      return text;
    }).join(' + ');

    const garantiaFinal = tempoGarantiaOption === 'manual' ? tempoGarantiaManual : tempoGarantiaOption;

    const novoOrcamento: Orcamento = {
      id: Math.random().toString(36).substr(2, 9),
      numero: numSeq,
      clienteId: activeCliente.id,
      clienteNome: activeCliente.nome,
      clienteDocumento: activeCliente.cpfCnpj,
      clienteEndereco: activeCliente.endereco,
      clienteEmail: activeCliente.email,
      clienteTelefone: activeCliente.telefone,
      items: activeItems,
      tempoGarantia: garantiaFinal || '90 dias (Padrão)',
      tempoExecucao: tempoExecucao || 'Imediato',
      condicoesPagamento: finalCondicoesPagamento || 'A combinar',
      descricaoPermuta: descricaoPermuta,
      observacoes: observacoes || 'Nenhuma observação cadastrada.',
      dataCriacao: new Date().toISOString(),
      valorTotal: totalParcial,
    };
    console.log("Novo orçamento object created");

    // Salva na lista
    onAddOrcamento(novoOrcamento);
    console.log("onAddOrcamento called");

    // Dispara a geração de PDF diretamente pelo iPhone
    gerarOrcamentoPDF(novoOrcamento, empresa);
    console.log("gerarOrcamentoPDF called");

    // Reseta form
    setClienteId('');
    setActiveItems([]);
    setTempoGarantiaOption('90 dias');
    setTempoGarantiaManual('');
    setTempoExecucao('');
    setSelectedMetodos(['Pix']);
    setValoresMetodos({});
    setObservacoes('');
    setIsGenerating(false);
    console.log("Form reset, setIsGenerating(false) called");
  };

  // Trigger rápido do PDF para orçamentos antigos
  const handleDownloadPDF = (orc: Orcamento) => {
    gerarOrcamentoPDF(orc, empresa);
  };

  // Prepara visualização de rascunho em tempo real
  const handlePreviewDraft = () => {
    if (!clienteId || !activeCliente) {
      alert('Selecione o Cliente para visualizar a prévia do orçamento.');
      return;
    }

    if (activeItems.length === 0) {
      alert('Adicione pelo menos um produto ou serviço para visualizar a prévia.');
      return;
    }

    if (selectedMetodos.length === 0) {
      alert('Por favor, selecione pelo menos uma forma de pagamento.');
      return;
    }

    const finalCondicoesPagamento = selectedMetodos.map(m => {
      const val = parseFloat(valoresMetodos[m]) || 0;
      let text = `${m} (R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;
      if (m === 'Cartão de Crédito' && creditCardInstallments > 1) {
        text += ` em ${creditCardInstallments}x`;
      }
      if (m === 'Permuta') {
        text = `Permuta (${descricaoPermuta})`;
      }
      return text;
    }).join(' + ');

    const garantiaFinal = tempoGarantiaOption === 'manual' ? tempoGarantiaManual : tempoGarantiaOption;

    const draftOrcamento: Orcamento = {
      id: 'preview-draft',
      numero: 'RASCUNHO',
      clienteId: activeCliente.id,
      clienteNome: activeCliente.nome,
      clienteDocumento: activeCliente.cpfCnpj,
      clienteEndereco: activeCliente.endereco,
      clienteEmail: activeCliente.email,
      clienteTelefone: activeCliente.telefone,
      items: activeItems,
      tempoGarantia: garantiaFinal || '90 dias (Padrão)',
      tempoExecucao: tempoExecucao || 'Imediato',
      condicoesPagamento: finalCondicoesPagamento || 'A combinar',
      descricaoPermuta: descricaoPermuta,
      observacoes: observacoes || 'Nenhuma observação cadastrada.',
      dataCriacao: new Date().toISOString(),
      valorTotal: totalParcial,
    };

    setPreviewOrcamento(draftOrcamento);
  };

  return (
    <div className="w-full max-w-6xl mx-auto bg-slate-50 min-h-[75vh]" id="budget-generator-tab">
      <AnimatePresence mode="wait">
        {!isGenerating ? (
          <motion.div
            key="history-list"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-4"
          >
            {/* Header com botão de criar */}
            <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Orçamentos Emitidos</h2>
                <p className="text-xs text-slate-500">{orcamentos.length} documentos salvos no iPhone</p>
              </div>
              <button
                onClick={() => setIsGenerating(true)}
                className="flex items-center space-x-1 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer"
              >
                <Plus size={16} />
                <span>Emitir Novo</span>
              </button>
            </div>

            {/* Barra de Pesquisa e Modos de Visualização */}
            {orcamentos.length > 0 && (
              <div className="space-y-2">
                <div className="flex space-x-2">
                  <div className="relative flex-1">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Search size={18} />
                    </span>
                    <input
                      type="text"
                      placeholder=""
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      autoCorrect="on"
                      spellCheck={true}
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all shadow-sm"
                    />
                  </div>
                  
                  {/* Botão de Filtro Discreto */}
                  <div className="relative" id="budget-filter-container">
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
                          Cliente
                        </button>
                        <button
                          onClick={() => { setSearchFilter('numero'); setShowFilterDropdown(false); }}
                          className={`w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors ${searchFilter === 'numero' ? 'font-bold text-sky-600' : ''}`}
                        >
                          Número
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Seletor de modo de visualização */}
                <div className="flex justify-end items-center bg-white p-1 rounded-xl border border-slate-100 shadow-sm space-x-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2">Visualização:</span>
                  <button
                    onClick={() => setViewMode('lista')}
                    className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      viewMode === 'lista'
                        ? 'bg-sky-50 text-sky-600'
                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-55'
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
                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-55'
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
                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-55'
                    }`}
                  >
                    <Grid size={13} />
                    <span>Ícones Pequenos</span>
                  </button>
                </div>
              </div>
            )}

            {/* Listagem de Orçamentos no Histórico */}
            <div>
              {orcamentos.length > 0 ? (
                filteredOrcamentos.length > 0 ? (
                  viewMode === 'lista' ? (
                    <div className="space-y-3">
                      {[...filteredOrcamentos]
                        .sort((a, b) => new Date(b.dataCriacao).getTime() - new Date(a.dataCriacao).getTime())
                        .map((orc) => {
                          const isExpanded = expandedId === orc.id;
                          return (
                          <motion.div
                            key={orc.id}
                            layout
                            onClick={() => setExpandedId(isExpanded ? null : orc.id)}
                            className={`cursor-pointer bg-transparent py-3 px-2 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors relative overflow-hidden ${isExpanded ? 'bg-slate-50' : ''}`}
                          >
                            {/* Cor lateral decorador */}
                            <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-sky-500" />
                            
                            <div className="pl-2 flex justify-between items-start">
                              <div className="space-y-1">
                                <div className="flex items-center space-x-2">
                                  <span className="text-[10px] font-black tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md uppercase">
                                    ORÇAMENTO #{orc.numero}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {new Date(orc.dataCriacao).toLocaleDateString('pt-BR')}
                                  </span>
                                </div>
                                <h3 className={`font-bold text-slate-800 text-xs sm:text-sm truncate ${isExpanded ? 'text-sky-700' : ''}`}>{orc.clienteNome}</h3>
                                <p className="text-xs text-slate-500">
                                  {orc.items.length} {orc.items.length === 1 ? 'item' : 'itens'} no documento
                                </p>
                              </div>

                              {/* Botões rápidos */}
                              <div className="flex space-x-1" onClick={(e) => e.stopPropagation()}>
                                <button
                                  onClick={() => setPreviewOrcamento(orc)}
                                  className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition cursor-pointer"
                                  title="Visualizar proposta"
                                >
                                  <Eye size={14} />
                                </button>
                                <button
                                  onClick={() => handleDownloadPDF(orc)}
                                  className="p-1.5 bg-sky-50 hover:bg-sky-100 text-sky-600 rounded-lg transition cursor-pointer"
                                  title="Baixar proposta PDF"
                                >
                                  <Download size={14} />
                                </button>
                                {deletingId === orc.id ? (
                                  <div className="flex items-center space-x-1.5 bg-red-50 border border-red-100 rounded-lg p-1 animate-pulse">
                                    <span className="text-[10px] text-red-700 font-bold px-1 uppercase">Excluir?</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteOrcamento(orc.id);
                                        setDeletingId(null);
                                      }}
                                      className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white font-black text-[10px] rounded cursor-pointer leading-none"
                                    >
                                      Sim
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeletingId(null)}
                                      className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[10px] rounded cursor-pointer leading-none"
                                    >
                                      Não
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => setDeletingId(orc.id)}
                                    className="p-1.5 bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition cursor-pointer"
                                    title="Remover proposta"
                                  >
                                    <Trash size={14} />
                                  </button>
                                )}
                              </div>
                            </div>

                            <AnimatePresence>
                              {isExpanded && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="mt-3 pt-3 border-t border-slate-100 pl-2 space-y-2"
                                >
                                  <div className="text-xs text-slate-500">
                                    <p><span className="font-bold text-slate-600">Garantia:</span> {orc.tempoGarantia}</p>
                                    <p><span className="font-bold text-slate-600">Execução:</span> {orc.tempoExecucao || 'Imediata'}</p>
                                    <p><span className="font-bold text-slate-600">Pagamento:</span> {orc.condicoesPagamento}</p>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>

                            <div className="pl-2 pt-2 mt-2 border-t border-slate-50 flex justify-between items-center text-xs">
                              <span className="text-slate-400">Total do documento</span>
                              <span className="font-black text-slate-800 text-sm">
                                {orc.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </span>
                            </div>
                          </motion.div>
                        )})}
                    </div>
                  ) : viewMode === 'icones_grandes' ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 text-left">
                      {[...filteredOrcamentos]
                        .sort((a, b) => new Date(b.dataCriacao).getTime() - new Date(a.dataCriacao).getTime())
                        .map((orc) => (
                          <div
                            key={orc.id}
                            className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between relative overflow-hidden space-y-3"
                          >
                            <div className="absolute top-0 left-0 right-0 h-1.5 bg-sky-500" />
                            <div className="flex flex-col items-center text-center space-y-2 pt-1">
                              <div className="p-3 bg-sky-50 text-sky-500 rounded-full">
                                <FileText size={28} />
                              </div>
                              <span className="text-[9px] font-black tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded uppercase">
                                #{orc.numero}
                              </span>
                              <h3 className="font-bold text-slate-800 text-xs line-clamp-1 w-full" title={orc.clienteNome}>
                                {orc.clienteNome}
                              </h3>
                              <p className="text-[10px] text-slate-400">
                                {new Date(orc.dataCriacao).toLocaleDateString('pt-BR')} • {orc.items.length} {orc.items.length === 1 ? 'item' : 'itens'}
                              </p>
                              <div className="font-black text-slate-800 text-sm">
                                {orc.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </div>
                            </div>

                            <div className="flex justify-center items-center space-x-1.5 pt-2 border-t border-slate-50">
                              <button
                                onClick={() => setPreviewOrcamento(orc)}
                                className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg transition cursor-pointer"
                                title="Visualizar proposta"
                              >
                                <Eye size={13} />
                              </button>
                              <button
                                onClick={() => handleDownloadPDF(orc)}
                                className="p-1.5 bg-sky-50 hover:bg-sky-100 text-sky-600 rounded-lg transition cursor-pointer"
                                title="Baixar proposta PDF"
                              >
                                <Download size={13} />
                              </button>
                              {deletingId === orc.id ? (
                                <div className="flex items-center space-x-1 bg-red-50 border border-red-100 rounded-lg p-0.5">
                                  <button
                                    onClick={() => {
                                      onDeleteOrcamento(orc.id);
                                      setDeletingId(null);
                                    }}
                                    className="px-1.5 py-0.5 bg-red-600 text-white font-black text-[9px] rounded cursor-pointer leading-none"
                                  >
                                    Sim
                                  </button>
                                  <button
                                    onClick={() => setDeletingId(null)}
                                    className="px-1.5 py-0.5 bg-slate-200 text-slate-700 font-bold text-[9px] rounded cursor-pointer leading-none"
                                  >
                                    Não
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setDeletingId(orc.id)}
                                  className="p-1.5 bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition cursor-pointer"
                                  title="Remover proposta"
                                >
                                  <Trash size={13} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-2 text-left">
                      {[...filteredOrcamentos]
                        .sort((a, b) => new Date(b.dataCriacao).getTime() - new Date(a.dataCriacao).getTime())
                        .map((orc) => (
                          <div
                            key={orc.id}
                            className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-sm flex flex-col justify-between relative overflow-hidden space-y-2"
                          >
                            <div className="absolute top-0 bottom-0 left-0 w-1 bg-sky-500" />
                            <div className="pl-1.5 space-y-1">
                              <div className="flex items-center justify-between">
                                <span className="text-[8px] font-black tracking-wider text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded uppercase">
                                  #{orc.numero}
                                </span>
                                <span className="text-[8px] text-slate-400">
                                  {new Date(orc.dataCriacao).toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                              <h3 className="font-bold text-slate-800 text-[11px] truncate w-full" title={orc.clienteNome}>
                                {orc.clienteNome}
                              </h3>
                              <div className="flex justify-between items-center text-[10px]">
                                <span className="text-slate-400">{orc.items.length} {orc.items.length === 1 ? 'item' : 'itens'}</span>
                                <span className="font-bold text-slate-700">
                                  {orc.valorTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                </span>
                              </div>
                            </div>

                            <div className="flex justify-end items-center space-x-1 pt-1.5 border-t border-slate-50">
                              <button
                                onClick={() => setPreviewOrcamento(orc)}
                                className="p-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-md transition cursor-pointer"
                                title="Visualizar"
                              >
                                <Eye size={11} />
                              </button>
                              <button
                                onClick={() => handleDownloadPDF(orc)}
                                className="p-1 bg-sky-50 hover:bg-sky-100 text-sky-600 rounded-md transition cursor-pointer"
                                title="Baixar"
                              >
                                <Download size={11} />
                              </button>
                              {deletingId === orc.id ? (
                                <div className="flex items-center space-x-0.5 bg-red-50 border border-red-100 rounded-md p-0.5">
                                  <button
                                    onClick={() => {
                                      onDeleteOrcamento(orc.id);
                                      setDeletingId(null);
                                    }}
                                    className="px-1 py-0.5 bg-red-600 text-white font-black text-[8px] rounded cursor-pointer leading-none"
                                  >
                                    Sim
                                  </button>
                                  <button
                                    onClick={() => setDeletingId(null)}
                                    className="px-1 py-0.5 bg-slate-200 text-slate-700 font-bold text-[8px] rounded cursor-pointer leading-none"
                                  >
                                    Não
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setDeletingId(orc.id)}
                                  className="p-1 bg-red-50 hover:bg-red-100 text-red-500 rounded-md transition cursor-pointer"
                                  title="Remover"
                                >
                                  <Trash size={11} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  )
                ) : (
                  <div className="bg-white rounded-2xl p-8 border border-slate-100 text-center space-y-2 shadow-sm">
                    <Search className="mx-auto text-slate-300" size={32} />
                    <p className="text-sm font-semibold text-slate-700">Nenhum orçamento encontrado</p>
                    <p className="text-xs text-slate-500">
                      Tente ajustar o nome do cliente, data ou número digitado.
                    </p>
                  </div>
                )
              ) : (
                <div className="bg-white rounded-2xl p-8 border border-slate-100 text-center space-y-2 shadow-sm">
                  <FileText className="mx-auto text-slate-300" size={32} />
                  <p className="text-sm font-semibold text-slate-700">Nenhum orçamento emitido</p>
                  <p className="text-xs text-slate-500">
                    Toque no botão e preencha as informações para emitir o PDF.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="generator-form"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            {/* Header de criação */}
            <div className="flex items-center space-x-2 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <button
                onClick={() => setIsGenerating(false)}
                className="p-2 bg-slate-50 text-slate-400 hover:text-slate-700 rounded-xl transition"
              >
                <LayoutList size={16} />
              </button>
              <div>
                <h2 className="text-base font-bold text-slate-800">Novo Orçamento</h2>
                <p className="text-[11px] text-slate-400">Preencha os dados e gere o PDF na hora</p>
              </div>
            </div>

            <form className="space-y-4 pb-12">
              {/* 1. SELEÇÃO DO CLIENTE */}
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-2">
                <div className="flex items-center space-x-2 text-slate-800 font-bold text-xs uppercase tracking-wider mb-2">
                  <User size={16} className="text-slate-500" />
                  <span>1. Selecionar Cliente</span>
                </div>

                <div className="space-y-1">
                  <select
                    value={clienteId}
                    onChange={(e) => setClienteId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                  >
                    <option value="">-- Selecione o cliente cadastrado --</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome} ({c.cpfCnpj})
                      </option>
                    ))}
                  </select>
                  {clientes.length === 0 && (
                    <p className="text-[11px] text-red-500 flex items-center space-x-1 mt-1">
                      <AlertCircle size={12} />
                      <span>Nenhum cliente cadastrado. Cadastre primeiro na aba "Clientes".</span>
                    </p>
                  )}
                </div>

                {activeCliente && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-600 space-y-1"
                  >
                    <p><strong>Nome:</strong> {activeCliente.nome}</p>
                    <p><strong>Documento:</strong> {activeCliente.cpfCnpj}</p>
                    <p><strong>Endereço:</strong> {activeCliente.endereco}</p>
                  </motion.div>
                )}
              </div>

              {/* 2. ADICIONAR PRODUTOS / SERVIÇOS */}
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                <div className="flex items-center space-x-2 text-slate-800 font-bold text-xs uppercase tracking-wider">
                  <ShoppingCart size={16} className="text-slate-500" />
                  <span>2. Produtos / Serviços do Orçamento</span>
                </div>

                {/* Selecionador no catálogo */}
                <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex bg-white rounded-lg border border-slate-200 p-0.5">
                    <button
                      onClick={() => { setAddItemTab('produtos'); setSelectedProdutoId(''); setTempQuantidade(''); }}
                      className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all ${addItemTab === 'produtos' ? 'bg-sky-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                      Produtos
                    </button>
                    <button
                      onClick={() => { setAddItemTab('servicos'); setSelectedProdutoId(''); setTempQuantidade(''); }}
                      className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition-all ${addItemTab === 'servicos' ? 'bg-sky-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                      Serviços
                    </button>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-500">Escolha do Catálogo</label>
                    <select
                      value={selectedProdutoId}
                      onChange={handleProdutoSelectChange}
                      className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400"
                    >
                      <option value="">-- Escolha um item para adicionar --</option>
                      {produtos.filter(p => addItemTab === 'produtos' ? p.tipo === 'Produto' : p.tipo === 'Servico').map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome} ({p.marca} • {p.valor ? p.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Sob consulta'})
                        </option>
                      ))}
                    </select>
                    {produtos.filter(p => addItemTab === 'produtos' ? p.tipo === 'Produto' : p.tipo === 'Servico').length === 0 && (
                      <p className="text-[10px] text-amber-600">Catálogo vazio para {addItemTab}. Cadastre itens na aba correta.</p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] sm:text-[11px] font-semibold text-slate-500">Quantidade</label>
                      <input
                        type="number"
                        min="1"
                        placeholder="Ex: 1"
                        value={tempQuantidade}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '') {
                            setTempQuantidade('');
                          } else {
                            const parsed = parseInt(val, 10);
                            setTempQuantidade(isNaN(parsed) ? '' : Math.max(1, parsed));
                          }
                        }}
                        className="w-full px-2 py-1.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400 font-medium text-slate-700 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] sm:text-[11px] font-semibold text-slate-500">Desconto (R$)</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-2 flex items-center text-xs font-bold text-slate-400 pointer-events-none select-none">
                          R$
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0,00"
                          value={tempDesconto === 0 ? '' : tempDesconto}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            handleDescontoChange(isNaN(val) ? 0 : val);
                          }}
                          className="w-full pl-7 pr-1 py-1.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400 font-medium text-slate-700"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] sm:text-[11px] font-semibold text-slate-500">Valor Unitário</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 pl-2 flex items-center text-xs font-bold text-slate-400 pointer-events-none select-none">
                          R$
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0,00"
                          value={tempPrecoUnitario === 0 ? '' : tempPrecoUnitario}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            handlePrecoUnitarioChange(isNaN(val) ? 0 : val);
                          }}
                          className="w-full pl-7 pr-1 py-1.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400 font-semibold text-sky-600"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Adicionar no Orçamento</span>
                  </button>
                </div>

                {/* Lista de itens inseridos provisórios */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-500">Itens adicionados:</span>
                  {activeItems.length > 0 ? (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {activeItems.map((item, index) => (
                        <div
                          key={item.id}
                          className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs"
                        >
                          <div className="flex-1 min-w-0 pr-3">
                            <p className="font-bold text-slate-800 truncate">
                              {index + 1}. {item.nome}
                            </p>
                            <div className="flex items-center space-x-1.5 mt-0.5 text-slate-400 text-[10px]">
                               {editingItemId === item.id ? (
                                <div className="flex items-center space-x-2 bg-white p-1.5 rounded-lg border border-slate-200 shadow-sm mt-1" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center space-x-1">
                                    <span className="text-[9px] font-extrabold text-slate-400 uppercase">Qtd:</span>
                                    <input
                                      type="number"
                                      min="1"
                                      value={editQtyValue}
                                      onChange={(e) => setEditQtyValue(e.target.value)}
                                      className="w-10 px-1 py-0.5 bg-slate-50 border border-slate-200 rounded text-[11px] font-bold text-slate-800 text-center focus:outline-none focus:ring-1 focus:ring-sky-500"
                                      autoFocus
                                    />
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <span className="text-[9px] font-extrabold text-slate-400 uppercase">un: R$</span>
                                    <input
                                      type="text"
                                      placeholder="0,00"
                                      value={editPrecoValue}
                                      onChange={(e) => setEditPrecoValue(e.target.value)}
                                      className="w-16 px-1 py-0.5 bg-slate-50 border border-slate-200 rounded text-[11px] font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500"
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          handleSaveItemPriceAndQty(item.id, item.precoUnitario, item.quantidade);
                                        } else if (e.key === 'Escape') {
                                          setEditingItemId(null);
                                        }
                                      }}
                                    />
                                  </div>
                                  <div className="flex items-center space-x-1 pl-1">
                                    <button
                                      type="button"
                                      onClick={() => handleSaveItemPriceAndQty(item.id, item.precoUnitario, item.quantidade)}
                                      className="p-1 bg-sky-500 hover:bg-sky-600 text-white rounded transition cursor-pointer"
                                      title="Confirmar alterações"
                                    >
                                      <Check size={10} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingItemId(null)}
                                      className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded transition cursor-pointer"
                                      title="Cancelar"
                                    >
                                      <X size={10} />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center space-x-1.5">
                                  <span className="font-bold text-slate-600 bg-slate-100/80 px-1.5 py-0.5 rounded text-[10px]">
                                    {item.quantidade}x
                                  </span>
                                  <span>•</span>
                                  <span>un: {item.precoUnitario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingItemId(item.id);
                                      setEditQtyValue(String(item.quantidade));
                                      setEditPrecoValue(String(item.precoUnitario).replace('.', ','));
                                    }}
                                    className="p-1 text-sky-600 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 rounded border border-sky-100 transition cursor-pointer flex items-center space-x-0.5"
                                    title="Editar quantidade e valor unitário"
                                  >
                                    <Edit2 size={10} />
                                    <span className="text-[8px] font-bold">Editar</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <span className="font-black text-slate-700">
                              {(item.quantidade * item.precoUnitario).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              className="p-1 text-red-500 hover:text-red-700 bg-red-50 rounded-md border border-red-100 transition cursor-pointer"
                            >
                              <Trash size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                      Nenhum item adicionado à proposta comercial ainda.
                    </div>
                  )}
                </div>

                {/* Subtotal real-time */}
                {activeItems.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
                    <span className="text-xs font-semibold text-slate-500">Total do Orçamento:</span>
                    <span className="text-base font-black text-slate-800">
                      {totalParcial.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </div>
                )}
              </div>

              {/* 3. CONDIÇÕES GERAIS */}
              <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center space-x-2 text-slate-800 font-bold text-xs uppercase tracking-wider mb-1">
                  <Clipboard size={16} className="text-slate-500" />
                  <span>3. Condições Comerciais & Prazos</span>
                </div>

                {/* Tempo de Garantia */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tempo de Garantia *</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={tempoGarantiaOption}
                      onChange={(e) => setTempoGarantiaOption(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white"
                    >
                      <option value="30 dias">30 dias</option>
                      <option value="90 dias">90 dias (Recomendado)</option>
                      <option value="180 dias">180 dias (6 meses)</option>
                      <option value="1 ano">1 ano</option>
                      <option value="manual">Definir Manualmente</option>
                    </select>

                    {tempoGarantiaOption === 'manual' && (
                      <input
                        type="text"
                        placeholder=""
                        value={tempoGarantiaManual}
                        onChange={(e) => setTempoGarantiaManual(e.target.value)}
                        required
                        autoCorrect="on"
                        spellCheck={true}
                        className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {/* Tempo de execução */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Tempo de conclusão do serviço *</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                        <Clock size={14} />
                      </span>
                      <input
                        type="text"
                        required
                        value={tempoExecucao}
                        onChange={(e) => setTempoExecucao(e.target.value)}
                        placeholder="Ex: Imediato, 1 dia útil"
                        autoCorrect="on"
                        spellCheck={true}
                        className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none font-bold"
                      />
                    </div>
                  </div>
                </div>

                {/* Condições de pagamento */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                    Formas de Pagamento (Selecione até 2 simultâneas) *
                  </label>
                  
                  {/* Grid of payment options */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {['Pix', 'Dinheiro', 'Cartão de Débito', 'Cartão de Crédito', 'Boleto Bancário', 'Outro', 'Permuta'].map((m) => {
                      const isChecked = selectedMetodos.includes(m);
                      const isSelectionCapped = selectedMetodos.length >= 2 && !isChecked;
                      
                      return (
                        <div 
                          key={m}
                          className={`p-2.5 rounded-xl border transition flex flex-col justify-between ${
                            isChecked 
                              ? 'bg-sky-50/50 border-sky-200 text-sky-800' 
                              : isSelectionCapped 
                                ? 'bg-slate-50 border-slate-100 text-slate-400 opacity-60 cursor-not-allowed' 
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <label className="flex items-center space-x-2 font-semibold text-xs cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isSelectionCapped}
                              onChange={(e) => handleMetodoCheckboxChange(m, e.target.checked)}
                              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer h-3.5 w-3.5"
                            />
                            <span>{m}</span>
                          </label>

                          {isChecked && (
                            <div className="relative mt-2 flex flex-col space-y-2">
                              <div className="relative">
                                <span className="absolute inset-y-0 left-0 pl-2 flex items-center text-[10px] font-bold text-slate-400 pointer-events-none select-none">
                                  R$
                                </span>
                                <input
                                  type="number"
                                  step="0.01"
                                  placeholder="0,00"
                                  value={valoresMetodos[m] || ''}
                                  onChange={(e) => handleMetodoValueChange(m, e.target.value)}
                                  className="w-full pl-6 pr-1 py-1 text-[11px] bg-white border border-sky-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400 font-bold text-slate-800"
                                />
                              </div>
                              {m === 'Cartão de Crédito' && (
                                <select
                                  value={creditCardInstallments}
                                  onChange={(e) => setCreditCardInstallments(parseInt(e.target.value))}
                                  className="w-full px-2 py-1 text-[10px] bg-white border border-sky-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400 font-semibold text-slate-700"
                                >
                                  {Array.from({ length: 12 }, (_, i) => i + 1).map(num => (
                                    <option key={num} value={num}>
                                      {num}x
                                    </option>
                                  ))}
                                </select>
                              )}
                              {m === 'Permuta' && (
                                <input
                                  type="text"
                                  placeholder="Descrição do item"
                                  value={descricaoPermuta}
                                  onChange={(e) => setDescricaoPermuta(e.target.value)}
                                  className="w-full px-2 py-1 text-[10px] bg-white border border-sky-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400 font-semibold text-slate-700"
                                />
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Total check alert */}
                  {selectedMetodos.length > 0 && (
                    <div className="mt-2 text-right">
                      <span className="text-[10px] font-bold text-slate-500">
                        Soma das Formas: {' '}
                        <span className="text-slate-800 font-black">
                          {selectedMetodos.reduce((acc, m) => acc + (parseFloat(valoresMetodos[m]) || 0), 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </span>
                        {' '} / Total: {totalParcial.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </span>
                    </div>
                  )}
                </div>

                {/* Observações do Equipamento / Proposta */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Observações do Equipamento / Detalhes de Serviço
                  </label>
                  <textarea
                    rows={3}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    placeholder=""
                    autoCorrect="on"
                    spellCheck={true}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* Botões de Ação do Orçamento */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handlePreviewDraft}
                  disabled={activeItems.length === 0 || !clienteId}
                  className={`w-full py-2.5 rounded-2xl font-bold text-xs transition flex items-center justify-center space-x-1.5 cursor-pointer border ${
                    activeItems.length === 0 || !clienteId
                      ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60'
                      : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200 active:scale-98'
                  }`}
                >
                  <Eye size={15} />
                  <span>Visualizar Orçamento</span>
                </button>

                <button
                  type="button"
                  onClick={handleEmitirOrcamento}
                  disabled={activeItems.length === 0 || !clienteId}
                  className={`w-full py-2.5 rounded-2xl font-bold text-xs transition flex items-center justify-center space-x-1.5 cursor-pointer border ${
                    activeItems.length === 0 || !clienteId
                      ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60'
                      : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200 active:scale-98'
                  }`}
                >
                  <Download size={15} />
                  <span>Emitir PDF & Concluir Orçamento</span>
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {previewOrcamento && (
          <BudgetPreviewModal
            orcamento={previewOrcamento}
            empresa={empresa}
            onClose={() => setPreviewOrcamento(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
