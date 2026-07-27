import React from 'react';
import { motion } from 'motion/react';
import { 
  TrendingUp, 
  Wrench, 
  Clock, 
  Percent, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  UserCheck, 
  ChevronRight,
  ShieldCheck,
  Calendar
} from 'lucide-react';
import { Orcamento, OrdemServico } from '../types';

interface DashboardProps {
  orcamentos: Orcamento[];
  ordensServico: OrdemServico[];
  onTabChange: (tab: string) => void;
  userName?: string;
}

export default function Dashboard({ orcamentos, ordensServico, onTabChange, userName }: DashboardProps) {
  // KPI Calculations
  const faturamentoTotal = orcamentos.reduce((acc, curr) => acc + (curr.valorTotal || 0), 0);
  
  const dronesEmManutencao = ordensServico.filter(
    os => os.situacao === 'Em reparo' || os.situacao === 'Aguardando diagnóstico'
  ).length;

  const aguardandoPecas = ordensServico.filter(
    os => os.situacao === 'Aguardando peça'
  ).length;

  const taxaConversao = orcamentos.length > 0 
    ? (ordensServico.length / orcamentos.length) * 100 
    : 0;

  // OS Status Distribution Calculations
  const statusCounts = ordensServico.reduce((acc, curr) => {
    acc[curr.situacao] = (acc[curr.situacao] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusConfig = [
    { label: 'Aguardando diagnóstico', key: 'Aguardando diagnóstico', color: 'bg-amber-500', text: 'text-amber-700', barColor: 'bg-amber-400', hoverColor: 'hover:bg-amber-50' },
    { label: 'Aguardando aprovação', key: 'Aguardando aprovação', color: 'bg-indigo-500', text: 'text-indigo-700', barColor: 'bg-indigo-400', hoverColor: 'hover:bg-indigo-50' },
    { label: 'Em reparo', key: 'Em reparo', color: 'bg-sky-500', text: 'text-sky-700', barColor: 'bg-sky-400', hoverColor: 'hover:bg-sky-50' },
    { label: 'Aguardando peça', key: 'Aguardando peça', color: 'bg-rose-500', text: 'text-rose-700', barColor: 'bg-rose-400', hoverColor: 'hover:bg-rose-50' },
    { label: 'Pronto para retirada', key: 'Pronto para retirada', color: 'bg-teal-500', text: 'text-teal-700', barColor: 'bg-teal-400', hoverColor: 'hover:bg-teal-50' },
    { label: 'Entregue', key: 'Entregue', color: 'bg-emerald-500', text: 'text-emerald-700', barColor: 'bg-emerald-400', hoverColor: 'hover:bg-emerald-50' },
    { label: 'Cancelada', key: 'Cancelada', color: 'bg-slate-400', text: 'text-slate-600', barColor: 'bg-slate-350', hoverColor: 'hover:bg-slate-100/50' },
  ];

  const totalOS = ordensServico.length;

  // Format currency helper
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(val);
  };

  // Stagger animation containers
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 100 } }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto" id="dashboard-tab">
      {/* Welcome Banner */}
      <div className="bg-slate-900 rounded-3xl p-6 md:p-8 text-white relative overflow-hidden shadow-md">
        <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-15 hidden md:block pointer-events-none">
          <svg className="w-full h-full text-sky-500" viewBox="0 0 100 100" preserveAspectRatio="none" fill="currentColor">
            <path d="M0,100 C30,40 70,60 100,0 L100,100 Z" />
          </svg>
        </div>
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center space-x-2 bg-sky-500/20 text-sky-300 px-3 py-1 rounded-full text-xs font-semibold tracking-wide">
            <ShieldCheck size={14} />
            <span>Painel Administrativo Apex Core</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white truncate max-w-full" title={userName || 'Operador'}>
            Olá, {userName || 'Operador'}!
          </h1>
          <p className="text-slate-300 text-sm max-w-xl">
            Acompanhe a saúde financeira da sua oficina, o status de manutenção das aeronaves e otimize os fluxos de trabalho em tempo real.
          </p>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {/* KPI 1: Faturamento */}
        <motion.div 
          variants={itemVariants}
          onClick={() => onTabChange('orcamentos')}
          className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-slate-200 transition-all duration-300 cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Faturamento Emitido</span>
            <div className="bg-emerald-50 text-emerald-600 p-2.5 rounded-xl group-hover:bg-emerald-100 transition-colors">
              <TrendingUp size={20} />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight group-hover:text-emerald-600 transition-colors">
              {formatCurrency(faturamentoTotal)}
            </h2>
            <div className="flex items-center space-x-1.5 mt-2 text-[11px] text-slate-400">
              <span className="font-bold text-emerald-600">{orcamentos.length}</span>
              <span>orçamentos emitidos</span>
            </div>
          </div>
        </motion.div>

        {/* KPI 2: Drones em Manutenção */}
        <motion.div 
          variants={itemVariants}
          onClick={() => onTabChange('ordens')}
          className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-slate-200 transition-all duration-300 cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Drones em Manutenção</span>
            <div className="bg-sky-50 text-sky-600 p-2.5 rounded-xl group-hover:bg-sky-100 transition-colors">
              <Wrench size={20} />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight group-hover:text-sky-600 transition-colors">
              {dronesEmManutencao}
            </h2>
            <div className="flex items-center space-x-1.5 mt-2 text-[11px] text-slate-400">
              <span>Aguardando reparo ou diagnóstico</span>
            </div>
          </div>
        </motion.div>

        {/* KPI 3: Aguardando Peças */}
        <motion.div 
          variants={itemVariants}
          onClick={() => onTabChange('ordens')}
          className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-slate-200 transition-all duration-300 cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Aguardando Peças</span>
            <div className="bg-amber-50 text-amber-600 p-2.5 rounded-xl group-hover:bg-amber-100 transition-colors">
              <Clock size={20} />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight group-hover:text-amber-600 transition-colors">
              {aguardandoPecas}
            </h2>
            <div className="flex items-center space-x-1.5 mt-2 text-[11px] text-slate-400">
              <span>Dependem de fornecedores</span>
            </div>
          </div>
        </motion.div>

        {/* KPI 4: Taxa de Conversão */}
        <motion.div 
          variants={itemVariants}
          className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-slate-200 transition-all duration-300 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Taxa de Conversão</span>
            <div className="bg-indigo-50 text-indigo-600 p-2.5 rounded-xl">
              <Percent size={20} />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">
              {taxaConversao.toFixed(1)}%
            </h2>
            <div className="flex items-center space-x-1.5 mt-2 text-[11px] text-slate-400">
              <span>Relação Orçamentos vs O.S.</span>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Main Stats Panel - Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Distribution Chart (Pure Tailwind CSS) */}
        <div className="lg:col-span-2 bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-bold text-slate-800">Status das Ordens de Serviço</h3>
                <p className="text-xs text-slate-400 mt-0.5">Distribuição atual de todas as {totalOS} OS cadastradas</p>
              </div>
              <span className="text-[10px] bg-slate-50 text-slate-500 px-2 py-1 rounded font-bold uppercase tracking-wider border border-slate-100">
                Gráfico de Status
              </span>
            </div>

            {totalOS === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50 p-4 text-center">
                <AlertTriangle className="text-slate-300 w-10 h-10 mb-2 animate-pulse" />
                <p className="text-slate-400 text-xs font-bold">Nenhuma Ordem de Serviço encontrada</p>
                <p className="text-[10px] text-slate-400 max-w-xs mt-1">Cadastre novas OS para visualizar a distribuição gráfica neste painel.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {statusConfig.map(status => {
                  const count = statusCounts[status.key] || 0;
                  const pct = totalOS > 0 ? (count / totalOS) * 100 : 0;
                  
                  return (
                    <div 
                      key={status.key} 
                      className={`p-2.5 rounded-xl border border-transparent hover:border-slate-100 transition-colors group/row ${status.hoverColor}`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                        <div className="flex items-center space-x-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${status.color}`} />
                          <span className="text-slate-700">{status.label}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-slate-800 font-extrabold">{count}</span>
                          <span className="text-slate-400 text-[10px] font-medium">({pct.toFixed(0)}%)</span>
                        </div>
                      </div>
                      
                      {/* Bar Container */}
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 1, ease: 'easeOut' }}
                          className={`h-full rounded-full transition-all duration-300 ${status.barColor}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Quick Summary / Insights */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-800">Resumo de Atividades</h3>
              <p className="text-xs text-slate-400 mt-0.5">Indicadores chave de produtividade</p>
            </div>

            <div className="space-y-3.5">
              {/* Insight 1: Ticket Médio de OS */}
              <div className="flex items-start space-x-3.5 p-3 rounded-xl bg-slate-50 border border-slate-100/50">
                <div className="bg-sky-50 text-sky-600 p-2 rounded-lg mt-0.5">
                  <TrendingUp size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-700">Ticket Médio das OS</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {ordensServico.length > 0 ? (
                      <span className="font-extrabold text-slate-800">
                        {formatCurrency(
                          ordensServico.reduce((acc, curr) => acc + (curr.valorTotal || 0), 0) / ordensServico.length
                        )}
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">Nenhuma OS emitida</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Insight 2: Total de Clientes */}
              <div className="flex items-start space-x-3.5 p-3 rounded-xl bg-slate-50 border border-slate-100/50">
                <div className="bg-indigo-50 text-indigo-600 p-2 rounded-lg mt-0.5">
                  <UserCheck size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-700">Conversão de Orçamentos</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Total de <span className="font-bold text-indigo-700">{orcamentos.length}</span> propostas emitidas. Força comercial ativa.
                  </p>
                </div>
              </div>

              {/* Insight 3: Drones Entregues */}
              <div className="flex items-start space-x-3.5 p-3 rounded-xl bg-slate-50 border border-slate-100/50">
                <div className="bg-emerald-50 text-emerald-600 p-2 rounded-lg mt-0.5">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-700">Drones Entregues (Sucesso)</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    <span className="font-extrabold text-emerald-700">
                      {ordensServico.filter(os => os.situacao === 'Entregue').length}
                    </span>{' '}
                    aeronaves devolvidas aos clientes com manutenção concluída.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <button 
            onClick={() => onTabChange('ordens')}
            className="w-full mt-6 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition active:scale-98 cursor-pointer"
          >
            <span>Gerenciar Ordens de Serviço</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
