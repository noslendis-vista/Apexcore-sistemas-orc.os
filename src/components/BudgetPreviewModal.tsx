import React, { useState, useEffect } from 'react';
import { Orcamento, CompanySettings } from '../types';
import { X, Download, Printer, MapPin, Mail, Phone, Calendar, FileCheck2, Eye, FileCode2 } from 'lucide-react';
import { motion } from 'motion/react';
import { obterOrcamentoPDF, gerarOrcamentoPDF } from '../utils/pdfGenerator';

interface BudgetPreviewModalProps {
  orcamento: Orcamento;
  empresa: CompanySettings;
  onClose: () => void;
}

export default function BudgetPreviewModal({ orcamento, empresa, onClose }: BudgetPreviewModalProps) {
  const [viewMode, setViewMode] = useState<'pdf' | 'simulado'>('pdf');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  const handleDownload = () => {
    gerarOrcamentoPDF(orcamento, empresa);
  };

  useEffect(() => {
    try {
      const doc = obterOrcamentoPDF(orcamento, empresa);
      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } catch (e) {
      console.error("Erro ao gerar PDF ao vivo:", e);
    }
  }, [orcamento, empresa]);

  const formattedDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('pt-BR');
    } catch (_) {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-center items-center p-2 sm:p-4 overflow-y-auto select-text" id="budget-preview-modal">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white border border-slate-200 rounded-3xl w-full max-w-4xl shadow-2xl flex flex-col h-[90vh] overflow-hidden relative"
      >
        {/* MODAL HEADER CONTROLS (Strict Light Theme) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-3 border-b border-slate-200 bg-slate-50 gap-3 flex-shrink-0">
          <div className="flex items-center space-x-2">
            <span className="p-1 px-2 bg-sky-100 border border-sky-200 text-sky-700 rounded-md text-[10px] font-black tracking-widest uppercase">
              Visualização Prévia
            </span>
            <span className="text-slate-800 font-bold text-xs sm:text-sm">
              Proposta #{orcamento.numero} • {orcamento.clienteNome}
            </span>
          </div>

          {/* Toggle para alternar entre PDF original e Ficha técnica */}
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/60">
            <button
              type="button"
              onClick={() => setViewMode('pdf')}
              className={`flex items-center space-x-1 px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                viewMode === 'pdf' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/20' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Eye size={13} />
              <span>Visualização PDF</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('simulado')}
              className={`flex items-center space-x-1 px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                viewMode === 'simulado' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/20' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileCode2 size={13} />
              <span>Ficha Pronta</span>
            </button>
          </div>

          <div className="flex items-center space-x-2 self-end sm:self-auto">
            <button
              onClick={handleDownload}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-black transition active:scale-95 cursor-pointer shadow-sm"
            >
              <Download size={13} />
              <span className="hidden sm:inline">Baixar PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 bg-slate-200/50 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-xl transition cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* MODAL BODY (Strict Light Theme) */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 bg-slate-100 flex justify-center">
          {viewMode === 'pdf' ? (
            pdfUrl ? (
              <iframe
                src={`${pdfUrl}#toolbar=1&navpanes=0`}
                className="w-full h-full min-h-[50vh] sm:min-h-[60vh] rounded-2xl border border-slate-200 bg-white shadow-inner"
                title="Preview PDF"
              />
            ) : (
              <div className="w-full flex flex-col items-center justify-center space-y-2 py-20 text-slate-500 bg-white rounded-2xl border border-slate-200">
                <div className="w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-medium">Carregando visualização do PDF...</span>
              </div>
            )
          ) : (
            /* SIMULATED PRINT SHEET (A4 STYLE - Force Light Theme Layout) */
            <div className="bg-white text-slate-800 w-full max-w-3xl p-4 sm:p-8 rounded-2xl shadow-lg border border-slate-200 flex flex-col space-y-6 text-xs sm:text-sm leading-relaxed self-start relative">
              {/* Watermark */}
              {empresa.logo && !empresa.logoDesabilitada && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <img 
                    src={empresa.logo} 
                    alt="Watermark" 
                    className="opacity-[0.11] w-[376px] h-auto object-contain" 
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
              
              {/* 1. EMITENTE HEADER (Logo + Info) */}
              <div className="flex flex-col sm:flex-row justify-between items-start border-b border-slate-100 pb-5 gap-4 z-10">
                <div className="flex items-center space-x-3.5">
                  {/* LOGO Header */}
                  <div className="w-[116.56px] h-[70.5px] rounded-lg border border-slate-100 flex items-center justify-center overflow-hidden bg-white p-1 flex-shrink-0">
                    {empresa.logo && !empresa.logoDesabilitada ? (
                      <img src={empresa.logo} alt="Logo Empresa" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="text-[10px] text-slate-400 font-extrabold uppercase">Logo</span>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="font-extrabold text-slate-900 text-base sm:text-lg tracking-tight uppercase">
                      {empresa.razaoSocial || empresa.nomeFantasia}
                    </h3>
                    {empresa.nomeFantasia && empresa.nomeFantasia !== empresa.razaoSocial && (
                      <p className="text-[11px] text-slate-500 font-medium">Nome Fantasia: {empresa.nomeFantasia}</p>
                    )}
                    <p className="text-[10px] text-slate-400 font-semibold">CNPJ: {empresa.cnpj}</p>
                  </div>
                </div>

                <div className="text-left sm:text-right text-[10px] sm:text-xs text-slate-500 space-y-0.5 font-medium">
                  <p className="flex sm:justify-end items-center gap-1">
                    <MapPin size={11} className="text-slate-400" />
                    <span>{empresa.endereco}</span>
                  </p>
                  <p className="flex sm:justify-end items-center gap-1 max-w-full overflow-hidden">
                    <Mail size={11} className="text-slate-400 flex-shrink-0" />
                    <span className="truncate max-w-[160px] sm:max-w-[240px] block sm:inline-block" title={empresa.email}>{empresa.email}</span>
                  </p>
                  <p className="flex sm:justify-end items-center gap-1">
                    <Phone size={11} className="text-slate-400" />
                    <span>{empresa.telefone}</span>
                  </p>
                  {empresa.cep && <p className="text-[10px] text-slate-400 font-semibold">CEP: {empresa.cep}</p>}
                </div>
              </div>

              {/* 2. ORÇAMENTO IDENTIFICATION BAR (Clean Text - Borders/Boxes Removed) */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <div>
                  <span className="text-[9px] font-black text-sky-600 tracking-widest uppercase mb-0.5 block">Documento de Orçamento</span>
                  <h4 className="text-slate-900 font-bold text-sm sm:text-base">Número do orçamento: #{orcamento.numero}</h4>
                </div>
                <div className="text-[11px] text-slate-500 text-left sm:text-right font-medium">
                  <p className="flex items-center gap-1 sm:justify-end">
                    <Calendar size={12} className="text-slate-400" />
                    <span>Gerado em: {formattedDate(orcamento.dataCriacao)}</span>
                  </p>
                  <p className="text-[10px] text-slate-400">Validade comercial: 15 dias</p>
                </div>
              </div>

              {/* 3. DESTINATÁRIO (CLIENTE) DETAILS */}
              <div className="space-y-2">
                <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center space-x-1.5">
                  <span className="w-1.5 h-3 bg-slate-800 rounded-sm" />
                  <span>Dados do Cliente / Solicitante</span>
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-600 font-medium">
                  <div>
                    <span className="text-slate-400 font-semibold">Nome/Empresa:</span>
                    <span className="text-slate-850 pl-1.5 block sm:inline font-bold text-slate-800">{orcamento.clienteNome}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold">Documento (CPF/CNPJ):</span>
                    <span className="text-slate-850 pl-1.5 block sm:inline text-slate-800">{orcamento.clienteDocumento}</span>
                  </div>
                  <div className="overflow-hidden min-w-0 max-w-full">
                    <span className="text-slate-400 font-semibold">E-mail de Contato:</span>
                    <span className="text-slate-850 pl-1.5 block sm:inline text-slate-850 truncate max-w-full" title={orcamento.clienteEmail}>{orcamento.clienteEmail}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold">Endereço Completo:</span>
                    <span className="text-slate-850 pl-1.5 block sm:inline text-slate-800 leading-normal">{orcamento.clienteEndereco}</span>
                  </div>
                </div>
              </div>

              {/* 4. ITENS DO ORÇAMENTO TABLE */}
              <div className="space-y-2">
                <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wider border-b border-slate-100 pb-1.5 flex items-center space-x-1.5">
                  <span className="w-1.5 h-3 bg-slate-800 rounded-sm" />
                  <span>Detalhamento dos Itens de Peças e Serviços</span>
                </h5>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-black text-[10px] uppercase tracking-wider">
                        <th className="py-2.5 px-3 rounded-l-lg text-center w-8">#</th>
                        <th className="py-2.5 px-3">Especificações do Item</th>
                        <th className="py-2.5 px-2 text-center">Qtd</th>
                        <th className="py-2.5 px-3 text-right">Unitário</th>
                        <th className="py-2.5 px-3 text-right rounded-r-lg">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150 font-medium text-slate-700">
                      {orcamento.items.map((item, idx) => (
                        <tr key={item.id || idx} className="hover:bg-slate-50/55">
                          <td className="py-3 px-3 text-center text-slate-400 text-[10px]">{idx + 1}</td>
                          <td className="py-3 px-3 space-y-0.5">
                            <p className="font-bold text-slate-800">{item.nome}</p>
                            <p className="text-[10px] text-slate-400 uppercase tracking-tight">
                              {item.marca && `Marca: ${item.marca}`}
                              {item.modelo && ` • Modelo: ${item.modelo}`}
                              {item.tipoServico && ` • Serviço: ${item.tipoServico}`}
                              {item.condicao && ` • Condição: ${item.condicao}`}
                              {` • Valor: ${item.precoUnitario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`}
                            </p>
                          </td>
                          <td className="py-3 px-2 text-center text-slate-800 font-bold">{item.quantidade}</td>
                          <td className="py-3 px-3 text-right text-slate-600">
                            {item.precoUnitario.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-slate-900">
                            {(item.quantidade * item.precoUnitario).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 5. TOTALS AND METRICS BOX (Clean Text - Borders/Boxes Removed and Valor total Renamed) */}
              <div className="flex flex-col sm:flex-row justify-between items-stretch gap-4">
                <div className="flex-1 bg-slate-50 border border-slate-100 p-3 sm:p-4 rounded-xl space-y-1.5 font-medium">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Condições Comerciais</span>
                  <p className="text-xs text-slate-600">
                    <strong className="text-slate-800">Tempo de Garantia:</strong> {orcamento.tempoGarantia}
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong className="text-slate-800">Prazo de Execução/Entrega:</strong> <strong className="font-extrabold text-slate-900">{orcamento.tempoExecucao}</strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong className="text-slate-800">Condições de Pagamento:</strong> {orcamento.condicoesPagamento}
                  </p>
                </div>

                <div className="flex flex-col justify-center items-end text-right px-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Valor total</span>
                  <p className="text-[10px] text-slate-400 mb-1">Todas as taxas, impostos e fretes inclusos</p>
                  <h4 className="text-xl sm:text-2xl font-black text-slate-900">
                    R$ {orcamento.valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </h4>
                </div>
              </div>

              {/* 6. CORPO DE DETALHES DE OBSERVAÇÃO */}
              {orcamento.observacoes && (
                <div className="p-3 bg-amber-50 border border-amber-100 text-amber-900 font-medium rounded-xl text-[11px] leading-relaxed space-y-1">
                  <strong className="text-xs block text-slate-700 uppercase tracking-wider">Laudo do Equipamento / Detalhes de Diagnóstico:</strong>
                  <p className="text-amber-800 whitespace-pre-wrap">{orcamento.observacoes}</p>
                </div>
              )}

              {/* 7. ASSINATURAS (SIGNATURE LINES FOR LEGAL ISSUES - Clean Date Removed) */}
              <div className="grid grid-cols-2 gap-8 pt-12 text-center text-[10px] sm:text-xs">
                <div className="space-y-1.5">
                  <div className="border-t border-slate-300 w-full pt-1.5 font-semibold text-slate-600">
                    {empresa.razaoSocial || empresa.nomeFantasia}
                  </div>
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Emitente Autorizado</span>
                </div>
                <div className="space-y-1.5">
                  <div className="border-t border-slate-300 w-full pt-1.5 font-semibold text-slate-600">
                    {orcamento.clienteNome}
                  </div>
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider font-bold">Cliente</span>
                </div>
              </div>

              {/* FOOTER */}
              <div className="text-center text-[9px] text-slate-400 uppercase tracking-widest font-bold pt-4 border-t border-slate-50 flex items-center justify-center space-x-1.5">
                <FileCheck2 size={12} className="text-sky-500" />
                <span>Apex Core Sistemas • Impressão Certificada</span>
              </div>

            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="flex justify-between items-center px-6 py-4 border-t border-slate-200 bg-slate-50 flex-shrink-0">
          <button
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition border border-slate-200 cursor-pointer shadow-sm"
          >
            <Printer size={14} />
            <span>Imprimir Direto</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-sm"
          >
            Fechar Visualização
          </button>
        </div>
      </motion.div>
    </div>
  );
}
