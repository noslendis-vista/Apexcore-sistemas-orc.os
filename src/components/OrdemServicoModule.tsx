import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Printer, 
  User, 
  Cpu, 
  Wrench, 
  DollarSign, 
  Calendar, 
  Clock, 
  ShieldCheck, 
  Check, 
  X, 
  PlusCircle, 
  FileCheck, 
  Layers, 
  Filter, 
  Phone, 
  ChevronDown,
  Info,
  Download,
  FileDigit,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Cliente, Produto, OrdemServico, PecaSubstituida, CompanySettings } from '../types';
import { jsPDF } from 'jspdf';
import qrcode from 'qrcode-generator';
import { useLocalStorageState } from '../utils/useLocalStorageState';

interface OrdemServicoModuleProps {
  clientes: Cliente[];
  produtos: Produto[];
  empresa: CompanySettings;
  ordensServico: OrdemServico[];
  onAddOrdemServico: (os: OrdemServico) => void;
  onUpdateOrdemServico: (os: OrdemServico) => void;
  onDeleteOrdemServico: (id: string) => void;
  currentUser?: any;
}

const SITUACOES = [
  'Aguardando diagnóstico',
  'Aguardando aprovação',
  'Em reparo',
  'Aguardando peça',
  'Pronto para retirada',
  'Entregue',
  'Cancelada'
] as const;

