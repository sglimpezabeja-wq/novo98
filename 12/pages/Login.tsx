
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { UserRole } from '../types';
import { LOGO_RS_CLEANING_WHITE } from '../constants/brand';
import { User, Lock, Mail, MapPin, Phone, CreditCard, ArrowLeft, Shield, AlertCircle } from 'lucide-react';

const Login: React.FC = () => {
  const { login, addUser, addToast } = useApp();
  const navigate = useNavigate();
  
  // View state
  const [isRegistering, setIsRegistering] = useState(false);
  
  // Login states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  
  // Register states
  const [regData, setRegData] = useState({
      name: '',
      email: '',
      password: '',
      address: '',
      phone: '',
      nif: ''
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Pequeno delay visual para feedback
    setTimeout(async () => {
        const result = await login(email, password, rememberMe);
        setLoading(false);
        if (result.success) {
          navigate('/dashboard');
        } else {
          setError(result.error || 'Credenciais inválidas.');
          triggerShake();
        }
    }, 400);
  };

  const handleRegister = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoading(true);
      setError('');

      const success = await addUser({
          ...regData,
          role: UserRole.CLIENT,
          hourlyRate: 0,
          color: '#0ea5e9'
      });

      setLoading(false);

      if (success) {
          addToast("Conta Criada", "Pode agora entrar no sistema com os seus dados.", "success");
          setIsRegistering(false);
          setEmail(regData.email);
      } else {
          setError("Erro ao criar conta. Verifique se o email já existe ou a sua ligação.");
          triggerShake();
      }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className={`bg-white rounded-[2.5rem] shadow-premium w-full max-w-lg overflow-hidden border border-slate-100 transition-all duration-500 mb-6 ${shake ? 'animate-shake' : ''}`}>
        
        {/* Header Section */}
        <div className="bg-slate-900 p-10 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600 rounded-full blur-[80px] opacity-20 -mr-10 -mt-10"></div>
          <div className="relative z-10">
            <img src={LOGO_RS_CLEANING_WHITE} alt="RS Cleaning Services" className="w-full max-w-[280px] h-auto mx-auto" />
            <p className="text-blue-400 text-[10px] font-black uppercase tracking-[0.4em] mt-2">
              {isRegistering ? 'Portal de Registo' : 'Sistema de Gestão Interna'}
            </p>
          </div>
        </div>

        <div className="p-10">
          {!isRegistering ? (
            /* FORMULÁRIO DE LOGIN */
            <form onSubmit={handleLogin} className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="space-y-4">
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                  <input 
                    type="email" 
                    required 
                    autoComplete="email"
                    placeholder="Email"
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition font-bold text-slate-800"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                  <input 
                    type="password" 
                    required 
                    autoComplete="current-password"
                    placeholder="Palavra-passe"
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition font-bold text-slate-800"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <label className="flex items-center group cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-5 h-5 rounded-lg border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="ml-3 text-xs font-bold text-slate-500 group-hover:text-slate-700 select-none">Manter sessão</span>
                </label>
              </div>

              {error && (
                  <div className="bg-rose-50 text-rose-600 p-4 rounded-xl text-xs font-bold border border-rose-100 flex items-center gap-3">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{error}</span>
                  </div>
              )}
              
              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl transition-all shadow-xl shadow-blue-600/20 disabled:opacity-50 text-xs uppercase tracking-widest active:scale-95"
              >
                {loading ? 'A validar acesso...' : 'Entrar na Plataforma'}
              </button>

              <div className="pt-6 border-t border-slate-100 text-center">
                 <p className="text-slate-400 text-xs font-bold mb-4 uppercase tracking-widest">Novo por aqui?</p>
                 <button 
                   type="button" 
                   onClick={() => setIsRegistering(true)}
                   className="text-blue-600 font-black text-xs uppercase tracking-widest hover:text-blue-800 transition"
                 >
                   Criar nova conta de cliente
                 </button>
              </div>
            </form>
          ) : (
            /* FORMULÁRIO DE REGISTO */
            <form onSubmit={handleRegister} className="space-y-4 animate-in fade-in slide-in-from-right-4">
              <button 
                type="button" 
                onClick={() => setIsRegistering(false)}
                className="flex items-center text-slate-400 hover:text-slate-600 font-bold text-[10px] uppercase tracking-widest mb-4"
              >
                <ArrowLeft size={14} className="mr-2" /> Voltar ao Login
              </button>

              <div className="grid grid-cols-1 gap-4">
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="text" required placeholder="Nome Completo"
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                      value={regData.name} onChange={e => setRegData({...regData, name: e.target.value})}
                    />
                  </div>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="email" required placeholder="Email"
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                      value={regData.email} onChange={e => setRegData({...regData, email: e.target.value})}
                    />
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="password" required placeholder="Palavra-passe"
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                      value={regData.password} onChange={e => setRegData({...regData, password: e.target.value})}
                    />
                  </div>
                  <div className="relative group">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="text" required placeholder="Morada completa"
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                      value={regData.address} onChange={e => setRegData({...regData, address: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                      <div className="relative group">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input 
                          type="text" required placeholder="Telemóvel"
                          className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                          value={regData.phone} onChange={e => setRegData({...regData, phone: e.target.value})}
                        />
                      </div>
                      <div className="relative group">
                        <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input 
                          type="text" required placeholder="NIF"
                          className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500"
                          value={regData.nif} onChange={e => setRegData({...regData, nif: e.target.value})}
                        />
                      </div>
                  </div>
              </div>

              {error && <p className="text-rose-500 text-[10px] font-bold uppercase">{error}</p>}

              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-2xl transition-all shadow-xl disabled:opacity-50 text-[10px] uppercase tracking-[0.2em] mt-4"
              >
                {loading ? 'A criar conta...' : 'Concluir Registo'}
              </button>
            </form>
          )}
        </div>
      </div>
      
      {/* Footer Attribution */}
      <div className="text-center animate-in fade-in slide-in-from-bottom-2 duration-1000 delay-300">
        <div className="flex items-center justify-center gap-2 text-slate-400">
          <Shield size={14} className="text-blue-500" />
          <p className="text-[10px] font-black uppercase tracking-[0.2em]">
            Software Propriedade de <span className="text-slate-600">RS Cleaning Services</span>
          </p>
        </div>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }
      `}</style>
    </div>
  );
};

export default Login;
