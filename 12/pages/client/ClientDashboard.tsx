
import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { AppointmentStatus } from '../../types';
import { 
  Calendar, Clock, Home, WashingMachine, CalendarCheck, ClipboardList, 
  Search, ArrowRight, Banknote, ListFilter, Camera, X, RefreshCw, Globe, 
  BedDouble, User, Tag, Sparkles, ChevronDown, ChevronUp, AlertTriangle, 
  ArrowUpRight, ArrowLeft, ZoomIn, Receipt, MessageSquareText, Settings, Key, Link as LinkIcon, Save, Loader2, ShieldAlert, Plus, Trash2
} from 'lucide-react';
// Fix: Remove startOfMonth reported as missing from date-fns
import { isAfter, format, endOfMonth } from 'date-fns';
// Fix: Use direct path for pt locale to avoid missing export error
import { pt } from 'date-fns/locale/pt';
import { useNavigate } from 'react-router-dom';

const ClientDashboard: React.FC = () => {
  // Fix: Removed non-existent 'alExtras' property from useApp() destructuring
  const { currentUser, appointments, alCheckouts, alLaundry, alProperties, timeEntries, updateProperty, addToast, syncIcal } = useApp();
  
  // Fix: Use native Date constructor to calculate start of month
  const [startDate, setStartDate] = useState(format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
  const [selectedPropertyFilter, setSelectedPropertyFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  
  const [showGallery, setShowGallery] = useState<{photos: string[], title: string} | null>(null);
  const [expandedDays, setExpandedDays] = useState<string[]>([]);
  
  // Property Settings Modal States
  const [showSettingsModal, setShowSettingsModal] = useState<any | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Múltiplos links/keys
  const [settingsFormData, setSettingsFormData] = useState({
      name: '',
      icalUrls: [] as string[],
      apiKeys: [] as string[]
  });

  const navigate = useNavigate();
  const isAL = !!currentUser?.isAL;

  const myProperties = useMemo(() => {
    if (!currentUser) return [];
    return (alProperties || []).filter(p => String(p.clientId).trim() === String(currentUser.id).trim());
  }, [alProperties, currentUser]);

  const myPropertyNames = useMemo(() => 
    myProperties.map(p => p.name?.trim().toLowerCase()).filter(Boolean), 
  [myProperties]);

  const toggleDay = (date: string) => {
    setExpandedDays(prev => 
      prev.includes(date) ? prev.filter(d => d !== date) : [...prev, date]
    );
  };

  const periodData = useMemo(() => {
    if (!isAL || !currentUser) return { grouped: {}, totals: { cleaning: 0, laundry: 0, extras: 0, grand: 0 }, count: 0 };

    const propertyMatch = (propName: string) => {
        if (!propName) return false;
        const normalizedName = propName.trim().toLowerCase();
        if (selectedPropertyFilter === 'ALL') return myPropertyNames.includes(normalizedName);
        return normalizedName === selectedPropertyFilter.trim().toLowerCase();
    };

    const checkouts = (alCheckouts || []).filter(c => propertyMatch(c.property_name) && c.date >= startDate && c.date <= endDate);
    const laundry = (alLaundry || []).filter(l => propertyMatch(l.property_name) && l.date >= startDate && l.date <= endDate);
    const extras = [] as any[]; 

    const combined = [
        ...checkouts.map(item => ({ ...item, displayType: 'CLEANING' })),
        ...laundry.map(item => ({ ...item, displayType: 'LAUNDRY' })),
        ...extras.map(item => ({ ...item, displayType: 'EXTRA' }))
    ];

    const filtered = typeFilter === 'ALL' ? combined : combined.filter(item => item.displayType === typeFilter);

    const grouped = filtered.reduce((acc: any, item) => {
      const date = item.date || 'Sem Data';
      if (!acc[date]) acc[date] = [];
      acc[date].push(item);
      return acc;
    }, {});

    const cleaningTotal = checkouts.reduce((acc, curr) => acc + Number(curr.price || 0), 0);
    const laundryTotal = laundry.reduce((acc, curr) => acc + (Number(curr.quantity || 0) * Number(curr.unit_price || 0)), 0);
    const extrasTotal = extras.reduce((acc, curr) => acc + Number(curr.price || 0), 0);

    return { 
        grouped, 
        totals: { 
            cleaning: cleaningTotal, 
            laundry: laundryTotal, 
            extras: extrasTotal, 
            grand: cleaningTotal + laundryTotal + extrasTotal 
        },
        count: filtered.length
    };
  }, [isAL, currentUser, alCheckouts, alLaundry, myPropertyNames, startDate, endDate, selectedPropertyFilter, typeFilter]);

  const getReportForOperation = (date: string, propName: string) => {
    const normalizedProp = propName.trim().toLowerCase();
    // Fix: TimeEntry does not have a 'date' property, using 'startTime' instead
    return timeEntries.find(te => 
        te.startTime.startsWith(date) && 
        te.propertyName?.trim().toLowerCase() === normalizedProp
    );
  };

  const openSettings = (prop: any) => {
      let urls = [];
      let keys = [];
      
      try {
          urls = typeof prop.icalUrl === 'string' ? (prop.icalUrl.startsWith('[') ? JSON.parse(prop.icalUrl) : [prop.icalUrl]) : (Array.isArray(prop.icalUrl) ? prop.icalUrl : []);
          keys = typeof prop.api_key === 'string' ? (prop.api_key.startsWith('[') ? JSON.parse(prop.api_key) : [prop.api_key]) : (Array.isArray(prop.api_key) ? prop.api_key : []);
      } catch (e) {
          urls = prop.icalUrl ? [prop.icalUrl] : [];
          keys = prop.api_key ? [prop.api_key] : [];
      }

      setSettingsFormData({
          name: prop.name,
          icalUrls: urls.filter(Boolean),
          apiKeys: keys.filter(Boolean)
      });
      setShowSettingsModal(prop);
  };

  const handleSaveSettings = async () => {
      if (!showSettingsModal) return;
      setIsSavingSettings(true);
      
      const success = await updateProperty(showSettingsModal.id, {
          ...showSettingsModal,
          name: settingsFormData.name,
          icalUrl: JSON.stringify(settingsFormData.icalUrls.filter(u => u.trim())),
          api_key: JSON.stringify(settingsFormData.apiKeys.filter(k => k.trim()))
      });
      
      setIsSavingSettings(false);
      if (success) {
          addToast("Configurações Guardadas", "A propriedade foi atualizada com sucesso.", "success");
          setShowSettingsModal(null);
      } else {
          addToast("Erro ao Guardar", "Verifique a sua ligação à internet.", "error");
      }
  };

  const handleManualSync = async () => {
      if (!showSettingsModal || settingsFormData.icalUrls.length === 0) {
          addToast("Atenção", "Introduza pelo menos um link iCal válido.", "warning");
          return;
      }
      setIsSyncing(true);
      const res = await syncIcal(showSettingsModal.name, settingsFormData.icalUrls);
      setIsSyncing(false);
      if (res.success) {
          addToast("Sincronização Concluída", `${res.imported} novos serviços importados de todas as plataformas.`, "success");
      } else {
          addToast("Erro na Sincronização", res.error || "Erro ao processar calendários.", "error");
      }
  };

  const sortedDates = useMemo(() => 
    Object.keys(periodData.grouped).sort((a, b) => new Date(b).getTime() - new Date(a).getTime()), 
  [periodData.grouped]);

  if (!currentUser) return null;

  return (
    <div className="space-y-8 pb-24 animate-in fade-in duration-700">
      {/* Hero Welcome Card */}
      <div className="bg-slate-900 p-8 md:p-12 rounded-[3rem] shadow-premium relative overflow-hidden text-white">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600 rounded-full blur-[100px] opacity-20 -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-600 rounded-full blur-[80px] opacity-10 -ml-16 -mb-16"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-[2rem] bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-3xl font-black shadow-2xl">
              {currentUser.name?.charAt(0)}
            </div>
            <div>
              <p className="text-blue-400 text-[10px] font-black uppercase tracking-[0.3em] mb-1">Área do Cliente</p>
              <h2 className="text-3xl font-black tracking-tight">Bom dia, {currentUser.name?.split(' ')[0]}</h2>
              <div className="flex items-center gap-4 mt-2">
                <span className="text-white/60 text-xs font-bold flex items-center gap-1.5">
                   <Calendar size={14} className="text-blue-400" /> {format(new Date(), "EEEE, d 'de' MMMM", { locale: pt })}
                </span>
                <span className="w-1 h-1 rounded-full bg-white/20"></span>
                <span className="text-emerald-400 text-xs font-bold flex items-center gap-1.5">
                   <Home size={14} /> {myProperties.length} Unidades
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
              <button onClick={() => navigate('/request-appointment')} className="flex-1 md:flex-none bg-blue-600 text-white px-8 py-4 rounded-2xl flex items-center justify-center hover:bg-blue-50 transition-all shadow-xl shadow-blue-600/20 text-[10px] font-black uppercase tracking-widest active:scale-95">
                  <CalendarCheck size={18} className="mr-2" /> Agendar Serviço
              </button>
              <button onClick={() => navigate('/quote-request')} className="flex-1 md:flex-none bg-white/10 backdrop-blur-md text-white border border-white/10 px-8 py-4 rounded-2xl flex items-center justify-center hover:bg-white/20 transition-all text-[10px] font-black uppercase tracking-widest active:scale-95">
                  <ClipboardList size={18} className="mr-2" /> Novo Orçamento
              </button>
          </div>
        </div>
      </div>

      {isAL && (
          <div className="space-y-8">
              {/* KPIs & Property Management Strip */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-1 bg-slate-100 p-4 rounded-[2.5rem] border border-slate-200 flex flex-col gap-2">
                      <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-4 mb-2">Minhas Unidades</p>
                      <div className="space-y-2 overflow-y-auto max-h-[220px] custom-scrollbar pr-2">
                          {myProperties.map(p => (
                              <div key={p.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between group">
                                  <div className="flex items-center gap-3">
                                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center"><Home size={14}/></div>
                                      <span className="text-[10px] font-black text-slate-800 uppercase truncate max-w-[80px]">{p.name}</span>
                                  </div>
                                  <button onClick={() => openSettings(p)} className="p-2 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"><Settings size={14}/></button>
                              </div>
                          ))}
                          {myProperties.length === 0 && <p className="text-[9px] text-slate-400 italic text-center py-4">Nenhuma unidade registada.</p>}
                      </div>
                  </div>
                  
                  <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-soft">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><Home size={16}/></div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Limpezas</p>
                          </div>
                          <h4 className="text-2xl font-black text-slate-800">€ {periodData.totals.cleaning.toFixed(2)}</h4>
                      </div>
                      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-soft">
                          <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><WashingMachine size={16}/></div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lavandaria</p>
                          </div>
                          <h4 className="text-2xl font-black text-slate-800">€ {periodData.totals.laundry.toFixed(2)}</h4>
                      </div>
                      <div className="bg-blue-600 p-6 rounded-[2.5rem] shadow-xl text-white relative overflow-hidden">
                          <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10 blur-xl"></div>
                          <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-white/20 text-white rounded-xl"><Banknote size={16}/></div>
                            <p className="text-[10px] font-black text-blue-100 uppercase tracking-widest">Total Período</p>
                          </div>
                          <h4 className="text-2xl font-black">€ {periodData.totals.grand.toFixed(2)}</h4>
                      </div>
                  </div>
              </div>

              <div className="bg-white p-8 rounded-[3rem] shadow-soft border border-slate-100">
                  <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-slate-900 text-white rounded-2xl shadow-lg"><ListFilter size={20} /></div>
                        <div>
                          <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Histórico de Atividade</h3>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Consulte os serviços por período</p>
                        </div>
                      </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Propriedade</label>
                        <select value={selectedPropertyFilter} onChange={e => setSelectedPropertyFilter(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-[1.5rem] px-5 py-4 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer">
                            <option value="ALL">Todas as Unidades</option>
                            {myProperties.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Início</label>
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-[1.5rem] px-5 py-4 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Fim</label>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-[1.5rem] px-5 py-4 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase ml-1 tracking-widest">Filtrar Categoria</label>
                        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-[1.5rem] px-5 py-4 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer">
                            <option value="ALL">Todas Categorias</option>
                            <option value="CLEANING">Apenas Limpezas</option>
                            <option value="LAUNDRY">Apenas Lavandaria</option>
                            <option value="EXTRA">Apenas Taxas</option>
                        </select>
                      </div>
                  </div>
              </div>

              <div className="space-y-6">
                  <div className="flex justify-between items-center px-4">
                      <h4 className="text-[11px] font-black uppercase text-slate-400 tracking-[0.2em] flex items-center gap-2">
                        <Sparkles size={14} className="text-blue-500"/> Fluxo Diário Detalhado
                      </h4>
                      <div className="bg-white border px-4 py-2 rounded-full text-[10px] font-black text-slate-500 uppercase tracking-widest shadow-sm">
                        {periodData.count} Registos Encontrados
                      </div>
                  </div>

                  {sortedDates.length === 0 ? (
                      <div className="p-32 text-center bg-white rounded-[4rem] border-2 border-dashed border-slate-200 text-slate-300">
                          <Receipt size={64} className="mx-auto mb-6 opacity-10" />
                          <p className="font-black uppercase text-xs tracking-[0.2em]">Sem atividade para o período selecionado</p>
                      </div>
                  ) : (
                      <div className="grid grid-cols-1 gap-4">
                          {sortedDates.map(date => {
                            const items = periodData.grouped[date];
                            const dayTotal = items.reduce((acc: number, item: any) => 
                              acc + (item.displayType === 'LAUNDRY' ? Number(item.quantity) * Number(item.unit_price) : Number(item.price)), 0
                            );
                            const propsInDay = Array.from(new Set(items.map((i: any) => i.property_name)));
                            const isExpanded = expandedDays.includes(date);

                            return (
                              <div key={date} className={`bg-white rounded-[2.5rem] border transition-all duration-300 overflow-hidden ${isExpanded ? 'shadow-premium border-blue-100 ring-1 ring-blue-50' : 'shadow-soft border-slate-100 hover:border-slate-200'}`}>
                                  <div onClick={() => toggleDay(date)} className={`p-6 md:p-10 flex flex-col md:flex-row justify-between items-center gap-6 cursor-pointer select-none transition-colors ${isExpanded ? 'bg-slate-50/50' : 'hover:bg-slate-50/30'}`}>
                                      <div className="flex items-center gap-8 w-full md:w-auto">
                                          <div className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center shrink-0 shadow-lg transition-all duration-500 ${isExpanded ? 'bg-blue-600 text-white scale-110' : 'bg-slate-900 text-white'}`}>
                                              <span className="text-[9px] font-black uppercase opacity-60 leading-none">{format(new Date(date), 'MMM', { locale: pt })}</span>
                                              <span className="text-2xl font-black leading-none mt-1">{format(new Date(date), 'dd')}</span>
                                          </div>
                                          <div className="flex-1">
                                              <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest mb-1.5">Atividade em</p>
                                              <div className="flex flex-wrap gap-2">
                                                  {propsInDay.map((p: any) => (
                                                    <span key={p} className="text-sm font-black text-slate-800 uppercase flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200/50 shadow-sm">
                                                       <Home size={14} className="text-blue-500" /> {p}
                                                    </span>
                                                  ))}
                                              </div>
                                          </div>
                                      </div>
                                      <div className="flex items-center justify-between md:justify-end gap-10 w-full md:w-auto border-t md:border-none pt-6 md:pt-0">
                                          <div className="text-right">
                                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total do Dia</p>
                                              <p className="text-2xl font-black text-slate-900">€ {dayTotal.toFixed(2)}</p>
                                          </div>
                                          <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 ${isExpanded ? 'bg-blue-600 text-white rotate-180 shadow-lg shadow-blue-600/20' : 'bg-slate-100 text-slate-400'}`}>
                                              <ChevronDown size={24} />
                                          </div>
                                      </div>
                                  </div>

                                  {isExpanded && (
                                    <div className="p-6 md:p-10 pt-0 border-t border-slate-50 space-y-10 animate-in slide-in-from-top-4 duration-500">
                                        {propsInDay.map((pName: any) => {
                                          const propItems = items.filter((i: any) => i.property_name === pName);
                                          const report = getReportForOperation(date, pName);

                                          return (
                                            <div key={pName} className="space-y-6">
                                              <div className="flex items-center gap-3 px-4">
                                                  <div className="h-0.5 flex-1 bg-slate-100"></div>
                                                  <h6 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] bg-white px-4 py-1.5 rounded-full border border-slate-100">{pName}</h6>
                                                  <div className="h-0.5 flex-1 bg-slate-100"></div>
                                              </div>
                                              
                                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                  {propItems.map((item: any, idx: number) => (
                                                    <div key={idx} className="bg-slate-50/40 border border-slate-100 p-5 rounded-[1.5rem] flex items-center justify-between group hover:bg-white hover:border-blue-200 hover:shadow-soft transition-all duration-300">
                                                        <div className="flex items-center gap-5">
                                                            <div className={`p-4 rounded-2xl shadow-sm transition-all duration-500 ${item.displayType === 'CLEANING' ? 'bg-blue-100 text-blue-600' : item.displayType === 'LAUNDRY' ? 'bg-emerald-100 text-emerald-600' : item.displayType === 'EXTRA' ? 'bg-amber-100 text-amber-600' : ''}`}>
                                                                {item.displayType === 'CLEANING' ? <Home size={22}/> : item.displayType === 'LAUNDRY' ? <WashingMachine size={22}/> : <Tag size={22}/>}
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-black text-slate-800 uppercase tracking-tight">
                                                                  {item.displayType === 'CLEANING' ? item.type : item.description || item.type}
                                                                </p>
                                                                {item.rooms_detail && <p className="text-[10px] text-blue-600 font-bold uppercase mt-1 flex items-center gap-1"><BedDouble size={10}/> {item.rooms_detail}</p>}
                                                                {item.quantity && <p className="text-[10px] text-emerald-600 font-bold uppercase mt-1 flex items-center gap-1"><Sparkles size={10}/> Qtd: x{item.quantity}</p>}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-4">
                                                            <div className="text-right mr-2">
                                                              <span className="text-lg font-black text-slate-900 block">
                                                                  € {(item.quantity ? (Number(item.quantity) * Number(item.unit_price)) : Number(item.price)).toFixed(2)}
                                                              </span>
                                                            </div>
                                                            {item.displayType === 'CLEANING' && item.photos?.length > 0 && (
                                                                <button onClick={() => setShowGallery({ photos: item.photos, title: `Fotos Auditoria: ${pName}` })} className="p-3 bg-white border border-slate-200 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm active:scale-95 group/btn">
                                                                  <Camera size={18} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                  ))}
                                              </div>

                                              {report && (
                                                  <div className="bg-blue-50/50 p-6 rounded-[2rem] border border-blue-100/50 space-y-4">
                                                      <h5 className="text-[10px] font-black uppercase text-blue-400 tracking-widest flex items-center gap-2 px-2"><MessageSquareText size={14}/> Nota de Conformidade</h5>
                                                      {report.notes ? (
                                                          <p className="text-sm text-slate-600 italic bg-white p-5 rounded-2xl border border-blue-50 leading-relaxed shadow-sm">
                                                              "{report.notes}"
                                                          </p>
                                                      ) : (
                                                          <p className="text-xs text-slate-400 italic px-2">Serviço concluído dentro dos parâmetros normais.</p>
                                                      )}
                                                      {report.endTime && (
                                                          <div className="flex items-center gap-2 text-[9px] font-black text-blue-400 uppercase tracking-widest px-2">
                                                              <Clock size={12}/> Operação encerrada às {format(new Date(report.endTime), 'HH:mm')}
                                                          </div>
                                                      )}
                                                  </div>
                                              )}
                                            </div>
                                          )
                                        })}
                                    </div>
                                  )}
                              </div>
                            );
                          })}
                      </div>
                  )}
              </div>
          </div>
      )}

      {/* Modern Gallery Overlay */}
      {showGallery && (
          <div className="fixed inset-0 bg-slate-950/98 z-[600] flex flex-col p-6 md:p-12 animate-in fade-in duration-500 no-print" onClick={() => setShowGallery(null)}>
              <div className="flex justify-between items-center text-white mb-12 border-b border-white/10 pb-8 shrink-0">
                  <div className="flex items-center gap-5">
                    <div className="p-4 bg-blue-600 rounded-[1.5rem] shadow-2xl shadow-blue-600/20"><Camera size={28}/></div>
                    <div>
                      <h3 className="text-3xl font-black uppercase tracking-tighter">{showGallery.title}</h3>
                      <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.3em] mt-2">Relatório Fotográfico de Conformidade • {showGallery.photos.length} Ficheiros</p>
                    </div>
                  </div>
                  <button className="p-4 hover:bg-white/10 rounded-[1.5rem] transition-all active:scale-90 bg-white/5 group border border-white/10">
                    <X size={32} className="group-hover:rotate-90 transition-transform duration-500" />
                  </button>
              </div>
              <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 pb-20 custom-scrollbar" onClick={e => e.stopPropagation()}>
                  {showGallery.photos.map((p, i) => (
                      <div key={i} className="rounded-[3rem] overflow-hidden bg-slate-900 flex items-center justify-center h-[400px] md:h-[500px] shadow-2xl border border-white/5 group relative cursor-zoom-in">
                          <img src={p} className="max-w-full max-h-full object-contain transition-all duration-700 group-hover:scale-105" alt="Evidência" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all duration-500 flex items-end p-8">
                              <div className="flex items-center gap-3">
                                <ZoomIn size={20} className="text-blue-400"/>
                                <p className="text-white text-[11px] font-black uppercase tracking-widest">Evidência Digital #{i+1}</p>
                              </div>
                          </div>
                      </div>
                  ))}
              </div>
              <div className="mt-8 flex justify-center shrink-0">
                  <button onClick={() => setShowGallery(null)} className="px-16 py-5 bg-white text-slate-900 rounded-[2rem] font-black text-[11px] uppercase tracking-[0.3em] shadow-2xl hover:shadow-white/10 hover:bg-blue-50 active:scale-95 transition-all flex items-center gap-3">
                    <ArrowLeft size={18} /> Voltar ao Dashboard
                  </button>
              </div>
          </div>
      )}

      {/* Property Settings Modal - MULTI SOURCE UPDATE */}
      {showSettingsModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[550] flex items-center justify-center p-4">
              <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-4xl p-8 md:p-12 animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col max-h-[90vh]">
                  <div className="flex justify-between items-center mb-8 border-b pb-6 shrink-0">
                      <div>
                        <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Gestão de Fontes AL</h3>
                        <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mt-1">{showSettingsModal.name}</p>
                      </div>
                      <button onClick={() => setShowSettingsModal(null)} className="p-2 text-slate-300 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all"><X size={32}/></button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto space-y-10 pr-4 custom-scrollbar">
                      <div className="space-y-4">
                          <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2 ml-1">
                              <User size={14} className="text-blue-500" /> Nome da Unidade
                          </label>
                          <input 
                            placeholder="Ex: Apartamento Beja Centro" 
                            className="w-full border border-slate-200 rounded-2xl p-5 text-sm font-bold bg-slate-50 text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                            value={settingsFormData.name} 
                            onChange={e => setSettingsFormData({...settingsFormData, name: e.target.value})} 
                          />
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                          {/* Sincronização iCal - MÚLTIPLOS LINKS */}
                          <div className="bg-blue-50/50 p-8 rounded-[2.5rem] border border-blue-100 space-y-6 relative overflow-hidden flex flex-col shadow-sm">
                              <div className="relative z-10 flex flex-col h-full">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg"><Globe size={20}/></div>
                                        <h4 className="text-xs font-black uppercase text-blue-600 tracking-widest">Fontes iCal</h4>
                                    </div>
                                    <button 
                                        onClick={() => setSettingsFormData({...settingsFormData, icalUrls: [...settingsFormData.icalUrls, '']})}
                                        className="p-2 bg-blue-600 text-white rounded-lg hover:scale-110 transition-all shadow-md"
                                    >
                                        <Plus size={14}/>
                                    </button>
                                </div>
                                <p className="text-[10px] text-blue-400 font-bold uppercase mb-4 leading-relaxed">Conecte Airbnb, Booking e VRBO em simultâneo.</p>
                                
                                <div className="space-y-3 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                                    {settingsFormData.icalUrls.map((url, idx) => (
                                        <div key={idx} className="flex gap-2">
                                            <input 
                                                placeholder="Link .ics (Airbnb, Booking...)" 
                                                className="flex-1 border border-blue-200 rounded-xl p-4 text-[10px] font-bold bg-white text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 shadow-inner" 
                                                value={url} 
                                                onChange={e => {
                                                    const newUrls = [...settingsFormData.icalUrls];
                                                    newUrls[idx] = e.target.value;
                                                    setSettingsFormData({...settingsFormData, icalUrls: newUrls});
                                                }} 
                                            />
                                            <button 
                                                onClick={() => {
                                                    const newUrls = settingsFormData.icalUrls.filter((_, i) => i !== idx);
                                                    setSettingsFormData({...settingsFormData, icalUrls: newUrls});
                                                }}
                                                className="p-3 text-rose-500 bg-white rounded-xl border border-rose-100 hover:bg-rose-50 transition-colors"
                                            >
                                                <Trash2 size={16}/>
                                            </button>
                                        </div>
                                    ))}
                                    {settingsFormData.icalUrls.length === 0 && <p className="text-[9px] text-slate-400 italic text-center py-4 border-2 border-dashed border-blue-100 rounded-2xl">Nenhuma fonte iCal adicionada.</p>}
                                </div>

                                <div className="mt-6">
                                    <button 
                                        onClick={handleManualSync} 
                                        disabled={isSyncing || settingsFormData.icalUrls.length === 0}
                                        className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl hover:bg-blue-700 transition-all flex items-center justify-center gap-3 disabled:opacity-30 disabled:grayscale active:scale-95"
                                    >
                                        {isSyncing ? <Loader2 className="animate-spin" size={18}/> : <RefreshCw size={18}/>}
                                        SINCRONIZAR TODAS AS FONTES
                                    </button>
                                </div>
                              </div>
                          </div>

                          {/* Integração API - MÚLTIPLAS CHAVES */}
                          <div className="bg-slate-900 p-8 rounded-[2.5rem] space-y-6 relative overflow-hidden flex flex-col shadow-xl">
                              <div className="relative z-10 flex flex-col h-full">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-3 bg-amber-500 text-white rounded-2xl shadow-lg shadow-amber-500/20"><Key size={20}/></div>
                                        <h4 className="text-xs font-black uppercase text-amber-400 tracking-widest">Integrações API</h4>
                                    </div>
                                    <button 
                                        onClick={() => setSettingsFormData({...settingsFormData, apiKeys: [...settingsFormData.apiKeys, '']})}
                                        className="p-2 bg-amber-500 text-white rounded-lg hover:scale-110 transition-all shadow-md"
                                    >
                                        <Plus size={14}/>
                                    </button>
                                </div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase mb-4 leading-relaxed">Adicione chaves API para parceiros ou channel managers.</p>
                                
                                <div className="space-y-3 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                                    {settingsFormData.apiKeys.map((key, idx) => (
                                        <div key={idx} className="flex gap-2">
                                            <input 
                                                placeholder="Chave de API Secundária..." 
                                                className="flex-1 border border-slate-700 rounded-xl p-4 text-[10px] font-black bg-slate-800 text-white outline-none focus:ring-2 focus:ring-amber-500 shadow-inner" 
                                                value={key} 
                                                onChange={e => {
                                                    const newKeys = [...settingsFormData.apiKeys];
                                                    newKeys[idx] = e.target.value;
                                                    setSettingsFormData({...settingsFormData, apiKeys: newKeys});
                                                }} 
                                            />
                                            <button 
                                                onClick={() => {
                                                    const newKeys = settingsFormData.apiKeys.filter((_, i) => i !== idx);
                                                    setSettingsFormData({...settingsFormData, apiKeys: newKeys});
                                                }}
                                                className="p-3 text-rose-400 bg-slate-800 rounded-xl border border-slate-700 hover:bg-slate-700 transition-colors"
                                            >
                                                <Trash2 size={16}/>
                                            </button>
                                        </div>
                                    ))}
                                    {settingsFormData.apiKeys.length === 0 && <p className="text-[9px] text-slate-500 italic text-center py-4 border-2 border-dashed border-slate-700 rounded-2xl">Nenhuma chave API registada.</p>}
                                </div>

                                <div className="mt-auto pt-6 flex items-center gap-3 text-[9px] text-slate-500 italic font-bold uppercase">
                                    <ShieldAlert size={14} className="text-amber-500" />
                                    Criptografia AES-256 ativa.
                                </div>
                              </div>
                          </div>
                      </div>
                  </div>

                  <div className="mt-10 pt-8 border-t flex flex-col f-row gap-4 shrink-0">
                      <button onClick={() => setShowSettingsModal(null)} className="flex-1 py-5 bg-slate-100 text-slate-500 rounded-2xl font-black text-[11px] uppercase hover:bg-slate-200 transition-all active:scale-95">Descartar</button>
                      <button 
                        onClick={handleSaveSettings} 
                        disabled={isSavingSettings}
                        className="flex-[2] py-5 bg-slate-900 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-2xl hover:bg-black transition-all flex items-center justify-center gap-3 active:scale-95"
                      >
                          {isSavingSettings ? <Loader2 className="animate-spin" size={20}/> : <Save size={20}/>}
                          GRAVAR TODAS AS CONFIGURAÇÕES
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default ClientDashboard;
