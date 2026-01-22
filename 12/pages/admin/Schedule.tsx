
import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  ChevronLeft, ChevronRight, Plus, X, Clock, User, Home, Trash2, MapPin, 
  Users as UsersIcon, FileText, Check, Loader2, Repeat, Layers, AlertTriangle,
  MessageSquareText, CheckCircle2, Ban, Sparkles, Calendar as CalendarIcon, ArrowRight, ListFilter, LayoutGrid, BedDouble,
  Save, Info, CalendarRange, CheckCircle, FastForward, CalendarDays, Tag, RefreshCcw
} from 'lucide-react';
import { Appointment, AppointmentStatus, UserRole } from '../../types';
import { format, endOfMonth, eachDayOfInterval, isSameDay, addDays } from 'date-fns';
import { pt } from 'date-fns/locale/pt';

const AdminSchedule: React.FC = () => {
  const { appointments, users, addAppointment, updateAppointment, updateAppointmentSeries, deleteAppointment, currentUser, addToast, alProperties, timeEntries, refreshALData } = useApp();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState<string>('ALL');
  const [selectedClientFilter, setSelectedClientFilter] = useState<string>('ALL');
  const [isGroupingEnabled, setIsGroupingEnabled] = useState(false); 

  const [showModal, setShowModal] = useState(false);
  const [showSeriesPrompt, setShowSeriesPrompt] = useState(false);
  const [promptAction, setPromptAction] = useState<'SAVE' | 'DELETE'>('SAVE');
  
  const [editingAppt, setEditingAppt] = useState<Appointment | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const isEmployee = currentUser?.role === UserRole.EMPLOYEE;
  const isClient = currentUser?.role === UserRole.CLIENT;

  const initialFormData: Partial<Appointment> = {
    title: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    checkInDate: format(new Date(), 'yyyy-MM-dd'),
    stayType: 'SIMPLE',
    intermediateCleaning: false,
    cleaningFrequency: 3,
    startTime: '09:00',
    endTime: '13:00',
    status: AppointmentStatus.PENDING,
    clientId: '',
    clientName: '',
    employeeId: '',
    secondEmployeeId: '',
    thirdEmployeeId: '',
    fourthEmployeeId: '',
    value: 0,
    isALService: false,
    propertyName: '',
    location: '',
    notes: '',
    recurring: false,
    recurrenceType: 'WEEKLY',
    recurrenceInterval: 1,
    recurringEndDate: format(addDays(new Date(), 90), 'yyyy-MM-dd'),
    seriesId: ''
  };

  const [formData, setFormData] = useState<Partial<Appointment>>(initialFormData);

  const processedAppointments = useMemo(() => {
    let filtered = [...appointments];
    const myId = String(currentUser?.id);
    
    if (isClient) {
        filtered = filtered.filter(a => String(a.clientId) === myId);
    } else if (isEmployee) {
        // Funcionário vê apenas os seus eventos atribuídos
        filtered = filtered.filter(a => {
            const assignedIds = [a.employeeId, a.secondEmployeeId, a.thirdEmployeeId, a.fourthEmployeeId].map(id => String(id));
            return assignedIds.includes(myId);
        });
    }

    if (isAdmin) {
        if (selectedEmployeeFilter !== 'ALL') {
            const filterId = String(selectedEmployeeFilter);
            filtered = filtered.filter(a => [a.employeeId, a.secondEmployeeId, a.thirdEmployeeId, a.fourthEmployeeId].map(id => String(id)).includes(filterId));
        }
        if (selectedClientFilter !== 'ALL') {
            filtered = filtered.filter(a => String(a.clientId) === String(selectedClientFilter));
        }
    }

    if (!isGroupingEnabled) return filtered.sort((a, b) => new Date(`${a.date}T${a.startTime}`).getTime() - new Date(`${b.date}T${b.startTime}`).getTime());

    // Agrupamento para AL
    const grouped: Appointment[] = [];
    const alMap = new Map<string, { base: Appointment, items: Appointment[] }>();

    filtered.forEach(appt => {
        if (appt.isALService && appt.propertyName && appt.status !== AppointmentStatus.CANCELLED) {
            const key = `${appt.date}_${appt.propertyName.trim().toLowerCase()}`;
            if (alMap.has(key)) alMap.get(key)!.items.push(appt);
            else alMap.set(key, { base: { ...appt }, items: [appt] });
        } else grouped.push(appt);
    });

    alMap.forEach((entry) => {
        if (entry.items.length > 1) {
            const rooms = entry.items.map(item => {
                const titleMatch = item.title.match(/(?:Quarto|Room|#)\s*([^\s,(-]+)/i);
                return titleMatch ? titleMatch[1].trim() : null;
            }).filter(Boolean);
            const uniqueRooms = Array.from(new Set(rooms));
            const roomLabel = uniqueRooms.length > 0 ? uniqueRooms.join(', ') : `${entry.items.length} unidades`;
            entry.base.title = `${entry.base.propertyName} [${roomLabel}]`;
            entry.base.id = entry.items.map(it => it.id).join(',');
        } else entry.base.title = entry.base.propertyName || entry.base.title;
        grouped.push(entry.base);
    });

    return grouped.sort((a, b) => new Date(`${a.date}T${a.startTime}`).getTime() - new Date(`${b.date}T${b.startTime}`).getTime());
  }, [appointments, currentUser, isAdmin, isEmployee, isClient, selectedEmployeeFilter, selectedClientFilter, isGroupingEnabled]);

  const daysInMonth = useMemo(() => {
    const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const end = endOfMonth(currentDate);
    return eachDayOfInterval({ start, end });
  }, [currentDate]);

  const firstDayOfMonthIndex = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
  const emptyDays = Array(firstDayOfMonthIndex).fill(null);

  const getAppointmentStyle = (appt: Appointment) => {
    let style: React.CSSProperties = { color: '#ffffff' };
    
    if (isEmployee) {
        // Funcionário vê tudo em azul como solicitado
        style.backgroundColor = '#2563eb';
    } else if (isClient) {
        if (appt.status === AppointmentStatus.CANCELLED) style.backgroundColor = '#94a3b8';
        else if (appt.status === AppointmentStatus.PENDING) style.backgroundColor = '#ef4444';
        else style.backgroundColor = '#3b82f6';
    } else {
        // Admin vê cores dos funcionários
        if (appt.status === AppointmentStatus.CANCELLED) {
            style.backgroundColor = '#94a3b8';
            style.opacity = 0.6;
        } else if (appt.status === AppointmentStatus.PENDING) {
            style.backgroundColor = '#ef4444';
        } else {
            const assignedIds = [appt.employeeId, appt.secondEmployeeId, appt.thirdEmployeeId, appt.fourthEmployeeId].filter(id => id && id !== '');
            const colors = assignedIds.map(id => users.find(u => String(u.id) === String(id))?.color || '#3b82f6');
            if (colors.length <= 1) {
                style.backgroundColor = colors[0] || '#3b82f6';
            } else {
                const step = 100 / colors.length;
                const stops = colors.map((color, i) => `${color} ${i * step}%, ${color} ${(i + 1) * step}%`);
                style.background = `linear-gradient(90deg, ${stops.join(', ')})`;
            }
        }
    }

    if (appt.isALService && appt.status !== AppointmentStatus.CANCELLED) { 
        style.borderLeft = '6px solid #800020'; 
    } else if (appt.status === AppointmentStatus.COMPLETED) {
        style.borderLeft = '6px solid #10b981';
    }

    return style;
  };

  const getEmployeeObservation = (apptId: string) => {
    const actualId = String(apptId).split(',')[0];
    return timeEntries.find(te => String(te.appointmentId) === actualId)?.notes;
  };

  const handleEventClick = (appt: Appointment) => {
    setEditingAppt(appt);
    setFormData({ ...appt });
    setShowModal(true);
  };

  const handleNewAppointment = () => {
    setEditingAppt(null);
    setFormData({ ...initialFormData, date: format(new Date(), 'yyyy-MM-dd') });
    setShowModal(true);
  };

  const executeSave = async (mode: 'SINGLE' | 'ALL' | 'FUTURE') => {
    setIsSubmitting(true);
    let finalStatus = formData.status;
    if (isClient && editingAppt) finalStatus = AppointmentStatus.PENDING;

    const dataToSave = { 
        ...formData, 
        id: editingAppt ? editingAppt.id : '',
        clientId: formData.clientId || currentUser?.id,
        status: finalStatus,
        clientName: users.find(u => String(u.id) === String(formData.clientId))?.name || formData.clientName || currentUser?.name
    } as Appointment;

    let success = false;
    if (editingAppt) {
        if (isAdmin && dataToSave.seriesId && mode !== 'SINGLE') {
          success = await updateAppointmentSeries(dataToSave, mode, editingAppt.date);
        } else {
          success = await updateAppointment(dataToSave);
        }
    } else {
      success = await addAppointment(dataToSave);
    }
    
    setIsSubmitting(false);
    if (success) {
      setShowModal(false); setShowSeriesPrompt(false); setEditingAppt(null); await refreshALData();
      addToast("Sucesso", "Agendamento gravado.", "success");
    }
  };

  const handleDeleteOrCancel = async (mode: 'SINGLE' | 'ALL' | 'FUTURE' = 'SINGLE') => {
      if (isEmployee || !editingAppt) return;
      if (!window.confirm(isClient ? "Deseja cancelar?" : "Eliminar permanentemente?")) return;
      
      setIsSubmitting(true);
      let success = false;
      if (isClient) {
          success = await updateAppointment({ ...editingAppt, status: AppointmentStatus.CANCELLED });
      } else {
          success = await deleteAppointment(editingAppt.id, mode);
      }
      setIsSubmitting(false);
      if (success) {
          setShowModal(false); setShowSeriesPrompt(false); setEditingAppt(null); await refreshALData();
      }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-[2rem] shadow-soft border border-slate-100">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="bg-slate-100 p-1 rounded-xl flex items-center">
             <button onClick={() => setCurrentDate(addDays(currentDate, -30))} className="p-2 hover:bg-white rounded-lg text-slate-500 transition-all"><ChevronLeft size={18}/></button>
             <span className="px-6 flex items-center text-[10px] font-black uppercase text-slate-800 tracking-widest min-w-[140px] justify-center">{format(currentDate, 'MMMM yyyy', { locale: pt })}</span>
             <button onClick={() => setCurrentDate(addDays(currentDate, 30))} className="p-2 hover:bg-white rounded-lg text-slate-500 transition-all"><ChevronRight size={18}/></button>
          </div>
          {isAdmin && (
            <div className="flex gap-2">
                <select className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-[10px] font-black uppercase" value={selectedEmployeeFilter} onChange={e => setSelectedEmployeeFilter(e.target.value)}>
                    <option value="ALL">Toda a Equipa</option>
                    {users.filter(u => u.role === UserRole.EMPLOYEE).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
                <select className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-[10px] font-black uppercase" value={selectedClientFilter} onChange={e => setSelectedClientFilter(e.target.value)}>
                    <option value="ALL">Todos os Clientes</option>
                    {users.filter(u => u.role === UserRole.CLIENT).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
            </div>
          )}
        </div>
        <div className="flex gap-3">
             <button onClick={() => setIsGroupingEnabled(!isGroupingEnabled)} className={`px-5 py-3 rounded-2xl font-black text-[10px] uppercase border flex items-center gap-2 ${isGroupingEnabled ? 'bg-slate-900 text-white border-slate-900 shadow-lg' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50 transition-all'}`}>
                {isGroupingEnabled ? <LayoutGrid size={16}/> : <ListFilter size={16}/>} {isGroupingEnabled ? 'Agrupado' : 'Simples'}
            </button>
            {(isAdmin || isClient) && (
                <button onClick={handleNewAppointment} className="bg-blue-600 text-white px-8 py-3.5 rounded-2xl font-black text-[10px] uppercase shadow-xl flex items-center gap-3 hover:bg-blue-700 transition-all active:scale-95">
                    <Plus size={18} strokeWidth={3} /> NOVO AGENDAMENTO
                </button>
            )}
        </div>
      </div>

      <div className="bg-white rounded-[3rem] shadow-soft border border-slate-100 overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-50 bg-slate-50/30">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (<div key={d} className="text-center text-[9px] font-black text-slate-400 py-5 uppercase tracking-[0.2em]">{d}</div>))}
        </div>
        <div className="grid grid-cols-7 min-h-[700px]">
          {emptyDays.map((_, i) => <div key={`empty-${i}`} className="bg-slate-50/10 border-r border-b border-slate-50"></div>)}
          {daysInMonth.map(day => {
            const dayStr = format(day, 'yyyy-MM-dd');
            const dayAppts = processedAppointments.filter(a => a.date === dayStr);
            const isToday = isSameDay(day, new Date());
            return (
              <div key={dayStr} className={`min-h-[140px] p-2 border-r border-b border-slate-50 hover:bg-slate-50/50 transition-all flex flex-col group ${isToday ? 'bg-blue-50/20' : ''}`}>
                <span className={`text-[11px] font-black w-7 h-7 flex items-center justify-center rounded-xl mb-2 transition-colors ${isToday ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-300 group-hover:text-slate-900'}`}>{day.getDate()}</span>
                <div className="flex-1 space-y-1.5 overflow-y-auto no-scrollbar">
                  {dayAppts.map(a => (
                      <div key={a.id} onClick={() => handleEventClick(a)} className="px-2 py-2 rounded-xl text-[9px] font-black truncate cursor-pointer shadow-sm border flex flex-col gap-0.5 transition-all hover:scale-[1.03] relative" style={getAppointmentStyle(a)}>
                         <div className="flex justify-between items-center opacity-80 mb-0.5">
                            <span className="flex items-center gap-1"><Clock size={10}/> {a.startTime}</span>
                            {a.status === AppointmentStatus.COMPLETED && <Check size={10} className="text-white" strokeWidth={4} />}
                         </div>
                         <span className="truncate uppercase tracking-tight">
                            {a.title || a.clientName}
                         </span>
                      </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[350] flex items-center justify-center p-4">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-5xl flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200 overflow-hidden border">
            <div className="p-8 border-b flex justify-between items-center bg-slate-900 text-white shrink-0">
              <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${editingAppt?.status === AppointmentStatus.COMPLETED ? 'bg-emerald-600' : 'bg-blue-600'}`}>
                    {editingAppt?.status === AppointmentStatus.COMPLETED ? <CheckCircle size={24}/> : <CalendarIcon size={24}/>}
                  </div>
                  <div>
                    <h3 className="text-xl font-black uppercase tracking-tight">{editingAppt ? 'Gerir Agendamento' : 'Novo Serviço'}</h3>
                    <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest">{editingAppt ? `ESTADO: ${editingAppt.status}` : 'CRIAÇÃO'}</p>
                  </div>
              </div>
              <button onClick={() => setShowModal(false)} className="p-3 hover:bg-white/10 rounded-2xl transition-all"><X size={28}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-10 space-y-10 bg-white custom-scrollbar">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    <div className="space-y-8">
                        <div>
                            <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 ml-1">Título do Serviço</label>
                            <input disabled={isEmployee || (editingAppt && editingAppt.status === AppointmentStatus.COMPLETED)} className="w-full border-2 border-slate-100 rounded-2xl p-5 bg-slate-50 font-black text-slate-800 outline-none focus:border-blue-600" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
                        </div>
                        {isAdmin && (
                            <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner">
                                <button type="button" onClick={() => setFormData({...formData, isALService: false})} className={`flex-1 py-3.5 rounded-xl font-black text-[10px] uppercase transition-all flex items-center justify-center gap-2 ${!formData.isALService ? 'bg-white text-blue-600 shadow-md ring-1 ring-blue-100' : 'text-slate-400'}`}>Particular</button>
                                <button type="button" onClick={() => setFormData({...formData, isALService: true})} className={`flex-1 py-3.5 rounded-xl font-black text-[10px] uppercase transition-all flex items-center justify-center gap-2 ${formData.isALService ? 'bg-white text-amber-600 shadow-md ring-1 ring-amber-100' : 'text-slate-400'}`}>AL</button>
                            </div>
                        )}
                        {formData.isALService ? (
                            <select disabled={!isAdmin && !isClient} className="w-full border-2 border-slate-100 rounded-2xl p-5 bg-slate-50 font-black text-xs uppercase outline-none" value={formData.propertyName} onChange={e => setFormData({...formData, propertyName: e.target.value})}>
                                <option value="">-- Selecionar Propriedade --</option>
                                {alProperties.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                            </select>
                        ) : (
                            <div className="grid grid-cols-2 gap-4">
                                <select disabled={!isAdmin} className="w-full border-2 border-slate-100 rounded-2xl p-5 bg-slate-50 font-black text-xs uppercase" value={formData.clientId} onChange={e => setFormData({...formData, clientId: e.target.value})}>
                                    <option value="">-- Cliente --</option>
                                    {users.filter(u => u.role === UserRole.CLIENT).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                                </select>
                                {isAdmin && <input type="number" step="0.01" className="w-full border-2 border-slate-100 rounded-2xl p-5 bg-slate-50 font-black text-xs" value={formData.value || ''} onChange={e => setFormData({...formData, value: parseFloat(e.target.value) || 0})} placeholder="Valor €" />}
                            </div>
                        )}
                    </div>
                    <div className="space-y-8">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 ml-1">Data</label>
                                <input disabled={isEmployee || (editingAppt && editingAppt.status === AppointmentStatus.COMPLETED)} type="date" className="w-full border-2 border-slate-100 rounded-2xl p-4 bg-slate-50 font-black text-blue-600" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 ml-1">Início</label>
                                    <input disabled={isEmployee || (editingAppt && editingAppt.status === AppointmentStatus.COMPLETED)} type="time" className="w-full border border-slate-200 rounded-xl p-4 bg-slate-50 font-bold" value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase text-slate-400 mb-2 ml-1">Fim</label>
                                    <input disabled={isEmployee || (editingAppt && editingAppt.status === AppointmentStatus.COMPLETED)} type="time" className="w-full border border-slate-200 rounded-xl p-4 bg-slate-50 font-bold" value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})} />
                                </div>
                            </div>
                        </div>
                        <input disabled={!isAdmin && !isClient} type="text" className="w-full border-2 border-slate-100 rounded-2xl p-5 bg-slate-50 font-bold" placeholder="Morada completa..." value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
                    </div>
                </div>

                {isAdmin && (
                    <div className="bg-blue-50/50 p-8 rounded-[3rem] border border-blue-100 space-y-6">
                        <h4 className="text-xs font-black uppercase text-blue-600 tracking-widest flex items-center gap-3"><RefreshCcw size={18}/> Configuração de Recorrência</h4>
                        <div className="flex items-center gap-4 mb-4">
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input type="checkbox" checked={formData.recurring} onChange={e => setFormData({...formData, recurring: e.target.checked})} className="w-6 h-6 accent-blue-600 rounded" />
                                <span className="text-[11px] font-black uppercase text-slate-700">Ativar Repetição em Série</span>
                            </label>
                        </div>
                        {formData.recurring && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-top-2">
                                <div>
                                    <label className="block text-[8px] font-black uppercase text-slate-400 mb-2">Frequência</label>
                                    <select className="w-full border border-slate-200 rounded-xl p-3 bg-white text-[10px] font-bold uppercase" value={formData.recurrenceType} onChange={e => setFormData({...formData, recurrenceType: e.target.value as any})}>
                                        <option value="DAILY">DIÁRIO</option>
                                        <option value="WEEKLY">SEMANAL</option>
                                        <option value="CUSTOM_INTERVAL">INTERVALO PERSONALIZADO (DIAS)</option>
                                    </select>
                                </div>
                                {formData.recurrenceType === 'CUSTOM_INTERVAL' && (
                                    <div>
                                        <label className="block text-[8px] font-black uppercase text-slate-400 mb-2">A cada quantos dias?</label>
                                        <input type="number" min="1" className="w-full border border-slate-200 rounded-xl p-3 bg-white font-bold" value={formData.recurrenceInterval} onChange={e => setFormData({...formData, recurrenceInterval: parseInt(e.target.value) || 1})} />
                                    </div>
                                )}
                                <div>
                                    <label className="block text-[8px] font-black uppercase text-slate-400 mb-2">Até Quando?</label>
                                    <input type="date" className="w-full border border-slate-200 rounded-xl p-3 bg-white font-bold" value={formData.recurringEndDate} onChange={e => setFormData({...formData, recurringEndDate: e.target.value})} />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {isAdmin && (
                    <div className="bg-slate-50 p-8 rounded-[3rem] border border-slate-200">
                        <h4 className="text-xs font-black uppercase text-slate-500 tracking-widest mb-6 flex items-center gap-3"><UsersIcon size={18} className="text-blue-500"/> Atribuição de Equipa</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {[{l: 'Líder', k: 'employeeId'},{l: 'Aux 1', k: 'secondEmployeeId'},{l: 'Aux 2', k: 'thirdEmployeeId'},{l: 'Aux 3', k: 'fourthEmployeeId'}].map((s) => (
                                <div key={s.k}>
                                    <label className="block text-[8px] font-black uppercase text-slate-400 mb-2 ml-1">{s.l}</label>
                                    <select className="w-full border border-slate-200 rounded-xl p-3 bg-white text-[10px] font-bold uppercase outline-none" value={(formData as any)[s.k] || ''} onChange={e => setFormData({...formData, [s.k]: e.target.value})}>
                                        <option value="">-- Vazio --</option>
                                        {users.filter(u => u.role === UserRole.EMPLOYEE && u.active).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                                    </select>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    <div className="space-y-4">
                        <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><FileText size={16} className="text-blue-500"/> Instruções Adm.</label>
                        <textarea disabled={isEmployee || (editingAppt && editingAppt.status === AppointmentStatus.COMPLETED)} className="w-full h-40 border-2 border-slate-100 rounded-3xl p-6 bg-slate-50 font-medium text-slate-700 outline-none shadow-inner resize-none" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} placeholder="..." />
                    </div>
                    {editingAppt && (
                        <div className="space-y-4">
                            <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><MessageSquareText size={16} className="text-emerald-500"/> Relatório da Equipa</label>
                            <div className="w-full h-40 border-2 border-emerald-100 rounded-3xl p-8 bg-emerald-50/30 overflow-y-auto italic text-sm text-slate-600">
                                {getEmployeeObservation(editingAppt.id) || 'Sem relatório enviado.'}
                            </div>
                        </div>
                    )}
                </div>

                <div className="pt-10 border-t flex flex-col sm:flex-row justify-between items-center gap-4 pb-10">
                    <div className="flex gap-3 w-full sm:w-auto">
                        {editingAppt && !isEmployee && editingAppt.status !== AppointmentStatus.CANCELLED && (
                            <button onClick={() => { if (isAdmin && editingAppt.seriesId) { setPromptAction('DELETE'); setShowSeriesPrompt(true); } else handleDeleteOrCancel('SINGLE'); }} className="px-8 py-4 bg-rose-50 text-rose-600 rounded-2xl font-black text-[10px] uppercase border border-rose-100 flex items-center gap-2"><Trash2 size={16}/> {isAdmin ? 'ELIMINAR' : 'CANCELAR'}</button>
                        )}
                        <button onClick={() => setShowModal(false)} className="px-8 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase hover:bg-slate-200">Fechar</button>
                    </div>
                    {!isEmployee && (!isClient || (isClient && (!editingAppt || editingAppt.status !== AppointmentStatus.COMPLETED))) && (
                        <button onClick={() => { if (isAdmin && editingAppt?.seriesId) { setPromptAction('SAVE'); setShowSeriesPrompt(true); } else executeSave('SINGLE'); }} disabled={isSubmitting} className="w-full sm:w-auto px-16 py-5 bg-blue-600 text-white rounded-[2rem] font-black text-xs uppercase shadow-xl hover:bg-blue-700 flex items-center justify-center gap-3">
                            {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                            {editingAppt ? (isClient ? 'SUBMETER' : 'GRAVAR') : 'AGENDAR'}
                        </button>
                    )}
                </div>
            </div>
          </div>
        </div>
      )}

      {showSeriesPrompt && editingAppt && isAdmin && (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[600] flex items-center justify-center p-4">
              <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-lg p-10 text-center border">
                  <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center mx-auto mb-6 ${promptAction === 'SAVE' ? 'bg-blue-100 text-blue-600' : 'bg-rose-100 text-rose-600'}`}><Repeat size={32}/></div>
                  <h3 className="text-xl font-black text-slate-800 uppercase mb-2">{promptAction === 'SAVE' ? 'Atualizar Série' : 'Eliminar Série'}</h3>
                  <p className="text-slate-400 text-[10px] font-black uppercase mb-10">Este serviço faz parte de uma sequência vinculada.</p>
                  <div className="grid grid-cols-1 gap-3">
                      <button onClick={() => promptAction === 'SAVE' ? executeSave('SINGLE') : handleDeleteOrCancel('SINGLE')} className="w-full py-4 bg-slate-50 text-slate-700 border-2 rounded-2xl font-black text-[10px] uppercase hover:border-blue-600 transition-all flex items-center justify-center gap-3">APENAS ESTE</button>
                      <button onClick={() => promptAction === 'SAVE' ? executeSave('FUTURE') : handleDeleteOrCancel('FUTURE')} className="w-full py-4 bg-blue-50 text-blue-700 border-2 border-blue-100 rounded-2xl font-black text-[10px] uppercase flex items-center justify-center gap-3"><FastForward size={16}/> ESTE E PRÓXIMOS</button>
                      <button onClick={() => promptAction === 'SAVE' ? executeSave('ALL') : handleDeleteOrCancel('ALL')} className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-[11px] uppercase shadow-xl flex items-center justify-center gap-3"><Layers size={18}/> TODA A SÉRIE</button>
                  </div>
                  <button onClick={() => setShowSeriesPrompt(false)} className="mt-8 text-slate-300 font-bold text-[10px] uppercase tracking-widest">Cancelar</button>
              </div>
          </div>
      )}
    </div>
  );
};

export default AdminSchedule;
