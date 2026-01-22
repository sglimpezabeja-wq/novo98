
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { UserRole, AppDocument } from '../../types';
import { Upload, File as FileIcon, Check, X, User, Trash, Clock, FileText, Search, Eye } from 'lucide-react';

const SendDocument: React.FC = () => {
  const { users, currentUser, addDocument, documents, deleteDocument } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [formData, setFormData] = useState({
    userId: '',
    title: '',
    file: null as File | null
  });

  // Helper to generate UUID
  const generateUUID = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      try {
        return crypto.randomUUID();
      } catch (e) {}
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  };

  // Helper: Convert Base64 DataURI to Blob (For Viewing)
  const dataURItoBlob = (dataURI: string) => {
    try {
        if (!dataURI || !dataURI.includes(',')) return null;
        const byteString = atob(dataURI.split(',')[1]);
        const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) {
            ia[i] = byteString.charCodeAt(i);
        }
        return new Blob([ab], { type: mimeString });
    } catch (e) {
        console.error("Erro ao converter ficheiro:", e);
        return null;
    }
  };

  const handleView = (doc: AppDocument) => {
      const blob = dataURItoBlob(doc.fileData);
      if (!blob) {
          alert("Erro: O ficheiro parece estar corrompido.");
          return;
      }
      
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.file || !formData.userId || !currentUser) return;

    // File Size Check (2MB limit for safer base64 transfer on free tiers)
    if (formData.file.size > 2 * 1024 * 1024) {
        alert("O ficheiro é demasiado grande. Por favor, carregue ficheiros com menos de 2MB.");
        return;
    }

    setIsSubmitting(true);

    // Convert File to Base64
    const reader = new FileReader();
    reader.readAsDataURL(formData.file);
    reader.onload = async () => {
        const base64Data = reader.result as string;

        const success = await addDocument({
            id: generateUUID(),
            title: formData.title,
            receiverId: formData.userId,
            senderId: currentUser.id,
            date: new Date().toISOString(),
            fileName: formData.file?.name || 'documento',
            fileType: formData.file?.type || 'application/pdf',
            fileData: base64Data
        });

        setIsSubmitting(false);

        if (success) {
            alert("Documento enviado com sucesso!");
            setFormData({ userId: '', title: '', file: null });
        }
    };
    
    reader.onerror = () => {
        alert("Erro ao ler o ficheiro.");
        setIsSubmitting(false);
    };
  };

  const handleDelete = async (docId: string) => {
      if (window.confirm("Tem a certeza que deseja apagar este documento? Ele deixará de estar visível para o destinatário.")) {
          await deleteDocument(docId);
      }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          setFormData({ ...formData, file: e.target.files[0] });
      }
  };

  // APENAS UTILIZADORES ATIVOS podem receber documentos
  const targets = users.filter(u => u.id !== currentUser?.id && u.active);
  const getUserName = (id: string) => users.find(u => u.id === id)?.name || 'Utilizador Removido';

  // List of documents sent by the current user with filtering
  const sentDocuments = documents
    .filter(d => d.senderId === currentUser?.id)
    .filter(d => {
        if (!searchTerm) return true;
        const term = searchTerm.toLowerCase();
        const recipientName = getUserName(d.receiverId).toLowerCase();
        const title = d.title.toLowerCase();
        
        return recipientName.includes(term) || title.includes(term);
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 mb-6">Enviar Documento</h2>
        
        <div className="max-w-2xl bg-white p-8 rounded-lg shadow-sm border border-slate-200">
            <form onSubmit={handleSubmit} className="space-y-6">
            
            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Destinatário</label>
                <div className="relative">
                    <select 
                        className="w-full border border-slate-300 rounded-lg p-3 pl-10 bg-white text-black appearance-none"
                        value={formData.userId}
                        onChange={e => setFormData({...formData, userId: e.target.value})}
                        required
                    >
                        <option value="">Selecione um utilizador ativo...</option>
                        <optgroup label="Funcionários">
                            {targets.filter(u => u.role === UserRole.EMPLOYEE).map(u => (
                                <option key={u.id} value={u.id}>{u.name}</option>
                            ))}
                        </optgroup>
                        <optgroup label="Clientes">
                            {targets.filter(u => u.role === UserRole.CLIENT).map(u => (
                                <option key={u.id} value={u.id}>{u.name}</option>
                            ))}
                        </optgroup>
                    </select>
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <User size={18} className="text-slate-400" />
                    </div>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Título do Documento</label>
                <input 
                    type="text" 
                    className="w-full border border-slate-300 rounded-lg p-3 bg-white text-black"
                    placeholder="Ex: Contrato de Trabalho, Fatura Janeiro..."
                    value={formData.title}
                    onChange={e => setFormData({...formData, title: e.target.value})}
                    required
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Ficheiro (PDF/Imagem - Máx 2MB)</label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center hover:bg-slate-50 transition cursor-pointer relative">
                    <input 
                        type="file" 
                        accept="application/pdf,image/*" 
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        onChange={handleFileChange}
                        required
                    />
                    {formData.file ? (
                        <div className="text-center">
                            <FileIcon size={48} className="mx-auto text-blue-500 mb-2" />
                            <p className="font-medium text-slate-900">{formData.file.name}</p>
                            <p className="text-xs text-slate-500">{(formData.file.size / 1024).toFixed(1)} KB</p>
                            <button type="button" onClick={(e) => { e.preventDefault(); setFormData({...formData, file: null}) }} className="text-red-500 text-xs mt-2 hover:underline">Remover</button>
                        </div>
                    ) : (
                        <div className="text-center">
                            <Upload size={32} className="mx-auto text-slate-400 mb-2" />
                            <p className="text-sm text-slate-600">Clique para selecionar ou arraste o ficheiro</p>
                            <p className="text-xs text-slate-400 mt-1">Suporta PDF, PNG, JPG</p>
                        </div>
                    )}
                </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button 
                    type="submit" 
                    disabled={isSubmitting || !formData.file || !formData.userId}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isSubmitting ? 'A enviar...' : <><Check size={20} className="mr-2" /> Enviar Documento</>}
                </button>
            </div>

            </form>
        </div>
      </div>

      {/* History Section */}
      <div className="max-w-4xl">
         <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-4">
             <h3 className="text-xl font-bold text-slate-800">Histórico de Documentos Enviados</h3>
             
             {/* Search Bar */}
             <div className="relative w-full sm:w-64">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Search size={16} className="text-slate-400" />
                  </div>
                  <input 
                      type="text" 
                      placeholder="Pesquisar por cliente ou título..." 
                      className="pl-10 w-full border border-slate-300 rounded-md py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-800"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                  />
             </div>
         </div>

         <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-3">Documento</th>
                            <th className="px-6 py-3">Destinatário</th>
                            <th className="px-6 py-3">Data de Envio</th>
                            <th className="px-6 py-3 text-right">Ações</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {sentDocuments.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-6 py-8 text-center text-slate-400">
                                    {searchTerm ? 'Nenhum documento encontrado para a pesquisa.' : 'Ainda não enviou nenhum documento.'}
                                </td>
                            </tr>
                        ) : (
                            sentDocuments.map(doc => (
                                <tr key={doc.id} className="hover:bg-slate-50">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center">
                                            <div className="p-2 bg-blue-50 text-blue-600 rounded mr-3">
                                                <FileText size={16} />
                                            </div>
                                            <div>
                                                <p className="font-medium text-slate-900">{doc.title}</p>
                                                <p className="text-xs text-slate-400">{doc.fileName}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                                            {getUserName(doc.receiverId)}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-slate-500">
                                        <div className="flex items-center text-xs">
                                            <Clock size={14} className="mr-1.5" />
                                            {new Date(doc.date).toLocaleDateString()} às {new Date(doc.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end space-x-2">
                                            <button 
                                                onClick={() => handleView(doc)} 
                                                className="text-slate-400 hover:text-blue-600 p-2 rounded-full hover:bg-blue-50 transition-colors"
                                                title="Visualizar Documento"
                                            >
                                                <Eye size={18} />
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(doc.id)} 
                                                className="text-slate-400 hover:text-red-600 p-2 rounded-full hover:bg-red-50 transition-colors"
                                                title="Apagar Documento"
                                            >
                                                <Trash size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
         </div>
      </div>
    </div>
  );
};

export default SendDocument;
