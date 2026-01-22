
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { FileText, Download, Clock, Eye, X, Image as ImageIcon } from 'lucide-react';

const MyDocuments: React.FC = () => {
  const { currentUser, documents } = useApp();
  const [previewDoc, setPreviewDoc] = useState<any | null>(null);

  const myDocs = documents.filter(d => d.receiverId === currentUser?.id);

  // Helper: Convert Base64 DataURI to Blob
  const dataURItoBlob = (dataURI: string) => {
    try {
        if (!dataURI || !dataURI.includes(',')) return null;

        const parts = dataURI.split(',');
        const byteString = atob(parts[1]);
        const mimeString = parts[0].split(':')[1].split(';')[0];
        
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

  const handleDownload = (doc: any) => {
    const blob = dataURItoBlob(doc.fileData);
    if (!blob) {
        alert("Erro: O ficheiro parece estar corrompido.");
        return;
    }

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', doc.fileName);
    link.setAttribute('target', '_blank'); // Ajuda em alguns browsers mobile
    
    // Anexar ao body para garantir funcionamento em todos os browsers
    document.body.appendChild(link);
    link.click();
    
    // Limpeza
    setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }, 200);
  };

  const handleView = (doc: any) => {
      // Se for imagem, mostrar preview dentro da app (melhor para mobile)
      if (doc.fileType.startsWith('image/')) {
          setPreviewDoc(doc);
          return;
      }

      // Para PDFs e outros, tentar abrir de forma a evitar bloqueadores de pop-ups
      const blob = dataURItoBlob(doc.fileData);
      if (!blob) {
          alert("Erro: O ficheiro parece estar corrompido.");
          return;
      }
      
      const url = window.URL.createObjectURL(blob);
      
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      
      if (isMobile) {
          // Navegação direta costuma ser mais fiável em mobile
          const link = document.createElement('a');
          link.href = url;
          link.target = '_blank';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      } else {
          window.open(url, '_blank');
      }

      // Não revogar imediatamente para dar tempo ao browser de carregar
      setTimeout(() => window.URL.revokeObjectURL(url), 5000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col">
        <h2 className="text-2xl font-bold text-slate-800">Meus Documentos</h2>
        <p className="text-sm text-slate-500 mt-1">Aqui pode visualizar e baixar os documentos enviados pela administração.</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {myDocs.length === 0 ? (
          <div className="p-16 text-center text-slate-400 flex flex-col items-center">
              <div className="bg-slate-50 p-4 rounded-full mb-4">
                <FileText size={48} className="opacity-20" />
              </div>
              <p className="font-medium">Ainda não tem documentos disponíveis.</p>
              <p className="text-xs mt-1">Quando o administrador enviar um documento, ele aparecerá aqui.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {myDocs.map(doc => (
              <div key={doc.id} className="p-5 flex flex-col sm:flex-row justify-between items-center hover:bg-slate-50/50 transition-colors">
                <div className="flex items-center mb-4 sm:mb-0 w-full sm:w-auto overflow-hidden">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-xl mr-4 flex-shrink-0 border border-blue-100">
                    {doc.fileType.startsWith('image/') ? <ImageIcon size={24} /> : <FileText size={24} />}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-800 truncate pr-2">{doc.title}</h3>
                    <div className="flex items-center text-xs text-slate-500 mt-1 space-x-2">
                      <span className="flex items-center"><Clock size={12} className="mr-1" /> {new Date(doc.date).toLocaleDateString()}</span>
                      <span>•</span>
                      <span className="truncate max-w-[120px] uppercase font-semibold text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">{doc.fileType.split('/')[1]}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex space-x-3 w-full sm:w-auto">
                    <button 
                      onClick={() => handleView(doc)}
                      className="flex-1 sm:flex-none px-6 py-3 bg-white text-slate-700 border border-slate-300 rounded-xl text-sm hover:bg-slate-50 flex items-center justify-center font-bold shadow-sm active:scale-95 transition-transform"
                    >
                      <Eye size={18} className="mr-2" /> Ver
                    </button>
                    <button 
                      onClick={() => handleDownload(doc)}
                      className="flex-1 sm:flex-none px-6 py-3 bg-slate-900 text-white rounded-xl text-sm hover:bg-black flex items-center justify-center font-bold shadow-sm active:scale-95 transition-transform"
                    >
                      <Download size={18} className="mr-2" /> Baixar
                    </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Image Preview Modal (Focado em Mobile) */}
      {previewDoc && (
          <div className="fixed inset-0 z-[110] bg-black/95 flex flex-col animate-in fade-in duration-200">
              <div className="p-4 flex justify-between items-center text-white bg-black/20 backdrop-blur-md">
                  <div className="min-w-0">
                      <p className="font-bold truncate text-sm">{previewDoc.title}</p>
                      <p className="text-[10px] opacity-60 truncate">{previewDoc.fileName}</p>
                  </div>
                  <div className="flex space-x-2">
                      <button 
                        onClick={() => handleDownload(previewDoc)}
                        className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition active:scale-90"
                        title="Baixar"
                      >
                          <Download size={20} />
                      </button>
                      <button 
                        onClick={() => setPreviewDoc(null)}
                        className="p-2.5 bg-red-500/80 hover:bg-red-500 text-white rounded-full transition active:scale-90"
                        title="Fechar"
                      >
                          <X size={20} />
                      </button>
                  </div>
              </div>
              
              <div className="flex-1 flex items-center justify-center p-2 overflow-hidden">
                  <img 
                    src={previewDoc.fileData} 
                    alt={previewDoc.title} 
                    className="max-w-full max-h-full object-contain rounded shadow-2xl"
                  />
              </div>
              
              <div className="p-6 bg-black/20 backdrop-blur-md text-center">
                  <button 
                    onClick={() => setPreviewDoc(null)}
                    className="px-8 py-3 bg-white text-black rounded-full font-bold text-sm shadow-lg active:scale-95 transition-transform"
                  >
                      Voltar aos Documentos
                  </button>
              </div>
          </div>
      )}
    </div>
  );
};

export default MyDocuments;
