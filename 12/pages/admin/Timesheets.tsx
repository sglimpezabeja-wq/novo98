
import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { format, differenceInMinutes } from 'date-fns';
import { UserRole, TimeEntry, TransactionType, ExpenseCategory, PaymentMethod } from '../../types';
import { Trash, Edit, DollarSign, X, Check, Search, Plus, Clock, CreditCard, Wallet, Trash2, MapPin, Camera, Image as ImageIcon, ExternalLink, ZoomIn, MapPinOff, Loader2, MessageSquareText, Calendar, Save, Hash, WashingMachine } from 'lucide-react';

const AdminTimesheets: React.FC = () => {
  const { timeEntries, users, updateTimeEntry, deleteTimeEntry, addTimeEntry, currentUser, addToast } = useApp();
  
  const [now] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showGallery, setShowGallery] = useState<{photos: string[], title: string} | null>(null);
  const [showMapModal, setShowMapModal] = useState<{lat: number, lng: number, label: string} | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [entryMode, setEntryMode] = useState<'range' | 'hours'>('hours');
  const [newEntryData, setNewEntryData] = useState({ employeeId: '', date: new Date().toISOString().split('T')[0], manualHours: 0, startTime: '09:00', endTime: '13:00', notes: '' });

  const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i);

  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const isEmployee = currentUser?.role === UserRole.EMPLOYEE;
  
  const employees = useMemo(() => users.filter(u => u.role === UserRole.EMPLOYEE && u.active), [users]);

  const getEmployeeName = (id: string) => users.find(u => u.id === id)?.name || 'Desconhecido';
  const getEmployeeRate = (id: string) => users.find(u => u.id === id)?.hourlyRate || 0;

  const calculateHours = (start: string, end: string | undefined): number => {
    if (!start || !end) return 0;
    try {
        const diffMins = differenceInMinutes(new Date(end), new Date(start));
        return Math.max(0, parseFloat((diffMins / 60).toFixed(2)));
    } catch (e) { return 0; }
  };

  const displayedEntries = useMemo(() => {
      let filtered = timeEntries;
      if (isEmployee) filtered = filtered.filter(t => t.employeeId === currentUser?.id);
      return filtered.filter(t => {
          const entryDate = new Date(t.startTime);
          const monthMatch = entryDate.getMonth() === selectedMonth && entryDate.getFullYear() === selectedYear;
          if (!monthMatch) return false;
          if (isAdmin && searchTerm) {
              const empName = getEmployeeName(t.employeeId).toLowerCase();
              return empName.includes(searchTerm.toLowerCase());
          }
          return true;
      }).sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [timeEntries, selectedMonth, selectedYear, searchTerm, users, isEmployee, currentUser, isAdmin]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingEntry) {
      setIsSubmitting(true);
      const finalTotal = calculateHours(editingEntry.startTime, editingEntry.endTime || '');
      await updateTimeEntry({ ...editingEntry, totalHours: finalTotal });
      setIsSubmitting(false);
      setShowEditModal(false);
      addToast("Sucesso", "Registo atualizado com sucesso.", "success");
    }
  };

  const handleAddEntry = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newEntryData.employeeId) { addToast("Erro", "Selecione o funcionário.", "error"); return; }
      setIsSubmitting(true);
      try {
          const startIso = `${newEntryData.date}T${newEntryData.startTime}:00`;
          const endIso = `${newEntryData.date}T${newEntryData.endTime}:00`;
          const total = entryMode === 'range' ? calculateHours(startIso, endIso) : newEntryData.manualHours;
          const success = await addTimeEntry({
              employeeId: newEntryData.employeeId,
              startTime: startIso,
              endTime: entryMode === 'range' ? endIso : undefined,
              totalHours: total,
              notes: newEntryData.notes || 'Registo Manual',
              status: 'CLOSED',
              serviceType: 'REGULAR'
          });
          if (success) {
              setShowAddModal(false);
              addToast("Sucesso", "Turno manual adicionado.", "success");
              setNewEntryData({ employeeId: '', date: new Date().toISOString().split('T')[0], manualHours: 0, startTime: '09:00', endTime: '13:00', notes: '' });
          }
      } finally { setIsSubmitting(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
            <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Turnos e Horas</h2>
            <div className="flex items-center gap-2 mt-1">
                <select value={selectedMonth} onChange={e => setSelectedMonth(parseInt(e.target.value))} className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 outline-none">
                    {months.map((m, i) => <option key={m} value={i}>{m}</option>)}
                </select>
                <select value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))} className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 outline-none">
                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
            </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            {isAdmin && (
                <button onClick={() => setShowAddModal(true)} className="flex items-center justify-center px-6 py-2.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 shadow-xl transition-all">
                  <Plus size={16} className="mr-2" /> Turno Manual
                </button>
            )}
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-soft border border-slate-200 overflow-hidden">
        <div className="p-4 border-b bg-slate-50/50 flex justify-between items-center">
            <div className="relative w-64">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input type="text" placeholder="Filtrar por nome..." className="w-full pl-10 pr-4 py-2 text-xs font-bold border border-slate-200 rounded-xl outline-none" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {displayedEntries.length} turnos encontrados
            </div>
        </div>
        <div className="overflow-x-auto w-full">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-500 font-black uppercase text-[10px] tracking-widest border-b">
              <tr>
                {isAdmin && <th className="px-6 py-4">Funcionário</th>}
                <th className="px-6 py-4">Data</th>
                <th className="px-6 py-4 text-center">Horário</th>
                <th className="px-6 py-4 min-w-[250px]">Notas da Equipa</th>
                <th className="px-6 py-4 text-center">Mapa/Fotos</th>
                <th className="px-6 py-4 text-center">Horas</th>
                {isAdmin && <th className="px-6 py-4 text-right">Custo Est. (€)</th>}
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedEntries.length === 0 ? (
                <tr><td colSpan={isAdmin ? 9 : 8} className="p-12 text-center text-slate-400 italic">Sem registos.</td></tr>
              ) : (
                displayedEntries.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    {isAdmin && <td className="px-6 py-4 font-bold text-slate-900">{getEmployeeName(t.employeeId)}</td>}
                    <td className="px-6 py-4 text-slate-500 font-medium">
                        {format(new Date(t.startTime), 'dd/MM/yyyy')}
                        {t.serviceType === 'AL' && <span className="ml-2 bg-amber-100 text-amber-700 text-[8px] font-black uppercase px-1.5 py-0.5 rounded">AL</span>}
                        {t.serviceType === 'LAUNDRY' && <span className="ml-2 bg-emerald-100 text-emerald-700 text-[8px] font-black uppercase px-1.5 py-0.5 rounded flex items-center gap-1 inline-flex"><WashingMachine size={8}/> Lavandaria</span>}
                    </td>
                    <td className="px-6 py-4 text-center font-bold text-slate-700">
                        {format(new Date(t.startTime), 'HH:mm')} - {t.endTime ? format(new Date(t.endTime), 'HH:mm') : '--:--'}
                    </td>
                    <td className="px-6 py-4">
                        <div className="text-[10px] text-slate-600 italic font-medium max-w-[350px] whitespace-normal break-words leading-relaxed">
                            {t.notes || '---'}
                        </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                        <div className="flex justify-center gap-2">
                            {(t.lat_in || t.lat_out) ? (
                                <button onClick={() => setShowMapModal({lat: t.lat_in || t.lat_out || 0, lng: t.lng_in || t.lng_out || 0, label: getEmployeeName(t.employeeId)})} className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-all"><MapPin size={16}/></button>
                            ) : null}
                            {t.photos && t.photos.length > 0 && (
                                <button onClick={() => setShowGallery({photos: t.photos!, title: `Relatório: ${getEmployeeName(t.employeeId)}`})} className="p-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-all"><Camera size={16}/></button>
                            )}
                        </div>
                    </td>
                    <td className="px-6 py-4 text-center font-black text-blue-600">{t.totalHours?.toFixed(2)}h</td>
                    {isAdmin && <td className="px-6 py-4 text-right font-black text-emerald-600">€ {((t.totalHours || 0) * getEmployeeRate(t.employeeId)).toFixed(2)}</td>}
                    <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                            <button onClick={() => {setEditingEntry(t); setShowEditModal(true);}} className="p-2 text-slate-400 hover:text-blue-600 transition-transform active:scale-90"><Edit size={18} /></button>
                            {isAdmin && <button onClick={() => deleteTimeEntry(t.id)} className="p-2 text-slate-200 hover:text-rose-600"><Trash2 size={18} /></button>}
                        </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && editingEntry && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg p-10 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Ajustar Turno</h3>
                <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24}/></button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-6">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Funcionário</p>
                  <p className="text-sm font-bold text-slate-800 px-1">{getEmployeeName(editingEntry.employeeId)}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Hora Início</label>
                        <input 
                          type="time" 
                          className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold outline-none" 
                          value={editingEntry.startTime.split('T')[1]?.substring(0,5) || ''} 
                          onChange={e => {
                            const datePart = editingEntry.startTime.split('T')[0];
                            setEditingEntry({...editingEntry, startTime: `${datePart}T${e.target.value}:00`});
                          }} 
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Hora Fim</label>
                        <input 
                          type="time" 
                          className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold outline-none" 
                          value={editingEntry.endTime?.split('T')[1]?.substring(0,5) || ''} 
                          onChange={e => {
                            const datePart = (editingEntry.endTime || editingEntry.startTime).split('T')[0];
                            setEditingEntry({...editingEntry, endTime: `${datePart}T${e.target.value}:00`});
                          }} 
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Observações</label>
                    <textarea 
                      className="w-full border border-slate-200 rounded-xl p-4 bg-slate-50 font-medium h-32 outline-none focus:bg-white transition-all" 
                      value={editingEntry.notes || ''} 
                      onChange={e => setEditingEntry({...editingEntry, notes: e.target.value})} 
                    />
                </div>
                <div className="flex gap-3 pt-4">
                    <button type="button" onClick={() => setShowEditModal(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase tracking-widest">Descartar</button>
                    <button type="submit" disabled={isSubmitting} className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center justify-center gap-2">
                        {isSubmitting ? <Loader2 size={16} className="animate-spin"/> : <Save size={16}/>}
                        GRAVAR ALTERAÇÕES
                    </button>
                </div>
            </form>
          </div>
        </div>
      )}

      {/* Gallery Modal */}
      {showGallery && (
        <div className="fixed inset-0 bg-slate-950/95 z-[600] flex flex-col p-6 md:p-12 animate-in fade-in duration-300" onClick={() => setShowGallery(null)}>
            <div className="flex justify-between items-center text-white mb-8 border-b border-white/10 pb-6 shrink-0">
                <h3 className="text-2xl font-black uppercase tracking-tight">{showGallery.title}</h3>
                <button className="p-3 hover:bg-white/10 rounded-2xl transition-all"><X size={32}/></button>
            </div>
            <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 pb-10 custom-scrollbar" onClick={e => e.stopPropagation()}>
                {showGallery.photos.map((p, i) => (
                    <div key={i} className="rounded-[2rem] overflow-hidden bg-slate-900 flex items-center justify-center h-[400px] border border-white/10 shadow-2xl relative group cursor-zoom-in">
                        <img src={p} className="max-w-full max-h-full object-contain transition-all duration-700 group-hover:scale-110" />
                        <div className="absolute inset-0 bg-blue-600/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <ZoomIn size={48} className="text-white drop-shadow-xl" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
      )}

      {/* Map Modal */}
      {showMapModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[600] flex items-center justify-center p-4">
            <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-4xl p-0 overflow-hidden animate-in zoom-in-95 duration-300">
                <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600 rounded-xl"><MapPin size={20}/></div>
                        <div>
                            <h3 className="text-sm font-black uppercase tracking-widest">{showMapModal.label}</h3>
                            <p className="text-[9px] text-blue-400 font-bold uppercase tracking-widest">Localização de Marcação GPS</p>
                        </div>
                    </div>
                    <button onClick={() => setShowMapModal(null)} className="p-2 hover:bg-white/10 rounded-xl transition-all"><X size={24}/></button>
                </div>
                <div className="h-[500px] bg-slate-100 relative">
                    <iframe 
                        width="100%" 
                        height="100%" 
                        frameBorder="0" 
                        scrolling="no" 
                        marginHeight={0} 
                        marginWidth={0} 
                        src={`https://maps.google.com/maps?q=${showMapModal.lat},${showMapModal.lng}&hl=pt&z=16&output=embed`}
                    />
                    <div className="absolute bottom-6 left-6 right-6 flex gap-3">
                        <a 
                            href={`https://www.google.com/maps?q=${showMapModal.lat},${showMapModal.lng}`} 
                            target="_blank" 
                            className="flex-1 bg-white p-4 rounded-2xl shadow-xl border border-slate-200 flex items-center justify-between group hover:border-blue-500 transition-all"
                        >
                            <div>
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Coordenadas</p>
                                <p className="text-xs font-bold text-slate-800">{showMapModal.lat.toFixed(6)}, {showMapModal.lng.toFixed(6)}</p>
                            </div>
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-all">
                                <ExternalLink size={16}/>
                            </div>
                        </a>
                    </div>
                </div>
            </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[250] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg p-10 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Inserir Turno Manual</h3>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24}/></button>
            </div>
            <form onSubmit={handleAddEntry} className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Funcionário</label>
                  <select className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={newEntryData.employeeId} onChange={e => setNewEntryData({...newEntryData, employeeId: e.target.value})} required>
                      <option value="">Selecione...</option>
                      {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Data</label>
                        <input type="date" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={newEntryData.date} onChange={e => setNewEntryData({...newEntryData, date: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Total Horas</label>
                        <input type="number" step="0.01" className="w-full border border-slate-200 rounded-xl p-3 bg-white font-black" value={newEntryData.manualHours || ''} onChange={e => setNewEntryData({...newEntryData, manualHours: parseFloat(e.target.value) || 0})} />
                    </div>
                </div>
                <div className="pt-4 flex gap-3">
                    <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase">Cancelar</button>
                    <button type="submit" disabled={isSubmitting} className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase shadow-xl">
                        {isSubmitting ? <Loader2 className="animate-spin mx-auto" size={18}/> : 'REGISTAR TURNO'}
                    </button>
                </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminTimesheets;
