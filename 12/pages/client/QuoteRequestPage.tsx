
import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { QuoteRequest, Quote, QuoteStatus } from '../../types';
// Added ArrowLeft to lucide-react imports
import { FileText, X, Camera, Plus, Trash2, MapPin, Image as ImageIcon, Loader2, ClipboardList, ShieldAlert, CheckCircle2, Ban, Printer, CalendarCheck, ArrowRight, ArrowLeft, ListOrdered, PackageCheck, Sparkles, PartyPopper } from 'lucide-react';
import { LOGO_RS_CLEANING } from '../../constants/brand';
import { useNavigate } from 'react-router-dom';

const QuoteRequestPage: React.FC = () => {
  const { currentUser, addQuoteRequest, addToast, quotes, acceptQuote, declineQuote, refreshALData } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [justAccepted, setJustAccepted] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ 
    cleaningType: '', 
    address: currentUser?.address || '', 
    description: '',
    rooms: 0, 
    wcs: 0
  });
  
  const [photos, setPhotos] = useState<string[]>([]);

  const myQuotes = useMemo(() => {
      if (!currentUser) return [];
      return quotes
        .filter(q => String(q.clientId) === String(currentUser.id) && q.status !== QuoteStatus.DRAFT)
        .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [quotes, currentUser]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        const filesArray = Array.from(e.target.files);
        filesArray.forEach((file: File) => {
            if (file.size > 5 * 1024 * 1024) {
                addToast("Ficheiro Grande", `A foto ${file.name} é demasiado grande (máx 5MB).`, "error");
                return;
            }
            const reader = new FileReader();
            reader.onload = (ev) => {
                if (ev.target?.result) setPhotos(prev => [...prev, ev.target?.result as string]);
            };
            reader.readAsDataURL(file);
        });
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!currentUser?.id) return;
      
      setIsSubmitting(true);
      try {
          const reqData: QuoteRequest = {
              id: '',
              clientId: currentUser.id,
              name: currentUser.name,
              contact: currentUser.phone || currentUser.email,
              address: formData.address,
              cleaningType: formData.cleaningType,
              description: formData.description,
              rooms: formData.rooms,
              wcs: formData.wcs,
              photos: photos,
              status: 'PENDING',
              createdAt: new Date().toISOString()
          };

          const success = await addQuoteRequest(reqData);
          if (success) { 
              addToast("Pedido de Orçamento Enviado", "Analisaremos os dados e enviaremos a proposta em breve.", "success"); 
              setFormData({ cleaningType: '', address: currentUser?.address || '', description: '', rooms: 0, wcs: 0 });
              setPhotos([]); 
              setActiveTab('history'); 
          }
      } catch (err) { addToast("Erro", "Falha ao enviar pedido.", "error"); } finally { setIsSubmitting(false); }
  };

  const handleAccept = async (q: Quote) => {
      setIsSubmitting(true);
      try {
          const success = await acceptQuote(q);
          if (success) {
              setJustAccepted(true);
              addToast("Orçamento Aceite", "Excelente! Agora basta agendar o dia.", "success");
              // Atualizamos o objeto localmente para o modal refletir a mudança
              setSelectedQuote({ ...q, status: QuoteStatus.ACCEPTED });
              await refreshALData();
          }
      } catch (err) {
          addToast("Erro", "Não foi possível aceitar no momento.", "error");
      } finally {
          setIsSubmitting(false);
      }
  };

  const handleDecline = async (q: Quote) => {
      if (!window.confirm("Tem a certeza que deseja recusar esta proposta?")) return;
      setIsSubmitting(true);
      const success = await declineQuote(q);
      setIsSubmitting(false);
      if (success) {
          addToast("Proposta Recusada", "Informamos a administração da sua decisão.", "info");
          setSelectedQuote({...q, status: QuoteStatus.DECLINED});
          await refreshALData();
      }
  };

  const renderQuoteContent = (q: Quote) => {
      const qData = q.data || {};
      const subtotal = q.type === 'itemized' 
          ? (qData.items || []).reduce((acc: number, item: any) => acc + Number(item.value || 0), 0)
          : (q.type === 'simple' ? Number(qData.val || 0) : (q.total / (q.hasIva ? 1.23 : 1))); 
      
      const discountPercent = Number(qData.discount || 0);
      const discountAmount = subtotal * (discountPercent / 100);
      
      return (
          <div className="bg-white p-8 md:p-12 text-slate-900 font-sans shadow-2xl rounded-[3rem] border border-slate-100 overflow-hidden relative">
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-8 mb-8">
                  <div className="flex items-center h-16">
                      <img src={LOGO_RS_CLEANING} alt="Logo" className="h-full w-auto object-contain" />
                  </div>
                  <div className="text-right">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Orçamento Nº</p>
                      <p className="text-xs font-black uppercase">QUO-{q.id.substring(0,8).toUpperCase()}</p>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-2">Data</p>
                      <p className="text-xs font-black">{q.date}</p>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                  <div className="bg-slate-50 p-6 rounded-2xl border">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Destinatário</p>
                      <p className="text-base font-black text-slate-800 uppercase">{q.clientName}</p>
                  </div>
                  <div className="bg-slate-50 p-6 rounded-2xl border text-right">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Validade</p>
                      <p className="text-base font-black text-rose-600">{qData.validUntil || '---'}</p>
                  </div>
              </div>

              <div className="space-y-8 mb-12">
                  <div>
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 border-b pb-2">Discriminação de Serviços</h3>
                      {q.type === 'itemized' ? (
                          <table className="w-full text-xs">
                              <thead>
                                  <tr className="bg-slate-50 text-slate-500 uppercase font-black"><th className="p-3 text-left">Item</th><th className="p-3 text-right">Valor</th></tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                  {(qData.items || []).map((it: any, i: number) => (
                                      <tr key={i}><td className="p-3 font-medium text-slate-700">{it.description}</td><td className="p-3 text-right font-bold">€ {Number(it.value).toFixed(2)}</td></tr>
                                  ))}
                              </tbody>
                          </table>
                      ) : (
                          <div className="text-xs leading-relaxed text-slate-600 italic bg-slate-50/50 p-6 rounded-2xl border border-dashed">
                              {qData.desc || 'Proposta para execução de serviços de limpeza profissional.'}
                          </div>
                      )}
                  </div>

                  {qData.includeProducts && (
                      <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex items-center gap-3">
                          <CheckCircle2 size={16} className="text-emerald-600" />
                          <p className="text-[10px] font-bold text-emerald-800 uppercase">Produtos e materiais incluídos.</p>
                      </div>
                  )}
              </div>

              <div className="flex flex-col items-end pt-8 border-t-2 border-slate-900 space-y-2">
                  <div className="flex justify-between w-full max-w-[200px] text-[10px] font-bold text-slate-400 uppercase"><span>Subtotal:</span><span>€ {subtotal.toFixed(2)}</span></div>
                  {discountPercent > 0 && <div className="flex justify-between w-full max-w-[200px] text-[10px] font-black text-rose-500 uppercase"><span>Desconto ({discountPercent}%):</span><span>-€ {discountAmount.toFixed(2)}</span></div>}
                  <div className="flex justify-between w-full max-w-[250px] bg-slate-900 text-white p-5 rounded-2xl shadow-xl mt-2">
                      <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-blue-400 leading-none">Total Proposto</p>
                          <p className="text-[7px] font-bold text-slate-500 uppercase mt-1">{q.hasIva ? 'IVA Incluído' : 'Sem IVA'}</p>
                      </div>
                      <p className="text-2xl font-black tabular-nums">€ {q.total.toFixed(2)}</p>
                  </div>
              </div>
          </div>
      );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex bg-white p-2 rounded-2xl shadow-soft border border-slate-100 no-print">
          <button onClick={() => setActiveTab('new')} className={`flex-1 py-4 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${activeTab === 'new' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}>Novo Pedido</button>
          <button onClick={() => { setActiveTab('history'); setJustAccepted(false); }} className={`flex-1 py-4 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all relative ${activeTab === 'history' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}>
              Minhas Propostas 
              {myQuotes.filter(q => q.status === QuoteStatus.SENT).length > 0 && <span className="absolute top-2 right-4 w-5 h-5 bg-rose-500 text-white rounded-full flex items-center justify-center text-[9px] font-black border-2 border-white">{myQuotes.filter(q => q.status === QuoteStatus.SENT).length}</span>}
          </button>
      </div>

      {activeTab === 'new' ? (
          <form onSubmit={handleRequestSubmit} className="space-y-8">
              <div className="bg-white p-10 rounded-[3rem] shadow-soft border border-slate-100">
                  <div className="text-center mb-10">
                      <div className="w-16 h-16 bg-slate-900 text-white rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-xl"><ClipboardList size={32} /></div>
                      <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Pedir Orçamento</h2>
                      <p className="text-slate-400 text-[10px] uppercase font-black tracking-widest mt-1">Proposta personalizada para as suas necessidades</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                      <div className="space-y-6">
                          <div>
                              <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-1">Morada do Local</label>
                              <div className="relative">
                                  <MapPin size={18} className="absolute left-4 top-4 text-slate-300" />
                                  <input type="text" required className="w-full border border-slate-200 rounded-2xl p-4 pl-12 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-blue-500" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                              </div>
                          </div>
                          <div>
                              <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-1">Tipo de Limpeza</label>
                              <input type="text" required placeholder="Ex: Limpeza de Vidros, Pós-Obra..." className="w-full border border-slate-200 rounded-2xl p-4 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-blue-500" value={formData.cleaningType} onChange={e => setFormData({...formData, cleaningType: e.target.value})} />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-1">Nº Quartos</label>
                                  <input type="number" className="w-full border border-slate-200 rounded-2xl p-4 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-blue-500" value={formData.rooms || ''} onChange={e => setFormData({...formData, rooms: parseInt(e.target.value) || 0})} />
                              </div>
                              <div>
                                  <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-1">Nº WCs</label>
                                  <input type="number" className="w-full border border-slate-200 rounded-2xl p-4 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-blue-500" value={formData.wcs || ''} onChange={e => setFormData({...formData, wcs: parseInt(e.target.value) || 0})} />
                              </div>
                          </div>
                      </div>

                      <div className="space-y-6">
                          <div>
                              <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-1">Mensagem / Observações</label>
                              <textarea className="w-full border border-slate-200 rounded-2xl p-4 bg-slate-50 font-medium h-40 resize-none outline-none focus:ring-2 focus:ring-blue-500" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Descreva o que precisa..." required />
                          </div>
                          
                          <div>
                              <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-1">Anexar Fotos</label>
                              <div className="grid grid-cols-4 gap-2">
                                  {photos.map((p, i) => (
                                      <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200">
                                          <img src={p} className="w-full h-full object-cover" />
                                          <button type="button" onClick={() => setPhotos(photos.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 bg-rose-500 text-white p-1 rounded-full"><X size={10}/></button>
                                      </div>
                                  ))}
                                  <label className="aspect-square rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300 hover:bg-slate-50 cursor-pointer transition-all">
                                      <Camera size={24} />
                                      <input type="file" multiple accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                                  </label>
                              </div>
                          </div>
                      </div>
                  </div>

                  <div className="mt-12 pt-8 border-t">
                      <button type="submit" disabled={isSubmitting} className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase shadow-xl hover:bg-blue-700 transition-all flex items-center justify-center gap-3">
                          {isSubmitting ? <Loader2 className="animate-spin" size={20}/> : <ClipboardList size={20}/>}
                          SUBMETER PEDIDO DE ORÇAMENTO
                      </button>
                  </div>
              </div>
          </form>
      ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myQuotes.map(q => (
                <div key={q.id} onClick={() => { setSelectedQuote(q); setJustAccepted(false); }} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-soft cursor-pointer hover:shadow-premium transition-all relative overflow-hidden group">
                    <div className={`absolute top-0 left-0 w-2 h-full ${q.status === QuoteStatus.ACCEPTED ? 'bg-emerald-500' : q.status === QuoteStatus.DECLINED ? 'bg-rose-500' : 'bg-blue-600'}`}></div>
                    <div className="flex justify-between items-start mb-4">
                        <div><h4 className="font-black text-slate-800 uppercase text-lg">Orçamento #{q.id.substring(0,6).toUpperCase()}</h4><p className="text-[10px] font-black text-slate-400 uppercase mt-1">Recebido em {q.date}</p></div>
                        <span className={`px-4 py-1 rounded-full text-[9px] font-black uppercase ${q.status === QuoteStatus.ACCEPTED ? 'bg-emerald-600 text-white' : q.status === QuoteStatus.DECLINED ? 'bg-rose-100 text-rose-700' : 'bg-blue-600 text-white shadow-md'}`}>
                            {q.status === QuoteStatus.SENT ? 'Para Revisão' : (q.status === QuoteStatus.ACCEPTED ? 'Aceite' : 'Recusado')}
                        </span>
                    </div>
                    <div className="flex items-end justify-between border-t border-slate-50 pt-6">
                        <div><p className="text-[9px] font-black text-slate-400 uppercase">Valor Proposto</p><p className="text-3xl font-black text-slate-900">€ {q.total.toFixed(2)}</p></div>
                        <button className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-black text-[9px] uppercase group-hover:bg-blue-600 transition-colors">ABRIR</button>
                    </div>
                </div>
              ))}
              {myQuotes.length === 0 && <div className="col-span-full p-24 text-center bg-white rounded-[3rem] border border-dashed text-slate-300 font-bold uppercase text-xs">Sem propostas para exibir</div>}
          </div>
      )}

      {selectedQuote && (
          <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[400] flex items-center justify-center p-4 overflow-y-auto no-print">
              <div className="w-full max-w-5xl flex flex-col gap-6 py-10">
                  <div className="flex justify-between items-center bg-slate-900 p-6 rounded-[2rem] border border-white/10 text-white">
                      <div className="flex items-center gap-4">
                          <button onClick={() => setSelectedQuote(null)} className="p-2 hover:bg-white/10 rounded-lg"><ArrowLeft size={20}/></button>
                          <div>
                            <h3 className="text-xl font-black uppercase tracking-tight">Análise da Proposta</h3>
                            <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mt-1">RS Cleaning Services</p>
                          </div>
                      </div>
                      <div className="flex gap-2">
                          <button onClick={() => window.print()} className="p-3 bg-white/10 rounded-xl hover:bg-white/20 transition-all"><Printer size={20}/></button>
                          <button onClick={() => setSelectedQuote(null)} className="p-3 bg-white/10 rounded-xl hover:bg-rose-500/20 text-white transition-all"><X size={20}/></button>
                      </div>
                  </div>

                  <div className="scale-[0.95] origin-top md:scale-100">
                    {renderQuoteContent(selectedQuote)}
                  </div>

                  <div className="bg-white p-8 rounded-[3rem] shadow-2xl border-t-8 border-blue-600 flex flex-col md:flex-row justify-between items-center gap-8 animate-in slide-in-from-bottom-4 duration-500">
                      <div className="flex items-center gap-6">
                          <div className={`p-5 rounded-[2rem] transition-all duration-500 ${selectedQuote.status === QuoteStatus.ACCEPTED ? 'bg-emerald-100 text-emerald-600 scale-110 shadow-lg' : 'bg-blue-100 text-blue-600'}`}>
                              {selectedQuote.status === QuoteStatus.ACCEPTED ? <PartyPopper size={32} className="animate-bounce"/> : <ShieldAlert size={32}/>}
                          </div>
                          <div>
                              <h4 className="text-lg font-black uppercase text-slate-800">
                                  {selectedQuote.status === QuoteStatus.SENT ? 'Deseja avançar?' : (selectedQuote.status === QuoteStatus.ACCEPTED ? 'Proposta Aceite!' : 'Proposta Recusada.')}
                              </h4>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                  {selectedQuote.status === QuoteStatus.SENT ? 'Analise os detalhes e clique em aceitar para agendar.' : (selectedQuote.status === QuoteStatus.ACCEPTED ? 'Agora escolha o dia e hora para o serviço.' : 'O orçamento ficará guardado no seu histórico.')}
                              </p>
                          </div>
                      </div>

                      <div className="flex flex-wrap gap-4 w-full md:w-auto">
                          {selectedQuote.status === QuoteStatus.SENT && (
                              <>
                                  <button onClick={() => handleDecline(selectedQuote)} className="flex-1 md:flex-none px-8 py-4 bg-rose-50 text-rose-600 rounded-2xl font-black text-[10px] uppercase border border-rose-100 hover:bg-rose-100 transition-all flex items-center justify-center gap-2">
                                      <Ban size={18} /> RECUSAR
                                  </button>
                                  <button onClick={() => handleAccept(selectedQuote)} disabled={isSubmitting} className="flex-1 md:flex-none px-10 py-4 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase shadow-xl hover:bg-emerald-700 transition-all flex items-center justify-center gap-2">
                                      {isSubmitting ? <Loader2 className="animate-spin" size={18}/> : <CheckCircle2 size={18} />} ACEITAR ORÇAMENTO
                                  </button>
                              </>
                          )}

                          {selectedQuote.status === QuoteStatus.ACCEPTED && (
                              <button 
                                onClick={() => navigate('/request-appointment', { state: { quoteId: selectedQuote.id, title: selectedQuote.clientName } })} 
                                className="w-full md:w-auto px-12 py-5 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase shadow-2xl hover:bg-blue-700 transition-all flex items-center justify-center gap-3 active:scale-95 animate-pulse-slow"
                              >
                                  <CalendarCheck size={22} /> AGENDAR SERVIÇO AGORA <ArrowRight size={20} />
                              </button>
                          )}

                          <button onClick={() => setSelectedQuote(null)} className="w-full md:w-auto px-8 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase hover:bg-slate-200">Fechar</button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Estilos adicionais para o pulso do botão de agendamento */}
      <style>{`
        @keyframes pulse-slow {
          0%, 100% { transform: scale(1); box-shadow: 0 20px 25px -5px rgba(37, 99, 235, 0.4); }
          50% { transform: scale(1.03); box-shadow: 0 30px 40px -5px rgba(37, 99, 235, 0.6); }
        }
        .animate-pulse-slow {
          animation: pulse-slow 2s infinite ease-in-out;
        }
      `}</style>
      
      {/* Seção de Impressão Escondida */}
      <div className="hidden print:block">
          {selectedQuote && renderQuoteContent(selectedQuote)}
      </div>
    </div>
  );
};

export default QuoteRequestPage;