export default function OrdemServicoModule({
  clientes,
  produtos,
  empresa,
  ordensServico,
  onAddOrdemServico,
  onUpdateOrdemServico,
  onDeleteOrdemServico,
  currentUser
}: OrdemServicoModuleProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Todas');
  
  // Modals / Form States
  const [isFormOpen, setIsFormOpen] = useLocalStorageState('os_form_isFormOpen', false);
  const [editingOs, setEditingOs] = useLocalStorageState<OrdemServico | null>('os_form_editingOs', null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewOs, setPreviewOs] = useState<OrdemServico | null>(null);
  const [deletingOsId, setDeletingOsId] = useState<string | null>(null);

  // Form Fields State
  const [numero, setNumero] = useLocalStorageState('os_form_numero', '');
  const [dataEntrada, setDataEntrada] = useLocalStorageState('os_form_dataEntrada', '');
  const [dataPrevista, setDataPrevista] = useLocalStorageState('os_form_dataPrevista', '');
  
  // Cliente Form Fields
  const [selectedClienteId, setSelectedClienteId] = useLocalStorageState('os_form_selectedClienteId', '');
  const [clienteNome, setClienteNome] = useLocalStorageState('os_form_clienteNome', '');
  const [clienteCpfCnpj, setClienteCpfCnpj] = useLocalStorageState('os_form_clienteCpfCnpj', '');
  const [clienteTelefone, setClienteTelefone] = useLocalStorageState('os_form_clienteTelefone', '');
  const [clienteWhatsapp, setClienteWhatsapp] = useLocalStorageState('os_form_clienteWhatsapp', '');
  const [clienteEmail, setClienteEmail] = useLocalStorageState('os_form_clienteEmail', '');

  // Equipamento Form Fields
  const [equipamentoMarca, setEquipamentoMarca] = useLocalStorageState('os_form_equipamentoMarca', '');
  const [equipamentoModelo, setEquipamentoModelo] = useLocalStorageState('os_form_equipamentoModelo', '');
  const [equipamentoSerialNumber, setEquipamentoSerialNumber] = useLocalStorageState('os_form_equipamentoSerialNumber', '');
  const [equipamentoControleRemoto, setEquipamentoControleRemoto] = useLocalStorageState('os_form_equipamentoControleRemoto', '');
  const [equipamentoAcessorios, setEquipamentoAcessorios] = useLocalStorageState('os_form_equipamentoAcessorios', '');
  const [equipamentoQtdeBaterias, setEquipamentoQtdeBaterias] = useLocalStorageState('os_form_equipamentoQtdeBaterias', 0);

  // Checkboxes for common accessories
  const [equipamentoCarregador, setEquipamentoCarregador] = useLocalStorageState('os_form_equipamentoCarregador', false);
  const [equipamentoHelices, setEquipamentoHelices] = useLocalStorageState('os_form_equipamentoHelices', false);
  const [equipamentoProtetorGimbal, setEquipamentoProtetorGimbal] = useLocalStorageState('os_form_equipamentoProtetorGimbal', false);
  const [equipamentoCase, setEquipamentoCase] = useLocalStorageState('os_form_equipamentoCase', false);
  const [equipamentoCartaoMemoria, setEquipamentoCartaoMemoria] = useLocalStorageState('os_form_equipamentoCartaoMemoria', false);
  const [equipamentoHubCarga, setEquipamentoHubCarga] = useLocalStorageState('os_form_equipamentoHubCarga', false);
  const [equipamentoCaboUsb, setEquipamentoCaboUsb] = useLocalStorageState('os_form_equipamentoCaboUsb', false);
  const [equipamentoAeronave, setEquipamentoAeronave] = useLocalStorageState('os_form_equipamentoAeronave', false);
  const [equipamentoBateria, setEquipamentoBateria] = useLocalStorageState('os_form_equipamentoBateria', false);
  const [equipamentoItensAdicionais, setEquipamentoItensAdicionais] = useLocalStorageState<string[]>('os_form_equipamentoItensAdicionais', []);
  const [tempItemAdicional, setTempItemAdicional] = useState('');

  // Defeito & Diagnostico
  const [defeitoRelatado, setDefeitoRelatado] = useLocalStorageState('os_form_defeitoRelatado', '');
  const [diagnosticoCausa, setDiagnosticoCausa] = useLocalStorageState('os_form_diagnosticoCausa', '');
  const [diagnosticoTestes, setDiagnosticoTestes] = useLocalStorageState('os_form_diagnosticoTestes', '');

  // Servicos & Pecas
  const [servicosExecutados, setServicosExecutados] = useLocalStorageState('os_form_servicosExecutados', '');
  const [pecasSubstituidas, setPecasSubstituidas] = useLocalStorageState<PecaSubstituida[]>('os_form_pecasSubstituidas', []);
  
  // Temporary piece selector fields
  const [selectedPecaId, setSelectedPecaId] = useState('');
  const [tempPecaNome, setTempPecaNome] = useState('');
  const [tempPecaQuantidade, setTempPecaQuantidade] = useState(1);
  const [tempPecaValor, setTempPecaValor] = useState(0);

  // Valores & Garantia
  const [valorMaoDeObra, setValorMaoDeObra] = useLocalStorageState<number>('os_form_valorMaoDeObra', 0);
  const [valorDesconto, setValorDesconto] = useLocalStorageState<number>('os_form_valorDesconto', 0);
  const [garantiaPrazo, setGarantiaPrazo] = useLocalStorageState('os_form_garantiaPrazo', '90 dias');
  const [garantiaObservacoes, setGarantiaObservacoes] = useLocalStorageState('os_form_garantiaObservacoes', '');

  // Obs & Situacao & Resps
  const [obsEstadoEstetico, setObsEstadoEstetico] = useLocalStorageState('os_form_obsEstadoEstetico', '');
  const [obsAdicionais, setObsAdicionais] = useLocalStorageState('os_form_obsAdicionais', '');
  const [situacao, setSituacao] = useLocalStorageState<typeof SITUACOES[number]>('os_form_situacao', 'Aguardando diagnóstico');
  const [responsavelTecnico, setResponsavelTecnico] = useLocalStorageState('os_form_responsavelTecnico', '');
  const [responsavelRecebido, setResponsavelRecebido] = useLocalStorageState('os_form_responsavelRecebido', '');
  const [responsavelEntregue, setResponsavelEntregue] = useLocalStorageState('os_form_responsavelEntregue', '');

  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Auto-set responsavelTecnico based on logged-in user if not editing
  useEffect(() => {
    if (!editingOs) {
      if (currentUser?.email === 'vistaaereavix@gmail.com') {
        setResponsavelTecnico('Paulo Eduardo Silva Ferrari');
      } else {
        setResponsavelTecnico('');
      }
    }
  }, [currentUser, editingOs]);

  // Compute peça values in real-time
  const valorPecas = pecasSubstituidas.reduce((acc, p) => acc + (p.quantidade * p.valor), 0);
  const valorTotal = Math.max(0, valorPecas + valorMaoDeObra - valorDesconto);

  // Load client values when selection changes
  const handleClienteSelectChange = (id: string) => {
    setSelectedClienteId(id);
    if (id) {
      const cli = clientes.find(c => c.id === id);
      if (cli) {
        setClienteNome(cli.nome);
        setClienteCpfCnpj(cli.cpfCnpj);
        setClienteTelefone(cli.telefone || '');
        setClienteWhatsapp(cli.telefone || '');
        setClienteEmail(cli.email || '');
      }
    } else {
      setClienteNome('');
      setClienteCpfCnpj('');
      setClienteTelefone('');
      setClienteWhatsapp('');
      setClienteEmail('');
    }
  };

  // Load product values when temporary piece changes
  const handlePecaSelectChange = (id: string) => {
    setSelectedPecaId(id);
    if (id) {
      const prod = produtos.find(p => p.id === id);
      if (prod) {
        setTempPecaNome(prod.nome);
        setTempPecaValor(prod.valor || 0);
      }
    } else {
      setTempPecaNome('');
      setTempPecaValor(0);
    }
  };

  const handleAddTempPeca = () => {
    if (!tempPecaNome.trim()) {
      alert('Por favor, informe o nome ou selecione uma peça.');
      return;
    }
    if (tempPecaQuantidade <= 0) {
      alert('A quantidade deve ser maior que zero.');
      return;
    }
    const novaPeca: PecaSubstituida = {
      nome: tempPecaNome,
      quantidade: tempPecaQuantidade,
      valor: tempPecaValor
    };
    setPecasSubstituidas([...pecasSubstituidas, novaPeca]);
    
    // Clear temp states
    setSelectedPecaId('');
    setTempPecaNome('');
    setTempPecaQuantidade(1);
    setTempPecaValor(0);
  };

  const handleRemovePeca = (index: number) => {
    setPecasSubstituidas(pecasSubstituidas.filter((_, i) => i !== index));
  };

  const openNewOsForm = () => {
    setEditingOs(null);
    setFormError(null);
    setFormSuccess(null);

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
    setNumero(`${randomThree}-${nextSeq}`);
    
    const today = new Date().toISOString().split('T')[0];
    setDataEntrada(today);
    
    // Default estimated delivery (3 days from today)
    const estDelivery = new Date();
    estDelivery.setDate(estDelivery.getDate() + 3);
    setDataPrevista(estDelivery.toISOString().split('T')[0]);

    // Clear Client
    setSelectedClienteId('');
    setClienteNome('');
    setClienteCpfCnpj('');
    setClienteTelefone('');
    setClienteWhatsapp('');
    setClienteEmail('');

    // Clear Equipamento
    setEquipamentoMarca('');
    setEquipamentoModelo('');
    setEquipamentoSerialNumber('');
    setEquipamentoControleRemoto('');
    setEquipamentoAcessorios('');
    setEquipamentoQtdeBaterias(0);
    setEquipamentoCarregador(false);
    setEquipamentoHelices(false);
    setEquipamentoProtetorGimbal(false);
    setEquipamentoCase(false);
    setEquipamentoCartaoMemoria(false);
    setEquipamentoHubCarga(false);
    setEquipamentoCaboUsb(false);
    setEquipamentoAeronave(false);
    setEquipamentoBateria(false);
    setEquipamentoItensAdicionais([]);
    setTempItemAdicional('');

    // Clear content
    setDefeitoRelatado('');
    setDiagnosticoCausa('');
    setDiagnosticoTestes('');
    setServicosExecutados('');
    setPecasSubstituidas([]);

    // Clear Values & Warranty
    setValorMaoDeObra(0);
    setValorDesconto(0);
    setGarantiaPrazo('90 dias');
    setGarantiaObservacoes('');

    // Clear Obs & Status
    setObsEstadoEstetico('');
    setObsAdicionais('');
    setSituacao('Aguardando diagnóstico');
    setResponsavelTecnico(currentUser?.email === 'vistaaereavix@gmail.com' ? 'Paulo Eduardo Silva Ferrari' : '');
    setResponsavelRecebido('');
    setResponsavelEntregue('');

    setIsFormOpen(true);
  };

  const openEditOsForm = (os: OrdemServico) => {
    setEditingOs(os);
    setFormError(null);
    setFormSuccess(null);

    setNumero(os.numero);
    setDataEntrada(os.dataEntrada);
    setDataPrevista(os.dataPrevista);

    setSelectedClienteId(os.clienteId || '');
    setClienteNome(os.clienteNome);
    setClienteCpfCnpj(os.clienteCpfCnpj);
    setClienteTelefone(os.clienteTelefone || '');
    setClienteWhatsapp(os.clienteWhatsapp || '');
    setClienteEmail(os.clienteEmail || '');

    setEquipamentoMarca(os.equipamentoMarca || '');
    setEquipamentoModelo(os.equipamentoModelo || '');
    setEquipamentoSerialNumber(os.equipamentoSerialNumber || '');
    setEquipamentoControleRemoto(os.equipamentoControleRemoto || '');
    setEquipamentoAcessorios(os.equipamentoAcessorios || '');
    setEquipamentoQtdeBaterias(os.equipamentoQtdeBaterias || 0);
    setEquipamentoCarregador(!!os.equipamentoCarregador);
    setEquipamentoHelices(!!os.equipamentoHelices);
    setEquipamentoProtetorGimbal(!!os.equipamentoProtetorGimbal);
    setEquipamentoCase(!!os.equipamentoCase);
    setEquipamentoCartaoMemoria(!!os.equipamentoCartaoMemoria);
    setEquipamentoHubCarga(!!os.equipamentoHubCarga);
    setEquipamentoCaboUsb(!!os.equipamentoCaboUsb);
    setEquipamentoAeronave(!!os.equipamentoAeronave);
    setEquipamentoBateria(!!os.equipamentoBateria);
    setEquipamentoItensAdicionais(os.equipamentoItensAdicionais || []);
    setTempItemAdicional('');

    setDefeitoRelatado(os.defeitoRelatado || '');
    setDiagnosticoCausa(os.diagnosticoCausa || '');
    setDiagnosticoTestes(os.diagnosticoTestes || '');
    setServicosExecutados(os.servicosExecutados || '');
    setPecasSubstituidas(os.pecasSubstituidas || []);

    setValorMaoDeObra(os.valorMaoDeObra || 0);
    setValorDesconto(os.valorDesconto || 0);
    setGarantiaPrazo(os.garantiaPrazo || '90 dias');
    setGarantiaObservacoes(os.garantiaObservacoes || '');

    setObsEstadoEstetico(os.obsEstadoEstetico || '');
    setObsAdicionais(os.obsAdicionais || '');
    setSituacao(os.situacao);
    setResponsavelTecnico(os.responsavelTecnico || '');
    setResponsavelRecebido(os.responsavelRecebido || '');
    setResponsavelEntregue(os.responsavelEntregue || '');

    setIsFormOpen(true);
  };

  const handleSaveOs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!numero.trim()) {
      setFormError('Número da OS é obrigatório.');
      return;
    }
    if (!clienteNome.trim()) {
      setFormError('Nome do cliente é obrigatório.');
      return;
    }
    if (!equipamentoMarca.trim() || !equipamentoModelo.trim()) {
      setFormError('Marca e Modelo do equipamento são obrigatórios.');
      return;
    }

    setIsSaving(true);
    setFormError(null);
    setFormSuccess(null);

    const listItens: string[] = [];
    if (equipamentoAeronave) listItens.push('Aeronave');
    if (equipamentoBateria) {
      listItens.push(`Bateria (x${equipamentoQtdeBaterias || 1})`);
    }
    if (equipamentoCarregador) listItens.push('Carregador');
    if (equipamentoHelices) listItens.push('Hélices');
    if (equipamentoProtetorGimbal) listItens.push('Protetor de Gimbal');
    if (equipamentoCase) listItens.push('Case/Bolsa');
    if (equipamentoCartaoMemoria) listItens.push('Cartão de Memória');
    if (equipamentoHubCarga) listItens.push('Hub de Carga');
    if (equipamentoCaboUsb) listItens.push('Cabo USB');
    if (equipamentoItensAdicionais && equipamentoItensAdicionais.length > 0) {
      listItens.push(...equipamentoItensAdicionais);
    }
    
    let compiledAcessorios = listItens.join(', ');
    if (equipamentoAcessorios.trim() && !equipamentoAcessorios.includes(compiledAcessorios)) {
      // Keep other details if they were there from older saves or edits
      if (compiledAcessorios) {
        compiledAcessorios += `, Outros: ${equipamentoAcessorios.trim()}`;
      } else {
        compiledAcessorios = equipamentoAcessorios.trim();
      }
    }

    const osData: OrdemServico = {
      id: editingOs?.id || `os_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      numero,
      dataEntrada,
      dataPrevista,
      clienteId: selectedClienteId,
      clienteNome,
      clienteCpfCnpj,
      clienteTelefone,
      clienteWhatsapp,
      clienteEmail,
      equipamentoMarca,
      equipamentoModelo,
      equipamentoSerialNumber,
      equipamentoControleRemoto: '', // Retirado campo controle remoto
      equipamentoAcessorios: compiledAcessorios,
      equipamentoQtdeBaterias: equipamentoBateria ? (equipamentoQtdeBaterias || 1) : 0,
      equipamentoCarregador,
      equipamentoHelices,
      equipamentoProtetorGimbal,
      equipamentoCase,
      equipamentoCartaoMemoria,
      equipamentoHubCarga,
      equipamentoCaboUsb,
      equipamentoAeronave,
      equipamentoBateria,
      equipamentoItensAdicionais,
      defeitoRelatado,
      diagnosticoCausa,
      diagnosticoTestes,
      servicosExecutados,
      pecasSubstituidas,
      valorPecas,
      valorMaoDeObra,
      valorDesconto,
      valorTotal,
      garantiaPrazo,
      garantiaObservacoes,
      obsEstadoEstetico,
      obsAdicionais,
      situacao,
      responsavelTecnico,
      responsavelRecebido,
      responsavelEntregue,
      dataCriacao: editingOs?.dataCriacao || new Date().toISOString(),
      dataAlteracao: new Date().toISOString()
    };

    try {
      setFormSuccess(editingOs ? 'Ordem de serviço atualizada com sucesso!' : 'Ordem de serviço gerada com sucesso!');
      
      if (editingOs) {
        onUpdateOrdemServico(osData);
      } else {
        onAddOrdemServico(osData);
      }

      setTimeout(() => {
        setIsFormOpen(false);
      }, 1000);
    } catch (err: any) {
      console.error("Erro ao salvar OS:", err);
      setFormError('Falha ao gravar no banco de dados. Verifique a conexão.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickStatusChange = async (os: OrdemServico, newStatus: typeof SITUACOES[number]) => {
    const updated: OrdemServico = {
      ...os,
      situacao: newStatus,
      dataAlteracao: new Date().toISOString()
    };
    try {
      onUpdateOrdemServico(updated);
    } catch (err) {
      console.error("Erro ao mudar status:", err);
      alert('Erro ao atualizar status.');
    }
  };

  // Helper date conversions
  const formatDateBR = (isoStr?: string) => {
    if (!isoStr) return '';
    const parts = isoStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('pt-BR');
    } catch (_) {
      return isoStr;
    }
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  // Filter & Search Logic
  const filteredOrdens = ordensServico.filter(os => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      os.numero.toLowerCase().includes(query) ||
      os.clienteNome.toLowerCase().includes(query) ||
      (os.equipamentoModelo || '').toLowerCase().includes(query) ||
      (os.equipamentoMarca || '').toLowerCase().includes(query);

    let matchesStatus = false;
    if (statusFilter === 'Todas') {
      matchesStatus = true;
    } else if (statusFilter === 'Aberto_Reparo') {
      matchesStatus = os.situacao === 'Em reparo' || os.situacao === 'Aguardando diagnóstico';
    } else {
      matchesStatus = os.situacao === statusFilter;
    }

    return matchesSearch && matchesStatus;
  });

  // KPI Calculations
  const totalOsCount = ordensServico.length;
  const inRepairCount = ordensServico.filter(o => o.situacao === 'Em reparo' || o.situacao === 'Aguardando diagnóstico').length;
  const readyCount = ordensServico.filter(o => o.situacao === 'Pronto para retirada').length;
  const deliveredCount = ordensServico.filter(o => o.situacao === 'Entregue').length;

  const getStatusStyle = (status: typeof SITUACOES[number]) => {
    switch (status) {
      case 'Aguardando diagnóstico':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Aguardando aprovação':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Em reparo':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Aguardando peça':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'Pronto para retirada':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Entregue':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'Cancelada':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  // PDF Generator using jsPDF
  const handleDownloadPdf = (os: OrdemServico) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // Dimensions
    const marginX = 15;
    const pageWidth = 210;
    const contentWidth = pageWidth - (marginX * 2); // 180mm
    let currentY = 15;

    // Helper functions
    const addText = (text: string, x: number, y: number, size = 10, bold = false) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      doc.text(text, x, y);
    };

    const drawLine = (y: number) => {
      doc.setDrawColor(220, 225, 230);
      doc.setLineWidth(0.3);
      doc.line(marginX, y, marginX + contentWidth, y);
    };

    const checkPageBreak = (neededHeight: number) => {
      if (currentY + neededHeight > 275) {
        doc.addPage();
        currentY = 15;
      }
    };

    const addWrappedField = (label: string, text: string, fontSize = 9, labelWidth = 35) => {
      checkPageBreak(8);
      addText(label, marginX, currentY, fontSize, true);
      const wrapped = doc.splitTextToSize(text || 'Nenhum', contentWidth - labelWidth - 2);
      let isFirstLine = true;
      wrapped.forEach((line: string) => {
        if (!isFirstLine) {
          currentY += 4.5;
          checkPageBreak(8);
        }
        addText(line, marginX + labelWidth, currentY, fontSize, false);
        isFirstLine = false;
      });
      currentY += 5.5;
    };

    // Header - Clean, minimal layout (no bounding box rects)
    let textLeftOffset = marginX;

    addText(empresa.nomeFantasia.toUpperCase(), textLeftOffset, currentY + 9, 13, true);
    addText(empresa.cnpj ? `CNPJ: ${empresa.cnpj}` : empresa.razaoSocial || '', textLeftOffset, currentY + 14, 8, false);
    addText(empresa.endereco || '', textLeftOffset, currentY + 19, 8, false);
    addText(empresa.telefone ? `Tel: ${empresa.telefone}` : '', textLeftOffset, currentY + 24, 8, false);
    addText(empresa.email ? `E-mail: ${empresa.email}` : '', textLeftOffset, currentY + 29, 8, false);

    // OS Number Box right (no background rect)
    doc.setTextColor(3, 105, 161);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('ORDEM DE SERVIÇO', 145, currentY + 9);
    doc.setFontSize(14);
    doc.text(os.numero, 145, currentY + 16);

    // Company WhatsApp QR Code - Removed by user request

    doc.setTextColor(30, 41, 59); // reset color
    currentY += 38;

    // Dates & Status section (no background box)
    addText('Entrada:', marginX, currentY + 6, 9, true);
    addText(formatDateBR(os.dataEntrada), marginX + 16, currentY + 6, 9, false);

    addText('Previsão:', marginX + 50, currentY + 6, 9, true);
    addText(formatDateBR(os.dataPrevista), marginX + 67, currentY + 6, 9, false);

    addText('Situação:', marginX + 105, currentY + 6, 9, true);
    addText(os.situacao.toUpperCase(), marginX + 122, currentY + 6, 9, true);
    
    currentY += 15;

    // Cliente section
    addText('DADOS DO CLIENTE', marginX, currentY, 10, true);
    currentY += 4;
    drawLine(currentY);
    currentY += 5;

    addText('Cliente:', marginX, currentY, 9, true);
    addText(os.clienteNome, marginX + 18, currentY, 9, false);
    addText('CPF/CNPJ:', marginX + 100, currentY, 9, true);
    addText(os.clienteCpfCnpj || 'Não Informado', marginX + 122, currentY, 9, false);
    currentY += 5;

    addText('Telefone:', marginX, currentY, 9, true);
    addText(os.clienteTelefone || 'N/A', marginX + 18, currentY, 9, false);
    addText('WhatsApp:', marginX + 50, currentY, 9, true);
    addText(os.clienteWhatsapp || 'N/A', marginX + 70, currentY, 9, false);
    addText('E-mail:', marginX + 100, currentY, 9, true);

    // Wrap or truncate email text if it runs too close to the QR Code on the extreme right
    const rawEmail = os.clienteEmail || 'N/A';
    const splitEmail = doc.splitTextToSize(rawEmail, 65);
    addText(splitEmail[0] + (splitEmail.length > 1 ? '...' : ''), marginX + 115, currentY, 9, false);

    // QR Code do WhatsApp do Cliente (para contato rápido do técnico) - Sem caixa de informação/sobreposição
    const rawClientPhone = os.clienteWhatsapp || os.clienteTelefone || '';
    const cleanClientPhone = rawClientPhone.replace(/\D/g, '');
    if (cleanClientPhone) {
      try {
        const qrCli = qrcode(0, 'M');
        let waCliUrl = `https://wa.me/55${cleanClientPhone}`;
        if (cleanClientPhone.startsWith('55') || cleanClientPhone.length > 11) {
          waCliUrl = `https://wa.me/${cleanClientPhone}`;
        }
        
        qrCli.addData(waCliUrl);
        qrCli.make();
        const qrCliDataUrl = qrCli.createDataURL(3, 1);
        
        // Desenha apenas o QR Code de forma limpa na extrema direita, sem caixas ou textos de instruções para evitar qualquer sobreposição com o e-mail
        doc.addImage(qrCliDataUrl, 'PNG', 188, currentY - 5, 8.5, 8.5);
      } catch (e) {
        console.error('Erro ao gerar QR Code WhatsApp do Cliente na OS:', e);
      }
    }
    
    currentY += 10;

    // Equipamento section
    checkPageBreak(30);
    addText('EQUIPAMENTO / DISPOSITIVO', marginX, currentY, 10, true);
    currentY += 4;
    drawLine(currentY);
    currentY += 5;

    addText('Equipamento:', marginX, currentY, 9, true);
    addText(`${os.equipamentoMarca} ${os.equipamentoModelo}`, marginX + 25, currentY, 9, false);
    addText('S/N:', marginX + 120, currentY, 9, true);
    addText(os.equipamentoSerialNumber || 'Sem S/N', marginX + 130, currentY, 9, false);
    currentY += 5;

    addText('Qtd. Baterias:', marginX, currentY, 9, true);
    addText(String(os.equipamentoQtdeBaterias || 0), marginX + 25, currentY, 9, false);
    currentY += 5;

    addText('Acessórios Deixados:', marginX, currentY, 9, true);
    addText(os.equipamentoAcessorios || 'Nenhum', marginX + 36, currentY, 9, false);

    currentY += 10;

    // Defeito & Diagnostico
    checkPageBreak(30);
    addText('DIAGNOSTICO TÉCNICO', marginX, currentY, 10, true);
    currentY += 4;
    drawLine(currentY);
    currentY += 5;

    addWrappedField('Defeito Informado:', os.defeitoRelatado || 'Nenhum relato', 9, 32);
    addWrappedField('Causa Provável:', os.diagnosticoCausa || 'Aguardando diagnóstico', 9, 28);
    addWrappedField('Testes Realizados:', os.diagnosticoTestes || 'Sem testes informados', 9, 32);

    currentY += 5;

    // Reparos & Peças Substituídas
    checkPageBreak(30);
    addText('SERVIÇOS EXECUTADOS & PEÇAS', marginX, currentY, 10, true);
    currentY += 4;
    drawLine(currentY);
    currentY += 5;

    addWrappedField('Mão de Obra / Serviços:', os.servicosExecutados || 'Nenhum reparo descrito', 9, 40);

    // Peças table if any
    checkPageBreak(20);
    if (os.pecasSubstituidas && os.pecasSubstituidas.length > 0) {
      addText('Peças Utilizadas:', marginX, currentY, 9, true);
      currentY += 4;
      
      checkPageBreak(15);
      doc.setFillColor(248, 250, 252);
      doc.rect(marginX, currentY, contentWidth, 6, 'F');
      addText('Nome da Peça', marginX + 2, currentY + 4, 8, true);
      addText('Qtd', marginX + 110, currentY + 4, 8, true);
      addText('Valor Unit.', marginX + 130, currentY + 4, 8, true);
      addText('Total', marginX + 160, currentY + 4, 8, true);
      
      currentY += 6;

      os.pecasSubstituidas.forEach((p) => {
        checkPageBreak(10);
        addText(p.nome, marginX + 2, currentY + 4, 8, false);
        addText(String(p.quantidade), marginX + 110, currentY + 4, 8, false);
        addText(formatCurrency(p.valor), marginX + 130, currentY + 4, 8, false);
        addText(formatCurrency(p.quantidade * p.valor), marginX + 160, currentY + 4, 8, false);
        currentY += 5;
      });
      currentY += 4;
    } else {
      addText('Peças Utilizadas:', marginX, currentY, 9, true);
      addText('Nenhuma peça registrada.', marginX + 30, currentY, 9, false);
      currentY += 7;
    }

    // Totais e Garantia (Clean layout with no boxes)
    checkPageBreak(35);
    drawLine(currentY);
    currentY += 5;

    // Warranty
    addText('GARANTIA', marginX, currentY + 4, 8, true);
    addText(`Prazo: ${os.garantiaPrazo || 'Sem garantia'}`, marginX, currentY + 9, 8, false);
    addText(`Obs:`, marginX, currentY + 14, 8, true);
    
    // Wrap warranty observations
    const wObsLines = doc.splitTextToSize(os.garantiaObservacoes || 'Nenhuma', 95);
    let tempY = currentY + 14;
    wObsLines.slice(0, 3).forEach((line: string) => {
      addText(line, marginX + 8, tempY, 8, false);
      tempY += 4;
    });

    // Financial details
    addText('VALORES', marginX + 110, currentY + 4, 8, true);
    addText(`Total Peças:`, marginX + 110, currentY + 10, 8, false);
    addText(formatCurrency(os.valorPecas), marginX + 150, currentY + 10, 8, false);

    addText(`Mão de Obra:`, marginX + 110, currentY + 14, 8, false);
    addText(formatCurrency(os.valorMaoDeObra), marginX + 150, currentY + 14, 8, false);

    addText(`Desconto:`, marginX + 110, currentY + 18, 8, false);
    addText(`- ${formatCurrency(os.valorDesconto)}`, marginX + 150, currentY + 18, 8, false);

    addText(`Valor Total:`, marginX + 110, currentY + 22, 8, true);
    addText(formatCurrency(os.valorTotal), marginX + 150, currentY + 22, 8, true);

    currentY += 32;

    // Observações Gerais & Resps
    checkPageBreak(30);
    addText('OBSERVAÇÕES GERAIS', marginX, currentY, 9, true);
    currentY += 4;
    drawLine(currentY);
    currentY += 5;

    addWrappedField('Estado Estético:', os.obsEstadoEstetico || 'Não relatado', 8.5, 28);
    addWrappedField('Observações adicionais:', os.obsAdicionais || 'Nenhuma', 8.5, 38);

    // Responsáveis
    checkPageBreak(40);
    addText('RESPONSÁVEIS', marginX, currentY, 9, true);
    currentY += 4;
    drawLine(currentY);
    currentY += 5;

    addText('Recebido por:', marginX, currentY, 8.5, true);
    addText(os.responsavelRecebido || 'N/A', marginX + 22, currentY, 8.5, false);
    
    addText('Técnico:', marginX + 60, currentY, 8.5, true);
    addText(os.responsavelTecnico || 'N/A', marginX + 75, currentY, 8.5, false);

    addText('Entregue por:', marginX + 120, currentY, 8.5, true);
    addText(os.responsavelEntregue || 'N/A', marginX + 142, currentY, 8.5, false);

    currentY += 18;

    // Assinaturas Slot
    checkPageBreak(20);
    doc.setLineWidth(0.3);
    doc.line(marginX + 10, currentY, marginX + 70, currentY);
    doc.line(marginX + 100, currentY, marginX + 160, currentY);
    
    addText('Assinatura do Técnico / Empresa', marginX + 18, currentY + 4, 8, false);
    addText('Assinatura do Cliente', marginX + 118, currentY + 4, 8, false);

    // Save PDF
    doc.save(`Ordem_Servico_${os.numero}.pdf`);
  };

  return (
    <div className="bg-white rounded-2xl p-5 shadow-md border border-slate-150 relative">
      
      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div 
          onClick={() => setStatusFilter('Todas')}
          className={`p-3.5 rounded-xl flex items-center justify-between cursor-pointer transition-all duration-200 active:scale-97 select-none hover:shadow-sm ${
            statusFilter === 'Todas'
              ? 'bg-sky-100/90 border-2 border-sky-400 shadow-sm ring-4 ring-sky-500/10'
              : 'bg-sky-50/50 border border-sky-100 hover:bg-sky-100/40'
          }`}
          title="Clique para ver todas as OS"
        >
          <div>
            <span className="text-[10px] text-sky-700 font-extrabold uppercase tracking-widest block">Total de OS</span>
            <h4 className="text-xl font-black text-slate-900 mt-0.5">{totalOsCount}</h4>
          </div>
          <div className="p-2 bg-sky-500 text-white rounded-xl shadow-sm">
            <FileText size={18} />
          </div>
        </div>
        
        <div 
          onClick={() => setStatusFilter('Aberto_Reparo')}
          className={`p-3.5 rounded-xl flex items-center justify-between cursor-pointer transition-all duration-200 active:scale-97 select-none hover:shadow-sm ${
            statusFilter === 'Aberto_Reparo'
              ? 'bg-amber-100/90 border-2 border-amber-400 shadow-sm ring-4 ring-amber-500/10'
              : 'bg-amber-50/50 border border-amber-100 hover:bg-amber-100/40'
          }`}
          title="Clique para filtrar por Em Aberto / Reparo"
        >
          <div>
            <span className="text-[10px] text-amber-700 font-extrabold uppercase tracking-widest block">Em Aberto / Reparo</span>
            <h4 className="text-xl font-black text-slate-900 mt-0.5">{inRepairCount}</h4>
          </div>
          <div className="p-2 bg-amber-500 text-white rounded-xl shadow-sm">
            <Wrench size={18} />
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter('Pronto para retirada')}
          className={`p-3.5 rounded-xl flex items-center justify-between cursor-pointer transition-all duration-200 active:scale-97 select-none hover:shadow-sm ${
            statusFilter === 'Pronto para retirada'
              ? 'bg-emerald-100/90 border-2 border-emerald-400 shadow-sm ring-4 ring-emerald-500/10'
              : 'bg-emerald-50/50 border border-emerald-100 hover:bg-emerald-100/40'
          }`}
          title="Clique para filtrar por Pronto para retirada"
        >
          <div>
            <span className="text-[10px] text-emerald-700 font-extrabold uppercase tracking-widest block">Pronto P/ Retirar</span>
            <h4 className="text-xl font-black text-slate-900 mt-0.5">{readyCount}</h4>
          </div>
          <div className="p-2 bg-emerald-500 text-white rounded-xl shadow-sm">
            <Check size={18} strokeWidth={3} />
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter('Entregue')}
          className={`p-3.5 rounded-xl flex items-center justify-between cursor-pointer transition-all duration-200 active:scale-97 select-none hover:shadow-sm ${
            statusFilter === 'Entregue'
              ? 'bg-slate-200 border-2 border-slate-400 shadow-sm ring-4 ring-slate-500/10'
              : 'bg-slate-50/70 border border-slate-200 hover:bg-slate-100'
          }`}
          title="Clique para filtrar por Entregues"
        >
          <div>
            <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest block">Entregues</span>
            <h4 className="text-xl font-black text-slate-900 mt-0.5">{deliveredCount}</h4>
          </div>
          <div className="p-2 bg-slate-500 text-white rounded-xl shadow-sm">
            <FileCheck size={18} />
          </div>
        </div>
      </div>

      {/* Main Bar Search / Filter / Add Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5 pt-1">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
            <Cpu size={18} className="text-sky-500" />
            <span>Módulo de Ordem de Serviço (OS)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Gerencie atendimentos, reparos, equipamentos e garantias com total integração.
          </p>
        </div>

        <button
          onClick={openNewOsForm}
          className="bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl shadow-md shadow-sky-500/10 cursor-pointer transition active:scale-97"
        >
          <Plus size={16} strokeWidth={3} />
          <span>Nova Ordem de Serviço</span>
        </button>
      </div>

      {/* Search inputs */}
      <div className="flex flex-col sm:flex-row gap-2.5 mb-5">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por Nº OS, cliente, equipamento ou marca..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/75 focus:bg-white text-slate-800 placeholder-slate-400 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none transition"
          />
        </div>

        {/* Status quick select dropdown */}
        <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600">
          <Filter size={13} className="text-slate-400" />
          <span>Filtro:</span>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-transparent border-none outline-none font-extrabold text-sky-600 cursor-pointer pr-1"
          >
            <option value="Todas">Todas as OS</option>
            <option value="Aberto_Reparo">Em Aberto / Reparo</option>
            {SITUACOES.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid List View */}
      {filteredOrdens.length === 0 ? (
        <div className="text-center p-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <FileText className="mx-auto text-slate-300 mb-2.5 animate-pulse" size={36} />
          <p className="text-xs text-slate-500 font-extrabold uppercase tracking-wide">Nenhuma Ordem de Serviço Encontrada</p>
          <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
            Crie uma nova OS ou altere as buscas e filtros para visualizar os dados de assistência.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredOrdens.map((os) => (
            <div 
              key={os.id}
              className="bg-slate-50/50 hover:bg-slate-50 border border-slate-150 rounded-2xl p-4 flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:border-slate-250 group relative overflow-hidden"
            >
              {/* Highlight ribbon based on status */}
              <div className={`absolute top-0 left-0 w-1.5 h-full ${
                os.situacao === 'Pronto para retirada' ? 'bg-emerald-500' :
                os.situacao === 'Em reparo' ? 'bg-blue-500' :
                os.situacao === 'Aguardando aprovação' ? 'bg-purple-500' :
                os.situacao === 'Entregue' ? 'bg-slate-400' :
                os.situacao === 'Cancelada' ? 'bg-rose-500' : 'bg-amber-500'
              }`} />

              <div>
                {/* ID Header & Actions */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 pl-1.5">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-black text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-md border border-sky-100">
                      {os.numero}
                    </span>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${getStatusStyle(os.situacao)}`}>
                      {os.situacao}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1">
                    {deletingOsId === os.id ? (
                      <div className="flex items-center space-x-1 bg-rose-50 border border-rose-100 rounded-xl p-1 animate-pulse">
                        <span className="text-[9px] text-rose-700 font-bold px-1 uppercase">Excluir?</span>
                        <button
                          onClick={async () => {
                            try {
                              await onDeleteOrdemServico(os.id);
                            } catch (err) {
                              console.error("Erro ao excluir OS:", err);
                            } finally {
                              setDeletingOsId(null);
                            }
                          }}
                          className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white font-black text-[9px] rounded-lg shadow-sm cursor-pointer"
                        >
                          Sim
                        </button>
                        <button
                          onClick={() => setDeletingOsId(null)}
                          className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[9px] rounded-lg cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-1 sm:opacity-50 group-hover:opacity-100 transition duration-150">
                        <button
                          onClick={() => { setPreviewOs(os); setIsPreviewOpen(true); }}
                          className="p-1.5 hover:bg-sky-50 hover:text-sky-600 rounded-lg transition text-slate-450 cursor-pointer"
                          title="Visualizar OS"
                        >
                          <Printer size={14} />
                        </button>
                        <button
                          onClick={() => openEditOsForm(os)}
                          className="p-1.5 hover:bg-sky-50 hover:text-sky-600 rounded-lg transition text-slate-450 cursor-pointer"
                          title="Editar OS"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => setDeletingOsId(os.id)}
                          className="p-1.5 hover:bg-rose-50 hover:text-rose-600 rounded-lg transition text-slate-450 cursor-pointer"
                          title="Excluir OS"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Body metadata */}
                <div className="space-y-3.5 pt-3 pl-1.5">
                  {/* Client Info */}
                  <div className="flex items-start space-x-2.5">
                    <User size={14} className="text-slate-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Cliente</p>
                      <p className="text-xs font-extrabold text-slate-800 mt-1 leading-tight">{os.clienteNome}</p>
                      <p className="text-[10px] font-medium font-mono text-slate-500 mt-0.5">CPF/CNPJ: {os.clienteCpfCnpj || 'Não Informado'}</p>
                    </div>
                  </div>

                  {/* Equipment Info */}
                  <div className="flex items-start space-x-2.5">
                    <Cpu size={14} className="text-slate-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Equipamento</p>
                      <p className="text-xs font-extrabold text-slate-800 mt-1 leading-tight">
                        {os.equipamentoMarca} {os.equipamentoModelo}
                      </p>
                      <p className="text-[10px] text-slate-500 font-medium mt-0.5 font-mono">
                        S/N: {os.equipamentoSerialNumber || 'Não Informado'}
                      </p>
                    </div>
                  </div>

                  {/* Defeito e Diagnostico */}
                  <div className="grid grid-cols-2 gap-3 bg-slate-100/50 p-2.5 rounded-xl border border-slate-200/50 text-[11px]">
                    <div>
                      <p className="font-bold text-slate-500 uppercase tracking-wider text-[9px]">Defeito:</p>
                      <p className="text-slate-700 font-medium truncate mt-0.5" title={os.defeitoRelatado}>
                        {os.defeitoRelatado || 'Não especificado'}
                      </p>
                    </div>
                    <div>
                      <p className="font-bold text-slate-500 uppercase tracking-wider text-[9px]">Técnico:</p>
                      <p className="text-slate-700 font-extrabold truncate mt-0.5">
                        {os.responsavelTecnico || 'Não atribuído'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer Values & Quick Status */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pl-1.5">
                <div className="flex items-center space-x-3.5">
                  <div className="text-slate-400 font-medium">
                    <p className="text-[9px] font-bold uppercase tracking-widest">Entrada</p>
                    <p className="text-[10px] font-black text-slate-600 font-mono mt-0.5">{formatDateBR(os.dataEntrada)}</p>
                  </div>
                  <div className="text-slate-400 font-medium">
                    <p className="text-[9px] font-bold uppercase tracking-widest">Previsão</p>
                    <p className="text-[10px] font-black text-sky-600 font-mono mt-0.5">{formatDateBR(os.dataPrevista)}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end space-x-3.5">
                  {/* Real-time price display */}
                  <div className="text-right">
                    <p className="text-[9px] font-bold text-slate-450 uppercase tracking-widest">Valor Total</p>
                    <p className="text-sm font-black text-emerald-600 font-mono leading-none mt-0.5">
                      {formatCurrency(os.valorTotal)}
                    </p>
                  </div>

                  {/* Fast state update select dropdown */}
                  <div className="relative">
                    <select
                      value={os.situacao}
                      onChange={(e) => handleQuickStatusChange(os, e.target.value as any)}
                      className="text-[10px] font-bold bg-white hover:bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 outline-none text-slate-700 cursor-pointer shadow-xs"
                    >
                      {SITUACOES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* NEW/EDIT FORM SLIDE-OVER MODAL */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-4xl max-h-[92vh] overflow-hidden border border-slate-200 flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 bg-slate-50 border-b border-slate-150">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-sky-500 text-white rounded-xl">
                  <Wrench size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
                    {editingOs ? `Editar Ordem de Serviço: ${numero}` : 'Gerar Nova Ordem de Serviço'}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Preencha as informações do cliente, equipamento, diagnóstico e serviços.
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-200 rounded-lg transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Form Area */}
            <form onSubmit={handleSaveOs} className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* SECTION 1: DATES & IDENTIFICATION */}
              <div className="bg-slate-50/50 border border-slate-200 p-4 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-slate-700 uppercase tracking-widest flex items-center space-x-1">
                    <FileDigit size={12} className="text-slate-400" />
                    <span>Número da OS</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={numero}
                    onChange={(e) => setNumero(e.target.value)}
                    className="w-full px-3 py-2 bg-white text-slate-800 placeholder-slate-400 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    placeholder="Ex: 482-1"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-slate-700 uppercase tracking-widest flex items-center space-x-1">
                    <Calendar size={12} className="text-slate-400" />
                    <span>Data de Entrada</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={dataEntrada}
                    onChange={(e) => setDataEntrada(e.target.value)}
                    className="w-full px-3 py-2 bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold text-slate-700 uppercase tracking-widest flex items-center space-x-1">
                    <Clock size={12} className="text-slate-400" />
                    <span>Previsão de Entrega</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={dataPrevista}
                    onChange={(e) => setDataPrevista(e.target.value)}
                    className="w-full px-3 py-2 bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition font-mono"
                  />
                </div>
              </div>

              {/* SECTION 2: CLIENT SELECTION & EDIT DETAILS */}
              <div className="bg-white border border-slate-200 p-4 rounded-2xl space-y-4 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center space-x-1.5">
                    <User size={14} className="text-sky-500" />
                    <span>Dados do Cliente</span>
                  </h4>
                  <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-500">
                    <Search size={12} className="text-slate-400" />
                    <span>Importar Cadastrado:</span>
                    <select
                      value={selectedClienteId}
                      onChange={(e) => handleClienteSelectChange(e.target.value)}
                      className="bg-transparent text-sky-600 font-extrabold border-none outline-none cursor-pointer text-[11px] ml-1 pr-1"
                    >
                      <option value="">-- Escolher Cliente --</option>
                      {clientes.map(c => (
                        <option key={c.id} value={c.id}>{c.nome}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
                  <div className="lg:col-span-2 space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Nome do Cliente</label>
                    <input 
                      type="text"
                      required
                      value={clienteNome}
                      onChange={(e) => setClienteNome(e.target.value)}
                      placeholder="Ex: Carlos Silva"
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">CPF/CNPJ</label>
                    <input 
                      type="text"
                      value={clienteCpfCnpj}
                      onChange={(e) => setClienteCpfCnpj(e.target.value)}
                      placeholder="Somente números"
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Telefone</label>
                    <input 
                      type="text"
                      value={clienteTelefone}
                      onChange={(e) => setClienteTelefone(e.target.value)}
                      placeholder="(27) 99999-9999"
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">WhatsApp</label>
                    <input 
                      type="text"
                      value={clienteWhatsapp}
                      onChange={(e) => setClienteWhatsapp(e.target.value)}
                      placeholder="(27) 99999-9999"
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">E-mail</label>
                  <input 
                    type="email"
                    value={clienteEmail}
                    onChange={(e) => setClienteEmail(e.target.value)}
                    placeholder="email@cliente.com"
                    className="w-full px-3 py-1.5 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                  />
                </div>
              </div>

              {/* SECTION 3: EQUIPAMENTO DETAILS */}
              <div className="bg-white border border-slate-200 p-4 rounded-2xl space-y-4 shadow-xs">
                <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center space-x-1.5 border-b border-slate-100 pb-2">
                  <Cpu size={14} className="text-sky-500" />
                  <span>Detalhes do Equipamento</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Marca *</label>
                    <input 
                      type="text"
                      list="marca-list"
                      required
                      value={equipamentoMarca}
                      onChange={(e) => setEquipamentoMarca(e.target.value)}
                      placeholder="Ex: DJI, Intelbras"
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                    <datalist id="marca-list">
                      <option value="DJI" />
                      <option value="Outras" />
                    </datalist>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Modelo *</label>
                    <input 
                      type="text"
                      list="modelo-list"
                      required
                      value={equipamentoModelo}
                      onChange={(e) => setEquipamentoModelo(e.target.value)}
                      placeholder="Ex: Mavic 3 Enterprise"
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                    <datalist id="modelo-list">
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

                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Número de Série (S/N)</label>
                    <input 
                      type="text"
                      value={equipamentoSerialNumber}
                      onChange={(e) => setEquipamentoSerialNumber(e.target.value)}
                      placeholder="S/N do dispositivo"
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition font-mono"
                    />
                  </div>
                </div>

                {/* Acessórios Deixados Checklist */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block">Itens / Acessórios Deixados</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50/50 p-3 rounded-xl border border-slate-200">
                    <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={equipamentoAeronave} 
                        onChange={(e) => setEquipamentoAeronave(e.target.checked)}
                        className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                      />
                      <span>Aeronave</span>
                    </label>
                    <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={equipamentoBateria} 
                        onChange={(e) => {
                          const val = e.target.checked;
                          setEquipamentoBateria(val);
                          if (val && equipamentoQtdeBaterias === 0) {
                            setEquipamentoQtdeBaterias(1);
                          } else if (!val) {
                            setEquipamentoQtdeBaterias(0);
                          }
                        }}
                        className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                      />
                      <span>Bateria</span>
                    </label>
                    <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={equipamentoCarregador} 
                        onChange={(e) => setEquipamentoCarregador(e.target.checked)}
                        className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                      />
                      <span>Carregador</span>
                    </label>
                    <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={equipamentoHelices} 
                        onChange={(e) => setEquipamentoHelices(e.target.checked)}
                        className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                      />
                      <span>Hélices</span>
                    </label>
                    <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={equipamentoProtetorGimbal} 
                        onChange={(e) => setEquipamentoProtetorGimbal(e.target.checked)}
                        className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                      />
                      <span>Protetor Gimbal</span>
                    </label>
                    <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={equipamentoCase} 
                        onChange={(e) => setEquipamentoCase(e.target.checked)}
                        className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                      />
                      <span>Case / Bolsa</span>
                    </label>
                    <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={equipamentoCartaoMemoria} 
                        onChange={(e) => setEquipamentoCartaoMemoria(e.target.checked)}
                        className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                      />
                      <span>Cartão Memória</span>
                    </label>
                    <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={equipamentoHubCarga} 
                        onChange={(e) => setEquipamentoHubCarga(e.target.checked)}
                        className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                      />
                      <span>Hub de Carga</span>
                    </label>
                    <label className="flex items-center space-x-2 text-xs text-slate-700 font-semibold cursor-pointer select-none">
                      <input 
                        type="checkbox" 
                        checked={equipamentoCaboUsb} 
                        onChange={(e) => setEquipamentoCaboUsb(e.target.checked)}
                        className="rounded text-sky-600 focus:ring-sky-500 w-3.5 h-3.5 border-slate-300"
                      />
                      <span>Cabo USB</span>
                    </label>
                  </div>

                  {equipamentoBateria && (
                    <div className="flex items-center space-x-3 bg-sky-50/40 p-3 rounded-xl border border-sky-100/50 mt-2">
                      <span className="text-xs font-bold text-sky-700">Quantidade de Baterias:</span>
                      <input 
                        type="number"
                        min="1"
                        value={equipamentoQtdeBaterias || 1}
                        onChange={(e) => setEquipamentoQtdeBaterias(parseInt(e.target.value) || 1)}
                        className="w-20 px-2.5 py-1 bg-white text-slate-800 text-xs font-bold rounded-lg border border-sky-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition font-mono"
                      />
                    </div>
                  )}
                </div>

                {/* Adicionar Itens Customizados Dinamicamente */}
                <div className="space-y-2 pt-1">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block">Acrescentar Outros Itens Personalizados</span>
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={tempItemAdicional}
                      onChange={(e) => setTempItemAdicional(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (tempItemAdicional.trim()) {
                            setEquipamentoItensAdicionais([...equipamentoItensAdicionais, tempItemAdicional.trim()]);
                            setTempItemAdicional('');
                          }
                        }
                      }}
                      placeholder="Adicione um item específico (ex: Filtro ND 16, Cordão de pescoço)"
                      className="flex-1 px-3 py-1.5 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (tempItemAdicional.trim()) {
                          setEquipamentoItensAdicionais([...equipamentoItensAdicionais, tempItemAdicional.trim()]);
                          setTempItemAdicional('');
                        }
                      }}
                      className="px-4 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-600 hover:text-sky-700 text-xs font-bold rounded-xl transition flex items-center space-x-1 border border-sky-100"
                    >
                      <span>+ Acrescentar</span>
                    </button>
                  </div>

                  {equipamentoItensAdicionais.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1.5">
                      {equipamentoItensAdicionais.map((item, idx) => (
                        <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-100">
                          <span>{item}</span>
                          <button
                            type="button"
                            onClick={() => setEquipamentoItensAdicionais(equipamentoItensAdicionais.filter((_, i) => i !== idx))}
                            className="ml-1 text-sky-400 hover:text-sky-600 focus:outline-none font-bold"
                          >
                            &times;
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

              </div>

              {/* SECTION 4: PROBLEM & TECHNICAL DIAGNOSIS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 p-4 rounded-2xl space-y-3 shadow-xs">
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center space-x-1.5 border-b border-slate-100 pb-2">
                    <Info size={14} className="text-amber-500" />
                    <span>Relato do Cliente</span>
                  </h4>
                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Descrição do problema informado</label>
                    <textarea
                      rows={3}
                      value={defeitoRelatado}
                      onChange={(e) => setDefeitoRelatado(e.target.value)}
                      placeholder="Ex: Drone perde sinal do GPS de forma intermitente. Gimbal vibra bastante no modo sport."
                      className="w-full p-3 bg-slate-50 focus:bg-white text-slate-850 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>
                </div>

                <div className="bg-white border border-slate-200 p-4 rounded-2xl space-y-3.5 shadow-xs">
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center space-x-1.5 border-b border-slate-100 pb-2">
                    <ShieldCheck size={14} className="text-emerald-500" />
                    <span>Diagnóstico Técnico</span>
                  </h4>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Causa Provável do Defeito</label>
                    <input 
                      type="text"
                      value={diagnosticoCausa}
                      onChange={(e) => setDiagnosticoCausa(e.target.value)}
                      placeholder="Ex: Cabo flat do motor do yaw rompido, oxidação na placa do GPS."
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Testes Realizados</label>
                    <input 
                      type="text"
                      value={diagnosticoTestes}
                      onChange={(e) => setDiagnosticoTestes(e.target.value)}
                      placeholder="Ex: Teste de bancada, calibração IMU, teste de voo indoor."
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 5: SERVICES EXECUTED & REPLACED PARTS */}
              <div className="bg-white border border-slate-200 p-4 rounded-2xl space-y-4 shadow-xs">
                <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center space-x-1.5 border-b border-slate-100 pb-2">
                  <Wrench size={14} className="text-sky-500" />
                  <span>Serviços & Peças de Reposição</span>
                </h4>

                <div className="space-y-1">
                  <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Descrição dos Serviços Executados</label>
                  <textarea
                    rows={2}
                    value={servicosExecutados}
                    onChange={(e) => setServicosExecutados(e.target.value)}
                    placeholder="Ex: Desmontagem completa, limpeza química contra oxidação, substituição do cabo flat, testes de telemetria."
                    className="w-full p-3 bg-slate-50 focus:bg-white text-slate-850 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                  />
                </div>

                {/* Adding parts table */}
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3.5">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3 pb-3 border-b border-slate-200">
                    <div>
                      <h5 className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">Peças Substituídas</h5>
                      <p className="text-[10px] text-slate-400 mt-0.5">Adicione as peças que foram trocadas no equipamento.</p>
                    </div>

                    {/* Quick Import registered product */}
                    <div className="flex items-center space-x-1 text-[10px] font-bold text-slate-500 bg-white border border-slate-250 px-2 py-1 rounded-lg">
                      <span>Importar Peça:</span>
                      <select
                        value={selectedPecaId}
                        onChange={(e) => handlePecaSelectChange(e.target.value)}
                        className="bg-transparent border-none text-sky-600 font-extrabold outline-none cursor-pointer text-[10px]"
                      >
                        <option value="">-- Escolher Peça --</option>
                        {produtos.map(p => (
                          <option key={p.id} value={p.id}>{p.nome}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Manual / Auto inputs row */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
                    <div className="sm:col-span-3 space-y-1">
                      <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Nome da Peça</label>
                      <input 
                        type="text"
                        value={tempPecaNome}
                        onChange={(e) => setTempPecaNome(e.target.value)}
                        placeholder="Ex: Cabo Flat Yaw Mavic Pro"
                        className="w-full px-3 py-1.5 bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Quantidade</label>
                      <input 
                        type="number"
                        min="1"
                        value={tempPecaQuantidade}
                        onChange={(e) => setTempPecaQuantidade(parseInt(e.target.value) || 1)}
                        className="w-full px-3 py-1.5 bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Valor Unitário</label>
                      <input 
                        type="number"
                        min="0"
                        step="0.01"
                        value={tempPecaValor}
                        onChange={(e) => setTempPecaValor(parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-1.5 bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition font-mono"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddTempPeca}
                      className="bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs py-2 px-3 rounded-xl cursor-pointer transition flex items-center justify-center space-x-1"
                    >
                      <PlusCircle size={14} />
                      <span>Adicionar</span>
                    </button>
                  </div>

                  {/* Added Pieces sub table */}
                  {pecasSubstituidas.length === 0 ? (
                    <p className="text-[10px] text-slate-400 font-semibold italic text-center py-2">
                      Nenhuma peça adicionada para esta ordem de serviço.
                    </p>
                  ) : (
                    <div className="border border-slate-150 rounded-xl overflow-hidden bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 font-extrabold text-slate-600 border-b border-slate-150 uppercase text-[9px] tracking-wider">
                          <tr>
                            <th className="p-2.5">Nome da Peça</th>
                            <th className="p-2.5 text-center">Quantidade</th>
                            <th className="p-2.5 text-right">Valor Unit.</th>
                            <th className="p-2.5 text-right">Total</th>
                            <th className="p-2.5 text-center w-12">Remover</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                          {pecasSubstituidas.map((p, index) => (
                            <tr key={index} className="hover:bg-slate-50/50">
                              <td className="p-2.5 font-semibold text-slate-800">{p.nome}</td>
                              <td className="p-2.5 text-center font-mono">{p.quantidade}</td>
                              <td className="p-2.5 text-right font-mono">{formatCurrency(p.valor)}</td>
                              <td className="p-2.5 text-right font-mono font-semibold text-slate-900">{formatCurrency(p.quantidade * p.valor)}</td>
                              <td className="p-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemovePeca(index)}
                                  className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-1 rounded-lg transition cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* SECTION 6: FINANCIAL VALUES & WARRANTY */}
              <div className="bg-white border border-slate-200 p-4 rounded-2xl space-y-4 shadow-xs">
                <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center space-x-1.5 border-b border-slate-100 pb-2">
                  <DollarSign size={14} className="text-emerald-500" />
                  <span>Cálculos Financeiros & Garantia</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Valor das Peças (Calculado)</label>
                    <input 
                      type="text"
                      disabled
                      value={formatCurrency(valorPecas)}
                      className="w-full px-3 py-2 bg-slate-100 text-slate-500 text-xs font-bold font-mono rounded-xl border border-slate-200 outline-none cursor-not-allowed"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Mão de Obra (R$) *</label>
                    <input 
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={valorMaoDeObra}
                      onChange={(e) => setValorMaoDeObra(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-850 text-xs font-extrabold font-mono rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Desconto Concedido (R$)</label>
                    <input 
                      type="number"
                      min="0"
                      step="0.01"
                      value={valorDesconto}
                      onChange={(e) => setValorDesconto(parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-850 text-xs font-extrabold font-mono rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>

                  {/* Valor Total box */}
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 flex flex-col justify-center items-end">
                    <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest">VALOR FINAL</span>
                    <span className="text-base font-black text-emerald-600 font-mono mt-1">
                      {formatCurrency(valorTotal)}
                    </span>
                  </div>
                </div>

                {/* Warranty settings */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1.5">
                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Prazo da Garantia</label>
                    <select
                      value={garantiaPrazo}
                      onChange={(e) => setGarantiaPrazo(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 outline-none transition"
                    >
                      <option value="90 dias">90 dias (Padrão)</option>
                      <option value="180 dias">180 dias</option>
                      <option value="1 ano">1 ano</option>
                      <option value="Sem garantia">Sem garantia</option>
                      <option value="Outro">Outro prazo</option>
                    </select>
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Observações da Garantia</label>
                    <input 
                      type="text"
                      value={garantiaObservacoes}
                      onChange={(e) => setGarantiaObservacoes(e.target.value)}
                      placeholder="Ex: Garantia exclusiva nos componentes trocados. Exclui acidentes ou contato com água."
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 7: ADDITIONAL COMMENTS & STATUS & RESPONSIBLES */}
              <div className="bg-white border border-slate-200 p-4 rounded-2xl space-y-4 shadow-xs">
                <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center space-x-1.5 border-b border-slate-100 pb-2">
                  <Layers size={14} className="text-sky-500" />
                  <span>Controles, Estado & Equipe</span>
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Estado Estético do Equipamento</label>
                    <input 
                      type="text"
                      list="estado-estetico-list"
                      value={obsEstadoEstetico}
                      onChange={(e) => setObsEstadoEstetico(e.target.value)}
                      placeholder="Ex: Ótimo - Preventiva, Bom - Pequenas avarias..."
                      className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                    <datalist id="estado-estetico-list">
                      <option value="Ótimo - Preventiva" />
                      <option value="Bom - Pequenas avarias" />
                      <option value="Bom - avarias moderadas" />
                      <option value="Ruim - Peças quebradas e muito sujo" />
                      <option value="Ruim - Avarias consideráveis" />
                      <option value="Péssimo - Perda total" />
                    </datalist>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest font-black text-sky-600">SITUAÇÃO ATUAL DA OS *</label>
                    <select
                      value={situacao}
                      onChange={(e) => setSituacao(e.target.value as any)}
                      className="w-full px-3 py-2 bg-sky-50/50 hover:bg-sky-50 font-extrabold text-sky-800 text-xs rounded-xl border border-sky-150 outline-none transition cursor-pointer"
                    >
                      {SITUACOES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Técnico Responsável</label>
                    <input 
                      type="text"
                      list="tecnicos-list"
                      value={responsavelTecnico}
                      onChange={(e) => setResponsavelTecnico(e.target.value)}
                      placeholder="Nome do técnico"
                      className="w-full px-3 py-1.5 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                    <datalist id="tecnicos-list">
                      <option value="Paulo Eduardo Silva Ferrari" />
                    </datalist>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Recebido por</label>
                    <input 
                      type="text"
                      value={responsavelRecebido}
                      onChange={(e) => setResponsavelRecebido(e.target.value)}
                      placeholder="Quem recebeu o equipamento"
                      className="w-full px-3 py-1.5 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Entregue por</label>
                    <input 
                      type="text"
                      value={responsavelEntregue}
                      onChange={(e) => setResponsavelEntregue(e.target.value)}
                      placeholder="Quem entregou ao cliente final"
                      className="w-full px-3 py-1.5 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                    />
                  </div>
                </div>

                <div className="space-y-1 pt-1">
                  <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Observações Adicionais</label>
                  <input 
                    type="text"
                    value={obsAdicionais}
                    onChange={(e) => setObsAdicionais(e.target.value)}
                    placeholder="Quaisquer observações extras para controle interno ou notas extras para o cliente."
                    className="w-full px-3 py-2 bg-slate-50 focus:bg-white text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                  />
                </div>
              </div>

              {/* Status Alert feedback in modal */}
              {formError && (
                <div className="p-3 text-xs bg-rose-50 border border-rose-200 text-rose-800 font-semibold rounded-xl">
                  {formError}
                </div>
              )}
              {formSuccess && (
                <div className="p-3 text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold rounded-xl animate-bounce">
                  {formSuccess}
                </div>
              )}

              {/* Form submit/close buttons */}
              <div className="flex items-center space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2.5 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  {isSaving ? 'Gravando dados...' : 'Salvar Ordem de Serviço'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINT-READY PREVIEW DIALOG MODAL */}
      {isPreviewOpen && previewOs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-3xl max-h-[92vh] overflow-hidden border border-slate-250 flex flex-col">
            
            {/* Preview Header */}
            <div className="flex items-center justify-between p-5 bg-slate-50 border-b border-slate-150">
              <div className="flex items-center space-x-2.5">
                <Printer size={18} className="text-sky-500" />
                <h3 className="text-sm font-extrabold text-slate-900">Pré-visualização do Recibo da OS: {previewOs.numero}</h3>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleDownloadPdf(previewOs)}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-[11px] px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center space-x-1"
                >
                  <Download size={13} />
                  <span>Download PDF</span>
                </button>
                <button 
                  onClick={() => setIsPreviewOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Scrollable Printable Document Area */}
            <div className="flex-1 overflow-y-auto p-8 font-sans text-slate-800 space-y-6" id="printable-area-os">
              
              {/* Document Header Panel */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-slate-50 border border-slate-200 rounded-xl gap-4">
                <div>
                  <h4 className="text-lg font-black text-slate-900 tracking-tight">{empresa.nomeFantasia.toUpperCase()}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{empresa.razaoSocial || 'Assistência Técnica Especializada'}</p>
                  <p className="text-[10px] text-slate-400 mt-1">CNPJ: {empresa.cnpj || 'N/A'} | Tel: {empresa.telefone || 'N/A'}</p>
                </div>
                <div className="bg-sky-50 border border-sky-100 p-3 rounded-xl text-right self-stretch sm:self-auto flex flex-col justify-center">
                  <span className="text-[9px] font-bold text-sky-700 uppercase tracking-widest">ORDEM DE SERVIÇO</span>
                  <h3 className="text-base font-black text-sky-600 font-mono mt-0.5">{previewOs.numero}</h3>
                  <span className="text-[10px] font-bold text-slate-500 font-mono mt-1">Data: {formatDateBR(previewOs.dataEntrada)}</span>
                </div>
              </div>

              {/* Status and dates indicators */}
              <div className="grid grid-cols-3 gap-3 text-center py-2 px-3 bg-slate-100/55 rounded-xl border border-slate-150">
                <div className="text-left">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Data de Entrada</span>
                  <p className="text-xs font-bold text-slate-700 font-mono mt-0.5">{formatDateBR(previewOs.dataEntrada)}</p>
                </div>
                <div className="text-left">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Previsão de Entrega</span>
                  <p className="text-xs font-bold text-sky-600 font-mono mt-0.5">{formatDateBR(previewOs.dataPrevista)}</p>
                </div>
                <div className="text-right">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Situação da OS</span>
                  <span className={`inline-block text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border mt-0.5 ${getStatusStyle(previewOs.situacao)}`}>
                    {previewOs.situacao}
                  </span>
                </div>
              </div>

              {/* Section: Cliente details */}
              <div className="space-y-2">
                <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">1. Dados do Cliente</h5>
                <div className="border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50/20 text-xs">
                  <div>
                    <span className="font-extrabold text-slate-450 uppercase text-[9px] tracking-wider block">Nome completo</span>
                    <p className="font-black text-slate-800 mt-0.5">{previewOs.clienteNome}</p>
                  </div>
                  <div>
                    <span className="font-extrabold text-slate-450 uppercase text-[9px] tracking-wider block">Documento CPF/CNPJ</span>
                    <p className="font-bold text-slate-700 mt-0.5 font-mono">{previewOs.clienteCpfCnpj || 'Não cadastrado'}</p>
                  </div>
                  <div>
                    <span className="font-extrabold text-slate-450 uppercase text-[9px] tracking-wider block">Telefone de contato</span>
                    <p className="font-semibold text-slate-700 mt-0.5">{previewOs.clienteTelefone || 'N/A'}</p>
                  </div>
                  <div className="overflow-hidden min-w-0">
                    <span className="font-extrabold text-slate-450 uppercase text-[9px] tracking-wider block">E-mail</span>
                    <p className="font-semibold text-slate-700 mt-0.5 truncate max-w-full" title={previewOs.clienteEmail || 'N/A'}>
                      {previewOs.clienteEmail || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Section: Equipamento details */}
              <div className="space-y-2">
                <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">2. Dados do Equipamento</h5>
                <div className="border border-slate-200 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50/20 text-xs">
                  <div>
                    <span className="font-extrabold text-slate-450 uppercase text-[9px] tracking-wider block">Marca</span>
                    <p className="font-extrabold text-slate-800 mt-0.5">{previewOs.equipamentoMarca}</p>
                  </div>
                  <div>
                    <span className="font-extrabold text-slate-450 uppercase text-[9px] tracking-wider block">Modelo</span>
                    <p className="font-extrabold text-slate-800 mt-0.5">{previewOs.equipamentoModelo}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="font-extrabold text-slate-450 uppercase text-[9px] tracking-wider block">Número de Série (S/N)</span>
                    <p className="font-bold text-slate-700 mt-0.5 font-mono">{previewOs.equipamentoSerialNumber || 'Não Informado'}</p>
                  </div>
                  <div>
                    <span className="font-extrabold text-slate-450 uppercase text-[9px] tracking-wider block">Qtd de Baterias</span>
                    <p className="font-bold text-slate-700 mt-0.5 font-mono">{previewOs.equipamentoQtdeBaterias}</p>
                  </div>
                  <div className="col-span-2 md:col-span-3">
                    <span className="font-extrabold text-slate-450 uppercase text-[9px] tracking-wider block">Acessórios Deixados</span>
                    <p className="font-semibold text-slate-700 mt-0.5 truncate" title={previewOs.equipamentoAcessorios}>
                      {previewOs.equipamentoAcessorios || 'Nenhum'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Section: Defeito e Diagnostico */}
              <div className="space-y-2">
                <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">3. Descrição de Problema & Diagnóstico</h5>
                <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/10 text-xs">
                  <div>
                    <span className="font-bold text-slate-400 uppercase text-[9px] tracking-wider block">Defeito Informado pelo Cliente:</span>
                    <p className="font-medium text-slate-800 mt-1 leading-relaxed bg-slate-100/50 p-2.5 rounded-xl border border-slate-150">
                      {previewOs.defeitoRelatado || 'Nenhum relato descrito.'}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
                    <div>
                      <span className="font-bold text-slate-400 uppercase text-[9px] tracking-wider block">Diagnóstico de Causa:</span>
                      <p className="font-semibold text-slate-850 mt-1 italic">{previewOs.diagnosticoCausa || 'Aguardando avaliação.'}</p>
                    </div>
                    <div>
                      <span className="font-bold text-slate-400 uppercase text-[9px] tracking-wider block">Testes Realizados:</span>
                      <p className="font-semibold text-slate-850 mt-1 italic">{previewOs.diagnosticoTestes || 'Sem testes descritos.'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section: Serviços e Peças Substituídas */}
              <div className="space-y-2">
                <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">4. Detalhes de Reparos & Peças</h5>
                <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/10 text-xs">
                  <div>
                    <span className="font-bold text-slate-400 uppercase text-[9px] tracking-wider block">Serviços Executados:</span>
                    <p className="font-medium text-slate-800 mt-1 leading-relaxed bg-slate-100/50 p-2.5 rounded-xl border border-slate-150">
                      {previewOs.servicosExecutados || 'Nenhum reparo descrito.'}
                    </p>
                  </div>

                  {/* Replaced Parts Table preview */}
                  <div className="pt-2">
                    <span className="font-bold text-slate-450 uppercase text-[9px] tracking-wider block mb-2">Peças de Reposição Utilizadas:</span>
                    {(!previewOs.pecasSubstituidas || previewOs.pecasSubstituidas.length === 0) ? (
                      <p className="text-[10px] text-slate-450 italic">Nenhuma peça trocada registrada nesta OS.</p>
                    ) : (
                      <div className="border border-slate-150 rounded-xl overflow-hidden bg-white">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 font-extrabold text-slate-500 uppercase text-[8px] tracking-wider border-b border-slate-150">
                            <tr>
                              <th className="p-2">Nome da Peça</th>
                              <th className="p-2 text-center w-16">Qtd</th>
                              <th className="p-2 text-right w-24">Valor Unit.</th>
                              <th className="p-2 text-right w-24">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                            {previewOs.pecasSubstituidas.map((p, idx) => (
                              <tr key={idx}>
                                <td className="p-2 font-semibold text-slate-800">{p.nome}</td>
                                <td className="p-2 text-center font-mono">{p.quantidade}</td>
                                <td className="p-2 text-right font-mono">{formatCurrency(p.valor)}</td>
                                <td className="p-2 text-right font-mono font-bold text-slate-900">{formatCurrency(p.quantidade * p.valor)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Grid 2-columns: Financial Details & Warranty details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Warranty */}
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/30 text-xs flex flex-col justify-between">
                  <div>
                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">5. Termos de Garantia</h5>
                    <p className="font-bold text-slate-700">Prazo: <span className="text-sky-600 font-black">{previewOs.garantiaPrazo || 'Sem garantia'}</span></p>
                    <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                      {previewOs.garantiaObservacoes || 'Nenhuma observação informada.'}
                    </p>
                  </div>
                  <div className="mt-3.5 pt-2 border-t border-slate-100 text-[10px] text-slate-400">
                    <p>Estado estético: {previewOs.obsEstadoEstetico || 'Não relatado'}</p>
                    {previewOs.obsAdicionais && <p className="mt-0.5">Nota: {previewOs.obsAdicionais}</p>}
                  </div>
                </div>

                {/* Values Panel */}
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 text-xs space-y-2">
                  <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1.5 mb-2">6. Valores e Totais</h5>
                  
                  <div className="flex justify-between font-medium text-slate-600">
                    <span>Total em Peças:</span>
                    <span className="font-mono">{formatCurrency(previewOs.valorPecas)}</span>
                  </div>
                  <div className="flex justify-between font-medium text-slate-600">
                    <span>Mão de Obra / Reparos:</span>
                    <span className="font-mono">{formatCurrency(previewOs.valorMaoDeObra)}</span>
                  </div>
                  <div className="flex justify-between font-medium text-slate-600">
                    <span>Desconto Concedido:</span>
                    <span className="font-mono text-rose-600">- {formatCurrency(previewOs.valorDesconto)}</span>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-slate-200 text-sm font-black text-slate-900 bg-emerald-50/60 p-2 rounded-xl">
                    <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-widest">Valor Final a Pagar:</span>
                    <span className="font-mono text-base text-emerald-600">{formatCurrency(previewOs.valorTotal)}</span>
                  </div>
                </div>
              </div>

              {/* Responsibles indicators */}
              <div className="grid grid-cols-3 gap-4 border border-slate-200 rounded-xl p-3 bg-slate-50/40 text-[10px] font-medium text-slate-500">
                <div>
                  <span className="font-bold text-slate-400 uppercase tracking-wider block">Recebido por:</span>
                  <span className="text-slate-700 font-bold mt-0.5 block">{previewOs.responsavelRecebido || 'N/A'}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-400 tracking-wider block uppercase">Técnico Resp:</span>
                  <span className="text-slate-700 font-bold mt-0.5 block">{previewOs.responsavelTecnico || 'N/A'}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-400 tracking-wider block uppercase">Entregue por:</span>
                  <span className="text-slate-700 font-bold mt-0.5 block">{previewOs.responsavelEntregue || 'N/A'}</span>
                </div>
              </div>

              {/* Signature section */}
              <div className="grid grid-cols-2 gap-8 pt-10 pb-4 text-center text-[10px] text-slate-400 font-medium">
                <div className="space-y-1">
                  <div className="border-b border-slate-300 w-10/12 mx-auto" />
                  <span>Assinatura do Técnico / Empresa</span>
                </div>
                <div className="space-y-1">
                  <div className="border-b border-slate-300 w-10/12 mx-auto" />
                  <span>Assinatura do Cliente</span>
                </div>
              </div>
            </div>

            {/* Print Footer Controls */}
            <div className="p-4 bg-slate-50 border-t border-slate-150 flex items-center justify-end space-x-3">
              <button
                onClick={() => setIsPreviewOpen(false)}
                className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Fechar Visualização
              </button>
              <button
                onClick={() => handleDownloadPdf(previewOs)}
                className="px-5 py-2 bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center space-x-2"
              >
                <Download size={14} />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
