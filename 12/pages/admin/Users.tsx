
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { User, UserRole } from '../../types';
import { Plus, Trash, Edit, User as UserIcon, Search, CreditCard, Home, Loader2, Power, PowerOff, ShieldAlert } from 'lucide-react';

const AdminUsers: React.FC = () => {
  const { users, addUser, updateUser, deleteUser, toggleUserStatus, addToast } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<Partial<User>>({
    name: '', email: '', role: UserRole.CLIENT, password: '', hourlyRate: 0, phone: '', address: '', nif: '', color: '#0ea5e9', isAL: false, active: true
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [searchTerm, setSearchTerm] = useState('');

  const filteredUsers = users.filter(user => 
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => {
      if (a.active === b.active) return a.name.localeCompare(b.name);
      return a.active ? -1 : 1;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    let result;

    if (editingUser) {
      result = await updateUser({ ...editingUser, ...formData } as User);
    } else {
      result = await addUser(formData);
    }
    
    setIsSubmitting(false);

    if (result.success) {
        addToast("Sucesso", editingUser ? "Utilizador atualizado." : "Novo utilizador criado.", "success");
        setShowModal(false);
        setEditingUser(null);
        setFormData({ name: '', email: '', role: UserRole.CLIENT, password: '', hourlyRate: 0, phone: '', address: '', nif: '', color: '#0ea5e9', isAL: false, active: true });
    } else {
        addToast("Falha ao Guardar", `Erro: ${result.error || 'Verifique a ligação ou duplicados.'}`, "error");
    }
  };

  const handleToggleStatus = async (user: User) => {
      const newStatus = !user.active;
      const success = await toggleUserStatus(user.id, newStatus);
      if (success) {
          addToast("Estado Alterado", `O utilizador foi ${newStatus ? 'ativado' : 'desativado'}.`, "info");
      }
  };

  const handleDelete = (id: string) => {
      if (window.confirm("Remover este utilizador permanentemente? Recomendamos apenas desativar para manter o histórico financeiro.")) {
          deleteUser(id);
          addToast("Utilizador Removido", "O perfil foi apagado.", "info");
      }
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setFormData(user);
    setShowModal(true);
  };

  const openNew = () => {
    setEditingUser(null);
    setFormData({ name: '', email: '', role: UserRole.CLIENT, password: '', hourlyRate: 0, phone: '', address: '', nif: '', color: '#0ea5e9', isAL: false, active: true });
    setShowModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Equipa e Clientes</h2>
        <button onClick={openNew} className="flex items-center px-6 py-2.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 shadow-xl transition-all">
          <Plus size={16} className="mr-2" /> Novo Utilizador
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl shadow-soft border border-slate-200">
          <div className="relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                  type="text" 
                  placeholder="Pesquisar utilizador..." 
                  className="pl-12 w-full border-none bg-slate-50 rounded-xl py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none text-slate-800"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
              />
          </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredUsers.map(user => (
          <div key={user.id} className={`bg-white p-6 rounded-[2rem] shadow-soft border border-slate-100 flex flex-col hover:border-blue-200 transition-all group relative overflow-hidden ${!user.active ? 'opacity-60 grayscale bg-slate-50' : ''}`}>
            <div className={`absolute top-0 left-0 w-1.5 h-full ${!user.active ? 'bg-slate-300' : (user.role === 'ADMIN' ? 'bg-slate-900' : user.role === 'EMPLOYEE' ? 'bg-blue-500' : 'bg-emerald-500')}`}></div>
            
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors" style={{ backgroundColor: user.role === 'EMPLOYEE' ? user.color + '15' : undefined }}>
                  <UserIcon size={24} style={{ color: user.role === 'EMPLOYEE' ? user.color : undefined }} />
                </div>
                <div className="ml-4 overflow-hidden">
                  <h3 className="font-black text-slate-800 truncate uppercase text-sm tracking-tight">{user.name}</h3>
                  <div className="flex flex-wrap gap-2">
                    <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full tracking-widest ${user.role === 'ADMIN' ? 'bg-slate-900 text-white' : user.role === 'EMPLOYEE' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {user.role}
                    </span>
                    {user.isAL && <span className="bg-amber-100 text-amber-700 text-[8px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1"><Home size={8}/> AL</span>}
                    {!user.active && <span className="bg-rose-100 text-rose-700 text-[8px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1"><PowerOff size={8}/> Desativado</span>}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="space-y-3 mb-6">
               <div className="flex items-center text-xs font-bold text-slate-500">
                  <Search size={14} className="mr-3 opacity-30" /> <span className="truncate">{user.email}</span>
               </div>
               {user.phone && (
                 <div className="flex items-center text-xs font-bold text-slate-500">
                    <Search size={14} className="mr-3 opacity-30" /> {user.phone}
                 </div>
               )}
               {user.nif && (
                 <div className="flex items-center text-xs font-bold text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <CreditCard size={14} className="mr-3 text-blue-500" /> <span className="text-[10px] uppercase text-slate-400 mr-2">NIF:</span> {user.nif}
                 </div>
               )}
            </div>

            <div className="mt-auto pt-6 border-t border-slate-50 flex items-center justify-between gap-3">
              <div className="flex gap-2">
                <button onClick={() => openEdit(user)} className="py-2.5 px-4 bg-slate-50 hover:bg-blue-50 text-slate-400 hover:text-blue-600 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Editar</button>
                <button 
                    onClick={() => handleToggleStatus(user)} 
                    className={`py-2.5 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${user.active ? 'bg-amber-50 text-amber-600 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}
                >
                    {user.active ? <PowerOff size={14}/> : <Power size={14}/>}
                    {user.active ? 'Desativar' : 'Ativar'}
                </button>
              </div>
              <button onClick={() => handleDelete(user.id)} className="p-2.5 text-slate-200 hover:text-rose-500 transition-colors"><Trash size={16} /></button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl p-10 overflow-y-auto max-h-[90vh] animate-in zoom-in-95 duration-300">
            <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight mb-8">{editingUser ? 'Editar Ficha' : 'Novo Perfil'}</h3>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">Nome Completo</label>
                  <input type="text" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">Função no Sistema</label>
                  <select className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value as any})}>
                    <option value={UserRole.CLIENT}>Cliente</option>
                    <option value={UserRole.EMPLOYEE}>Funcionário (Equipa)</option>
                    <option value={UserRole.ADMIN}>Administrador</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">Email Principal</label>
                  <input type="email" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">Palavra-passe</label>
                  <input type="text" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">Telefone / Telemóvel</label>
                  <input type="text" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">NIF (Contribuinte)</label>
                  <input type="text" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={formData.nif} onChange={e => setFormData({...formData, nif: e.target.value})} />
                </div>
              </div>

              {formData.role === UserRole.CLIENT && (
                  <div className="bg-amber-50 p-6 rounded-[2rem] border border-amber-100 flex items-center justify-between">
                      <div>
                          <p className="text-xs font-black text-amber-800 uppercase">Gestão de Alojamento Local</p>
                          <p className="text-[10px] text-amber-600 font-bold uppercase mt-1">Habilitar menus de lavandaria e check-out</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" checked={formData.isAL} onChange={e => setFormData({...formData, isAL: e.target.checked})} className="sr-only peer" />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                      </label>
                  </div>
              )}

              {formData.role === UserRole.EMPLOYEE && (
                <div className="p-6 bg-blue-50 rounded-[2rem] border border-blue-100 grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] font-black uppercase text-blue-400 mb-1 tracking-widest">Valor Hora (€)</label>
                      <input type="number" step="0.01" className="w-full border border-blue-200 rounded-xl p-3 bg-white font-black" value={formData.hourlyRate} onChange={e => setFormData({...formData, hourlyRate: parseFloat(e.target.value) || 0})} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase text-blue-400 mb-1 tracking-widest">Cor na Agenda</label>
                      <input type="color" className="w-full h-12 p-1 bg-white border border-blue-200 rounded-xl cursor-pointer" value={formData.color || '#0ea5e9'} onChange={e => setFormData({...formData, color: e.target.value})} />
                    </div>
                </div>
              )}

              <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">Morada de Faturação / Residência</label>
                  <input type="text" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
              </div>
              
              <div className="p-6 bg-rose-50 rounded-[2rem] border border-rose-100 flex items-center justify-between">
                  <div>
                      <p className="text-xs font-black text-rose-800 uppercase">Estado da Conta</p>
                      <p className="text-[10px] text-rose-600 font-bold uppercase mt-1">Controle se o utilizador pode entrar na aplicação</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={formData.active} onChange={e => setFormData({...formData, active: e.target.checked})} className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
              </div>
              
              <div className="flex justify-end gap-3 pt-8 mt-4 border-t">
                <button type="button" onClick={() => setShowModal(false)} className="px-8 py-3 text-slate-400 font-bold text-xs uppercase hover:text-slate-600">Descartar</button>
                <button type="submit" disabled={isSubmitting} className="px-10 py-3 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-blue-700 transition-all flex items-center gap-2">
                    {isSubmitting ? <Loader2 className="animate-spin" size={18}/> : null}
                    {isSubmitting ? 'A GUARDAR...' : 'GUARDAR UTILIZADOR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
