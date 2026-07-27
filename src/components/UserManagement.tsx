import React, { useState, useEffect } from 'react';
import { 
  User as UserIcon, 
  Trash2, 
  ShieldAlert, 
  ShieldCheck, 
  Edit, 
  Key, 
  Mail, 
  Calendar, 
  Activity, 
  Search, 
  Check, 
  X, 
  Lock,
  UserCheck,
  UserMinus,
  Settings,
  AlertTriangle
} from 'lucide-react';
import { collection, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { sendPasswordResetEmail, updatePassword } from 'firebase/auth';
import { db, auth } from '../firebase';

export default function UserManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editName, setEditName] = useState('');
  const [editAllowedTabs, setEditAllowedTabs] = useState<string[]>([]);
  const [newPassword, setNewPassword] = useState('');
  
  // Status feedback messages
  const [modalSuccess, setModalSuccess] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Custom Modal State for Confirmations and Alerts (Avoid iframe window.confirm block)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'delete' | 'reset_password' | 'alert' | 'block';
    onConfirm?: () => Promise<void> | void;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const currentAuthUser = auth.currentUser;

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'users'));
      const usersList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsers(usersList);
    } catch (error) {
      console.error("Erro ao carregar usuários:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDeleteUser = async (userId: string, userEmail: string) => {
    if (userEmail?.trim().toLowerCase() === 'contato@vistaaereavix.com.br') {
      setConfirmModal({
        isOpen: true,
        title: 'Ação Não Permitida',
        message: 'A conta master (contato@vistaaereavix.com.br) não pode ser excluída do sistema.',
        type: 'alert'
      });
      return;
    }
    setConfirmModal({
      isOpen: true,
      title: 'Excluir Usuário',
      message: `Tem certeza que deseja excluir o usuário "${userEmail}" permanentemente? O acesso dele ao aplicativo será revogado imediatamente e seu cadastro removido do banco de dados.`,
      type: 'delete',
      onConfirm: async () => {
        try {
          setActionLoading(true);
          await deleteDoc(doc(db, 'users', userId));
          setUsers(prev => prev.filter(u => u.id !== userId));
          showToast(`Usuário "${userEmail}" excluído com sucesso!`, 'success');
        } catch (error: any) {
          console.error("Erro ao excluir usuário:", error);
          showToast(`Erro ao excluir usuário: ${error.message || 'Falha na comunicação com o banco de dados.'}`, 'error');
        } finally {
          setActionLoading(false);
          setConfirmModal(null);
        }
      }
    });
  };

  const handleToggleBlock = async (userId: string, currentBlocked: boolean, userEmail: string) => {
    if (userEmail?.trim().toLowerCase() === 'contato@vistaaereavix.com.br') {
      setConfirmModal({
        isOpen: true,
        title: 'Ação Não Permitida',
        message: 'A conta master (contato@vistaaereavix.com.br) não pode ser bloqueada ou desativada.',
        type: 'alert'
      });
      return;
    }
    const acao = currentBlocked ? 'desbloquear' : 'bloquear';
    setConfirmModal({
      isOpen: true,
      title: currentBlocked ? 'Ativar Acesso' : 'Bloquear Acesso',
      message: `Tem certeza que deseja ${acao} o acesso do usuário "${userEmail}"?`,
      type: 'block',
      onConfirm: async () => {
        try {
          setActionLoading(true);
          await updateDoc(doc(db, 'users', userId), {
            blocked: !currentBlocked
          });
          setUsers(prev => prev.map(u => u.id === userId ? { ...u, blocked: !currentBlocked } : u));
          showToast(`Usuário "${userEmail}" foi ${!currentBlocked ? 'bloqueado' : 'desbloqueado'} com sucesso!`, 'success');
        } catch (error: any) {
          console.error("Erro ao alterar bloqueio:", error);
          showToast(`Erro ao alterar status de bloqueio: ${error.message || ''}`, 'error');
        } finally {
          setActionLoading(false);
          setConfirmModal(null);
        }
      }
    });
  };

  const handleOpenEditModal = (user: any) => {
    setEditingUser(user);
    setEditName(user.displayName || '');
    setEditAllowedTabs(user.allowedTabs || ['clientes', 'produtos', 'orcamentos', 'empresa', 'ordens_servico']);
    setNewPassword('');
    setModalSuccess(null);
    setModalError(null);
    setIsEditModalOpen(true);
  };

  const handleToggleTabPermission = (tab: string) => {
    if (editAllowedTabs.includes(tab)) {
      setEditAllowedTabs(editAllowedTabs.filter(t => t !== tab));
    } else {
      setEditAllowedTabs([...editAllowedTabs, tab]);
    }
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    setActionLoading(true);
    setModalSuccess(null);
    setModalError(null);

    try {
      // 1. Update Display Name and Tab Permissions in Firestore
      const userRef = doc(db, 'users', editingUser.id);
      const updates: any = {
        displayName: editName,
        allowedTabs: editAllowedTabs
      };
      
      await updateDoc(userRef, updates);

      // 2. If changing own password
      if (newPassword && editingUser.id === currentAuthUser?.uid) {
        if (newPassword.length < 6) {
          throw new Error('A nova senha deve ter pelo menos 6 caracteres.');
        }
        await updatePassword(currentAuthUser, newPassword);
      }

      setUsers(users.map(u => u.id === editingUser.id ? { ...u, displayName: editName, allowedTabs: editAllowedTabs } : u));
      setModalSuccess('Informações do usuário atualizadas com sucesso!');
      setTimeout(() => {
        setIsEditModalOpen(false);
      }, 1500);
    } catch (error: any) {
      console.error("Erro ao atualizar usuário:", error);
      setModalError(error.message || 'Erro ao atualizar informações do usuário.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendResetEmail = async (email: string) => {
    if (!email) return;
    setConfirmModal({
      isOpen: true,
      title: 'Enviar Link de Redefinição',
      message: `Deseja enviar um e-mail de redefinição de senha com um link seguro para o endereço "${email}"?`,
      type: 'reset_password',
      onConfirm: async () => {
        try {
          setActionLoading(true);
          await sendPasswordResetEmail(auth, email);
          showToast(`E-mail de redefinição enviado com sucesso para ${email}!`, 'success');
          setModalSuccess(`E-mail de redefinição enviado com sucesso para ${email}!`);
        } catch (error: any) {
          console.error("Erro ao enviar e-mail de redefinição:", error);
          showToast(`Erro ao enviar e-mail: ${error.message}`, 'error');
          setModalError(`Erro ao enviar e-mail: ${error.message}`);
        } finally {
          setActionLoading(false);
          setConfirmModal(null);
        }
      }
    });
  };

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return 'Nunca';
    try {
      const date = new Date(isoStr);
      return date.toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return isoStr;
    }
  };

  // Filter users based on query
  const filteredUsers = users.filter(user => {
    const name = (user.displayName || '').toLowerCase();
    const email = (user.email || '').toLowerCase();
    const query = searchQuery.toLowerCase();
    return name.includes(query) || email.includes(query);
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <Activity size={32} className="animate-spin text-sky-500" />
        <p className="text-sm font-semibold text-slate-500 font-mono">Carregando dados dos usuários...</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-5 shadow-md border border-slate-150 relative">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
            <Settings size={18} className="text-sky-500" />
            <span>Gerenciamento de Usuários</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure as contas, permissões de abas e estados ativos/inativos do time.
          </p>
        </div>
        <button
          onClick={fetchUsers}
          className="text-sky-600 hover:text-sky-700 font-bold text-xs flex items-center space-x-1 border border-sky-100 hover:border-sky-200 bg-sky-50/50 hover:bg-sky-50 px-3 py-1.5 rounded-xl transition cursor-pointer self-start md:self-auto"
        >
          Atualizar Lista
        </button>
      </div>

      {/* Search Input */}
      <div className="relative mb-5">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Buscar por nome ou e-mail..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/75 focus:bg-white text-slate-850 placeholder-slate-400 text-xs font-medium rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-none transition"
        />
      </div>

      {/* Users Count Status */}
      <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-4 px-1">
        <span>Contas Registradas</span>
        <span className="bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full font-black text-xs">
          {filteredUsers.length} {filteredUsers.length === 1 ? 'usuário' : 'usuários'}
        </span>
      </div>

      {/* Users List Container */}
      {filteredUsers.length === 0 ? (
        <div className="text-center p-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
          <p className="text-xs text-slate-500 font-medium">Nenhum usuário encontrado.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredUsers.map((user) => {
            const isMe = user.email === currentAuthUser?.email;
            const isMaster = user.email?.trim().toLowerCase() === 'contato@vistaaereavix.com.br';
            return (
              <div 
                key={user.id} 
                className={`group flex flex-col p-4 rounded-xl border transition-all duration-200 ${
                  user.blocked 
                    ? 'bg-rose-50/60 border-rose-100 hover:border-rose-200 shadow-xs' 
                    : 'bg-slate-50/70 border-slate-150 hover:border-slate-250 hover:bg-slate-50 shadow-xs'
                }`}
              >
                {/* Header Information */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2.5 rounded-xl flex-shrink-0 ${
                      user.blocked 
                        ? 'bg-rose-100 text-rose-600' 
                        : isMe 
                          ? 'bg-sky-500 text-white' 
                          : 'bg-slate-200 text-slate-600'
                    }`}>
                      <UserIcon size={18} />
                    </div>
                    <div>
                      <div className="flex items-center space-x-1.5 flex-wrap">
                        <span className="font-extrabold text-sm text-slate-900">
                          {user.displayName || 'Sem nome'}
                        </span>
                        {isMe && (
                          <span className="text-[9px] bg-sky-100 text-sky-700 font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                            Você
                          </span>
                        )}
                        {isMaster && (
                          <span className="text-[9px] bg-indigo-100 text-indigo-700 font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                            Master
                          </span>
                        )}
                        {user.blocked && (
                          <span className="text-[9px] bg-rose-100 text-rose-700 font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                            Bloqueado
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-1 text-slate-500 text-xs mt-0.5">
                        <Mail size={12} />
                        <span className="font-medium font-mono">{user.email}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Group */}
                  <div className="flex items-center space-x-1 opacity-90 sm:opacity-75 group-hover:opacity-100 transition">
                    {/* Edit Button */}
                    <button 
                      onClick={() => handleOpenEditModal(user)}
                      className="p-1.5 rounded-lg text-slate-600 hover:text-sky-600 hover:bg-sky-50 border border-transparent hover:border-sky-100 transition cursor-pointer"
                      title="Editar Usuário e Permissões"
                    >
                      <Edit size={16} />
                    </button>
                    
                    {/* Toggle Activation/Block Button */}
                    <button 
                      onClick={() => handleToggleBlock(user.id, !!user.blocked, user.email)}
                      disabled={isMaster}
                      className={`p-1.5 rounded-lg transition border border-transparent cursor-pointer ${
                        isMaster 
                          ? 'text-slate-300 cursor-not-allowed' 
                          : user.blocked 
                            ? 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 hover:border-emerald-100' 
                            : 'text-amber-600 hover:text-amber-700 hover:bg-amber-50 hover:border-amber-100'
                      }`}
                      title={isMaster ? 'A conta master não pode ser bloqueada' : (user.blocked ? 'Ativar Conta' : 'Desativar Conta')}
                    >
                      {user.blocked ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
                    </button>

                    {/* Delete Button */}
                    <button 
                      onClick={() => handleDeleteUser(user.id, user.email)}
                      disabled={isMaster}
                      className={`p-1.5 rounded-lg transition border border-transparent cursor-pointer ${
                        isMaster 
                          ? 'text-slate-300 cursor-not-allowed' 
                          : 'text-rose-600 hover:text-rose-700 hover:bg-rose-100/80 hover:border-rose-200'
                      }`}
                      title={isMaster ? 'A conta master não pode ser excluída' : 'Excluir Usuário'}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Permissions & Timestamps Footer */}
                <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-slate-500 font-medium">
                  {/* Permissions Checklist indicator */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Acesso Permitido às Abas
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {['clientes', 'produtos', 'orcamentos', 'empresa', 'ordens_servico'].map((tab) => {
                        const isTabAllowed = (user.allowedTabs || ['clientes', 'produtos', 'orcamentos', 'empresa', 'ordens_servico']).includes(tab);
                        const labelMap: Record<string, string> = {
                          clientes: 'Clientes',
                          produtos: 'Serviços',
                          orcamentos: 'Propostas',
                          empresa: 'Empresa',
                          ordens_servico: 'O.S.'
                        };
                        return (
                          <span 
                            key={tab} 
                            className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider flex items-center space-x-1 border ${
                              isTabAllowed 
                                ? 'bg-sky-50 border-sky-100 text-sky-700' 
                                : 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                            }`}
                          >
                            <span className={`w-1 h-1 rounded-full ${isTabAllowed ? 'bg-sky-500' : 'bg-slate-400'}`} />
                            <span>{labelMap[tab]}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dates History Tracker */}
                  <div className="flex flex-col justify-end space-y-1 sm:text-right">
                    <div className="flex items-center sm:justify-end space-x-1 text-slate-400">
                      <Calendar size={11} />
                      <span>Criação: <span className="text-slate-600 font-bold font-mono">{formatDate(user.createdAt)}</span></span>
                    </div>
                    <div className="flex items-center sm:justify-end space-x-1 text-slate-400">
                      <Activity size={11} />
                      <span>Último Acesso: <span className="text-slate-600 font-bold font-mono">{formatDate(user.lastAccess)}</span></span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* User Editing and Configuration Modal */}
      {isEditModalOpen && editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-slate-150 p-6 flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-xl">
                  <Edit size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
                    Editar Usuário
                  </h3>
                  <p className="text-[10px] font-mono text-slate-400 mt-0.5">{editingUser.email}</p>
                </div>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveUserEdit} className="space-y-5 pt-4 flex-1">
              {/* Name Field */}
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                  Nome Completo
                </label>
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Nome Completo do Membro"
                  required
                  className="w-full px-3 py-2 bg-slate-50 hover:bg-slate-100/50 focus:bg-white text-slate-800 placeholder-slate-400 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition"
                />
              </div>

              {/* Allowed Tabs Checkboxes */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wider block">
                  Abas Permitidas (Controle de Acesso)
                </label>
                <p className="text-[10px] text-slate-400 leading-tight">
                  Selecione quais seções do aplicativo este usuário poderá visualizar e interagir no painel inferior.
                </p>
                
                <div className="grid grid-cols-2 gap-2.5 pt-1.5">
                  {[
                    { key: 'clientes', label: 'Clientes' },
                    { key: 'produtos', label: 'Serviços' },
                    { key: 'orcamentos', label: 'Propostas' },
                    { key: 'ordens_servico', label: 'Ordens de Serviço' },
                    { key: 'empresa', label: 'Empresa Settings' }
                  ].map((tab) => {
                    const isChecked = editAllowedTabs.includes(tab.key);
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => handleToggleTabPermission(tab.key)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition cursor-pointer ${
                          isChecked 
                            ? 'bg-sky-50/50 border-sky-200 text-sky-800 font-bold' 
                            : 'bg-slate-50/50 border-slate-200 text-slate-500 font-medium'
                        }`}
                      >
                        <span className="text-[11px]">{tab.label}</span>
                        <div className={`w-4 h-4 rounded-md flex items-center justify-center border transition ${
                          isChecked 
                            ? 'bg-sky-500 border-sky-500 text-white' 
                            : 'border-slate-300 bg-white'
                        }`}>
                          {isChecked && <Check size={10} strokeWidth={4} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Password Management */}
              <div className="space-y-3.5 pt-3 border-t border-slate-100">
                <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wider block">
                  Alteração de Senha
                </label>

                {editingUser.id === currentAuthUser?.uid ? (
                  // Editing Own Password
                  <div className="space-y-1.5">
                    <p className="text-[10px] text-sky-600 leading-tight font-medium flex items-center space-x-1">
                      <Lock size={10} />
                      <span>Você está editando a sua própria conta. Digite uma nova senha abaixo para alterá-la:</span>
                    </p>
                    <input 
                      type="password" 
                      placeholder="Mínimo 6 caracteres"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 hover:bg-slate-100/50 focus:bg-white text-slate-800 placeholder-slate-400 text-xs font-semibold rounded-xl border border-slate-200 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 outline-none transition font-mono"
                    />
                  </div>
                ) : (
                  // Sending Reset Password email to other user
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-150 space-y-2">
                    <p className="text-[10px] text-slate-500 leading-tight">
                      Por motivos de segurança e integridade do Firebase Authentication, administradores não podem sobrescrever diretamente senhas de terceiros.
                    </p>
                    <p className="text-[10px] text-slate-500 leading-tight font-semibold">
                      Você pode disparar um e-mail de redefinição com link de segurança:
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSendResetEmail(editingUser.email)}
                      className="w-full py-2 bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-200 text-sky-600 hover:text-sky-700 text-[11px] font-bold rounded-lg transition cursor-pointer flex items-center justify-center space-x-1.5 shadow-xs"
                    >
                      <Key size={12} />
                      <span>Enviar Link de Redefinição</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Alert Feedback Inside Modal */}
              {modalSuccess && (
                <div className="p-2.5 text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold rounded-xl">
                  {modalSuccess}
                </div>
              )}
              {modalError && (
                <div className="p-2.5 text-xs bg-rose-50 border border-rose-200 text-rose-800 font-semibold rounded-xl">
                  {modalError}
                </div>
              )}

              {/* Submit / Action Buttons */}
              <div className="flex items-center space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 py-2 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  {actionLoading ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Guia de Suporte para Senhas e Firebase */}
      <div className="mt-8 pt-5 border-t border-slate-150 bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
        <h4 className="text-xs font-bold text-slate-700 flex items-center space-x-1.5 mb-2.5">
          <Settings size={14} className="text-slate-500" />
          <span>Guia do Administrador: Gerenciamento de Senhas & Links</span>
        </h4>
        <div className="text-[11px] text-slate-500 space-y-2.5 leading-relaxed">
          <p>
            Por motivos de segurança e privacidade do <strong>Firebase Authentication</strong>, as senhas dos usuários são protegidas por criptografia de via única (hashing seguro) e <strong>não podem ser visualizadas diretamente</strong> por nenhum administrador ou exibidas na interface do sistema.
          </p>
          <p>
            Para que os botões de <strong>"Enviar Link de Redefinição"</strong> enviem e-mails ativos e funcionais para seus membros da equipe, certifique-se de configurar o seu Console do Firebase:
          </p>
          <ul className="list-disc pl-4 space-y-1.5 font-medium">
            <li>
              Acesse o <a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer" className="text-sky-600 hover:underline font-bold">Console do Firebase</a>, vá em <strong>Authentication &gt; Settings &gt; Authorized domains</strong> e adicione o endereço atual do seu aplicativo (ex: as URLs contendo <code className="bg-slate-200 px-1 rounded text-slate-700 font-mono font-medium">.run.app</code>).
            </li>
            <li>
              Em <strong>Authentication &gt; Templates &gt; Password reset</strong>, certifique-se de que o template de redefinição de senha está habilitado e configurado para o idioma Português (Brasil) para os e-mails serem enviados de forma legível.
            </li>
          </ul>
        </div>
      </div>

      {/* Toast Message Banner */}
      {toastMessage && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center space-x-2 text-xs font-bold transition-all transform animate-in fade-in slide-in-from-bottom-5 ${
          toastMessage.type === 'success' ? 'bg-emerald-600 text-white border-emerald-500' :
          toastMessage.type === 'error' ? 'bg-rose-600 text-white border-rose-500' :
          'bg-sky-600 text-white border-sky-500'
        }`}>
          <span>{toastMessage.text}</span>
          <button type="button" onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75 cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Confirmation & Alert Modal */}
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-start space-x-3.5">
              <div className={`p-2.5 rounded-xl shrink-0 ${
                confirmModal.type === 'delete' ? 'bg-rose-100 text-rose-600' :
                confirmModal.type === 'block' ? 'bg-amber-100 text-amber-600' :
                confirmModal.type === 'alert' ? 'bg-sky-100 text-sky-600' :
                'bg-indigo-100 text-indigo-600'
              }`}>
                {confirmModal.type === 'delete' ? <Trash2 size={22} /> :
                 confirmModal.type === 'block' ? <ShieldAlert size={22} /> :
                 confirmModal.type === 'alert' ? <AlertTriangle size={22} /> :
                 <Key size={22} />}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
                  {confirmModal.title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {confirmModal.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              {confirmModal.type === 'alert' ? (
                <button
                  type="button"
                  onClick={() => setConfirmModal(null)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Entendi
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setConfirmModal(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => {
                      if (confirmModal.onConfirm) {
                        confirmModal.onConfirm();
                      } else {
                        setConfirmModal(null);
                      }
                    }}
                    className={`px-5 py-2 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center space-x-1.5 shadow-xs ${
                      confirmModal.type === 'delete' ? 'bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300' :
                      confirmModal.type === 'block' ? 'bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300' :
                      'bg-sky-600 hover:bg-sky-700 disabled:bg-sky-300'
                    }`}
                  >
                    {actionLoading ? <span>Processando...</span> : <span>Confirmar</span>}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
