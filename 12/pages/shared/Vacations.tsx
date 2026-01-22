
import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { VacationStatus, UserRole, VacationRequest, EmployeeBalance } from '../../types';
import { 
  Palmtree, Calendar, Clock, CheckCircle2, XCircle, 
  AlertCircle, Plus, Trash2, User as UserIcon, 
  ChevronRight, ArrowRight, Loader2, CalendarRange,
  Briefcase, Heart, MessageSquare, Info, ShieldCheck, Check, X, Filter, CalendarDays, History
} from 'lucide-react';
// Fix: Removed parseISO and startOfToday from date-fns imports
import { format, differenceInDays, isAfter, isBefore } from 'date-fns';
import { pt } from 'date-fns/locale/pt';

const Vacations: React.FC = () => {
  const { currentUser, users, vacationRequests, employeeBalances, addVacationRequest, updateVacationRequest, deleteVacationRequest, updateEmployeeBalance, addToast } = useApp();
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'PEDIDOS' | 'SALDOS' | 'CALENDARIO'>(currentUser?.role === UserRole.ADMIN ? 'CALENDARIO' : 'PEDIDOS');
  const [statusFilter, setStatusFilter] = useState<VacationStatus | 'ALL'>(VacationStatus.PENDING);
  
  const [formData, setFormData] = useState<Partial<VacationRequest>>({
    startDate: '',
    endDate: '',
    type: 'VACATION',
    notes: ''
  });

  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const isEmployee = currentUser?.role === UserRole.EMPLOYEE;

  // Filtros de dados
  const myRequests = useMemo(() => 
    vacationRequests.filter(r => r.employeeId === currentUser?.id)
      .sort((a,b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()), 
  [vacationRequests, currentUser]);

  const filteredAllRequests = useMemo(() => {
    let reqs = [...vacationRequests];
    if (statusFilter !== 'ALL') {
        reqs = reqs.filter(r => r.status === statusFilter);
    }
    return reqs.sort((a,b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }, [vacationRequests, statusFilter]);

  // Férias Aprovadas e Futuras (Calendário de Equipa)
  const upcomingAbsences = useMemo(() => {
      // Fix: Used native new Date() instead of startOfToday()
      const today = new Date();
      return vacationRequests
        // Fix: Used native new Date() constructor instead of parseISO
        .filter(r => r.status === VacationStatus.APPROVED && isAfter(new Date(r.endDate), today))
        .sort((a,b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }, [vacationRequests]);

  const myBalance = useMemo(() => 
    employeeBalances.find(b => b.employeeId === currentUser?.id && b.year === new Date().getFullYear()) || 
    { totalDays: 22, usedDays: 0 }, 
  [employeeBalances, currentUser]);

  // Handlers
  const handleAddRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.startDate || !formData.endDate) return;
    
    setIsSubmitting(true);
    const success = await addVacationRequest({
      ...formData,
      employeeId: currentUser?.id,
      status: VacationStatus.PENDING,
      createdAt: new Date().toISOString()
    });
    setIsSubmitting(false);

    if (success) {
      addToast("Pedido Enviado", "O seu pedido de ausência foi registado para análise.", "success");
      setShowAddModal(false);
      setFormData({ startDate: '', endDate: '', type: 'VACATION', notes: '' });
      if (isEmployee) setStatusFilter(VacationStatus.PENDING);
    }
  };

  const handleStatusUpdate = async (req: VacationRequest, newStatus: VacationStatus) => {
    const success = await updateVacationRequest({ ...req, status: newStatus });
    if (success) {
      addToast(
        newStatus === VacationStatus.APPROVED ? "Pedido Aprovado" : "Pedido Rejeitado", 
        `O pedido de ${req.employeeName} foi atualizado.`, 
        newStatus === VacationStatus.APPROVED ? "success" : "info"
      );
      
      if (newStatus === VacationStatus.APPROVED && req.type === 'VACATION') {
          // Fix: Used native Date constructor instead of parseISO
          const days = differenceInDays(new Date(req.endDate), new Date(req.startDate)) + 1;
          const currentBal = employeeBalances.find(b => b.employeeId === req.employeeId && b.year === new Date(req.startDate).getFullYear());
          if (currentBal) {
              await updateEmployeeBalance({ ...currentBal, usedDays: currentBal.usedDays + days });
          } else {
              await updateEmployeeBalance({ id: '', employeeId: req.employeeId, year: new Date(req.startDate).getFullYear(), totalDays: 22, usedDays: days });
          }
      }
    }
  };

  const getTypeLabel = (type: string) => {
      switch(type) {
          case 'VACATION': return { label: 'Férias', color: 'bg-indigo-100 text-indigo-700', icon: Palmtree };
          case 'DAY_OFF': return { label: 'Dia Descanso', color: 'bg-emerald-100 text-emerald-700', icon: Heart };
          case 'SICK': return { label: 'Baixa Médica', color: 'bg-rose-100 text-rose-700', icon: AlertCircle };
          default: return { label: 'Outros', color: 'bg-slate-100 text-slate-700', icon: Info };
      }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header RH */}
      <div className="bg-indigo-900 p-8 md:p-12 rounded-[3rem] shadow-premium text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-violet-600 rounded-full blur-[100px] opacity-20 -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-indigo-300 shadow-xl border border-white/10">
              <Palmtree size={32} />
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tight uppercase">Gestão de Férias</h2>
              <p className="text-indigo-300 text-[10px] font-bold uppercase tracking-[0.3em] mt-1">Recursos Humanos & Ausências</p>
            </div>
          </div>
          {isEmployee && (
              <button onClick={() => setShowAddModal(true)} className="bg-white text-indigo-900 px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl hover:bg-indigo-50 transition-all active:scale-95 flex items-center gap-2">
                <Plus size={18} strokeWidth={3}/> Novo Pedido
              </button>
          )}
        </div>
      </div>

      {/* Estatísticas Pessoais (Funcionário) */}
      {isEmployee && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-soft">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Direito Anual</p>
                  <p className="text-3xl font-black text-indigo-900">{myBalance.totalDays} <span className="text-sm font-bold text-slate-300">dias</span></p>
              </div>
              <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-soft">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Dias Gozados</p>
                  <p className="text-3xl font-black text-emerald-600">{myBalance.usedDays} <span className="text-sm font-bold text-slate-300">dias</span></p>
              </div>
              <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-soft">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Em Aprovação</p>
                  <p className="text-3xl font-black text-amber-500">{myRequests.filter(r => r.status === VacationStatus.PENDING).length} <span className="text-sm font-bold text-slate-300">pedidos</span></p>
              </div>
              <div className="bg-indigo-600 p-6 rounded-[2rem] shadow-xl text-white">
                  <p className="text-[10px] font-black text-indigo-200 uppercase tracking-widest mb-2">Disponíveis</p>
                  <p className="text-3xl font-black">{myBalance.totalDays - myBalance.usedDays} <span className="text-sm font-bold text-indigo-300/50">dias</span></p>
              </div>
          </div>
      )}

      {/* Painel Principal */}
      <div className="bg-white rounded-[3rem] shadow-soft border border-slate-100 overflow-hidden">
        <div className="flex border-b overflow-x-auto no-scrollbar">
            <button onClick={() => setActiveTab('CALENDARIO')} className={`flex-1 min-w-[150px] py-6 font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeTab === 'CALENDARIO' ? 'text-indigo-600 border-b-4 border-indigo-600' : 'text-slate-400 hover:bg-slate-50'}`}>
                <CalendarDays size={14}/> {isAdmin ? 'Mapa de Equipa' : 'Próximas Férias'}
            </button>
            <button onClick={() => setActiveTab('PEDIDOS')} className={`flex-1 min-w-[150px] py-6 font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeTab === 'PEDIDOS' ? 'text-indigo-600 border-b-4 border-indigo-600' : 'text-slate-400 hover:bg-slate-50'}`}>
                <History size={14}/> {isAdmin ? 'Gestão de Pedidos' : 'Meu Histórico'}
            </button>
            {isAdmin && (
                <button onClick={() => setActiveTab('SALDOS')} className={`flex-1 min-w-[150px] py-6 font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeTab === 'SALDOS' ? 'text-indigo-600 border-b-4 border-indigo-600' : 'text-slate-400 hover:bg-slate-50'}`}>
                   <ShieldCheck size={14}/> Controlo de Saldos
                </button>
            )}
        </div>

        <div className="p-8">
            {activeTab === 'CALENDARIO' ? (
                <div className="space-y-8">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><CheckCircle2 size={20}/></div>
                        <div>
                            <h3 className="font-black text-slate-800 uppercase text-sm">Ausências Confirmadas</h3>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Listagem de períodos aprovados para os próximos dias</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {upcomingAbsences.length === 0 ? (
                            <div className="col-span-full py-20 text-center text-slate-300 font-black uppercase text-xs border-2 border-dashed rounded-[2rem]">
                                Nenhuma ausência aprovada para os próximos tempos.
                            </div>
                        ) : (
                            upcomingAbsences.map(req => {
                                const typeInfo = getTypeLabel(req.type);
                                // Fix: Used native Date constructor instead of parseISO
                                const days = differenceInDays(new Date(req.endDate), new Date(req.startDate)) + 1;
                                // Fix: Used native Date constructor instead of parseISO
                                const isCurrent = isBefore(new Date(req.startDate), new Date()) && isAfter(new Date(req.endDate), new Date());

                                return (
                                    <div key={req.id} className={`p-6 rounded-[2rem] border-2 transition-all relative overflow-hidden ${isCurrent ? 'border-emerald-500 bg-emerald-50/30' : 'border-slate-100 bg-white'}`}>
                                        {isCurrent && <div className="absolute top-0 right-0 bg-emerald-500 text-white px-3 py-1 text-[8px] font-black uppercase tracking-widest rounded-bl-xl">A Decorrer</div>}
                                        <div className="flex items-center gap-4 mb-4">
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${typeInfo.color}`}><typeInfo.icon size={18}/></div>
                                            <div>
                                                <h4 className="font-black text-slate-800 uppercase text-xs">{req.employeeName}</h4>
                                                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{typeInfo.label}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-black text-slate-400 uppercase">Período</span>
                                                <span className="text-[10px] font-black text-indigo-600 uppercase">{days} dias</span>
                                            </div>
                                            <p className="text-sm font-black text-slate-700">
                                                {/* Fix: Used native Date constructor instead of parseISO */}
                                                {format(new Date(req.startDate), "d 'de' MMM", {locale: pt})} — {format(new Date(req.endDate), "d 'de' MMM yyyy", {locale: pt})}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            ) : activeTab === 'PEDIDOS' ? (
                <div className="space-y-6">
                    {/* Filtros de Estado para Admin */}
                    {isAdmin && (
                        <div className="flex gap-2 p-1 bg-slate-100 rounded-2xl w-fit mb-6">
                            {[
                                {v: VacationStatus.PENDING, l: 'Pendentes', c: 'text-amber-600'},
                                {v: VacationStatus.APPROVED, l: 'Aprovados', c: 'text-emerald-600'},
                                {v: VacationStatus.REJECTED, l: 'Rejeitados', c: 'text-rose-600'},
                                {v: 'ALL', l: 'Todos', c: 'text-slate-600'}
                            ].map(f => (
                                <button key={f.v} onClick={() => setStatusFilter(f.v as any)} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase transition-all ${statusFilter === f.v ? 'bg-white shadow-sm ' + f.c : 'text-slate-400'}`}>
                                    {f.l}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="space-y-4">
                        {(isAdmin ? filteredAllRequests : myRequests).length === 0 ? (
                            <div className="py-20 text-center text-slate-300 font-black uppercase text-xs border-2 border-dashed rounded-[2rem]">
                                Nenhum pedido para mostrar de momento.
                            </div>
                        ) : (
                            (isAdmin ? filteredAllRequests : myRequests).map(req => {
                                const typeInfo = getTypeLabel(req.type);
                                // Fix: Used native Date constructor instead of parseISO
                                const days = differenceInDays(new Date(req.endDate), new Date(req.startDate)) + 1;
                                
                                return (
                                    <div key={req.id} className="bg-slate-50/50 border border-slate-100 p-6 rounded-[2rem] flex flex-col md:flex-row justify-between items-center gap-6 hover:border-indigo-200 transition-all group">
                                        <div className="flex items-center gap-6 flex-1 w-full">
                                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm ${typeInfo.color}`}>
                                                <typeInfo.icon size={20}/>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-3 mb-1">
                                                    <h4 className="font-black text-slate-800 uppercase text-sm tracking-tight">
                                                        {isAdmin ? req.employeeName : typeInfo.label}
                                                    </h4>
                                                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                                                        req.status === VacationStatus.PENDING ? 'bg-amber-100 text-amber-700' :
                                                        req.status === VacationStatus.APPROVED ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                                                    }`}>
                                                        {req.status}
                                                    </span>
                                                </div>
                                                <p className="text-[10px] text-slate-500 font-bold uppercase flex items-center gap-2">
                                                    <CalendarRange size={12} className="text-indigo-400"/>
                                                    {/* Fix: Used native Date constructor instead of parseISO */}
                                                    {format(new Date(req.startDate), 'dd MMM')} — {format(new Date(req.endDate), 'dd MMM yyyy')}
                                                    <span className="text-indigo-600 font-black ml-2">• {days} dias</span>
                                                </p>
                                            </div>
                                        </div>
                                        
                                        {isAdmin && req.status === VacationStatus.PENDING ? (
                                            <div className="flex gap-2 w-full md:w-auto">
                                                <button onClick={() => handleStatusUpdate(req, VacationStatus.REJECTED)} className="flex-1 md:flex-none p-3 bg-white text-rose-500 border border-rose-100 rounded-xl hover:bg-rose-50 transition-all shadow-sm flex items-center justify-center"><X size={20}/></button>
                                                <button onClick={() => handleStatusUpdate(req, VacationStatus.APPROVED)} className="flex-[2] md:flex-none px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-center gap-2">
                                                    <CheckCircle2 size={16}/> Aprovar
                                                </button>
                                            </div>
                                        ) : (
                                            (isEmployee && req.status === VacationStatus.PENDING) ? (
                                                <button onClick={() => deleteVacationRequest(req.id)} className="p-3 text-slate-300 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100"><Trash2 size={20}/></button>
                                            ) : (
                                                isAdmin && (
                                                    <button onClick={() => deleteVacationRequest(req.id)} className="p-3 text-slate-100 hover:text-rose-500 transition-all group-hover:text-slate-300"><Trash2 size={20}/></button>
                                                )
                                            )
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {users.filter(u => u.role === UserRole.EMPLOYEE).map(emp => {
                            const bal = employeeBalances.find(b => b.employeeId === emp.id && b.year === new Date().getFullYear()) || { totalDays: 22, usedDays: 0 };
                            return (
                                <div key={emp.id} className="bg-white border-2 border-slate-100 p-6 rounded-[2rem] hover:border-indigo-300 transition-all shadow-sm">
                                    <div className="flex items-center gap-4 mb-6">
                                        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-black text-slate-400">{emp.name.charAt(0)}</div>
                                        <div><h4 className="font-black text-slate-800 uppercase text-xs">{emp.name}</h4><p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Saldo {new Date().getFullYear()}</p></div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Gozados</p>
                                            <p className="text-xl font-black text-emerald-600">{bal.usedDays}</p>
                                        </div>
                                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Total</p>
                                            <p className="text-xl font-black text-slate-800">{bal.totalDays}</p>
                                        </div>
                                    </div>
                                    <button className="w-full mt-4 py-2 text-[9px] font-black uppercase text-indigo-600 bg-indigo-50 rounded-xl hover:bg-indigo-100 transition-all border border-indigo-100">Ajustar Saldo</button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
      </div>

      {/* Modal de Pedido */}
      {showAddModal && (
          <div className="fixed inset-0 bg-indigo-950/80 backdrop-blur-md z-[550] flex items-center justify-center p-4">
              <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-xl p-8 md:p-12 animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col border border-white/20">
                  <div className="flex justify-between items-center mb-8 border-b pb-6">
                      <div>
                        <h3 className="text-2xl font-black text-indigo-900 uppercase tracking-tighter">Solicitar Ausência</h3>
                        <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mt-1">Preencha os detalhes do período</p>
                      </div>
                      <button onClick={() => setShowAddModal(false)} className="p-3 hover:bg-slate-100 rounded-full transition-all text-slate-300"><X size={32}/></button>
                  </div>

                  <form onSubmit={handleAddRequest} className="space-y-8">
                      <div>
                          <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3 block ml-1">Tipo de Solicitação</label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              {[
                                  {v: 'VACATION', l: 'Férias', i: Palmtree},
                                  {v: 'DAY_OFF', l: 'Descanso', i: Heart},
                                  {v: 'SICK', l: 'Baixa', i: AlertCircle},
                                  {v: 'OTHER', l: 'Outro', i: Info}
                              ].map(t => (
                                  <button 
                                    key={t.v}
                                    type="button"
                                    onClick={() => setFormData({...formData, type: t.v as any})}
                                    className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${formData.type === t.v ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg' : 'bg-slate-50 text-slate-400 border-slate-100 hover:border-indigo-200'}`}
                                  >
                                      <t.i size={18}/>
                                      <span className="text-[9px] font-black uppercase">{t.l}</span>
                                  </button>
                              ))}
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Data Início</label>
                              <input type="date" className="w-full border-2 border-slate-100 rounded-2xl p-4 bg-slate-50 font-black text-indigo-600 outline-none focus:border-indigo-600 transition-all" value={formData.startDate} onChange={e => setFormData({...formData, startDate: e.target.value})} required />
                          </div>
                          <div className="space-y-2">
                              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Data Fim</label>
                              <input type="date" className="w-full border-2 border-slate-100 rounded-2xl p-4 bg-slate-50 font-black text-indigo-600 outline-none focus:border-indigo-600 transition-all" value={formData.endDate} onChange={e => setFormData({...formData, endDate: e.target.value})} required />
                          </div>
                      </div>

                      <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Justificação / Notas</label>
                          <textarea className="w-full border-2 border-slate-100 rounded-2xl p-4 bg-slate-50 font-bold h-32 outline-none focus:bg-white resize-none shadow-inner" placeholder="..." value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
                      </div>

                      <div className="pt-6 border-t flex flex-col sm:flex-row gap-4">
                          <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase">Cancelar</button>
                          <button type="submit" disabled={isSubmitting} className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-2">
                              {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Check size={18}/>}
                              SUBMETER PEDIDO
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
};

export default Vacations;