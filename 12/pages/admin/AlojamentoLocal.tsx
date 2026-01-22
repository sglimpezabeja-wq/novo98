import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';
import { 
  Plus, Trash2, Home, WashingMachine, ChevronDown, 
  X, Tag, Camera, Edit3, Save, Loader2, Building2, 
  ZoomIn, Clock, FileText, RefreshCw, Globe, Key, 
  ShieldAlert, BedDouble, Terminal, Settings2, Calendar, 
  PlusCircle, ArrowRight, ArrowLeft, CheckCircle2, ListFilter,
  DollarSign, Calculator, Sparkles, LayoutGrid, Link as LinkIcon
} from 'lucide-react';
import { UserRole, AppointmentStatus } from '../../types';
import { format } from 'date-fns';
import { pt } from 'date-fns/locale/pt';
import { LOGO_RS_CLEANING } from '../../constants/brand';

const AdminAlojamentoLocal: React.FC = () => {
  const { addToast, alProperties, alCheckouts, alLaundry, alRates, refreshALData, users, timeEntries, syncIcal, updateProperty } = useApp();
  
  const [selectedProperty, setSelectedProperty] = useState<string>('');
  const [showPropertyManager, setShowPropertyManager] = useState(false);
  const [showReportPreview, setShowReportPreview] = useState(false);
  const [showGallery, setShowGallery] = useState<{photos: string[], title: string} | null>(null);
  const [expandedOperation, setExpandedOperation] = useState<string | null>(null);
  const fileInputManualRef = useRef<HTMLInputElement>(null);
  
  const [isSyncing, setIsSyncing] = useState(false);
  
  const [showManualEntryModal, setShowManualEntryModal] = useState(false);
  const [manualEntryType, setManualEntryType] = useState<'CLEANING' | 'LAUNDRY'>('CLEANING');
  const [manualEntryData, setManualEntryData] = useState({
      date: new Date().toISOString().split('T')[0],
      rateId: '',
      price: '',
      quantity: '1',
      description: '',
      photos: [] as string[]
  });
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);

  const [editingProperty, setEditingProperty] = useState<any | null>(null);
  const [newPropertyName, setNewPropertyName] = useState('');
  const [newPropertyOwner, setNewPropertyOwner] = useState('');
  const [newPropertyType, setNewPropertyType] = useState<'CASA' | 'HOSPEDARIA'>('CASA');
  const [newPropertyRooms, setNewPropertyRooms] = useState('');
  const [isAddingProperty, setIsAddingProperty] = useState(false);
  
  const [propIcalLinks, setPropIcalLinks] = useState<{title: string, url: string}[]>([]);

  const [showAddRate, setShowAddRate] = useState(false);
  const [newRateCategory, setNewRateCategory] = useState<'LIMPEZA' | 'LAVANDARIA'>('LIMPEZA');
  const [newRateName, setNewRateName] = useState('');
  const [newRatePrice, setNewRatePrice] = useState('');
  const [isSavingRate, setIsSavingRate] = useState(false);

  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [tempPrice, setTempPrice] = useState<string>('');

  const [startDate, setStartDate] = useState(new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const clients = useMemo(() => users.filter(u => u.role === UserRole.CLIENT && u.active), [users]);

  useEffect(() => {
    refreshALData();
  }, []);

  useEffect(() => {
    if (alProperties.length > 0 && !selectedProperty) {
      setSelectedProperty(alProperties[0].name);
    }
  }, [alProperties, selectedProperty]);

  const normalize = (str: string | undefined | null) => (str || '').trim().toLowerCase().replace(/\s+/g, ' ');

  const currentRates = useMemo(() => {
    if (!selectedProperty) return [];
    const normalizedSelected = normalize(selectedProperty);
    return alRates.filter(r => normalize(r.propertyName) === normalizedSelected);
  }, [alRates, selectedProperty]);

  const groupedOperations = useMemo(() => {
    if (!selectedProperty) return [];
    const normalizedSelected = normalize(selectedProperty);
    
    const rawCheckouts = alCheckouts.filter(c => 
      normalize(c.property_name) === normalizedSelected && 
      c.date >= startDate && c.date <= endDate
    );

    const groupedCheckoutsMap: Record<string, any> = {};
    rawCheckouts.forEach(c => {
        const key = `${c.date}_${c.type}`;
        if (!groupedCheckoutsMap[key]) {
            groupedCheckoutsMap[key] = {
                ...c,
                kind: 'CHECKOUT',
                sortDate: new Date(c.date).getTime(),
                rooms_list: [c.rooms_detail],
                unit_price: Number(c.price),
                total_price: Number(c.price),
                count: 1,
                original_ids: [c.id],
                photos: c.photos || []
            };
        } else {
            groupedCheckoutsMap[key].rooms_list.push(c.rooms_detail);
            groupedCheckoutsMap[key].total_price += Number(c.price);
            groupedCheckoutsMap[key].count += 1;
            groupedCheckoutsMap[key].original_ids.push(c.id);
            if (c.photos) {
                groupedCheckoutsMap[key].photos = [...(groupedCheckoutsMap[key].photos || []), ...c.photos];
            }
        }
    });

    const checkouts = Object.values(groupedCheckoutsMap);

    const laundry = alLaundry.filter(l => 
      normalize(l.property_name) === normalizedSelected && 
      l.date >= startDate && l.date <= endDate
    ).map(l => ({ 
        ...l, 
        kind: 'LAUNDRY', 
        sortDate: new Date(l.date).getTime(),
        total_price: Number(l.quantity) * Number(l.unit_price)
    }));

    return [...checkouts, ...laundry].sort((a, b) => b.sortDate - a.sortDate);
  }, [alCheckouts, alLaundry, selectedProperty, startDate, endDate]);

  const reportStats = useMemo(() => {
      const checkouts = groupedOperations.filter(o => o.kind === 'CHECKOUT');
      const laundry = groupedOperations.filter(o => o.kind === 'LAUNDRY');
      const cleaningTotal = checkouts.reduce((acc, curr) => acc + Number(curr.total_price || 0), 0);
      const laundryTotal = laundry.reduce((acc, curr) => acc + (Number(curr.quantity || 0) * Number(curr.unit_price || 0)), 0);
      return {
          cleaningCount: checkouts.reduce((acc, curr) => acc + (curr.count || 1), 0),
          laundryItemsCount: laundry.reduce((acc, curr) => acc + Number(curr.quantity || 0), 0),
          cleaningTotal,
          laundryTotal,
          grandTotal: cleaningTotal + laundryTotal
      };
  }, [groupedOperations]);

  const getReportForOperation = (date: string) => {
    const normalizedSelected = normalize(selectedProperty);
    return timeEntries.find(te => 
        te.startTime.startsWith(date) && normalize(te.propertyName) === normalizedSelected
    );
  };

  const handleManualSync = async () => {
    const prop = alProperties.find(p => p.name === selectedProperty);
    if (!prop || !prop.icalUrl) {
        addToast("Atenção", "Esta unidade não tem links iCal configurados.", "warning");
        return;
    }
    let links = [];
    try { links = typeof prop.icalUrl === 'string' ? JSON.parse(prop.icalUrl) : prop.icalUrl; } catch(e) { links = []; }
    if (links.length === 0) { addToast("Atenção", "Nenhum link detetado.", "warning"); return; }
    setIsSyncing(true);
    const res = await syncIcal(prop.name, links);
    setIsSyncing(false);
    if (res.success) addToast("Sincronização OK", `${res.imported} novos serviços integrados.`, "success");
  };

  const deleteRecordGroup = async (op: any) => {
    if (!window.confirm("ELIMINAR DEFINITIVAMENTE estes registos?")) return;
    try {
      const table = op.kind === 'CHECKOUT' ? 'al_checkouts' : 'al_laundry';
      const ids = op.kind === 'CHECKOUT' ? op.original_ids : [op.id];
      const { error } = await supabase.from(table).delete().in('id', ids);
      if (error) throw error;
      addToast("Registo Removido", "Os dados foram apagados com sucesso.", "info");
      await refreshALData();
    } catch (err) { addToast("Erro", "Erro ao apagar registo.", "error"); }
  };

  const handleManualPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        Array.from(e.target.files).forEach((file: File) => {
            const reader = new FileReader();
            reader.onload = (ev) => { if (ev.target?.result) setManualEntryData(prev => ({ ...prev, photos: [...prev.photos, ev.target?.result as string] })); };
            reader.readAsDataURL(file);
        });
    }
  };

  const handleManualEntrySubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedProperty) return;
      const rate = currentRates.find(r => r.id === manualEntryData.rateId);
      setIsSubmittingManual(true);
      try {
          const qty = parseInt(manualEntryData.quantity) || 1;
          if (manualEntryType === 'CLEANING') {
              const entries = Array.from({ length: qty }).map((_, i) => ({
                  property_name: selectedProperty,
                  date: manualEntryData.date,
                  type: rate?.item_name || manualEntryData.description,
                  price: parseFloat(manualEntryData.price),
                  photos: manualEntryData.photos,
                  rooms_detail: qty > 1 ? `${rate?.item_name || 'Serviço'} (Un. ${i+1})` : (rate?.item_name || 'Serviço Manual')
              }));
              await supabase.from('al_checkouts').insert(entries);
          } else {
              await supabase.from('al_laundry').insert([{
                  property_name: selectedProperty,
                  date: manualEntryData.date,
                  description: rate?.item_name || manualEntryData.description,
                  quantity: qty,
                  unit_price: parseFloat(manualEntryData.price)
              }]);
          }
          addToast("Sucesso", "Registo manual efetuado.", "success");
          setShowManualEntryModal(false);
          setManualEntryData({ date: new Date().toISOString().split('T')[0], rateId: '', price: '', quantity: '1', description: '', photos: [] });
          await refreshALData();
      } catch (err: any) { addToast("Erro", err.message, "error"); } finally { setIsSubmittingManual(false); }
  };

  const addProperty = async () => {
      if (!newPropertyName.trim() || !newPropertyOwner) { addToast("Atenção", "Preencha todos os campos.", "warning"); return; }
      setIsAddingProperty(true);
      try {
          const { error } = await supabase.from('al_properties').insert([{ name: newPropertyName.trim(), client_id: newPropertyOwner, property_type: newPropertyType, defined_rooms: newPropertyType === 'HOSPEDARIA' ? newPropertyRooms : null }]);
          if (error) throw error;
          await supabase.from('users').update({ is_al: true }).eq('id', newPropertyOwner);
          addToast("Sucesso", "Unidade registada na frota.", "success");
          setNewPropertyName(''); setNewPropertyOwner(''); setNewPropertyRooms('');
          await refreshALData();
      } catch (error: any) { addToast("Erro", error.message, "error"); } finally { setIsAddingProperty(false); }
  };

  const openEditProperty = (p: any) => {
      setEditingProperty(p);
      setNewPropertyName(p.name);
      setNewPropertyOwner(p.clientId);
      setNewPropertyType(p.propertyType || 'CASA');
      setNewPropertyRooms(p.definedRooms || '');
      
      let links = [];
      try {
          links = typeof p.icalUrl === 'string' ? JSON.parse(p.icalUrl) : (Array.isArray(p.icalUrl) ? p.icalUrl : []);
          links = links.map((l: any) => typeof l === 'string' ? { title: 'Calendário Externo', url: l } : l);
      } catch (e) {
          links = p.icalUrl ? [{ title: 'Canal Antigo', url: p.icalUrl }] : [];
      }
      setPropIcalLinks(links);
  };

  const handleUpdateProperty = async () => {
      if (!editingProperty) return;
      setIsAddingProperty(true);
      try {
          const finalLinks = propIcalLinks.filter(l => l.url.trim() !== '');
          const success = await updateProperty(editingProperty.id, {
              ...editingProperty,
              name: newPropertyName,
              propertyType: newPropertyType,
              definedRooms: newPropertyType === 'HOSPEDARIA' ? newPropertyRooms : null,
              icalUrl: JSON.stringify(finalLinks)
          });
          if (success) {
              addToast("Atualizado", "Unidade atualizada com sucesso.", "success");
              setEditingProperty(null);
              setNewPropertyName(''); setNewPropertyOwner(''); setNewPropertyRooms(''); setPropIcalLinks([]);
              await refreshALData();
          }
      } finally { setIsAddingProperty(false); }
  };

  const removeProperty = async (name: string) => {
    if (!window.confirm(`Remover a unidade ${name}?`)) return;
    const { error } = await supabase.from('al_properties').delete().eq('name', name);
    if (!error) { addToast("Removido", "Unidade excluída do sistema.", "success"); await refreshALData(); }
    else { addToast("Erro", "Falha ao remover.", "error"); }
  };

  const handleAddRate = async () => {
    if (!newRateName || !newRatePrice || !selectedProperty) return;
    setIsSavingRate(true);
    try {
      await supabase.from('al_rates').insert([{ property_name: selectedProperty.trim(), category: newRateCategory, item_name: newRateName, price: parseFloat(newRatePrice) }]);
      addToast("Sucesso", "Tarifário guardado.", "success");
      setNewRateName(''); setNewRatePrice(''); setShowAddRate(false); await refreshALData();
    } catch (err: any) { addToast("Erro", err.message, "error"); } finally { setIsSavingRate(false); }
  };

  const updateRatePrice = async (id: string, newPrice: number) => {
    try {
      await supabase.from('al_rates').update({ price: newPrice }).eq('id', id);
      addToast("Atualizado", "Preço alterado com sucesso.", "success");
      setEditingRateId(null); await refreshALData();
    } catch (err) { addToast("Erro", "Falha ao gravar preço.", "error"); }
  };

  const renderReportTemplate = () => (
      <div id="print-container" className="bg-white w-full max-w-[210mm] min-h-screen p-16 text-slate-900 font-sans mx-auto shadow-none print:p-0">
          <div className="flex justify-between items-start border-b-4 border-slate-900 pb-8 mb-12">
              <div className="h-20"><img src={LOGO_RS_CLEANING} alt="Logo" className="h-full w-auto object-contain" /></div>
              <div className="text-right">
                  <h2 className="text-xl font-black uppercase tracking-tighter">Relatório AL</h2>
                  <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-1">{selectedProperty}</p>
                  <p className="text-[9px] font-bold text-slate-400 mt-4">EMISSÃO: {format(new Date(), 'dd/MM/yyyy')}</p>
              </div>
          </div>

          <div className="bg-slate-900 p-10 rounded-[2rem] text-white mb-12 grid grid-cols-3 gap-10 shadow-xl">
              <div><p className="text-[9px] font-black uppercase text-blue-400 tracking-widest mb-1">Período</p><p className="text-xs font-bold">{format(new Date(startDate), 'dd MMM yyyy', {locale: pt})} — {format(new Date(endDate), 'dd MMM yyyy', {locale: pt})}</p></div>
              <div><p className="text-[9px] font-black uppercase text-blue-400 tracking-widest mb-1">Serviços</p><p className="text-xs font-bold">{reportStats.cleaningCount} Limpezas • {reportStats.laundryItemsCount} Peças</p></div>
              <div className="text-right"><p className="text-[9px] font-black uppercase text-emerald-400 tracking-widest mb-1">Total</p><p className="text-3xl font-black tabular-nums text-emerald-400">€ {reportStats.grandTotal.toFixed(2)}</p></div>
          </div>

          <div className="space-y-12">
              <section className="print-section">
                  <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 mb-6 border-b-2 border-slate-100 pb-2 flex items-center gap-3"><Home size={16}/> Detalhe de Unidades</h3>
                  <table className="w-full text-[10px] border-collapse">
                      <thead><tr className="bg-slate-50 text-slate-500 font-black uppercase"><th className="p-3 text-left border-b-2 border-slate-900">Data</th><th className="p-3 text-left border-b-2 border-slate-900">Serviço</th><th className="p-3 text-center border-b-2 border-slate-900">Qtd</th><th className="p-3 text-right border-b-2 border-slate-900">Subtotal</th></tr></thead>
                      <tbody className="divide-y">{groupedOperations.filter(o => o.kind === 'CHECKOUT').map((op, i) => (<tr key={i}><td className="p-3 font-bold">{format(new Date(op.date), 'dd/MM/yyyy')}</td><td className="p-3 uppercase font-medium">{op.type} <span className="text-[8px] text-slate-400 block">({op.rooms_list?.join(', ')})</span></td><td className="p-3 text-center font-black">x{op.count}</td><td className="p-3 text-right font-black">€ {Number(op.total_price).toFixed(2)}</td></tr>))}</tbody>
                  </table>
              </section>
              <section className="print-section">
                  <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 mb-6 border-b-2 border-slate-100 pb-2 flex items-center gap-3"><WashingMachine size={16}/> Lavandaria</h3>
                  <table className="w-full text-[10px] border-collapse">
                      <thead><tr className="bg-slate-50 text-slate-500 font-black uppercase"><th className="p-3 text-left border-b-2 border-slate-900">Data</th><th className="p-3 text-left border-b-2 border-slate-900">Item</th><th className="p-3 text-center border-b-2 border-slate-900">Qtd</th><th className="p-3 text-right border-b-2 border-slate-900">Total</th></tr></thead>
                      <tbody className="divide-y">{groupedOperations.filter(o => o.kind === 'LAUNDRY').map((op, i) => (<tr key={i}><td className="p-3 font-bold">{format(new Date(op.date), 'dd/MM/yyyy')}</td><td className="p-3 uppercase font-medium">{op.description}</td><td className="p-3 text-center font-bold">x{op.quantity}</td><td className="p-3 text-right font-black text-emerald-600">€ {Number(op.total_price).toFixed(2)}</td></tr>))}</tbody>
                  </table>
              </section>
          </div>

          <div className="mt-20 pt-16 border-t-2 border-slate-200 flex justify-between items-end">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">RS Cleaning Services</p>
              <div className="text-right"><p className="text-[10px] font-black text-slate-900 mb-1 tracking-widest">VALOR FINAL</p><p className="text-4xl font-black">€ {reportStats.grandTotal.toFixed(2)}</p></div>
          </div>
      </div>
  );

  if (showReportPreview) {
      return (
          <div className="fixed inset-0 bg-slate-950 z-[500] flex flex-col no-print animate-in fade-in duration-300">
              <div className="bg-slate-900 p-8 flex justify-between items-center border-b-2 border-white/5">
                  <button onClick={() => setShowReportPreview(false)} className="text-slate-300 flex items-center font-black text-[10px] uppercase hover:text-white transition-all"><ArrowLeft className="mr-3" size={20}/> Voltar ao Painel</button>
                  <button onClick={() => window.print()} className="bg-blue-600 text-white px-12 py-4 rounded-[1.5rem] font-black uppercase text-[10px] shadow-xl hover:bg-blue-700 active:translate-y-1 transition-all">Imprimir / Salvar PDF</button>
              </div>
              <div className="flex-1 overflow-auto bg-slate-900/50 p-6 md:p-12 flex justify-center items-start custom-scrollbar">
                  <div className="scale-90 origin-top shadow-2xl rounded-[2rem] overflow-hidden">{renderReportTemplate()}</div>
              </div>
          </div>
      );
  }

  return (
    <div className="space-y-6 md:space-y-10 pb-32 no-print animate-in fade-in duration-700">
      
      <div className="bg-white rounded-[2rem] md:rounded-[2.5rem] shadow-soft border border-slate-100 overflow-hidden">
          <div className="p-6 md:p-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 bg-gradient-to-r from-white to-slate-50/50">
            <div className="space-y-4 md:space-y-6 flex-1 w-full">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-600/20"><Building2 size={24}/></div>
                    <div>
                        <h2 className="text-lg md:text-xl font-black text-slate-800 uppercase tracking-tight">Operações AL</h2>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden sm:block">Gestão de Unidades e Atividade</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <select 
                        value={selectedProperty} 
                        onChange={e => setSelectedProperty(e.target.value)} 
                        className="bg-slate-100 border-none rounded-2xl px-4 md:px-6 py-3 md:py-4 text-[10px] md:text-xs font-black uppercase outline-none focus:ring-4 focus:ring-blue-500/10 transition-all min-w-0 flex-1 md:flex-none md:min-w-[300px] shadow-inner"
                    >
                        <option value="">-- SELECIONE UNIDADE --</option>
                        {alProperties.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                    </select>
                    <button onClick={() => setShowPropertyManager(true)} className="p-3 md:p-4 bg-slate-100 text-slate-500 rounded-2xl hover:bg-slate-200 transition-all shadow-sm" title="Gestão de Unidades">
                        <Settings2 size={20}/>
                    </button>
                    {selectedProperty && (
                        <button onClick={handleManualSync} disabled={isSyncing} className="bg-emerald-50 text-emerald-600 px-4 md:px-6 py-3 md:py-4 rounded-2xl text-[9px] md:text-[10px] font-black uppercase tracking-widest hover:bg-emerald-100 transition-all flex items-center gap-2 md:gap-3 border border-emerald-100">
                            {isSyncing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} SYNC
                        </button>
                    )}
                </div>
            </div>
            
            <div className="space-y-4 md:space-y-6 w-full lg:w-auto">
                <div className="flex items-center gap-3 justify-end sm:justify-start lg:justify-end">
                    <p className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest">Filtro Temporal</p>
                    <div className="w-8 h-1 bg-slate-200 rounded-full"></div>
                </div>
                <div className="flex flex-wrap gap-3 items-center">
                    <div className="flex items-center bg-slate-100 p-1 rounded-2xl shadow-inner border border-slate-200 flex-1 md:flex-none">
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent border-none text-[10px] md:text-[12px] font-black px-2 md:px-4 outline-none text-slate-600 w-full" />
                        <ArrowRight size={14} className="text-slate-300 mx-1 shrink-0" />
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent border-none text-[10px] md:text-[12px] font-black px-2 md:px-4 outline-none text-slate-600 w-full" />
                    </div>
                    <button onClick={() => setShowReportPreview(true)} disabled={!selectedProperty} className="bg-slate-900 text-white px-6 md:px-8 py-3 md:py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl hover:bg-black transition-all flex items-center gap-2 active:scale-95 flex-1 md:flex-none justify-center">
                        <FileText size={18}/> RELATÓRIO
                    </button>
                </div>
            </div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 md:gap-10 items-start">
        <div className="lg:col-span-1 space-y-6 md:space-y-8">
            <div className="bg-white rounded-[2rem] shadow-soft border border-slate-100 overflow-hidden">
                <div className="p-6 md:p-8 border-b flex justify-between items-center bg-slate-50/50">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-xl"><Tag size={18}/></div>
                        <h4 className="text-xs font-black text-slate-800 uppercase tracking-tight">Tarifários</h4>
                    </div>
                    <button onClick={() => setShowAddRate(!showAddRate)} className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-600/20 transition-all"><Plus size={16}/></button>
                </div>
                
                <div className="p-6 md:p-8 space-y-6 md:space-y-8">
                    {showAddRate && (
                        <div className="p-5 bg-blue-50/50 border-2 border-dashed border-blue-200 rounded-[1.5rem] md:rounded-3xl space-y-4 animate-in zoom-in-95 duration-200">
                            <select className="w-full border-none rounded-xl p-2.5 text-[10px] font-black bg-white shadow-sm" value={newRateCategory} onChange={e => setNewRateCategory(e.target.value as any)}>
                                <option value="LIMPEZA">CHECK-OUT / LIMPEZA</option>
                                <option value="LAVANDARIA">LAVANDARIA</option>
                            </select>
                            <input placeholder="NOME DO ITEM" className="w-full border-none rounded-xl p-2.5 text-[10px] font-black uppercase bg-white shadow-sm" value={newRateName} onChange={e => setNewRateName(e.target.value)} />
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-black text-slate-400 text-[10px]">€</span>
                                <input type="number" step="0.01" placeholder="PREÇO" className="w-full border-none rounded-xl p-2.5 pl-7 text-xs font-black text-emerald-600 bg-white shadow-sm" value={newRatePrice} onChange={e => setNewRatePrice(e.target.value)} />
                            </div>
                            <button onClick={handleAddRate} disabled={isSavingRate} className="w-full bg-slate-900 text-white py-2.5 rounded-xl text-[9px] font-black uppercase shadow-lg hover:bg-black transition-all">
                                {isSavingRate ? '...' : 'GUARDAR'}
                            </button>
                        </div>
                    )}

                    <div className="space-y-6 md:space-y-8 max-h-[400px] md:max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                        {['LIMPEZA', 'LAVANDARIA'].map(cat => (
                            <div key={cat} className="space-y-4">
                                <h5 className="text-[9px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-3">
                                    <span className="h-px flex-1 bg-slate-100"></span>
                                    {cat}
                                    <span className="h-px flex-1 bg-slate-100"></span>
                                </h5>
                                <div className="grid grid-cols-1 gap-3">
                                    {currentRates.filter(r => r.category === cat).map(rate => (
                                        <div key={rate.id} className="flex flex-col p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-blue-200 transition-all group relative">
                                            <p className="text-[8px] md:text-[9px] font-black text-slate-400 uppercase truncate mb-2">{rate.item_name}</p>
                                            {editingRateId === rate.id ? (
                                                <div className="flex gap-2">
                                                    <input type="number" step="0.01" autoFocus className="flex-1 rounded-xl p-2 text-[10px] font-black outline-none border border-blue-500" value={tempPrice} onChange={e => setTempPrice(e.target.value)} />
                                                    <button onClick={() => updateRatePrice(rate.id, parseFloat(tempPrice))} className="p-2 bg-emerald-500 text-white rounded-xl shadow-md"><Save size={14}/></button>
                                                </div>
                                            ) : (
                                                <div className="flex justify-between items-center">
                                                    <span className="text-base md:text-lg font-black text-slate-900 tabular-nums">€ {Number(rate.price).toFixed(2)}</span>
                                                    <button onClick={() => {setEditingRateId(rate.id); setTempPrice(rate.price.toString());}} className="p-2 opacity-0 group-hover:opacity-100 bg-white border border-slate-200 text-slate-400 hover:text-blue-600 rounded-xl transition-all shadow-sm"><Edit3 size={14}/></button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                {currentRates.filter(r => r.category === cat).length === 0 && <p className="text-[9px] text-slate-300 italic text-center py-4">Sem itens.</p>}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-slate-900 text-white p-8 md:p-10 rounded-[2rem] md:rounded-[2.5rem] shadow-xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-1000"></div>
                <div className="flex justify-between items-start mb-6">
                    <div className="p-3 bg-white/10 rounded-2xl text-blue-400"><Calculator size={24}/></div>
                    <span className="text-[9px] font-black uppercase text-slate-500 tracking-widest">{groupedOperations.length} OPS</span>
                </div>
                <p className="text-[9px] md:text-[10px] font-black uppercase text-blue-400 tracking-widest mb-1 opacity-60">Total Bruto Período</p>
                <p className="text-3xl md:text-5xl font-black tabular-nums tracking-tighter">€ {reportStats.grandTotal.toFixed(2)}</p>
            </div>
        </div>

        <div className="lg:col-span-3 space-y-6 md:space-y-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center px-4 gap-6">
                <div className="flex items-center gap-4 md:gap-6">
                    <div className="w-10 h-10 md:w-14 md:h-14 bg-blue-600/10 border border-blue-100 rounded-[1.2rem] md:rounded-[1.5rem] flex items-center justify-center text-blue-600 shadow-sm"><Sparkles size={28} /></div>
                    <h3 className="text-lg md:text-xl font-black uppercase text-slate-800 tracking-tight">Histórico de Atividade</h3>
                </div>
                <button onClick={() => setShowManualEntryModal(true)} disabled={!selectedProperty} className="w-full md:w-auto bg-blue-600 text-white px-8 md:px-10 py-4 md:py-5 rounded-[1.5rem] md:rounded-[2rem] font-black text-[10px] md:text-xs uppercase tracking-widest shadow-2xl shadow-blue-600/30 hover:bg-blue-700 transition-all flex items-center gap-3 active:scale-95 disabled:opacity-30 disabled:grayscale justify-center">
                    <Plus size={22} strokeWidth={3}/> REGISTO MANUAL
                </button>
            </div>

            <div className="space-y-6">
                {groupedOperations.map((op, idx) => {
                    const isExpanded = expandedOperation === `${op.date}_${op.type || op.description}`;
                    return (
                        <div key={idx} className={`bg-white rounded-[2rem] md:rounded-[2.5rem] border transition-all duration-500 ${isExpanded ? 'shadow-premium border-blue-100 ring-1 ring-blue-50' : 'shadow-soft border-slate-100 hover:border-slate-200'}`}>
                            <div onClick={() => setExpandedOperation(isExpanded ? null : `${op.date}_${op.type || op.description}`)} className={`p-6 md:p-8 flex flex-col md:flex-row justify-between items-center gap-6 md:gap-10 cursor-pointer group transition-colors ${isExpanded ? 'bg-slate-50/50' : ''}`}>
                                <div className="flex items-center gap-6 md:gap-10 w-full md:w-auto">
                                    <div className={`w-16 h-16 md:w-20 md:h-20 rounded-[1.2rem] md:rounded-[1.5rem] flex flex-col items-center justify-center text-white shrink-0 shadow-lg transition-all duration-500 group-hover:scale-105 ${op.kind === 'CHECKOUT' ? 'bg-blue-700' : 'bg-emerald-700'}`}>
                                        <span className="text-[9px] md:text-[11px] font-black uppercase opacity-60 leading-none mb-1.5">{format(new Date(op.date), 'MMM', { locale: pt })}</span>
                                        <span className="text-xl md:text-3xl font-black leading-none">{format(new Date(op.date), 'dd')}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-[9px] md:text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                            {op.kind === 'CHECKOUT' ? <Home size={14}/> : <WashingMachine size={14}/>}
                                            {op.kind === 'CHECKOUT' ? 'Check-out' : 'Lavandaria'}
                                        </p>
                                        <h4 className="text-base md:text-lg font-black text-slate-800 uppercase truncate tracking-tight">
                                            {op.type || op.description} {op.kind === 'CHECKOUT' && op.count > 1 && <span className="ml-2 md:ml-4 bg-blue-100 text-blue-800 px-2 md:px-4 py-1 md:py-1.5 rounded-xl text-[9px] md:text-[11px] font-black border border-blue-200 shadow-sm">x{op.count} UN</span>}
                                        </h4>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between md:justify-end gap-6 md:gap-16 w-full md:w-auto border-t md:border-none pt-6 md:pt-0">
                                    <div className="text-right">
                                        <p className="text-[9px] md:text-[11px] font-black text-slate-400 uppercase mb-1 tracking-widest">Valor Total</p>
                                        <p className="text-xl md:text-3xl font-black text-slate-900 tabular-nums">€ {Number(op.total_price).toFixed(2)}</p>
                                    </div>
                                    <div className={`w-10 h-10 md:w-14 md:h-14 rounded-full flex items-center justify-center transition-all duration-500 shadow-md ${isExpanded ? 'bg-slate-900 text-white rotate-180' : 'bg-slate-100 text-slate-400'}`}>
                                        <ChevronDown size={28} />
                                    </div>
                                </div>
                            </div>
                            {isExpanded && (
                                <div className="p-6 md:p-12 pt-0 border-t border-slate-50 space-y-10 animate-in slide-in-from-top-6 duration-700 bg-white/50">
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 md:gap-20 mt-6">
                                        <div className="space-y-6 md:space-y-10">
                                            <div className="flex items-center gap-4 px-2">
                                                <div className="p-2 md:p-3 bg-blue-50 text-blue-600 rounded-2xl"><FileText size={20}/></div>
                                                <h5 className="text-[10px] md:text-[12px] font-black uppercase text-slate-900 tracking-widest">Relatório Técnico</h5>
                                            </div>
                                            <div className="p-6 md:p-10 bg-white border border-slate-100 rounded-[1.5rem] md:rounded-[2.5rem] shadow-sm min-h-[150px] relative overflow-hidden">
                                                <div className="absolute top-0 left-0 w-2 h-full bg-blue-600"></div>
                                                <p className="text-sm md:text-base text-slate-700 font-bold italic leading-relaxed">
                                                    "{getReportForOperation(op.date)?.notes || 'Sem observações.'}"
                                                </p>
                                            </div>
                                        </div>
                                        {op.photos && op.photos.length > 0 && (
                                            <div className="space-y-6 md:space-y-10">
                                                <div className="flex items-center gap-4 px-2">
                                                    <div className="p-2 md:p-3 bg-emerald-50 text-emerald-600 rounded-2xl"><Camera size={20}/></div>
                                                    <h5 className="text-[10px] md:text-[12px] font-black uppercase text-slate-900 tracking-widest">Fotos ({op.photos.length})</h5>
                                                </div>
                                                <div className="grid grid-cols-3 gap-3 md:gap-6">
                                                    {op.photos.slice(0,6).map((p:string, i:number) => (
                                                        <div key={i} onClick={() => setShowGallery({photos: op.photos, title: 'Auditoria: ' + (op.type || op.description)})} className="aspect-square rounded-[1rem] md:rounded-[1.5rem] overflow-hidden cursor-zoom-in relative group shadow-soft">
                                                            <img src={p} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                                                            <div className="absolute inset-0 bg-blue-600/30 opacity-0 group-hover:opacity-100 transition-all duration-500 flex items-center justify-center">
                                                                <ZoomIn size={24} className="text-white drop-shadow-2xl" />
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-col sm:flex-row justify-between items-center pt-8 border-t border-slate-100 gap-6">
                                        <p className="text-[9px] md:text-[11px] font-black uppercase tracking-widest italic text-slate-400">Apenas administradores podem gerir dados operacionais.</p>
                                        <button onClick={() => deleteRecordGroup(op)} className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-4 bg-rose-50 text-rose-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-100 transition-all shadow-sm border border-rose-100">
                                            <Trash2 size={20}/> APAGAR REGISTO
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
      </div>

      {showManualEntryModal && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xl z-[550] flex items-center justify-center p-4">
              <div className="bg-white rounded-[2rem] md:rounded-[3rem] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-white/20 animate-in zoom-in-95 duration-300">
                  <div className="p-6 md:p-10 border-b flex justify-between items-center bg-white shrink-0">
                      <div>
                        <h3 className="text-xl md:text-2xl font-black text-slate-800 uppercase tracking-tighter">Registo Manual</h3>
                        <p className="text-[9px] md:text-[10px] font-bold text-blue-600 uppercase tracking-widest mt-1">Lançamento de serviço retroativo</p>
                      </div>
                      <button onClick={() => setShowManualEntryModal(false)} className="p-3 hover:bg-slate-100 rounded-[1.2rem] transition-all"><X size={28} className="text-slate-300"/></button>
                  </div>
                  <form onSubmit={handleManualEntrySubmit} className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 md:space-y-10 custom-scrollbar">
                      <div className="bg-slate-100 p-1.5 rounded-[1.5rem] md:rounded-[2rem] flex border border-slate-200 shadow-inner shrink-0">
                          <button type="button" onClick={() => setManualEntryType('CLEANING')} className={`flex-1 py-4 md:py-5 text-[10px] md:text-[12px] font-black uppercase transition-all rounded-[1.2rem] md:rounded-[1.5rem] ${manualEntryType === 'CLEANING' ? 'bg-blue-600 text-white shadow-xl' : 'text-slate-500 hover:text-slate-800'}`}>Limpeza (+)</button>
                          <button type="button" onClick={() => setManualEntryType('LAUNDRY')} className={`flex-1 py-4 md:py-5 text-[10px] md:text-[12px] font-black uppercase transition-all rounded-[1.2rem] md:rounded-[1.5rem] ${manualEntryType === 'LAUNDRY' ? 'bg-emerald-600 text-white shadow-xl' : 'text-slate-500 hover:text-slate-800'}`}>Lavandaria (+)</button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                          <div className="space-y-2">
                              <label className="text-[9px] md:text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Data Efetiva</label>
                              <input type="date" className="w-full bg-slate-50 border-none rounded-xl md:rounded-2xl p-4 md:p-5 font-black text-blue-700 shadow-inner outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" value={manualEntryData.date} onChange={e => setManualEntryData({...manualEntryData, date: e.target.value})} required />
                          </div>
                          <div className="space-y-2">
                              <label className="text-[9px] md:text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Selecionar Tarifário</label>
                              <select className="w-full bg-slate-50 border-none rounded-xl md:rounded-2xl p-4 md:p-5 font-black text-[10px] md:text-[12px] uppercase shadow-inner outline-none focus:ring-4 focus:ring-blue-500/10 transition-all h-[56px] md:h-[64px]" value={manualEntryData.rateId} onChange={e => {
                                  const rate = currentRates.find(r => r.id === e.target.value);
                                  setManualEntryData({...manualEntryData, rateId: e.target.value, price: rate?.price.toString() || '', description: rate?.item_name || ''});
                              }}>
                                  <option value="">-- Selecionar da BD --</option>
                                  {currentRates.filter(r => r.category === (manualEntryType === 'CLEANING' ? 'LIMPEZA' : 'LAVANDARIA')).map(r => (
                                      <option key={r.id} value={r.id}>{r.item_name}</option>
                                  ))}
                              </select>
                          </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                          <div className="space-y-2">
                              <label className="text-[9px] md:text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Quantidade</label>
                              <input type="number" min="1" className="w-full bg-slate-50 border-none rounded-xl md:rounded-2xl p-4 md:p-5 font-black text-lg md:text-xl shadow-inner outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" value={manualEntryData.quantity} onChange={e => setManualEntryData({...manualEntryData, quantity: e.target.value})} required />
                          </div>
                          <div className="space-y-2">
                              <label className="text-[9px] md:text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Preço Unitário (€)</label>
                              <input type="number" step="0.01" className="w-full bg-slate-50 border-none rounded-xl md:rounded-2xl p-4 md:p-5 font-black text-emerald-700 text-lg md:text-xl shadow-inner outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" value={manualEntryData.price} onChange={e => setManualEntryData({...manualEntryData, price: e.target.value})} required />
                          </div>
                      </div>

                      <div className="space-y-4">
                          <label className="text-[10px] md:text-[12px] font-black uppercase text-slate-800 tracking-widest flex items-center gap-3">
                              <Camera size={20} className="text-blue-600"/> Anexar Fotos
                          </label>
                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-4 md:gap-6 p-6 md:p-8 bg-slate-50 rounded-[1.5rem] md:rounded-[2rem] border-2 border-dashed border-slate-200">
                              {manualEntryData.photos.map((p, i) => (
                                  <div key={i} className="relative aspect-square rounded-xl overflow-hidden border shadow-sm">
                                      <img src={p} className="w-full h-full object-cover" alt="Anexo" />
                                      <button type="button" onClick={() => setManualEntryData(prev => ({...prev, photos: prev.photos.filter((_, idx) => idx !== i)}))} className="absolute top-1 right-1 bg-rose-500 text-white p-1 rounded-full"><X size={12}/></button>
                                  </div>
                              ))}
                              <button type="button" onClick={() => fileInputManualRef.current?.click()} className="aspect-square rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 hover:bg-white transition-all">
                                  <Plus size={32} />
                              </button>
                              <input ref={fileInputManualRef} type="file" multiple accept="image/*" className="hidden" onChange={handleManualPhotoUpload} />
                          </div>
                      </div>

                      <div className="space-y-4">
                          <label className="text-[10px] md:text-[12px] font-black uppercase text-slate-800 tracking-widest flex items-center gap-3">
                              <FileText size={20} className="text-blue-600"/> Descrição Opcional
                          </label>
                          <textarea className="w-full bg-slate-50 border-none rounded-xl md:rounded-2xl p-4 md:p-6 text-sm h-32 outline-none focus:ring-4 focus:ring-blue-500/10 transition-all shadow-inner" placeholder="..." value={manualEntryData.description} onChange={e => setManualEntryData({...manualEntryData, description: e.target.value})} />
                      </div>
                  </form>
                  <div className="p-6 md:p-10 border-t bg-slate-50 flex gap-4 shrink-0">
                      <button onClick={() => setShowManualEntryModal(false)} className="flex-1 py-4 bg-white text-slate-500 border border-slate-200 rounded-xl font-black text-[10px] uppercase hover:bg-slate-100 transition-all">Descartar</button>
                      <button onClick={handleManualEntrySubmit} disabled={isSubmittingManual} className="flex-[2] py-4 bg-blue-600 text-white rounded-xl font-black text-[10px] uppercase shadow-xl hover:bg-blue-700 transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-30">
                          {isSubmittingManual ? <Loader2 className="animate-spin" size={18}/> : <Save size={18}/>}
                          CONFIRMAR REGISTO
                      </button>
                  </div>
              </div>
          </div>
      )}

      {showPropertyManager && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xl z-[550] flex items-center justify-center p-4">
              <div className="bg-white rounded-[2rem] md:rounded-[3rem] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-white/20 animate-in zoom-in-95 duration-300">
                  <div className="p-6 md:p-10 border-b flex justify-between items-center bg-white shrink-0">
                      <div>
                        <h3 className="text-xl md:text-2xl font-black text-slate-800 uppercase tracking-tighter">Frota de Unidades</h3>
                        <p className="text-[9px] md:text-[10px] font-bold text-blue-600 uppercase tracking-widest mt-1">Configurar propriedades e integrações</p>
                      </div>
                      <button onClick={() => { setShowPropertyManager(false); setEditingProperty(null); }} className="p-3 hover:bg-slate-100 rounded-[1.2rem] transition-all"><X size={28} className="text-slate-300"/></button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-10 custom-scrollbar">
                      <div className="bg-slate-50 p-6 md:p-10 rounded-[1.5rem] md:rounded-[2.5rem] border-2 border-slate-200 space-y-6">
                          <h4 className="text-[10px] md:text-[12px] font-black uppercase text-slate-900 tracking-widest flex items-center gap-3">
                              <PlusCircle size={20} className="text-blue-600"/> {editingProperty ? 'Editar Unidade' : 'Registar Nova Unidade'}
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                              <input placeholder="NOME DA UNIDADE (Ex: Beja Garden)" className="w-full bg-white border-2 border-slate-100 rounded-xl p-4 font-black uppercase text-xs outline-none focus:border-blue-600 shadow-sm" value={newPropertyName} onChange={e => setNewPropertyName(e.target.value)} />
                              <select className="w-full bg-white border-2 border-slate-100 rounded-xl p-4 font-black uppercase text-xs outline-none focus:border-blue-600 shadow-sm" value={newPropertyOwner} onChange={e => setNewPropertyOwner(e.target.value)}>
                                  <option value="">-- PROPRIETÁRIO --</option>
                                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                              </select>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                              <select className="w-full bg-white border-2 border-slate-100 rounded-xl p-4 font-black uppercase text-xs outline-none focus:border-blue-600 shadow-sm" value={newPropertyType} onChange={e => setNewPropertyType(e.target.value as any)}>
                                  <option value="CASA">CASA / APARTAMENTO INTEIRO</option>
                                  <option value="HOSPEDARIA">HOSPEDARIA / ALUGUER POR QUARTO</option>
                              </select>
                              {newPropertyType === 'HOSPEDARIA' && (
                                  <input placeholder="NOMES DOS QUARTOS (sep. por vírgula)" className="w-full bg-white border-2 border-slate-100 rounded-xl p-4 font-black uppercase text-xs outline-none focus:border-blue-600 shadow-sm" value={newPropertyRooms} onChange={e => setNewPropertyRooms(e.target.value)} />
                              )}
                          </div>

                          {editingProperty && (
                              <div className="space-y-4 pt-4 border-t border-slate-200">
                                  <div className="flex justify-between items-center">
                                      <h5 className="text-[9px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2"><Globe size={14}/> Sincronização iCal</h5>
                                      <button onClick={() => setPropIcalLinks([...propIcalLinks, {title: '', url: ''}])} className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all shadow-md"><Plus size={14}/></button>
                                  </div>
                                  <div className="space-y-2">
                                      {propIcalLinks.map((link, lIdx) => (
                                          <div key={lIdx} className="flex gap-2">
                                              <input placeholder="Título (Ex: Airbnb)" className="w-32 bg-white border rounded-lg p-2 text-[10px] font-black uppercase" value={link.title} onChange={e => {
                                                  const nl = [...propIcalLinks]; nl[lIdx].title = e.target.value; setPropIcalLinks(nl);
                                              }} />
                                              <input placeholder="Link .ics" className="flex-1 bg-white border rounded-lg p-2 text-[10px] font-bold" value={link.url} onChange={e => {
                                                  const nl = [...propIcalLinks]; nl[lIdx].url = e.target.value; setPropIcalLinks(nl);
                                              }} />
                                              <button onClick={() => setPropIcalLinks(propIcalLinks.filter((_, i) => i !== lIdx))} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg"><X size={14}/></button>
                                          </div>
                                      ))}
                                  </div>
                              </div>
                          )}

                          <div className="flex gap-3">
                              {editingProperty && <button onClick={() => {setEditingProperty(null); setNewPropertyName(''); setNewPropertyOwner(''); setNewPropertyRooms(''); setPropIcalLinks([]);}} className="flex-1 bg-slate-200 text-slate-600 py-4 rounded-xl font-black text-xs uppercase hover:bg-slate-300 transition-all">Cancelar</button>}
                              <button onClick={editingProperty ? handleUpdateProperty : addProperty} disabled={isAddingProperty} className="flex-[2] bg-slate-900 text-white py-4 rounded-xl font-black text-xs uppercase shadow-xl hover:bg-black transition-all flex items-center justify-center gap-3">
                                  {isAddingProperty ? <Loader2 className="animate-spin" size={18}/> : <Save size={18}/>}
                                  {editingProperty ? 'GUARDAR ALTERAÇÕES' : 'CONFIRMAR REGISTO'}
                              </button>
                          </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                          {alProperties.map(p => (
                              <div key={p.id} className="bg-white p-6 rounded-[1.5rem] border-2 border-slate-100 flex items-center justify-between hover:border-blue-200 transition-all group">
                                  <div className="flex items-center gap-4">
                                      <div className="w-12 h-12 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center group-hover:bg-blue-50 group-hover:text-blue-600 transition-all shadow-inner"><Building2 size={24}/></div>
                                      <div>
                                          <h4 className="font-black text-slate-800 uppercase text-sm tracking-tight">{p.name}</h4>
                                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Dono: {clients.find(c => c.id === p.clientId)?.name || '---'}</p>
                                      </div>
                                  </div>
                                  <div className="flex gap-2">
                                      <button onClick={() => openEditProperty(p)} className="p-3 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-all shadow-sm"><Edit3 size={18}/></button>
                                      <button onClick={() => removeProperty(p.name)} className="p-3 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-all shadow-sm"><Trash2 size={18}/></button>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
              </div>
          </div>
      )}

      {showGallery && (
          <div className="fixed inset-0 bg-slate-950/98 z-[600] flex flex-col p-6 md:p-12 animate-in fade-in duration-300" onClick={() => setShowGallery(null)}>
              <div className="flex justify-between items-center text-white mb-10 border-b border-white/10 pb-6 shrink-0">
                  <h3 className="text-xl md:text-3xl font-black uppercase tracking-tighter">{showGallery.title}</h3>
                  <button onClick={() => setShowGallery(null)} className="p-3 hover:bg-white/10 rounded-2xl text-white transition-all"><X size={32}/></button>
              </div>
              <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 pb-20 custom-scrollbar" onClick={e => e.stopPropagation()}>
                  {showGallery.photos.map((p, i) => (
                      <div key={i} className="rounded-[2rem] overflow-hidden bg-slate-900 flex items-center justify-center h-[400px] md:h-[500px] shadow-2xl border border-white/5 relative group cursor-zoom-in">
                          <img src={p} className="max-w-full max-h-full object-contain transition-all duration-700 group-hover:scale-105" alt="Anexo" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-all duration-500 flex items-end p-8">
                              <p className="text-white text-[11px] font-black uppercase tracking-widest">Evidência #{i+1}</p>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      )}
    </div>
  );
};

export default AdminAlojamentoLocal;