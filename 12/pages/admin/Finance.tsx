
import React, { useState, useMemo, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { Transaction, TransactionType, ExpenseCategory, UserRole, PaymentMethod } from '../../types';
import { 
  Plus, Trash, TrendingUp, TrendingDown, DollarSign, CreditCard, 
  Search, Check, Filter, Calendar, X, User, Activity, 
  ChevronLeft, ChevronRight, UserPlus, ExternalLink, Layout, 
  Calculator, BarChart3, Database, Users, Loader2, Paperclip, 
  Eye, FileText, ImageIcon, Wallet, Banknote, Sparkles, ArrowRight,
  Tag, Save, Trash2
} from 'lucide-react';
import { format } from 'date-fns';

const FinanceKPICard: React.FC<{ title: string; value: string; icon: any; color: string; trend?: string }> = ({ title, value, icon: Icon, color, trend }) => (
  <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-soft relative overflow-hidden group transition-all hover:border-blue-200">
    <div className={`absolute top-0 right-0 w-32 h-32 -mr-12 -mt-12 rounded-full opacity-5 ${color}`}></div>
    <div className="flex justify-between items-start mb-6">
      <div className={`p-4 rounded-2xl ${color} text-white shadow-lg shadow-blue-600/10 transition-transform group-hover:scale-110 duration-500`}>
        <Icon size={24} />
      </div>
      {trend && <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-3 py-1 rounded-full uppercase tracking-widest">{trend}</span>}
    </div>
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</p>
    <h3 className="text-3xl font-black text-slate-900 tracking-tight">{value}</h3>
  </div>
);

const AdminFinance: React.FC = () => {
  const { finance, addTransaction, updateTransaction, deleteTransaction, currentUser, appointments, users, addToast } = useApp();
  
  const [now] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  
  const [showModal, setShowModal] = useState(false);
  const [showPayrollModal, setShowPayrollModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');
  
  const [viewAttachment, setViewAttachment] = useState<{data: string, type: string} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const payrollFileRef = useRef<HTMLInputElement>(null);

  const [incomeMode, setIncomeMode] = useState<'INTERNAL' | 'EXTERNAL'>('INTERNAL');
  const [externalClientName, setExternalClientName] = useState('');
  
  const initialFormData: Partial<Transaction> = {
    date: new Date().toISOString().split('T')[0],
    description: '',
    amount: 0,
    type: TransactionType.INCOME,
    category: ExpenseCategory.OTHER,
    relatedUserId: '',
    paymentMethod: PaymentMethod.TRANSFER,
    status: 'PAID',
    attachment: '',
    attachmentType: ''
  };

  const [formData, setFormData] = useState<Partial<Transaction>>(initialFormData);

  const [payrollData, setPayrollData] = useState({
    employeeId: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    method: PaymentMethod.TRANSFER,
    attachment: '',
    attachmentType: ''
  });

  const isClient = currentUser?.role === UserRole.CLIENT;
  const isAdmin = currentUser?.role === UserRole.ADMIN;
  const clients = users.filter(u => u.role === UserRole.CLIENT);
  const employees = users.filter(u => u.role === UserRole.EMPLOYEE && u.active);

  const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const years = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i);

  const displayedFinance = useMemo(() => {
    let filtered = isClient 
      ? finance.filter(t => {
          const isDirect = t.relatedUserId === currentUser?.id;
          const linkedAppt = appointments.find(a => a.id === t.relatedAppointmentId);
          const isViaAppt = linkedAppt && linkedAppt.clientId === currentUser?.id;
          return t.type === TransactionType.INCOME && (isDirect || isViaAppt);
        })
      : finance;

    return filtered.filter(t => {
        const transDate = new Date(t.date);
        const monthMatch = transDate.getMonth() === selectedMonth && transDate.getFullYear() === selectedYear;
        if (!monthMatch) return false;

        if (filterStatus !== 'ALL' && t.status !== filterStatus) return false;

        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            const relatedName = t.relatedUserId ? users.find(u => u.id === t.relatedUserId)?.name.toLowerCase() || '' : '';
            return t.description.toLowerCase().includes(lowerSearch) || 
                   (t.category || '').toLowerCase().includes(lowerSearch) || 
                   relatedName.includes(lowerSearch);
        }
        return true;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [finance, selectedMonth, selectedYear, filterStatus, searchTerm, currentUser, isClient, appointments, users]);

  const totalIncome = displayedFinance.filter(t => t.type === TransactionType.INCOME && t.status === 'PAID').reduce((a, b) => a + b.amount, 0);
  const totalExpense = displayedFinance.filter(t => t.type === TransactionType.EXPENSE && t.status === 'PAID').reduce((a, b) => a + b.amount, 0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, mode: 'FORM' | 'PAYROLL') => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { addToast("Ficheiro Grande", "Máximo 2MB permitido.", "warning"); return; }
      const reader = new FileReader();
      reader.onload = (ev) => {
          const base64 = ev.target?.result as string;
          if (mode === 'FORM') setFormData({...formData, attachment: base64, attachmentType: file.type});
          if (mode === 'PAYROLL') setPayrollData({...payrollData, attachment: base64, attachmentType: file.type});
      };
      reader.readAsDataURL(file);
  };

  const handleNew = () => {
    setEditingId(null);
    setFormData(initialFormData);
    setExternalClientName('');
    setIncomeMode('INTERNAL');
    setShowModal(true);
  };

  const handleRowClick = (t: Transaction) => {
      if (isClient) return;
      setEditingId(t.id);
      const isExternal = t.type === TransactionType.INCOME && t.description.includes('[EXTERNO:');
      if (isExternal) {
          setIncomeMode('EXTERNAL');
          const match = t.description.match(/\[EXTERNO: (.*?)\]/);
          setExternalClientName(match ? match[1] : '');
          setFormData({ ...t, description: t.description.replace(/\[EXTERNO: .*?\]\s*/, ''), relatedUserId: '' });
      } else {
          setIncomeMode('INTERNAL');
          setFormData({ ...t, relatedUserId: t.relatedUserId || '' });
      }
      setShowModal(true);
  };

  const handleDeleteRecord = async () => {
    if (!editingId) return;
    if (!window.confirm("Eliminar este lançamento permanentemente?")) return;
    
    setIsSubmitting(true);
    try {
        await deleteTransaction(editingId);
        addToast("Eliminado", "Lançamento removido com sucesso.", "success");
        closeModal();
    } catch (err) {
        addToast("Erro", "Não foi possível eliminar o registo.", "error");
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.type === TransactionType.INCOME) {
        if (incomeMode === 'INTERNAL' && !formData.relatedUserId) { addToast("Validação", "Selecione um cliente.", "warning"); return; }
        if (incomeMode === 'EXTERNAL' && !externalClientName.trim()) { addToast("Validação", "Indique o nome do cliente externo.", "warning"); return; }
    }
    setIsSubmitting(true);
    let finalDesc = formData.description || '';
    if (formData.type === TransactionType.INCOME && incomeMode === 'EXTERNAL') finalDesc = `[EXTERNO: ${externalClientName}] ${finalDesc}`;
    
    const payload = { 
        ...formData, 
        description: finalDesc.toUpperCase(), 
        relatedUserId: (formData.type === TransactionType.INCOME && incomeMode === 'EXTERNAL') ? undefined : (formData.relatedUserId === '' ? undefined : formData.relatedUserId) 
    } as Transaction;
    
    let success = false;
    if (editingId) { 
        success = await updateTransaction({ ...payload, id: editingId }); 
        if(success) addToast("Sucesso", "Movimento atualizado.", "success"); 
    } else { 
        success = await addTransaction(payload); 
        if(success) addToast("Sucesso", "Novo movimento registado.", "success"); 
    }
    setIsSubmitting(false);
    if(success) closeModal();
  };

  const closeModal = () => {
    setShowModal(false); 
    setEditingId(null); 
    setExternalClientName('');
    setFormData(initialFormData);
  };

  const handlePayrollSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!payrollData.employeeId || payrollData.amount <= 0) return;
      setIsSubmitting(true);
      const emp = users.find(u => u.id === payrollData.employeeId);
      const success = await addTransaction({ 
          id: '', 
          date: payrollData.date, 
          description: `PAGAMENTO SALÁRIO - ${emp?.name}`.toUpperCase(), 
          amount: payrollData.amount, 
          type: TransactionType.EXPENSE, 
          category: ExpenseCategory.SALARY, 
          relatedUserId: payrollData.employeeId, 
          paymentMethod: payrollData.method, 
          status: 'PAID', 
          attachment: payrollData.attachment, 
          attachmentType: payrollData.attachmentType 
      });
      setIsSubmitting(false);
      if (success) { 
          setShowPayrollModal(false); 
          addToast("Salário Processado", `Pagamento efetuado a ${emp?.name}.`, "success"); 
          setPayrollData({ employeeId: '', amount: 0, date: new Date().toISOString().split('T')[0], method: PaymentMethod.TRANSFER, attachment: '', attachmentType: '' }); 
      }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      
      {/* HEADER FINANCEIRO */}
      <div className="bg-emerald-950 p-8 md:p-12 rounded-[3rem] shadow-premium text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-600 rounded-full blur-[100px] opacity-20 -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-emerald-400 shadow-2xl">
              <BarChart3 size={32} />
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tight uppercase">Financeiro</h2>
              <div className="flex items-center gap-4 mt-2">
                <select value={selectedMonth} onChange={e => setSelectedMonth(parseInt(e.target.value))} className="bg-white/10 border-none rounded-xl px-4 py-2 text-[10px] font-black uppercase outline-none focus:ring-2 focus:ring-emerald-500 transition-all cursor-pointer">
                    {months.map((m, i) => <option key={m} value={i} className="text-slate-900">{m}</option>)}
                </select>
                <select value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))} className="bg-white/10 border-none rounded-xl px-4 py-2 text-[10px] font-black uppercase outline-none focus:ring-2 focus:ring-emerald-500 transition-all cursor-pointer">
                    {years.map(y => <option key={y} value={y} className="text-slate-900">{y}</option>)}
                </select>
              </div>
            </div>
          </div>
          {!isClient && (
            <div className="flex flex-wrap gap-3 w-full md:w-auto">
                <a 
                  href="https://www.vendus.pt/login/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex-1 md:flex-none bg-white/10 border border-white/10 text-white px-8 py-4 rounded-2xl flex items-center justify-center hover:bg-white/20 transition-all shadow-xl text-[10px] font-black uppercase tracking-widest active:scale-95"
                >
                    <ExternalLink size={18} className="mr-2" /> Portal Faturação
                </a>
                <button onClick={() => setShowPayrollModal(true)} className="flex-1 md:flex-none bg-emerald-600 text-white px-8 py-4 rounded-2xl flex items-center justify-center hover:bg-emerald-500 transition-all shadow-xl shadow-emerald-600/20 text-[10px] font-black uppercase tracking-widest active:scale-95">
                    <Users size={18} className="mr-2" /> Pagar Salários
                </button>
                <button onClick={handleNew} className="flex-1 md:flex-none bg-blue-600 text-white px-8 py-4 rounded-2xl flex items-center justify-center hover:bg-blue-50 transition-all shadow-xl shadow-blue-600/20 text-[10px] font-black uppercase tracking-widest active:scale-95">
                    <Plus size={18} className="mr-2" /> Novo Lançamento
                </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FinanceKPICard title="Receitas Brutas" value={`€ ${totalIncome.toFixed(2)}`} icon={TrendingUp} color="bg-emerald-600" trend="+8%" />
        {!isClient && (
          <>
            <FinanceKPICard title="Despesas Mês" value={`€ ${totalExpense.toFixed(2)}`} icon={TrendingDown} color="bg-rose-600" />
            <FinanceKPICard title="Saldo Operacional" value={`€ ${(totalIncome - totalExpense).toFixed(2)}`} icon={Wallet} color="bg-blue-600" />
          </>
        )}
      </div>

      <div className="bg-white rounded-[3rem] shadow-soft border border-slate-100 overflow-hidden">
        <div className="p-8 border-b bg-slate-50/50 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="relative w-full md:w-96">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input type="text" placeholder="Pesquisar histórico..." className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all shadow-sm" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
                <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm w-full md:w-auto">
                    {[
                        {v: 'ALL', l: 'Todos'},
                        {v: 'PAID', l: 'Liquidados'},
                        {v: 'PENDING', l: 'Dívidas'}
                    ].map(f => (
                        <button key={f.v} onClick={() => setFilterStatus(f.v as any)} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase transition-all ${filterStatus === f.v ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}>{f.l}</button>
                    ))}
                </div>
            </div>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-black uppercase text-[10px] tracking-widest border-b border-slate-100">
                  <th className="px-8 py-5">Data</th>
                  <th className="px-8 py-5">Descrição</th>
                  <th className="px-8 py-5">Entidade</th>
                  <th className="px-8 py-5 text-center">Doc</th>
                  <th className="px-8 py-5">Estado</th>
                  <th className="px-8 py-5 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {displayedFinance.length === 0 ? (
                    <tr><td colSpan={6} className="p-32 text-center text-slate-300 font-black uppercase text-xs tracking-widest italic">Nenhum movimento encontrado.</td></tr>
                ) : (
                    displayedFinance.map(t => (
                    <tr key={t.id} onClick={() => handleRowClick(t)} className={`hover:bg-slate-50 transition-all group cursor-pointer ${t.status === 'PENDING' ? 'bg-amber-50/20' : ''}`}>
                        <td className="px-8 py-6">
                            <span className="text-slate-900 font-black">{format(new Date(t.date), 'dd/MM/yy')}</span>
                        </td>
                        <td className="px-8 py-6">
                            <p className="font-black text-slate-800 uppercase text-xs tracking-tight">{t.description}</p>
                            <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">{t.paymentMethod || 'TRANSF'}</p>
                        </td>
                        <td className="px-8 py-6">
                            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-100 border border-slate-200 text-[10px] font-black text-slate-500 uppercase">
                                {t.type === 'INCOME' ? (users.find(u => u.id === t.relatedUserId)?.name || 'TERCEIROS') : (t.category || 'GERAL')}
                            </span>
                        </td>
                        <td className="px-8 py-6 text-center">
                            {t.attachment ? (
                                <button onClick={(e) => { e.stopPropagation(); setViewAttachment({data: t.attachment!, type: t.attachmentType || 'image/png'}); }} className="p-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all"><Paperclip size={16}/></button>
                            ) : <span className="text-slate-200">---</span>}
                        </td>
                        <td className="px-8 py-6">
                            <span className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest ${t.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                {t.status === 'PAID' ? 'Liquidado' : 'Pendente'}
                            </span>
                        </td>
                        <td className={`px-8 py-6 text-right font-black text-lg ${t.type === 'INCOME' ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {t.type === 'INCOME' ? '+' : '-'} {t.amount.toFixed(2)} €
                        </td>
                    </tr>
                    ))
                )}
              </tbody>
            </table>
        </div>
      </div>

      {/* MODAL DE LANÇAMENTO */}
      {showModal && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[550] flex items-center justify-center p-4">
              <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh] overflow-hidden border">
                  <div className="p-8 border-b flex justify-between items-center bg-slate-900 text-white shrink-0">
                      <div className="flex items-center gap-4">
                          <div className="p-3 bg-blue-600 rounded-2xl shadow-lg"><Calculator size={24}/></div>
                          <h3 className="text-xl font-black uppercase tracking-tight">{editingId ? 'Editar Movimento' : 'Novo Movimento'}</h3>
                      </div>
                      <button onClick={closeModal} className="p-2 hover:bg-white/10 rounded-xl transition-all"><X size={28}/></button>
                  </div>
                  <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-10 space-y-8 bg-white custom-scrollbar">
                      <div className="bg-slate-100 p-1.5 rounded-2xl flex border border-slate-200 shadow-inner">
                          <button type="button" onClick={() => setFormData({...formData, type: TransactionType.INCOME})} className={`flex-1 py-4 text-[10px] font-black uppercase transition-all rounded-xl ${formData.type === TransactionType.INCOME ? 'bg-emerald-600 text-white shadow-lg' : 'text-slate-400'}`}>Receita (+)</button>
                          <button type="button" onClick={() => setFormData({...formData, type: TransactionType.EXPENSE})} className={`flex-1 py-4 text-[10px] font-black uppercase transition-all rounded-xl ${formData.type === TransactionType.EXPENSE ? 'bg-rose-600 text-white shadow-lg' : 'text-slate-400'}`}>Despesa (-)</button>
                      </div>

                      {formData.type === TransactionType.INCOME ? (
                        <div className="space-y-4">
                            <div className="flex bg-slate-50 p-1 rounded-xl border">
                                <button type="button" onClick={() => setIncomeMode('INTERNAL')} className={`flex-1 py-2 text-[9px] font-black uppercase rounded-lg ${incomeMode === 'INTERNAL' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400'}`}>Cliente Sistema</button>
                                <button type="button" onClick={() => setIncomeMode('EXTERNAL')} className={`flex-1 py-2 text-[9px] font-black uppercase rounded-lg ${incomeMode === 'EXTERNAL' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400'}`}>Terceiros</button>
                            </div>
                            {incomeMode === 'INTERNAL' ? (
                                <select className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-black uppercase text-xs" value={formData.relatedUserId} onChange={e => setFormData({...formData, relatedUserId: e.target.value})}>
                                    <option value="">-- SELECIONAR CLIENTE --</option>
                                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            ) : (
                                <input type="text" placeholder="NOME DA ENTIDADE" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-black uppercase text-xs shadow-inner" value={externalClientName} onChange={e => setExternalClientName(e.target.value.toUpperCase())} />
                            )}
                        </div>
                      ) : (
                          <div>
                            <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-2 tracking-widest">Categoria de Custo</label>
                            <select className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-black uppercase text-xs outline-none" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                                {Object.values(ExpenseCategory).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                          </div>
                      )}

                      <div>
                        <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-2 tracking-widest">Descrição</label>
                        <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-bold uppercase text-sm shadow-inner outline-none" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value.toUpperCase()})} required />
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                          <div>
                            <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-2 tracking-widest">Montante (€)</label>
                            <input type="number" step="0.01" className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-black text-xl text-slate-900 shadow-sm" value={formData.amount || ''} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value) || 0})} required />
                          </div>
                          <div>
                            <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-2 tracking-widest">Data</label>
                            <input type="date" className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-black text-xs text-blue-600" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
                          </div>
                      </div>

                      <div className="pt-4 flex items-center gap-4">
                          <button type="button" onClick={() => fileInputRef.current?.click()} className="flex-1 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase border border-slate-200 hover:bg-slate-200 transition-all flex items-center justify-center gap-3">
                              <Paperclip size={18} /> {formData.attachment ? 'DOCUMENTO ANEXADO' : 'ANEXAR COMPROVATIVO'}
                          </button>
                          <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleFileChange(e, 'FORM')} />
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-10 border-t items-center">
                          {editingId && (
                            <button type="button" onClick={handleDeleteRecord} className="py-5 bg-rose-50 text-rose-600 rounded-2xl font-black text-[10px] uppercase hover:bg-rose-100 flex items-center justify-center gap-2">
                                <Trash2 size={16}/> ELIMINAR
                            </button>
                          )}
                          <button type="button" onClick={closeModal} className={`py-5 bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase hover:bg-slate-200 ${!editingId ? 'col-span-1' : ''}`}>Cancelar</button>
                          <button type="submit" disabled={isSubmitting} className={`py-5 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase shadow-xl hover:bg-blue-700 transition-all flex items-center justify-center gap-3 ${!editingId ? 'col-span-1 sm:col-span-2' : ''}`}>
                              {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Save size={18}/>}
                              {editingId ? 'GUARDAR ALTERAÇÕES' : 'EFETUAR LANÇAMENTO'}
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* MODAL DE PAGAMENTO DE SALÁRIOS */}
      {showPayrollModal && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[550] flex items-center justify-center p-4">
              <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh] overflow-hidden border">
                  <div className="p-8 border-b flex justify-between items-center bg-emerald-600 text-white shrink-0">
                      <div className="flex items-center gap-4">
                          <div className="p-3 bg-white/20 rounded-2xl shadow-lg"><Users size={24}/></div>
                          <h3 className="text-xl font-black uppercase tracking-tight">Processar Salários</h3>
                      </div>
                      <button onClick={() => setShowPayrollModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-all"><X size={28}/></button>
                  </div>
                  <form onSubmit={handlePayrollSubmit} className="flex-1 overflow-y-auto p-10 space-y-8 bg-white custom-scrollbar">
                      <div>
                          <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-2 tracking-widest">Funcionário Beneficiário</label>
                          <select className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-black uppercase text-xs outline-none" value={payrollData.employeeId} onChange={e => setPayrollData({...payrollData, employeeId: e.target.value})} required>
                              <option value="">-- ESCOLHER FUNCIONÁRIO --</option>
                              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                          </select>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                          <div>
                              <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-2 tracking-widest">Montante Líquido (€)</label>
                              <input type="number" step="0.01" className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-black text-xl text-slate-900 shadow-sm" value={payrollData.amount || ''} onChange={e => setPayrollData({...payrollData, amount: parseFloat(e.target.value) || 0})} required />
                          </div>
                          <div>
                              <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-2 tracking-widest">Data Efetiva</label>
                              <input type="date" className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-black text-xs text-blue-600 shadow-sm" value={payrollData.date} onChange={e => setPayrollData({...payrollData, date: e.target.value})} required />
                          </div>
                      </div>

                      <div className="space-y-4">
                          <label className="block text-[9px] font-black uppercase text-slate-400 ml-2 tracking-widest">Comprovativo Bancário</label>
                          <button type="button" onClick={() => payrollFileRef.current?.click()} className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase border border-slate-200 hover:bg-slate-200 transition-all flex items-center justify-center gap-3">
                              <Paperclip size={18} /> {payrollData.attachment ? 'RECIBO ANEXADO' : 'ANEXAR COMPROVATIVO'}
                          </button>
                          <input ref={payrollFileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleFileChange(e, 'PAYROLL')} />
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-10 border-t">
                          <button type="button" onClick={() => setShowPayrollModal(false)} className="py-5 bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase hover:bg-slate-200">Cancelar</button>
                          <button type="submit" disabled={isSubmitting} className="py-5 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase shadow-xl hover:bg-emerald-700 transition-all flex items-center justify-center gap-3">
                              {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Banknote size={18}/>}
                              CONFIRMAR PAGAMENTO
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* VIEWER DE ANEXOS */}
      {viewAttachment && (
          <div className="fixed inset-0 bg-slate-950/98 z-[600] flex flex-col p-6 md:p-12 animate-in fade-in duration-300" onClick={() => setViewAttachment(null)}>
              <div className="flex justify-between items-center text-white mb-10 border-b border-white/10 pb-6 shrink-0">
                  <h3 className="text-xl md:text-3xl font-black uppercase tracking-tighter">Documento Financeiro</h3>
                  <button onClick={() => setViewAttachment(null)} className="p-3 hover:bg-white/10 rounded-2xl text-white transition-all"><X size={32}/></button>
              </div>
              <div className="flex-1 flex items-center justify-center overflow-hidden">
                  {viewAttachment.type.startsWith('image/') ? (
                      <img src={viewAttachment.data} className="max-w-full max-h-full object-contain rounded-3xl shadow-2xl" alt="Anexo" />
                  ) : (
                      <div className="bg-white p-20 rounded-[3rem] text-center shadow-2xl">
                          <FileText size={80} className="mx-auto text-blue-600 mb-6" />
                          <a href={viewAttachment.data} download="comprovativo.pdf" className="bg-blue-600 text-white px-16 py-5 rounded-2xl font-black uppercase tracking-widest shadow-xl inline-block hover:bg-blue-700 transition-colors">DESCARREGAR PDF</a>
                      </div>
                  )}
              </div>
          </div>
      )}
    </div>
  );
};

export default AdminFinance;
