
import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Calendar, DollarSign, Clock, TrendingUp, X, Check, MapPin, 
  ChevronRight, RefreshCw, Globe, ArrowRight, Home, Trash2, Loader2, 
  Wallet, BarChart3, ShieldAlert, Palmtree, TrendingDown, Receipt, Activity,
  ClipboardList, CheckCircle2, AlertCircle, Package, BedDouble, 
  ArrowUpRight, PiggyBank, Briefcase, Filter
} from 'lucide-react';
import { AppointmentStatus, TransactionType, Appointment, UserRole, VacationStatus } from '../../types';
import { isAfter, format, isSameMonth } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const KPICard: React.FC<{ 
  title: string; 
  value: string | number; 
  icon: any; 
  color: string; 
  onClick?: () => void;
  alert?: boolean;
  subtitle?: string;
}> = ({ title, value, icon: Icon, color, onClick, alert, subtitle }) => (
  <div onClick={onClick} className={`group bg-white rounded-[2rem] p-6 md:p-8 border-2 shadow-soft relative overflow-hidden transition-all hover:border-blue-200 hover:shadow-premium ${onClick ? 'cursor-pointer active:scale-95' : ''} ${alert && value !== 0 && value !== '€ 0.00' ? 'border-amber-400 animate-pulse-subtle' : 'border-slate-100'}`}>
    <div className={`absolute top-0 right-0 w-32 h-32 -mr-12 -mt-12 rounded-full opacity-5 ${color}`}></div>
    <div className="flex justify-between items-start mb-6">
      <div className={`p-4 rounded-2xl ${color} text-white shadow-lg transition-transform group-hover:scale-110 duration-500`}><Icon size={24} /></div>
      {onClick && <ChevronRight size={18} className="text-slate-300 group-hover:text-blue-500 transition-colors" />}
    </div>
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</p>
    <h3 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">{value}</h3>
    {subtitle && <p className="text-[9px] font-bold text-slate-400 uppercase mt-2">{subtitle}</p>}
  </div>
);

