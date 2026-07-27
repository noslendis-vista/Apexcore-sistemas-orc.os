import { CompanySettings, Cliente, Produto, Orcamento } from '../types';

// Configuração inicial padrão da empresa do usuário (sem logo definida até que o usuário faça o upload)
export const INITIAL_COMPANY_SETTINGS: CompanySettings = {
  nomeFantasia: 'Sua Empresa',
  razaoSocial: '',
  cnpj: '',
  endereco: '',
  cep: '',
  email: '',
  telefone: '',
  logo: ''
};

export const INITIAL_CLIENTS: Cliente[] = [];

export const INITIAL_PRODUCTS: Produto[] = [];

export const INITIAL_BUDGETS: Orcamento[] = [];
