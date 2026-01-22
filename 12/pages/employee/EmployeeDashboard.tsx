import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Clock, CheckCircle, Calendar, FileText, ChevronRight, 
  Home, User, Loader2, MapPin, Camera, X, ListChecks, 
  WashingMachine, Tag, Trash2, Dog, Sparkles, Plus, AlertTriangle, 
  Play, Square, ChevronLeft, Image as ImageIcon, Wallet, Banknote, DollarSign, BedDouble, Minus, Zap, BarChart2, PlusCircle, Package, Check, MapPinOff
} from 'lucide-react';
// Fix: Remove startOfMonth and parseISO reported as missing from date-fns exports
import { format, differenceInSeconds, isSameDay } from 'date-fns';
import { pt } from 'date-fns/locale/pt';
import { AppointmentStatus, TransactionType, Appointment } from '../../types';

const KPICard: React.FC<{ title: string; value: string; icon: any; color: string }> = ({ title, value, icon: Icon, color }) => (
  <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-soft flex flex-col gap-3 group transition-all hover:border-blue-200">
    <div className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center text-white shadow-lg`}>
      <Icon size={22} />
    </div>
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
      <h4 className="text-xl font-black text-slate-900 tracking-tight">{value}</h4>
    </div>
  </div>
);

const EmployeeDashboard: React.FC = () => {
  const { currentUser, timeEntries, clockIn, clockOut, alProperties, alRates, addToast, appointments, finance, refreshALData } = useApp();
  const [now, setNow] = useState(new Date());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closeNotes, setCloseNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [cleaningQtys, setCleaningQtys] = useState<Record<string, number>>({});
  const [laundryQtys, setLaundryQtys] = useState<Record<string, number>>({});
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [selectedAppointmentIds, setSelectedAppointmentIds] = useState<string[]>([]);
  const [showManualStart, setShowManualStart] = useState(false);
  const [manualType, setManualType] = useState<'REGULAR' | 'AL' | 'LAUNDRY'>('AL');
  const [manualProp, setManualProp] = useState('');
  const [gpsError, setGpsError] = useState<string | null>(null);

  const normalize = (str: string | undefined | null) => (str || '').trim().toLowerCase().replace(/\s+/g, ' ');

  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        Array.from(e.target.files).forEach((file: File) => {
            const reader = new FileReader();
            reader.onload = (ev) => { if (ev.target?.result) setPhotos(prev => [...prev, ev.target?.result as string]); };
            reader.readAsDataURL(file);
        });
    }
  };

  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);

  const myStats = useMemo(() => {
    if (!currentUser) return { hours: 0, earned: 0, paid: 0, balance: 0 };
    const myEntries = timeEntries.filter(t => String(t.employeeId) === String(currentUser.id));
    const hours = myEntries.reduce((acc, curr) => acc + (curr.totalHours || 0), 0);
    const earned = hours * (currentUser.hourlyRate || 0);
    const paid = finance.filter(f => f.relatedUserId === currentUser.id && f.type === TransactionType.EXPENSE && f.status === 'PAID').reduce((acc, curr) => acc + curr.amount, 0);
    return { hours, earned, paid, balance: earned - paid };
  }, [timeEntries, finance, currentUser]);

  const activeShift = useMemo(() => timeEntries.find(t => String(t.employeeId) === String(currentUser?.id) && t.status === 'OPEN'), [timeEntries, currentUser]);
  const activeAppt = useMemo(() => appointments.find(a => String(a.id) === String(activeShift?.appointmentId)), [appointments, activeShift]);

  const groupedTodayAppointments = useMemo(() => {
      const myId = String(currentUser?.id);
      const todayStr = format(now, 'yyyy-MM-dd');
      
      const todayRaw = appointments.filter(a => 
          a.date === todayStr && 
          a.status === AppointmentStatus.APPROVED && 
          [a.employeeId, a.secondEmployeeId, a.thirdEmployeeId, a.fourthEmployeeId].map(id => String(id)).includes(myId)
      );

      const grouped: Appointment[] = [];
      const alMap = new Map<string, { base: Appointment, items: Appointment[] }>();

      todayRaw.forEach(appt => {
          if (appt.isALService && appt.propertyName) {
              const key = `${appt.date}_${appt.propertyName.trim().toLowerCase()}`;
              if (alMap.has(key)) alMap.get(key)!.items.push(appt);
              else alMap.set(key, { base: { ...appt }, items: [appt] });
          } else grouped.push({ ...appt });
      });

      alMap.forEach((entry) => {
          if (entry.items.length > 1) {
              const rooms = entry.items.map(item => {
                  const tm = item.title.match(/(?:Quarto|Room|#)\s*([^\s,(-]+)/i);
                  return tm ? tm[1].trim() : null;
              }).filter(Boolean);
              const uniqueRooms = Array.from(new Set(rooms));
              const combinedId = entry.items.map(i => String(i.id)).join(',');
              grouped.push({ ...entry.base, id: combinedId, title: `${entry.base.propertyName} [${uniqueRooms.length ? uniqueRooms.join(', ') : entry.items.length + ' un.'}]` });
          } else grouped.push({ ...entry.base });
      });
      return grouped.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [appointments, currentUser, now]);

  const finishedToday = useMemo(() => {
      const myId = String(currentUser?.id);
      const todayStr = format(now, 'yyyy-MM-dd');
      return appointments.filter(a => 
          a.date === todayStr && 
          a.status === AppointmentStatus.COMPLETED && 
          [a.employeeId, a.secondEmployeeId, a.thirdEmployeeId, a.fourthEmployeeId].map(id => String(id)).includes(myId)
      );
  }, [appointments, currentUser, now]);

  const elapsedTime = useMemo(() => {
    if (!activeShift) return null;
    const s = differenceInSeconds(now, new Date(activeShift.startTime));
    return `${Math.floor(s/3600).toString().padStart(2,'0')}:${Math.floor((s%3600)/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`;
  }, [activeShift, now]);

  const getPreciseLocation = (): Promise<{lat: number, lng: number} | null> => {
      setGpsError(null);
      return new Promise((resolve) => {
          if (!navigator.geolocation) { 
              setGpsError("O seu navegador não suporta GPS.");
              resolve(null); 
              return; 
          }
          
          // Aumentamos o timeout para 15 segundos para dar tempo ao hardware
          navigator.geolocation.getCurrentPosition(
              (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
              (err) => {
                  let msg = "Falha ao obter localização.";
                  if (err.code === 1) msg = "Permissão de GPS negada. Por favor, ative a localização no seu telemóvel para este site.";
                  if (err.code === 3) msg = "Tempo de espera do GPS esgotado. Tente novamente em local aberto.";
                  setGpsError(msg);
                  console.warn("Geolocation error:", err);
                  resolve(null);
              },
              { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
          );
      });
  };

  const handleClockIn = async () => {
    const targetId = String(selectedGroupId || '').trim();
    if (!targetId && !showManualStart) { addToast("Atenção", "Selecione um serviço primeiro.", "warning"); return; }
    setIsSubmitting(true);
    try {
        let type: 'REGULAR' | 'AL' | 'LAUNDRY' = 'REGULAR';
        let prop: string | undefined;
        let aid: string | undefined;
        if (showManualStart) { type = manualType; prop = manualType === 'AL' ? manualProp : undefined; }
        else {
            const ids = targetId.split(',');
            const appt = appointments.find(a => String(a.id) === ids[0].trim()) || groupedTodayAppointments.find(a => String(a.id) === targetId);
            if (!appt) throw new Error("Serviço não localizado.");
            aid = String(appt.id).split(',')[0];
            type = appt.isALService ? 'AL' : 'REGULAR';
            prop = appt.propertyName;
            setSelectedAppointmentIds(ids.slice(1).map(id => id.trim()));
        }
        
        const c = await getPreciseLocation();
        
        // Se houver erro de permissão ou timeout, avisamos o utilizador mas deixamos tentar marcar se for crítico
        // No entanto, para gestão, é melhor que ele saiba que falhou.
        if (!c && !window.confirm("Não conseguimos obter o seu GPS. Deseja marcar entrada mesmo sem localização registada?")) {
            setIsSubmitting(false);
            return;
        }

        const res = await clockIn(currentUser!.id, type, prop, c?.lat, c?.lng, aid);
        if (res.success) { setSelectedGroupId(''); setShowManualStart(false); }
    } catch (err: any) { addToast("Erro", err.message, "error"); } finally { setIsSubmitting(false); }
  };

  const handleClockOut = async () => {
    const isAL = activeShift?.serviceType === 'AL';
    if (isAL && !Object.values(cleaningQtys).some((q: any) => q > 0) && !Object.values(laundryQtys).some((q: any) => q > 0)) { addToast("Atenção", "Indique a quantidade de trabalho.", "warning"); return; }
    setIsSubmitting(true);
    try {
        const c = await getPreciseLocation();
        
        if (!c && !window.confirm("Não conseguimos obter o seu GPS para a saída. Deseja finalizar mesmo assim?")) {
            setIsSubmitting(false);
            return;
        }

        const selCl = Object.entries(cleaningQtys).filter(([_, q]: [string, any]) => q > 0).map(([id, qty]) => { const r = alRates.find(rt => String(rt.id) === id); return r ? { ...r, qty } : null; }).filter(Boolean);
        const selLn = Object.entries(laundryQtys).filter(([_, q]: [string, any]) => q > 0).map(([id, qty]) => { const r = alRates.find(rt => String(rt.id) === id); return r ? { ...r, qty } : null; }).filter(Boolean);
        const res = await clockOut(currentUser!.id, { notes: closeNotes, lat: c?.lat, lng: c?.lng, photos, alData: isAL ? { selectedRates: selCl, laundryItems: selLn } : null, additionalAppointmentIds: selectedAppointmentIds });
        if (res.success) { setShowCloseModal(false); setCloseNotes(''); setPhotos([]); setCleaningQtys({}); setLaundryQtys({}); await refreshALData(); }
    } catch (err) { addToast("Erro", "Falha técnica.", "error"); } finally { setIsSubmitting(false); }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="bg-slate-900 p-8 rounded-[3rem] shadow-premium text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600 rounded-full blur-[100px] opacity-20 -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div><p className="text-blue-400 text-[10px] font-black uppercase tracking-widest mb-2">Painel de Equipa</p><h2 className="text-3xl font-black tracking-tight">Olá, {currentUser?.name.split(' ')[0]}</h2></div>
          <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-[2rem] text-center min-w-[140px]"><p className="text-[9px] font-black uppercase tracking-widest text-blue-400 mb-1">Hora Atual</p><p className="text-2xl font-black tabular-nums">{format(now, "HH:mm:ss")}</p></div>
        </div>
      </div>

      {gpsError && (
          <div className="bg-rose-50 border-2 border-rose-100 p-6 rounded-[2rem] flex items-center gap-4 animate-bounce">
              <div className="p-3 bg-rose-500 text-white rounded-2xl shadow-lg"><MapPinOff size={24}/></div>
              <div className="flex-1">
                  <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest">Aviso de Localização</p>
                  <p className="text-xs font-bold text-rose-800 uppercase tracking-tight">{gpsError}</p>
              </div>
              <button onClick={() => setGpsError(null)} className="p-2 text-rose-300 hover:text-rose-500"><X size={20}/></button>
          </div>
      )}
      
      {!activeShift && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard title="Horas Totais" value={`${myStats.hours.toFixed(2)}h`} icon={Clock} color="bg-blue-600" />
            <KPICard title="Vencimento Est." value={`€ ${myStats.earned.toFixed(2)}`} icon={DollarSign} color="bg-indigo-600" />
            <KPICard title="Valor Recebido" value={`€ ${myStats.paid.toFixed(2)}`} icon={Banknote} color="bg-emerald-500" />
            <KPICard title="Saldo Pendente" value={`€ ${myStats.balance.toFixed(2)}`} icon={Wallet} color="bg-rose-500" />
          </div>
      )}

      <div className="bg-white rounded-[3rem] shadow-soft border border-slate-100 overflow-hidden">
         {!activeShift ? (
           <div className="p-8 md:p-12 space-y-8">
              <div className="flex flex-col items-center text-center"><div className="w-20 h-20 bg-slate-50 text-slate-300 rounded-[2rem] flex items-center justify-center mb-4"><ListChecks size={40} /></div><h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Serviços de Hoje (A Fazer)</h3></div>
              {!showManualStart ? (
                  <div className="space-y-4">
                      {groupedTodayAppointments.map(appt => (
                            <div key={appt.id} onClick={() => setSelectedGroupId(String(appt.id))} className={`p-6 rounded-[2rem] border-2 transition-all cursor-pointer flex items-center justify-between shadow-sm active:scale-[0.98] ${String(selectedGroupId) === String(appt.id) ? 'border-blue-600 bg-blue-50 ring-4 ring-blue-500/10' : 'border-slate-100 bg-white'}`}>
                                <div className="flex items-center gap-5">
                                    <div className={`p-4 rounded-2xl ${appt.isALService ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'}`}>{appt.isALService ? <Home size={24}/> : <User size={24}/>}</div>
                                    <div><p className="text-sm font-black uppercase tracking-tight">{appt.title}</p><p className="text-[10px] font-bold text-slate-400 uppercase mt-1">{appt.startTime} • {appt.clientName}</p></div>
                                </div>
                                <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center ${String(selectedGroupId) === String(appt.id) ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-200'}`}>{String(selectedGroupId) === String(appt.id) ? <CheckCircle size={24} /> : null}</div>
                            </div>
                      ))}
                      {groupedTodayAppointments.length === 0 && <div className="p-16 text-center text-slate-400 uppercase text-[10px] font-black tracking-widest border-2 border-dashed rounded-[3rem]">Estás em dia! Sem serviços pendentes para hoje.</div>}
                      <div className="pt-6 flex justify-center"><button onClick={() => setShowManualStart(true)} className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-blue-600 flex items-center gap-2 px-8 py-3 rounded-full hover:bg-blue-50 transition-all border">Serviço Extra?</button></div>
                  </div>
              ) : (
                  <div className="bg-slate-50 p-8 rounded-[2.5rem] border-2 border-slate-200 space-y-6">
                      <div className="flex justify-between items-center"><h4 className="text-xs font-black uppercase text-slate-500 tracking-widest">Início Manual</h4><button onClick={() => setShowManualStart(false)} className="text-slate-400"><X size={24}/></button></div>
                      <div className="flex bg-white p-1 rounded-2xl border">
                          {['AL', 'REGULAR', 'LAUNDRY'].map(t => <button key={t} onClick={() => setManualType(t as any)} className={`flex-1 py-3 rounded-xl text-[9px] font-black uppercase transition-all ${manualType === t ? 'bg-slate-900 text-white' : 'text-slate-400'}`}>{t}</button>)}
                      </div>
                      {manualType === 'AL' && <select className="w-full bg-white border rounded-2xl p-4 text-xs font-black uppercase outline-none" value={manualProp} onChange={e => setManualProp(e.target.value)}><option value="">-- Escolher Casa --</option>{alProperties.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}</select>}
                  </div>
              )}
              <button onClick={handleClockIn} disabled={isSubmitting || (!selectedGroupId && !showManualStart)} className="w-full py-8 bg-blue-600 text-white rounded-[2.5rem] font-black uppercase tracking-widest shadow-2xl disabled:opacity-20 active:scale-95 transition-all flex items-center justify-center gap-4 group">{isSubmitting ? <Loader2 className="animate-spin" size={24} /> : <><Play size={28} /> MARCAR ENTRADA</>}</button>
           </div>
         ) : (
           <div className="flex flex-col">
              <div className="p-12 md:p-20 bg-blue-600 text-white text-center space-y-6">
                  <p className="text-[10px] font-black uppercase tracking-[0.5em] opacity-60">Tempo de Trabalho</p>
                  <h3 className="text-7xl md:text-8xl font-black tabular-nums tracking-tighter drop-shadow-xl">{elapsedTime}</h3>
                  <div className="bg-white/10 px-8 py-3 rounded-full inline-flex items-center gap-3 border border-white/20 backdrop-blur-md">
                    <Sparkles size={16} className="text-blue-300" />
                    <span className="text-xs font-black uppercase tracking-widest">{activeShift.propertyName || activeAppt?.title || "Serviço em Curso"}</span>
                  </div>
              </div>
              <div className="p-12 bg-white"><button onClick={() => setShowCloseModal(true)} className="w-full py-8 bg-slate-900 text-white rounded-[2.5rem] font-black uppercase tracking-widest shadow-2xl flex items-center justify-center gap-4 hover:bg-black active:scale-95 transition-all"><Square size={28} /> FINALIZAR E RELATAR</button></div>
           </div>
         )}
      </div>

      {!activeShift && finishedToday.length > 0 && (
          <div className="bg-emerald-50/50 p-8 md:p-12 rounded-[3rem] border border-emerald-100 space-y-6">
              <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-100 text-emerald-600 rounded-2xl shadow-sm"><Package size={24}/></div>
                  <div>
                      <h3 className="text-xl font-black text-emerald-900 uppercase tracking-tight">Concluídos Hoje</h3>
                      <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-[0.2em]">O teu histórico de hoje</p>
                  </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {finishedToday.map(appt => (
                      <div key={appt.id} className="bg-white p-6 rounded-[2rem] border border-emerald-200 shadow-sm flex items-center justify-between">
                          <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><Check size={20}/></div>
                              <div>
                                  <p className="text-sm font-black text-slate-800 uppercase truncate max-w-[200px]">{appt.title}</p>
                                  <p className="text-[9px] text-slate-400 font-bold uppercase">{appt.startTime} — {appt.endTime || 'Concluído'}</p>
                              </div>
                          </div>
                          <span className="text-[8px] font-black uppercase text-emerald-500 bg-emerald-50 px-2 py-1 rounded-lg">Feito</span>
                      </div>
                  ))}
              </div>
          </div>
      )}

      {showCloseModal && (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[500] flex items-center justify-center p-4">
              <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl p-8 md:p-12 animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
                  <div className="flex justify-between items-center mb-10 border-b pb-6 shrink-0">
                      <div><h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Relatório de Encerramento</h3><p className="text-[10px] font-bold text-blue-600 uppercase mt-1 flex items-center gap-2"><MapPin size={12}/> {activeShift?.propertyName || "Serviço Geral"}</p></div>
                      <button onClick={() => setShowCloseModal(false)} className="text-slate-300"><X size={32}/></button>
                  </div>
                  <div className="flex-1 overflow-y-auto custom-scrollbar space-y-12 pb-10">
                      {activeShift?.serviceType === 'AL' && (
                          <>
                              <div className="space-y-6">
                                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Home size={16} className="text-blue-500" /> Unidades Limpas</label>
                                  <div className="grid grid-cols-1 gap-3">
                                      {alRates.filter(r => normalize(r.propertyName) === normalize(activeShift.propertyName) && r.category === 'LIMPEZA').map(r => (
                                          <div key={r.id} className="p-5 rounded-2xl border-2 border-slate-100 bg-white flex justify-between items-center shadow-sm">
                                              <div><span className="font-black text-xs uppercase text-slate-700 block">{r.item_name}</span><span className="text-[9px] text-slate-400 font-bold uppercase">€ {Number(r.price).toFixed(2)}</span></div>
                                              <div className="flex items-center gap-4">
                                                  <button onClick={() => setCleaningQtys(p => ({...p, [r.id]: Math.max(0, (p[r.id]||0)-1)}))} className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center"><Minus size={18}/></button>
                                                  <span className="text-xl font-black text-slate-900 w-8 text-center">{cleaningQtys[r.id] || 0}</span>
                                                  <button onClick={() => setCleaningQtys(p => ({...p, [r.id]: (p[r.id]||0)+1}))} className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center"><Plus size={18}/></button>
                                              </div>
                                          </div>
                                      ))}
                                  </div>
                              </div>
                              <div className="space-y-6">
                                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><WashingMachine size={16} className="text-emerald-500" /> Lavandaria</label>
                                  <div className="grid grid-cols-1 gap-3">
                                      {alRates.filter(r => normalize(r.propertyName) === normalize(activeShift.propertyName) && r.category === 'LAVANDARIA').map(r => (
                                          <div key={r.id} className="p-5 rounded-2xl border-2 border-slate-100 bg-white flex justify-between items-center shadow-sm">
                                              <div><span className="font-black text-xs uppercase text-slate-700 block">{r.item_name}</span><span className="text-[9px] text-slate-400 font-bold uppercase">€ {Number(r.price).toFixed(2)}</span></div>
                                              <div className="flex items-center gap-4">
                                                  <button onClick={() => setLaundryQtys(p => ({...p, [r.id]: Math.max(0, (p[r.id]||0)-1)}))} className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center"><Minus size={18}/></button>
                                                  <span className="text-xl font-black text-slate-900 w-8 text-center">{laundryQtys[r.id] || 0}</span>
                                                  <button onClick={() => setLaundryQtys(p => ({...p, [r.id]: (p[r.id]||0)+1}))} className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center"><Plus size={18}/></button>
                                              </div>
                                          </div>
                                      ))}
                                  </div>
                              </div>
                          </>
                      )}
                      <div className="space-y-6">
                          <label className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2 text-slate-400"><Camera size={16} className="text-blue-500" /> Fotos</label>
                          <div className="grid grid-cols-4 gap-3">
                              {photos.map((p, i) => (<div key={i} className="relative aspect-square rounded-2xl overflow-hidden border shadow-sm"><img src={p} className="w-full h-full object-cover" /><button type="button" onClick={() => setPhotos(ph => ph.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 bg-rose-500 text-white p-1 rounded-full"><X size={12}/></button></div>))}
                              <button onClick={() => fileInputRef.current?.click()} className="aspect-square rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300 hover:bg-slate-50 transition-all"><Plus size={32} /></button>
                              <input ref={fileInputRef} type="file" multiple accept="image/*" className="hidden" onChange={handlePhotoCapture} />
                          </div>
                      </div>
                      <div className="space-y-6"><label className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><FileText size={16} className="text-blue-500" /> Observações</label><textarea placeholder="..." className="w-full bg-slate-50 border-2 border-slate-100 rounded-[2rem] p-6 text-sm h-40 outline-none focus:ring-2 focus:ring-blue-500 shadow-inner transition-all" value={closeNotes} onChange={e => setCloseNotes(e.target.value)} /></div>
                  </div>
                  <div className="pt-8 border-t mt-auto shrink-0"><button onClick={handleClockOut} disabled={isSubmitting} className="w-full py-7 bg-emerald-600 text-white rounded-[2.5rem] font-black uppercase tracking-widest shadow-2xl flex items-center justify-center gap-4 hover:bg-emerald-700 active:scale-95 transition-all"> {isSubmitting ? <Loader2 className="animate-spin" size={24} /> : <CheckCircle size={28} />} SUBMETER RELATÓRIO FINAL</button></div>
              </div>
          </div>
      )}
    </div>
  );
};

export default EmployeeDashboard;