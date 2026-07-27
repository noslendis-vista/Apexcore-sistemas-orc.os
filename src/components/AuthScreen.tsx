import React, { useState } from 'react';
import { 
  Mail, 
  Lock, 
  UserPlus, 
  Sparkles, 
  CheckCircle, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Cpu, 
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from '../firebase';
import { setDoc, doc, getDoc } from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from 'firebase/auth';
import { safeStorage as localStorage } from '../utils/safeStorage';

interface AuthScreenProps {
  onSuccess: (user: { email: string; isGuest?: boolean }) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

export default function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [rememberMe, setRememberMe] = useState(() => {
    return localStorage.getItem('orcaplus_remember_me') !== 'false';
  });
  const [email, setEmail] = useState(() => {
    return localStorage.getItem('orcaplus_saved_email') || '';
  });
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState(() => {
    return localStorage.getItem('orcaplus_saved_password') || '';
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMess, setErrorMess] = useState<string | null>(null);
  const [successMess, setSuccessMess] = useState<string | null>(null);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);
  const [domainCopied, setDomainCopied] = useState(false);

  const cleanMessages = () => {
    setErrorMess(null);
    setSuccessMess(null);
    setUnauthorizedDomain(null);
  };

  const handleModeChange = (newMode: AuthMode) => {
    setMode(newMode);
    cleanMessages();
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    cleanMessages();
    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      if (user && user.email) {
        // Check if the user is blocked in Firestore
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const userData = userDoc.data();
          if (userData.blocked) {
            await signOut(auth);
            setErrorMess('Sua conta foi desativada ou bloqueada por um administrador.');
            setLoading(false);
            return;
          }
        } else {
          // Criar documento do usuário se não existir no Firestore
          const nowIso = new Date().toISOString();
          const fallbackName = user.displayName || user.email?.split('@')[0] || 'Usuário';
          await setDoc(userDocRef, {
            email: user.email || '',
            displayName: fallbackName,
            createdAt: nowIso,
            lastAccess: nowIso,
            blocked: false,
            allowedTabs: ['clientes', 'produtos', 'orcamentos', 'empresa', 'ordens_servico']
          });
        }

        setSuccessMess('Login com Google realizado com sucesso!');
        setTimeout(() => {
          onSuccess({ email: user.email! });
        }, 1000);
      }
    } catch (error: any) {
      if (error?.code === 'auth/unauthorized-domain' || error?.message?.includes('unauthorized-domain') || error?.message?.includes('unauthorized domain')) {
        const domain = window.location.hostname;
        console.warn('Google Login: Domínio de preview não autorizado no Firebase Auth:', domain);
        setUnauthorizedDomain(domain);
        setErrorMess(`O domínio (${domain}) não está adicionado na lista de Domínios Autorizados do projeto Firebase.`);
      } else if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/cancelled-popup-request') {
        console.warn('Google Login: Popup cancelado pelo usuário.');
        setErrorMess('O login com Google foi cancelado ou a janela de autenticação foi fechada.');
      } else if (error?.message?.includes('cross-origin') || error?.message?.includes('popup')) {
        console.warn('Google Login: Bloqueio de popup ou cross-origin.');
        setErrorMess('O popup foi bloqueado pelo navegador. Clique em "Abrir em nova aba" no canto superior direito do preview para entrar com Google ou acesse com E-mail e Senha.');
      } else {
        console.warn('Erro ao autenticar com Google:', error);
        setErrorMess(error?.message || 'Falha ao autenticar com o Google.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setErrorMess('Por favor, insira seu e-mail.');
      return;
    }

    setLoading(true);
    cleanMessages();

    try {
      if (mode === 'login') {
        if (!password) {
          setErrorMess('Por favor, insira sua senha.');
          setLoading(false);
          return;
        }

        await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
        if (rememberMe) {
          localStorage.setItem('orcaplus_remember_me', 'true');
          localStorage.setItem('orcaplus_saved_email', email);
          localStorage.setItem('orcaplus_saved_password', password);
        } else {
          localStorage.setItem('orcaplus_remember_me', 'false');
          localStorage.removeItem('orcaplus_saved_email');
          localStorage.removeItem('orcaplus_saved_password');
        }

        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        const emailLower = user.email?.trim().toLowerCase();
        const isSuperAdmin = emailLower === 'contato@vistaaereavix.com.br' || emailLower === 'vistaaereavix@gmail.com';

        if (!user.emailVerified && !isSuperAdmin && user.providerData.some(p => p.providerId === 'password')) {
          await signOut(auth);
          setErrorMess('Por favor, confirme seu e-mail antes de acessar. Verifique o link de confirmação enviado para a sua caixa de entrada ou spam.');
          setLoading(false);
          return;
        }

        // Check if the user is blocked in Firestore
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const userData = userDoc.data();
          if (userData.blocked) {
            await signOut(auth);
            setErrorMess('Sua conta foi desativada ou bloqueada por um administrador.');
            setLoading(false);
            return;
          }
        } else {
          if (isSuperAdmin) {
            const nowIso = new Date().toISOString();
            await setDoc(userDocRef, {
              email: user.email || '',
              displayName: user.displayName || user.email?.split('@')[0] || 'Admin',
              createdAt: nowIso,
              lastAccess: nowIso,
              blocked: false,
              allowedTabs: ['clientes', 'produtos', 'orcamentos', 'empresa', 'ordens_servico', 'gerenciamento']
            });
          } else {
            await signOut(auth);
            setErrorMess('Sua conta foi removida ou não existe no sistema. Entre em contato com o administrador.');
            setLoading(false);
            return;
          }
        }

        setSuccessMess('Login realizado com sucesso! Carregando painel...');
        setTimeout(() => {
          onSuccess({ email: user.email! });
        }, 1000);

      } else if (mode === 'register') {
        if (!fullName) {
          setErrorMess('Por favor, insira seu nome completo.');
          setLoading(false);
          return;
        }
        if (!password || password.length < 6) {
          setErrorMess('A senha deve conter no mínimo 6 caracteres.');
          setLoading(false);
          return;
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: fullName });
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          email: userCredential.user.email,
          displayName: fullName,
          createdAt: new Date().toISOString(),
          blocked: false,
          allowedTabs: ['clientes', 'produtos', 'orcamentos', 'empresa', 'ordens_servico']
        });

        await sendEmailVerification(userCredential.user);
        
        await signOut(auth);
        setMode('login');
        setSuccessMess(`Conta criada com sucesso! Enviamos um e-mail de confirmação para ${email}. Clique no link de confirmação no seu e-mail e depois faça o login abaixo para entrar.`);
        setLoading(false);
        return;

      } else if (mode === 'forgot') {
        await sendPasswordResetEmail(auth, email);
        setSuccessMess('Instruções de redefinição enviadas para o seu e-mail!');
      }
    } catch (error: any) {
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found' || error.code === 'auth/email-already-in-use' || error.code === 'auth/weak-password' || error.code === 'auth/invalid-email') {
        console.warn("User auth expectation failed:", error.code, error.message);
      } else {
        console.error("Auth error:", error);
      }
      let errorMsg = 'Ocorreu um erro durante a autenticação.';
      
      switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
          errorMsg = 'Credenciais inválidas (E-mail ou senha incorretos). Se ainda não tem uma conta, clique em "Criar Conta" logo abaixo.';
          break;
        case 'auth/email-already-in-use':
          errorMsg = 'Este e-mail já está em uso.';
          break;
        case 'auth/weak-password':
          errorMsg = 'A senha deve conter no mínimo 6 caracteres.';
          break;
        case 'auth/invalid-email':
          errorMsg = 'Endereço de e-mail inválido.';
          break;
        default:
          errorMsg = error.message || 'Erro na autenticação.';
      }
      setErrorMess(errorMsg);
      setLoading(false);
    } finally {
      if (mode === 'forgot') {
         setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 relative overflow-hidden select-text">
      {/* Background radial effects */}
      <div className="absolute top-0 left-0 right-0 h-64 bg-slate-950 rounded-b-[100px] z-0 opacity-50" />
      <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-sky-500/10 blur-3xl" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="w-full max-w-sm z-10 space-y-6">
        {/* LOGO DO APLICATIVO */}
        <div className="flex flex-col items-center justify-center space-y-3">
          <div className="flex items-center justify-center px-2 py-1">
            <img 
              src="/assets/logo.png" 
              alt="Apexcore Sistemas" 
              className="w-auto h-20 md:h-24 max-w-full object-contain mx-auto" 
              referrerPolicy="no-referrer" 
            />
          </div>
          <p className="text-xs text-slate-400 font-medium text-center tracking-wide">Gestão de Orçamentos e OS</p>
        </div>

        {/* CONTAINER DO FORMULÁRIO */}
        <div className="bg-slate-950/80 backdrop-blur-md border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
          <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-sky-500/30 to-transparent" />

          <AnimatePresence mode="wait">
            {mode === 'login' && (
              <motion.div
                key="login"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                className="space-y-4"
              >
                <div>
                  <h3 className="text-base font-bold text-white flex items-center space-x-1.5">
                    <ShieldCheck size={18} className="text-sky-400" />
                    <span>Acesse sua Conta</span>
                  </h3>
                  <p className="text-xs text-slate-400">Faça login com seu e-mail ou conta Google</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">E-mail</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                        <Mail size={16} />
                      </span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder=""
                        autoCorrect="on"
                        spellCheck={true}
                        className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Senha</label>
                      <button
                        type="button"
                        onClick={() => handleModeChange('forgot')}
                        className="text-[10px] text-sky-400 hover:underline cursor-pointer"
                      >
                        Esqueceu a senha?
                      </button>
                    </div>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                        <Lock size={16} />
                      </span>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder=""
                        className="w-full pl-9 pr-9 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 transition"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Lembrar senha */}
                  <div className="flex items-center space-x-2 pt-1">
                    <input
                      id="rememberMe"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-sky-500 focus:ring-offset-slate-950 cursor-pointer"
                    />
                    <label htmlFor="rememberMe" className="text-xs text-slate-300 hover:text-white cursor-pointer select-none font-medium">
                      Lembrar senha e continuar conectado
                    </label>
                  </div>

                  {errorMess && (
                    <div className="p-3 bg-red-950/40 border border-red-900/50 rounded-xl flex items-start space-x-2 text-xs text-red-400">
                      <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
                      <span>{errorMess}</span>
                    </div>
                  )}

                  {successMess && (
                    <div className="p-3 bg-emerald-950/40 border border-emerald-900/50 rounded-xl flex items-start space-x-2 text-xs text-emerald-400">
                      <CheckCircle size={16} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span>{successMess}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-lg active:scale-95 flex items-center justify-center space-x-1.5 cursor-pointer mt-2"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Acessar aplicativo</span>
                        <ChevronRight size={14} />
                      </>
                    )}
                  </button>

                  <div className="relative flex py-2 items-center">
                    <div className="flex-grow border-t border-slate-800"></div>
                    <span className="flex-shrink mx-4 text-slate-500 text-[10px] font-bold uppercase tracking-wider">ou</span>
                    <div className="flex-grow border-t border-slate-800"></div>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loading}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" />
                      <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                    <span>Entrar com o Google</span>
                  </button>

                  {unauthorizedDomain && (
                    <div className="p-4 bg-amber-950/70 border border-amber-500/40 rounded-2xl space-y-3 text-xs text-amber-200 shadow-lg mt-2 animate-in fade-in duration-200 relative">
                      <div className="flex items-center justify-between font-bold text-amber-300 text-sm">
                        <div className="flex items-center space-x-2">
                          <AlertCircle size={18} className="text-amber-400 flex-shrink-0" />
                          <span>Domínio Não Autorizado</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setUnauthorizedDomain(null)}
                          className="text-amber-400 hover:text-amber-200 font-normal px-1.5 py-0.5 rounded text-xs cursor-pointer"
                        >
                          ✕ Fechar
                        </button>
                      </div>
                      <p className="leading-relaxed text-slate-300">
                        A segurança do Firebase bloqueia o Login com Google em domínios não cadastrados. Para habilitar o login Google neste link, cadastre o domínio abaixo:
                      </p>
                      <div className="flex items-center justify-between p-2.5 bg-slate-900/90 border border-amber-500/30 rounded-xl font-mono text-[11px] text-amber-300 break-all">
                        <span className="truncate mr-2">{unauthorizedDomain}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(unauthorizedDomain);
                            setDomainCopied(true);
                            setTimeout(() => setDomainCopied(false), 3000);
                          }}
                          className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold rounded-lg transition flex items-center space-x-1 flex-shrink-0 cursor-pointer"
                        >
                          {domainCopied ? (
                            <>
                              <CheckCircle size={13} className="text-emerald-400" />
                              <span className="text-emerald-400">Copiado!</span>
                            </>
                          ) : (
                            <span>Copiar</span>
                          )}
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-300 space-y-1 bg-slate-900/50 p-2.5 rounded-xl border border-slate-800">
                        <p className="font-bold text-amber-400">Como autorizar no Firebase (3 passos rápidos):</p>
                        <p>1. Abra o <strong>Console do Firebase</strong> (projeto <code className="text-sky-400">vista-aerea--orcamentos</code>).</p>
                        <p>2. Vá em <strong>Authentication</strong> &gt; <strong>Configurações</strong> &gt; <strong>Domínios autorizados</strong>.</p>
                        <p>3. Clique em <strong>Adicionar domínio</strong> e cole o endereço copiado.</p>
                      </div>
                      <p className="text-[11px] text-sky-300 font-semibold pt-1 border-t border-amber-500/20">
                        💡 <strong>Alternativa imediata:</strong> Faça login ou crie sua conta digitando seu <strong>E-mail e Senha</strong> logo acima, que não possui restrições de domínio!
                      </p>
                    </div>
                  )}
                </form>

                <div className="pt-3 border-t border-slate-900 flex justify-between items-center text-xs text-slate-500">
                  <span>Não tem conta corporativa?</span>
                  <button
                    onClick={() => handleModeChange('register')}
                    className="text-sky-400 font-bold hover:underline cursor-pointer flex items-center"
                  >
                    Criar Conta
                    <ChevronRight size={12} className="ml-0.5" />
                  </button>
                </div>
              </motion.div>
            )}

            {mode === 'register' && (
              <motion.div
                key="register"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                className="space-y-4"
              >
                <div>
                  <h3 className="text-base font-bold text-white flex items-center space-x-1.5">
                    <UserPlus size={18} className="text-indigo-400" />
                    <span>Criar uma Nova Conta</span>
                  </h3>
                  <p className="text-xs text-slate-400">Cadastre-se para acessar o sistema</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nome Completo</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                        <UserPlus size={16} />
                      </span>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Seu nome completo"
                        className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">E-mail corporativo</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                        <Mail size={16} />
                      </span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder=""
                        autoCorrect="on"
                        spellCheck={true}
                        className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Crie uma Senha</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                        <Lock size={16} />
                      </span>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder=""
                        className="w-full pl-9 pr-9 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 transition"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {errorMess && (
                    <div className="p-3 bg-red-950/40 border border-red-900/50 rounded-xl flex items-start space-x-2 text-xs text-red-400">
                      <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
                      <span>{errorMess}</span>
                    </div>
                  )}

                  {successMess && (
                    <div className="p-3 bg-emerald-950/40 border border-emerald-900/50 rounded-xl flex items-start space-x-2 text-xs text-emerald-400">
                      <CheckCircle size={16} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span>{successMess}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-sky-600 hover:from-indigo-600 hover:to-sky-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-lg active:scale-95 flex items-center justify-center space-x-1.5 cursor-pointer mt-2"
                  >
                    {loading ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Criar minha conta</span>
                        <ChevronRight size={14} />
                      </>
                    )}
                  </button>
                </form>

                <div className="pt-3 border-t border-slate-900 flex justify-between items-center text-xs text-slate-500">
                  <span>Já é cadastrado?</span>
                  <button
                    onClick={() => handleModeChange('login')}
                    className="text-sky-400 font-bold hover:underline cursor-pointer flex items-center"
                  >
                    Fazer Login
                    <ChevronRight size={12} className="ml-0.5" />
                  </button>
                </div>
              </motion.div>
            )}

            {mode === 'forgot' && (
              <motion.div
                key="forgot"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-4"
              >
                <div>
                  <h3 className="text-base font-bold text-white flex items-center space-x-1.5">
                    <Sparkles size={18} className="text-sky-400" />
                    <span>Esqueceu sua senha?</span>
                  </h3>
                  <p className="text-xs text-slate-400">Insira seu e-mail para recuperar sua senha.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Seu E-mail cadastrado</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                        <Mail size={16} />
                      </span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder=""
                        className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
                        required
                      />
                    </div>
                  </div>

                  {errorMess && (
                    <div className="p-3 bg-red-950/40 border border-red-900/50 rounded-xl flex items-start space-x-2 text-xs text-red-400">
                      <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
                      <span>{errorMess}</span>
                    </div>
                  )}

                  {successMess && (
                    <div className="p-3 bg-emerald-950/40 border border-emerald-900/50 rounded-xl flex flex-col items-start gap-1 text-xs text-emerald-400">
                      <div className="flex items-start space-x-2">
                        <CheckCircle size={16} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                        <span>{successMess}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex space-x-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleModeChange('login')}
                      className="w-1/3 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold border border-slate-800 transition shadow-sm cursor-pointer"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-2/3 py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold transition shadow-lg flex items-center justify-center space-x-1 cursor-pointer"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <span>Recuperar</span>
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
