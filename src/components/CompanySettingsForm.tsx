import React, { useRef, useState } from 'react';
import { CompanySettings } from '../types';
import { Building, Mail, Phone, MapPin, FileText, Upload, Trash, Eye, CheckCircle, RefreshCw, Check, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { uploadCompanyLogo } from '../lib/firestore';
import { limparCacheTemporario } from '../utils/safeStorage';

function formatCnpj(v: string) {
  const r = v.replace(/\D/g, '').slice(0, 14);
  if (r.length <= 2) return r;
  if (r.length <= 5) return `${r.slice(0, 2)}.${r.slice(2)}`;
  if (r.length <= 8) return `${r.slice(0, 2)}.${r.slice(2, 5)}.${r.slice(5)}`;
  if (r.length <= 12) return `${r.slice(0, 2)}.${r.slice(2, 5)}.${r.slice(5, 8)}/${r.slice(8)}`;
  return `${r.slice(0, 2)}.${r.slice(2, 5)}.${r.slice(5, 8)}/${r.slice(8, 12)}-${r.slice(12)}`;
}

function formatCep(v: string) {
  const r = v.replace(/\D/g, '').slice(0, 8);
  if (r.length <= 5) return r;
  return `${r.slice(0, 5)}-${r.slice(5)}`;
}

function formatTelefone(v: string) {
  const r = v.replace(/\D/g, '').slice(0, 11);
  if (r.length <= 2) return r;
  if (r.length <= 7) return `(${r.slice(0, 2)}) ${r.slice(2)}`;
  return `(${r.slice(0, 2)}) ${r.slice(2, 7)}-${r.slice(7)}`;
}

interface CompanySettingsFormProps {
  settings: CompanySettings;
  onSave: (settings: CompanySettings) => void;
  isAdmin?: boolean;
}

export default function CompanySettingsForm({ settings, onSave, isAdmin }: CompanySettingsFormProps) {
  const [formData, setFormData] = useState<CompanySettings>({ ...settings });
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLimparCache = () => {
    setCleaning(true);
    setTimeout(() => {
      try {
        const { clearedCount } = limparCacheTemporario();
        alert(`Sucesso! Foram removidos ${clearedCount} itens temporários do cache. Suas configurações e sessão permanecem intactas.`);
        window.location.reload();
      } catch (err) {
        console.error("Erro ao limpar cache:", err);
      } finally {
        setCleaning(false);
      }
    }, 800);
  };

  const [loadingCnpj, setLoadingCnpj] = useState(false);
  const [cnpjError, setCnpjError] = useState<string | null>(null);
  const [cnpjSearchSuccess, setCnpjSearchSuccess] = useState(false);

  const buscarCNPJProprio = async (cnpjValue: string) => {
    const cleaned = cnpjValue.replace(/\D/g, '');
    if (cleaned.length !== 14) {
      setCnpjError('O CNPJ deve conter 14 dígitos.');
      return;
    }
    setLoadingCnpj(true);
    setCnpjError(null);
    setCnpjSearchSuccess(false);

    try {
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cleaned}`);
      if (!response.ok) {
        throw new Error('Erro');
      }
      const data = await response.json();

      const parts = [
        data.logradouro,
        data.numero ? `Nº ${data.numero}` : '',
        data.complemento ? `(${data.complemento})` : '',
        data.bairro,
        data.municipio ? `${data.municipio}/${data.uf}` : '',
      ].filter(Boolean);

      const newFormData = {
        ...formData,
        cnpj: formatCnpj(cnpjValue),
        razaoSocial: data.razao_social || formData.razaoSocial,
        nomeFantasia: data.nome_fantasia || data.razao_social || formData.nomeFantasia,
        cep: formatCep(data.cep || formData.cep),
        endereco: parts.join(' - ') || formData.endereco,
        email: data.email || formData.email,
        telefone: data.ddd && data.telefone ? formatTelefone(`${data.ddd}${data.telefone}`) : formData.telefone,
      };
      
      setFormData(newFormData);
      onSave(newFormData);

      setCnpjSearchSuccess(true);
      setTimeout(() => setCnpjSearchSuccess(false), 2500);
    } catch (_) {
      setCnpjError('CNPJ não encontrado nas bases públicas ou erro de conexão.');
    } finally {
      setLoadingCnpj(false);
    }
  };

  const buscarCEP = async (cepValue: string) => {
    const cleaned = cepValue.replace(/\D/g, '');
    if (cleaned.length !== 8) return;

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleaned}/json/`);
      if (!response.ok) throw new Error('Erro ao consultar CEP');
      const data = await response.json();
      if (data.erro) return;

      const parts = [
        data.logradouro,
        data.bairro,
        data.localidade ? `${data.localidade}/${data.uf}` : '',
      ].filter(Boolean);

      const newFormData = {
        ...formData,
        endereco: parts.join(' - ') || formData.endereco
      };
      setFormData(newFormData);
      onSave(newFormData);
    } catch (err) {
      console.error("Falha ao buscar CEP na empresa:", err);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    let formattedVal = value;
    if (name === 'cep') {
      formattedVal = formatCep(value);
      const cleaned = formattedVal.replace(/\D/g, '');
      if (cleaned.length === 8) {
        buscarCEP(cleaned);
      }
    } else if (name === 'cnpj') {
      formattedVal = formatCnpj(value);
    } else if (name === 'telefone') {
      formattedVal = formatTelefone(value);
    }
    const newFormData = { ...formData, [name]: formattedVal };
    setFormData(newFormData);
    onSave(newFormData);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadingLogo(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const dataUrl = reader.result as string;
        // 1. Atualização instantânea na interface e salvamento local/Firestore via Base64
        const localData = { ...formData, logo: dataUrl };
        setFormData(localData);
        onSave(localData);

        // 2. Tenta fazer upload para o Firebase Storage em segundo plano para gerar URL pública
        try {
          const publicUrl = await uploadCompanyLogo(file);
          const cloudData = { ...formData, logo: publicUrl };
          setFormData(cloudData);
          onSave(cloudData);
        } catch (err) {
          console.warn("Upload para Storage falhou ou não configurado. Utilizando logo em formato Base64 de alta resolução garantida:", err);
          // O logo já está salvo perfeitamente em DataURL sem interromper ou gerar alertas
        } finally {
          setUploadingLogo(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const removeLogo = () => {
    const newFormData = { ...formData, logo: '' };
    setFormData(newFormData);
    onSave(newFormData);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <div className="w-full max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 p-5 md:p-6" id="company-settings-tab">
      <div className="flex items-center space-x-3 mb-5">
        <div className="bg-sky-50 p-2.5 rounded-xl text-sky-500">
          <Building size={24} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800">Minha Empresa</h2>
          <p className="text-xs text-slate-500">Dados do emitente que aparecerão no orçamento</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Bloco de Carregamento de Logotipo */}
        <div className={`bg-slate-50 rounded-xl p-4 border border-slate-100 transition ${formData.logoDesabilitada ? 'opacity-85 border-rose-100' : ''}`}>
          <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wider flex items-center justify-between">
            <span>Logo da Empresa (Imagens .PNG/.JPG)</span>
            {formData.logoDesabilitada && (
              <span className="text-[9px] bg-rose-100 text-rose-700 px-2 py-0.5 rounded font-black tracking-wider uppercase">
                Bloqueado por Admin
              </span>
            )}
          </label>
          <div className="flex items-center space-x-4">
            <div className={`flex-shrink-0 w-16 h-16 rounded-lg bg-white border flex items-center justify-center overflow-hidden relative shadow-sm ${formData.logoDesabilitada ? 'border-rose-200 bg-rose-50/20' : 'border-slate-200'}`}>
              {uploadingLogo ? (
                <div className="absolute inset-0 bg-slate-900/10 flex items-center justify-center backdrop-blur-[1px]">
                  <Loader2 className="w-5 h-5 text-sky-500 animate-spin" />
                </div>
              ) : null}
              {formData.logo && !formData.logoDesabilitada ? (
                <img src={formData.logo} alt="Logo" className="w-full h-full object-contain" />
              ) : (
                <span className="text-[10px] text-slate-400 font-extrabold text-center px-1">
                  {formData.logoDesabilitada ? 'Bloqueada' : 'Sem Logo'}
                </span>
              )}
            </div>
            
            <div className="flex-1 space-y-2">
              <div className="flex space-x-2">
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/*"
                  onChange={handleLogoUpload}
                  ref={fileInputRef}
                  className="hidden"
                  disabled={!!formData.logoDesabilitada || uploadingLogo}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={!!formData.logoDesabilitada || uploadingLogo}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg shadow-sm transition active:scale-95 ${
                    formData.logoDesabilitada || uploadingLogo
                      ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' 
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <Upload size={14} />
                  <span>Fazer Upload</span>
                </button>

                {formData.logo && (
                  <button
                    type="button"
                    onClick={removeLogo}
                    disabled={!!formData.logoDesabilitada || uploadingLogo}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                      formData.logoDesabilitada || uploadingLogo
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' 
                        : 'bg-red-50 border-red-100 text-red-600 hover:bg-red-100 cursor-pointer'
                    }`}
                  >
                    <Trash size={14} />
                    <span>Remover</span>
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-500">
                {formData.logoDesabilitada 
                  ? 'A funcionalidade de logotipo está bloqueada temporariamente pelo administrador.'
                  : 'Sua logo é hospedada com segurança no Firebase Storage. PNG, JPG ou SVG.'}
              </p>
            </div>
          </div>

          {isAdmin && (
            <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-slate-700 block">Bloquear Uso do Logotipo</span>
                <span className="text-[10px] text-slate-500 block">Desativar o uso de logo comercial em propostas, O.S. e na tela de login.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const updated = !formData.logoDesabilitada;
                  const newFormData = { ...formData, logoDesabilitada: updated };
                  setFormData(newFormData);
                  onSave(newFormData);
                }}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  formData.logoDesabilitada ? 'bg-rose-500' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                    formData.logoDesabilitada ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          )}
        </div>

        {/* Inputs */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Nome Fantasia *</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Building size={16} />
              </span>
              <input
                type="text"
                name="nomeFantasia"
                value={formData.nomeFantasia}
                onChange={handleChange}
                required
                autoCorrect="on"
                spellCheck={true}
                placeholder=""
                className="w-full pl-10 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Razão Social *</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <FileText size={16} />
              </span>
              <input
                type="text"
                name="razaoSocial"
                value={formData.razaoSocial}
                onChange={handleChange}
                required
                autoCorrect="on"
                spellCheck={true}
                placeholder=""
                className="w-full pl-10 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold text-slate-600">CNPJ *</label>
                {formData.cnpj.replace(/\D/g, '').length === 14 && (
                  <button
                    type="button"
                    onClick={() => buscarCNPJProprio(formData.cnpj)}
                    disabled={loadingCnpj}
                    className="text-[10px] font-extrabold text-sky-600 hover:text-sky-800 flex items-center space-x-1 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100 transition"
                  >
                    {loadingCnpj ? (
                      <RefreshCw size={10} className="animate-spin" />
                    ) : cnpjSearchSuccess ? (
                      <Check size={10} className="text-emerald-600" />
                    ) : (
                      <span>Carregar dados</span>
                    )}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type="text"
                  name="cnpj"
                  value={formData.cnpj}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '');
                    handleChange(e);
                    if (cleaned.length === 14) {
                      buscarCNPJProprio(cleaned);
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
              <label className="block text-xs font-semibold text-slate-600 mb-1">CEP *</label>
              <input
                type="text"
                name="cep"
                value={formData.cep}
                onChange={handleChange}
                required
                autoCorrect="on"
                spellCheck={true}
                placeholder=""
                className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Endereço Completo *</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <MapPin size={16} />
              </span>
              <input
                type="text"
                name="endereco"
                value={formData.endereco}
                onChange={handleChange}
                required
                autoCorrect="on"
                spellCheck={true}
                placeholder=""
                className="w-full pl-10 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">E-mail Corporativo *</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Mail size={16} />
                </span>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  autoCorrect="on"
                  spellCheck={true}
                  placeholder=""
                  className="w-full pl-10 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Telefone / WhatsApp *</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Phone size={16} />
                </span>
                <input
                  type="text"
                  name="telefone"
                  value={formData.telefone}
                  onChange={handleChange}
                  required
                  autoCorrect="on"
                  spellCheck={true}
                  placeholder=""
                  className="w-full pl-10 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Número Inicial dos Orçamentos</label>
            <input
              type="number"
              name="numeroInicial"
              value={formData.numeroInicial || ''}
              min="1"
              onChange={(e) => {
                const valStr = e.target.value;
                const val = valStr ? parseInt(valStr, 10) : undefined;
                setFormData(prev => ({ ...prev, numeroInicial: val }));
              }}
              placeholder=""
              className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all"
            />
            <p className="text-[10px] text-slate-400 mt-1">Defina a numeração inicial automática para novos orçamentos (deixe em branco se preferir que inicie no próximo número sequencial das ordens existentes ou 1).</p>
          </div>
        </div>

        {saveSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center space-x-2 text-sky-600 bg-sky-50 border border-sky-100 p-3 rounded-xl text-xs font-semibold justify-center"
          >
            <CheckCircle size={16} />
            <span>Configurações salvas com sucesso!</span>
          </motion.div>
        )}

        <button
          type="submit"
          className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-sm shadow-sm transition active:scale-98 cursor-pointer flex justify-center items-center space-x-2"
        >
          <span>Salvar Configurações</span>
        </button>
      </form>

      {/* Seção de Limpeza de Cache */}
      <div className="mt-8 pt-6 border-t border-slate-100">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center space-x-2">
          <span>Otimização e Limpeza de Cache</span>
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Limpe estados temporários de formulários antigos, rascunhos em andamento e logs sem deslogar ou perder as configurações da sua empresa. Isso libera espaço precioso no armazenamento do seu navegador.
        </p>
        <button
          type="button"
          onClick={handleLimparCache}
          disabled={cleaning}
          className="flex items-center space-x-2 px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-bold transition active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw size={14} className={cleaning ? "animate-spin" : ""} />
          <span>{cleaning ? "Otimizando..." : "Limpar Cache de Rascunhos"}</span>
        </button>
      </div>
    </div>
  );
}