const ApprovalRow: React.FC<{
    item: any;
    type: 'PORTAL' | 'ICAL';
    onApprove: (item: any, staff: any, extra?: any) => Promise<void>;
    onDelete: (id: string) => void;
    onDismiss: (uid: string) => void;
    employees: any[];
    properties: any[];
    processingId: string | null;
}> = ({ item, type, onApprove, onDelete, onDismiss, employees, properties, processingId }) => {
    const [staff, setStaff] = useState({
        leaderId: item.employeeId || '',
        aux1: item.secondEmployeeId || '',
        aux2: item.thirdEmployeeId || '',
        aux3: item.fourthEmployeeId || ''
    });

    const [selectedRooms, setSelectedRooms] = useState<string[]>([]);
    const propObj = useMemo(() => properties.find(p => p.name === item.propertyName), [properties, item.propertyName]);
    const isHospedaria = propObj?.propertyType === 'HOSPEDARIA';
    const availableRooms = useMemo(() => propObj?.definedRooms ? propObj.definedRooms.split(',').map((r: string) => r.trim()) : [], [propObj]);
    const isProcessing = processingId === (type === 'PORTAL' ? item.id : item.uid);

    const toggleRoom = (r: string) => setSelectedRooms(prev => prev.includes(r) ? prev.filter(room => room !== r) : [...prev, r]);

    return (
        <div className="bg-white p-6 rounded-[2.5rem] border shadow-soft flex flex-col gap-6 group hover:border-blue-200 transition-all">
            <div className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm ${type === 'PORTAL' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {type === 'PORTAL' ? <Package size={28}/> : <Globe size={28}/>}
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                           <h4 className="font-black text-slate-800 uppercase text-sm tracking-tight">{item.title}</h4>
                           {type === 'ICAL' && item.icalTitle && (
                               <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[8px] font-black uppercase border border-blue-200">{item.icalTitle}</span>
                           )}
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                            <p className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1"><Calendar size={12}/> {item.date}</p>
                            <span className="text-slate-300">|</span>
                            <p className="text-[10px] text-blue-500 font-black uppercase">{type === 'PORTAL' ? item.clientName : item.propertyName}</p>
                        </div>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => type === 'PORTAL' ? onDelete(item.id) : onDismiss(item.uid)} className="p-3 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"><Trash2 size={20} /></button>
                    <button onClick={() => onApprove(item, staff, { selectedRooms })} disabled={isProcessing} className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase shadow-lg transition-all flex items-center gap-2 ${type === 'PORTAL' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white`}>
                        {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16}/>} APROVAR
                    </button>
                </div>
            </div>

            {type === 'ICAL' && isHospedaria && (
                <div className="p-5 bg-amber-50/50 rounded-[1.5rem] border border-amber-100 space-y-3">
                    <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest flex items-center gap-2"><BedDouble size={14}/> Quartos (Hospedaria)</p>
                    <div className="flex flex-wrap gap-2">
                        {availableRooms.map(room => (
                            <button key={room} onClick={() => toggleRoom(room)} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase transition-all border-2 ${selectedRooms.includes(room) ? 'bg-amber-500 text-white border-amber-500 shadow-md' : 'bg-white text-slate-400 border-slate-200'}`}>{room}</button>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 bg-slate-50 rounded-[1.5rem] border border-slate-100">
                {['Líder', 'Aux 1', 'Aux 2', 'Aux 3'].map((label, idx) => {
                    const key = idx === 0 ? 'leaderId' : `aux${idx}`;
                    return (
                        <div key={label}>
                            <label className="block text-[8px] font-black uppercase text-slate-400 mb-1.5 ml-1 tracking-widest">{label}</label>
                            <select className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-[10px] font-bold outline-none focus:ring-2 focus:ring-blue-500 shadow-sm" value={(staff as any)[key]} onChange={e => setStaff({...staff, [key]: e.target.value})}>
                                <option value="">{idx === 0 ? '-- LÍDER --' : '-- NENHUM --'}</option>
                                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                            </select>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const AdminDashboard: React.FC = () => {
  const { 
    appointments, users, finance, vacationRequests,
    alProperties, icalEvents, icalCancellations, syncAllCalendars, addToast, 
    deleteAppointment, updateAppointment, documents, quoteRequests, addAppointment, 
    dismissIcalEvent, dismissIcalCancellation
  } = useApp();
  
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'PORTAL' | 'ICAL' | 'CANCELS'>('PORTAL');
  const [isSyncingGlobal, setIsSyncingGlobal] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  
  const [portalSearch, setPortalSearch] = useState('');
  const [icalTitleFilter, setIcalTitleFilter] = useState('ALL');
  
  const navigate = useNavigate();
  const now = new Date();

  const portalAppointments = useMemo(() => (appointments || []).filter(a => a.status === AppointmentStatus.PENDING && !a.uid), [appointments]);
  const employees = useMemo(() => (users || []).filter(u => u.role === UserRole.EMPLOYEE && u.active), [users]);
  
  const monthlyRevenue = useMemo(() => (finance || []).filter(f => f.type === TransactionType.INCOME && f.status === 'PAID' && isSameMonth(new Date(f.date), now)).reduce((a,c) => a + c.amount, 0), [finance, now]);
  const monthlyExpenses = useMemo(() => (finance || []).filter(f => f.type === TransactionType.EXPENSE && f.status === 'PAID' && isSameMonth(new Date(f.date), now)).reduce((a,c) => a + c.amount, 0), [finance, now]);
  const pendingQuotesCount = useMemo(() => (quoteRequests || []).filter(r => r.status === 'PENDING').length, [quoteRequests]);

  const uniqueIcalTitles = useMemo(() => {
    const titles = (icalEvents || []).map(ev => ev.icalTitle).filter(Boolean);
    return Array.from(new Set(titles)).sort();
  }, [icalEvents]);

  const filteredIcalEvents = useMemo(() => {
    return (icalEvents || []).filter(ev => icalTitleFilter === 'ALL' || ev.icalTitle === icalTitleFilter);
  }, [icalEvents, icalTitleFilter]);

  const handleGlobalSync = async () => {
    setIsSyncingGlobal(true);
    const res = await syncAllCalendars();
    setIsSyncingGlobal(false);
    if (res.success && res.totalImported > 0) { setActiveTab('ICAL'); setShowPendingModal(true); }
  };

  const handleApproveIcal = async (ev: any, staff: any, extra?: any) => {
      if (!staff.leaderId) { addToast("Equipa", "Selecione pelo menos um líder.", "warning"); return; }
      setProcessingId(ev.uid);
      const propObj = alProperties.find(p => p.name === ev.propertyName);
      const roomsStr = (extra?.selectedRooms?.length > 0) ? ` [${extra.selectedRooms.join(', ')}]` : '';
      const success = await addAppointment({
          id: '', title: (propObj?.propertyType === 'HOSPEDARIA' ? `${ev.propertyName}${roomsStr}` : ev.title),
          date: ev.date, startTime: '11:00', endTime: '15:00', status: AppointmentStatus.APPROVED, isALService: true,
          propertyName: ev.propertyName, uid: ev.uid, location: `AL: ${ev.propertyName}`, value: 0,
          employeeId: staff.leaderId, secondEmployeeId: staff.aux1 || null, thirdEmployeeId: staff.aux2 || null, fourthEmployeeId: staff.aux3 || null
      } as Appointment);
      if (success) { dismissIcalEvent(ev.uid); addToast("Importado", "Reserva iCal agendada.", "success"); }
      setProcessingId(null);
  };

  const handleApprovePortal = async (appt: Appointment, staff: any) => {
      if (!staff.leaderId) { addToast("Equipa", "Líder obrigatório.", "warning"); return; }
      setProcessingId(appt.id);
      const success = await updateAppointment({ ...appt, status: AppointmentStatus.APPROVED, employeeId: staff.leaderId, secondEmployeeId: staff.aux1 || null, thirdEmployeeId: staff.aux2 || null, fourthEmployeeId: staff.aux3 || null });
      setProcessingId(null);
      if (success) addToast("Aprovado", "O serviço foi agendado.", "success");
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row justify-between items-end gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">Painel de Controlo <Activity className="text-blue-500" size={28} /></h2>
          <p className="text-slate-500 font-medium italic">Visão global e em tempo real de todas as operações Seagora.</p>
        </div>
        <button onClick={handleGlobalSync} disabled={isSyncingGlobal} className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center gap-3 hover:bg-blue-700 transition-all">
          {isSyncingGlobal ? <Loader2 size={18} className="animate-spin"/> : <RefreshCw size={18}/>} Sync iCal
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard title="Pedidos Pendentes" value={portalAppointments.length} icon={Clock} color="bg-amber-500" onClick={() => { setActiveTab('PORTAL'); setShowPendingModal(true); }} alert subtitle="Atribuir Equipa" />
        <KPICard title="Reservas iCal" value={icalEvents.length} icon={Globe} color="bg-emerald-500" onClick={() => { setActiveTab('ICAL'); setShowPendingModal(true); }} alert subtitle="Airbnb / Booking" />
        <KPICard title="Dívidas Pendentes" value={`€ ${(finance || []).filter(f => f.status === 'PENDING').reduce((a,c)=>a+c.amount, 0).toFixed(2)}`} icon={Receipt} color="bg-rose-500" alert onClick={() => navigate('/finance')} subtitle="A Receber" />
        <KPICard title="Férias em Aprovação" value={(vacationRequests || []).filter(vr => vr.status === VacationStatus.PENDING).length} icon={Palmtree} color="bg-indigo-600" alert onClick={() => navigate('/vacations')} subtitle="Recursos Humanos" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-[3rem] p-8 border border-slate-100 shadow-soft relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-16 -mt-16 opacity-50"></div>
              <h3 className="text-xs font-black uppercase text-slate-800 tracking-widest mb-6 flex items-center gap-3"><MapPin size={18} className="text-blue-500"/> Próximas Limpezas</h3>
              <div className="space-y-4">
                  {(appointments || []).filter(a => a.status === AppointmentStatus.APPROVED && isAfter(new Date(a.date), now)).slice(0, 5).map(a => (
                      <div key={a.id} className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-blue-200 transition-all cursor-pointer" onClick={() => navigate('/schedule')}>
                          <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 group-hover:text-blue-500 transition-colors shadow-sm">{a.isALService ? <Home size={22}/> : <Activity size={22}/>}</div>
                              <div><p className="text-xs font-black text-slate-800 uppercase tracking-tight">{a.title || a.propertyName}</p><p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">{a.date} • {a.startTime}</p></div>
                          </div>
                          <ArrowRight size={18} className="text-slate-200 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                      </div>
                  ))}
                  {(appointments || []).length === 0 && <p className="text-center py-10 text-slate-300 font-bold uppercase text-[10px]">Sem limpezas futuras.</p>}
              </div>
          </div>
          
          <div className="bg-slate-900 rounded-[3rem] p-8 text-white relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-48 h-48 bg-blue-600 rounded-full blur-[80px] opacity-20 -mr-10 -mt-10"></div>
              <h3 className="text-sm font-black uppercase tracking-widest mb-8 flex items-center gap-3 text-blue-400"><ShieldAlert size={18}/> Status Financeiro (Mês)</h3>
              <div className="space-y-6">
                  <div className="p-5 bg-white/5 border border-white/10 rounded-[1.5rem]">
                      <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">Receita Líquida</p>
                      <p className="text-xl font-black text-white">€ {monthlyRevenue.toFixed(2)}</p>
                  </div>
                  <div className="p-5 bg-white/5 border border-white/10 rounded-[1.5rem]">
                      <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-1">Custos Fixos/Var.</p>
                      <p className="text-xl font-black text-white">€ {monthlyExpenses.toFixed(2)}</p>
                  </div>
                  <div className="p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-[1.5rem]">
                      <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Saldo Operacional</p>
                      <p className="text-2xl font-black text-white">€ {(monthlyRevenue - monthlyExpenses).toFixed(2)}</p>
                  </div>
              </div>
          </div>
      </div>

      {showPendingModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[450] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-5xl flex flex-col max-h-[90vh] border border-white/20">
            <div className="p-8 border-b bg-slate-50 shrink-0">
              <div className="flex justify-between items-center mb-6">
                <div>
                    <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Consola de Atribuição</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">Configure a equipa antes de aprovar os serviços</p>
                </div>
                <button onClick={() => setShowPendingModal(false)} className="p-2 hover:bg-slate-200 rounded-xl transition-all"><X size={28} /></button>
              </div>
              
              <div className="flex gap-2 p-1 bg-slate-200 rounded-2xl w-fit">
                  <button onClick={() => setActiveTab('PORTAL')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${activeTab === 'PORTAL' ? 'bg-white text-amber-600 shadow-md' : 'text-slate-500'}`}>Portal ({portalAppointments.length})</button>
                  <button onClick={() => setActiveTab('ICAL')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${activeTab === 'ICAL' ? 'bg-white text-emerald-600 shadow-md' : 'text-slate-500'}`}>iCal ({icalEvents.length})</button>
                  <button onClick={() => setActiveTab('CANCELS')} className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all ${activeTab === 'CANCELS' ? 'bg-white text-rose-600 shadow-md' : 'text-slate-500'}`}>Cancelados ({icalCancellations.length})</button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar bg-slate-50/30">
                {activeTab === 'PORTAL' && (
                   portalAppointments.length === 0 ? <div className="py-24 text-center text-slate-300 font-black uppercase text-xs">Sem pedidos novos</div> :
                   portalAppointments.map(appt => <ApprovalRow key={appt.id} item={appt} type="PORTAL" onApprove={handleApprovePortal} onDelete={deleteAppointment} onDismiss={() => {}} employees={employees} properties={alProperties} processingId={processingId} />)
                )}

                {activeTab === 'ICAL' && (
                    icalEvents.length === 0 ? <div className="py-24 text-center text-slate-300 font-black uppercase text-xs">Nenhuma reserva detectada</div> :
                    icalEvents.map(ev => <ApprovalRow key={ev.uid} item={ev} type="ICAL" onApprove={handleApproveIcal} onDelete={() => {}} onDismiss={dismissIcalEvent} employees={employees} properties={alProperties} processingId={processingId} />)
                )}

                {activeTab === 'CANCELS' && (
                    icalCancellations.length === 0 ? <div className="py-24 text-center text-slate-300 font-black uppercase text-xs">Tudo em conformidade</div> :
                    icalCancellations.map(cancel => (
                        <div key={cancel.uid} className="bg-white p-6 rounded-[2.5rem] border-2 border-rose-50 shadow-soft flex items-center justify-between gap-6">
                            <div className="flex items-center gap-5">
                                <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center"><AlertCircle size={28}/></div>
                                <div><h4 className="font-black text-slate-800 uppercase text-sm tracking-tight">Cancelada no Canal</h4><p className="text-[10px] text-rose-500 font-bold uppercase mt-1">{cancel.propertyName} • {cancel.date}</p></div>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => dismissIcalCancellation(cancel.uid)} className="px-6 py-3 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase shadow-lg">Ignorar</button>
                                <button onClick={async () => { const appt = appointments.find(a => a.uid === cancel.uid); if (appt) await deleteAppointment(appt.id); dismissIcalCancellation(cancel.uid); addToast("Resolvido", "Reserva removida da agenda.", "success"); }} className="px-6 py-3 bg-rose-600 text-white rounded-xl text-[9px] font-black uppercase shadow-lg">Remover da Agenda</button>
                            </div>
                        </div>
                    ))
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
