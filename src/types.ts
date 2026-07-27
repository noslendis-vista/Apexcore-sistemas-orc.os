export interface CompanySettings {
  nomeFantasia: string;
  razaoSocial: string;
  cnpj: string;
  endereco: string;
  cep: string;
  email: string;
  telefone: string;
  logo: string; // Base64 data URL
  numeroInicial?: number; // Starting serial code (e.g., 1 by default)
  logoDesabilitada?: boolean; // Flag to enable/disable logo globally
}

export interface Cliente {
  id: string;
  nome: string;
  cpfCnpj: string;
  endereco: string;
  email: string;
  inscricaoEstadual: string;
  rg: string;
  telefone?: string;
  cep?: string;
  rua?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
}

export interface Produto {
  id: string;
  nome: string;
  marca: string;
  modelo: string;
  condicao: 'Novo' | 'Seminovo' | 'Usado' | 'Recondicionado';
  ncm: string;
  valor?: number;
  tipo?: 'Produto' | 'Servico';
  descricao?: string;
  tipoServico?: string;
}

export interface OrcamentoItem {
  id: string; // unique item id inside budgeting table
  produtoId: string; // references registered product or empty if manual
  nome: string;
  marca: string;
  modelo: string;
  condicao: 'Novo' | 'Seminovo' | 'Usado' | 'Recondicionado';
  ncm: string;
  quantidade: number;
  precoUnitario: number;
  tipo?: 'Produto' | 'Servico';
  tipoServico?: string;
}

export interface Orcamento {
  id: string;
  numero: string; // sequential code e.g. "1001"
  clienteId: string;
  clienteNome: string;
  clienteDocumento: string;
  clienteEndereco: string;
  clienteEmail: string;
  clienteTelefone?: string;
  items: OrcamentoItem[];
  tempoGarantia: string;
  tempoExecucao: string;
  condicoesPagamento: string;
  descricaoPermuta?: string;
  observacoes: string;
  dataCriacao: string;
  valorTotal: number;
}

export interface PecaSubstituida {
  nome: string;
  quantidade: number;
  valor: number;
}

export interface OrdemServico {
  id: string;
  numero: string; // e.g. "1001" or "OS-1001"
  dataEntrada: string;
  dataPrevista: string;
  
  // Dados do cliente
  clienteId: string;
  clienteNome: string;
  clienteCpfCnpj: string;
  clienteTelefone: string;
  clienteWhatsapp: string;
  clienteEmail: string;

  // Equipamento
  equipamentoMarca: string;
  equipamentoModelo: string;
  equipamentoSerialNumber: string;
  equipamentoControleRemoto: string; // modelo/S/N
  equipamentoAcessorios: string;
  equipamentoQtdeBaterias: number;
  equipamentoCarregador?: boolean;
  equipamentoHelices?: boolean;
  equipamentoProtetorGimbal?: boolean;
  equipamentoCase?: boolean;
  equipamentoCartaoMemoria?: boolean;
  equipamentoHubCarga?: boolean;
  equipamentoCaboUsb?: boolean;
  equipamentoAeronave?: boolean;
  equipamentoBateria?: boolean;
  equipamentoItensAdicionais?: string[];

  // Defeito informado pelo cliente
  defeitoRelatado: string;

  // Diagnóstico técnico
  diagnosticoCausa: string;
  diagnosticoTestes: string;

  // Serviços executados
  servicosExecutados: string;

  // Peças substituídas
  pecasSubstituidas: PecaSubstituida[];

  // Valores
  valorPecas: number;
  valorMaoDeObra: number;
  valorDesconto: number;
  valorTotal: number;

  // Garantia
  garantiaPrazo: string;
  garantiaObservacoes: string;

  // Observações gerais
  obsEstadoEstetico: string;
  obsAdicionais: string;

  // Situação da OS
  situacao: 'Aguardando diagnóstico' | 'Aguardando aprovação' | 'Em reparo' | 'Aguardando peça' | 'Pronto para retirada' | 'Entregue' | 'Cancelada';

  // Responsáveis
  responsavelTecnico: string;
  responsavelRecebido: string;
  responsavelEntregue: string;

  // Metadata
  dataCriacao: string;
  dataAlteracao: string;
}
