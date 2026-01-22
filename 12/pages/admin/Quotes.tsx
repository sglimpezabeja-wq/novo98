
import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Printer, Save, Trash2, Plus, Search, Clock, MapPin, ArrowLeft, ZoomIn, X, Calculator, AlertCircle, CheckCircle2, SendHorizonal, PackageCheck, Image as ImageIcon, DoorClosed, Bath, User, RotateCcw, Tag, ListOrdered, ShieldAlert, Loader2, Ban } from 'lucide-react';
import { Quote, QuoteStatus, QuoteRequest, UserRole } from '../../types';
import { LOGO_RS_CLEANING } from '../../constants/brand';

interface QuoteItem {
    id: string;
    description: string;
    value: number;
}

const AdminQuotes: React.FC = () => {
  const { addQuote, updateQuote, deleteQuote, quotes, quoteRequests, deleteQuoteRequest, updateQuoteRequest, addToast, users } = useApp();
  const [quoteType, setQuoteType] = useState<'simple' | 'itemized' | 'detailed'>('simple');
  const [activeQuoteId, setActiveQuoteId] = useState<string | null>(null);
  const [originRequestId, setOriginRequestId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [mainView, setMainView] = useState<'quotes' | 'requests'>('quotes');
  const [showPrintMode, setShowPrintMode] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const [quoteSimple, setQuoteSimple] = useState({ 
    clientName: '', clientId: '', desc: '', val: 0, hasIva: false, 
    includeProducts: false,
    discount: 0,
    validUntil: new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0] 
  });

  const [quoteItemized, setQuoteItemized] = useState({
      clientName: '', clientId: '', 
      items: [] as QuoteItem[],
      hasIva: false, includeProducts: false, discount: 0,
      validUntil: new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0]
  });
  
  const [quoteDetail, setQuoteDetail] = useState({ 
    clientName: '', clientId: '', hours: 0, rate: 0, staff: 1, difficulty: 1.0, 
    urgency: 0, profitMargin: 0, productsValue: 0, hasIva: false, 
    includeProducts: false,
    discount: 0,
    validUntil: new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0] 
  });

  const [quoteStatus, setQuoteStatus] = useState<QuoteStatus>(QuoteStatus.DRAFT);
  const [selectedRequest, setSelectedRequest] = useState<QuoteRequest | null>(null);

  const registeredClients = useMemo(() => users.filter(u => u.role === UserRole.CLIENT), [users]);

  const calculateSubtotal = () => {
    if (quoteType === 'simple') {
        return Number(quoteSimple.val || 0);
    } else if (quoteType === 'itemized') {
        return (quoteItemized.items || []).reduce((acc, item) => acc + Number(item.value || 0), 0);
    } else {
        const laborCost = Number(quoteDetail.hours || 0) * Number(quoteDetail.rate || 0) * Number(quoteDetail.staff || 1);
        const baseCosts = laborCost + Number(quoteDetail.productsValue || 0);
        const withMargin = baseCosts * (1 + (Number(quoteDetail.profitMargin || 0) / 100));
        const withDifficulty = withMargin * Number(quoteDetail.difficulty || 1);
        return withDifficulty + Number(quoteDetail.urgency || 0);
    }
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const current = quoteType === 'simple' ? quoteSimple : (quoteType === 'itemized' ? quoteItemized : quoteDetail);
    const discountAmount = subtotal * (Number(current.discount || 0) / 100);
    const afterDiscount = subtotal - discountAmount;
    return current.hasIva ? afterDiscount * 1.23 : afterDiscount;
  };

  const generateUUID = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); });

  const handleNewQuote = () => {
      setActiveQuoteId(null); 
      setOriginRequestId(null);
      setSelectedRequest(null); 
      setQuoteStatus(QuoteStatus.DRAFT);
      const defDate = new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0];
      setQuoteSimple({ clientName: '', clientId: '', desc: '', val: 0, hasIva: false, includeProducts: false, discount: 0, validUntil: defDate });
      setQuoteItemized({ clientName: '', clientId: '', items: [], hasIva: false, includeProducts: false, discount: 0, validUntil: defDate });
      setQuoteDetail({ clientName: '', clientId: '', hours: 0, rate: 0, staff: 1, difficulty: 1.0, urgency: 0, profitMargin: 0, productsValue: 0, hasIva: false, includeProducts: false, discount: 0, validUntil: defDate });
  };

  const addItemToItemized = () => {
      setQuoteItemized(prev => ({
          ...prev,
          items: [...(prev.items || []), { id: generateUUID(), description: '', value: 0 }]
      }));
  };

  const removeItemFromItemized = (id: string) => {
      setQuoteItemized(prev => ({
          ...prev,
          items: (prev.items || []).filter(i => i.id !== id)
      }));
  };

  const updateItemInItemized = (id: string, field: 'description' | 'value', val: any) => {
      setQuoteItemized(prev => ({
          ...prev,
          items: (prev.items || []).map(i => i.id === id ? { ...i, [field]: val } : i)
      }));
  };

  const handleSaveQuote = async (statusOverride?: QuoteStatus) => {
      const currentData = quoteType === 'simple' ? quoteSimple : (quoteType === 'itemized' ? quoteItemized : quoteDetail);
      if (!currentData.clientName?.trim()) { addToast("Erro", "Indique o nome do cliente.", "error"); return; }
      
      setIsSubmitting(true);
      try {
          const targetId = activeQuoteId || generateUUID();
          const finalStatus = statusOverride || quoteStatus;
          
          const dbClientId = (currentData.clientId && currentData.clientId.trim() !== '') ? currentData.clientId : null;

          const quoteData: Quote = { 
              id: String(targetId), 
              clientId: dbClientId || undefined, 
              clientName: currentData.clientName, 
              date: new Date().toISOString().split('T')[0], 
              type: quoteType, 
              status: finalStatus, 
              total: calculateTotal(), 
              hasIva: currentData.hasIva, 
              data: { ...currentData, originRequestId: originRequestId } 
          };
          
          let success = false;
          if (activeQuoteId) success = await updateQuote(quoteData); 
          else success = await addQuote(quoteData);
          
          if (success) {
              setActiveQuoteId(String(targetId));
              setQuoteStatus(finalStatus);
              if (originRequestId && (finalStatus === QuoteStatus.SENT || finalStatus === QuoteStatus.ACCEPTED)) {
                  const req = quoteRequests.find(r => r.id === originRequestId);
                  if (req) await updateQuoteRequest({ ...req, status: 'PROCESSED' });
              }
              
              if (finalStatus === QuoteStatus.SENT) {
                  addToast("Enviado", "O orçamento foi guardado e enviado para o portal do cliente.", "success");
              } else {
                  addToast("Sucesso", "Orçamento guardado.", "success");
              }
          } else {
              addToast("Erro", "A base de dados recusou o registo.", "error");
          }
      } catch (e) {
          addToast("Erro", "Falha de comunicação.", "error");
      } finally {
          setIsSubmitting(false);
      }
  };

  const handleLoadQuote = (q: Quote) => {
      try {
          const qId = String(q.id);
          setActiveQuoteId(qId); 
          setQuoteType(q.type || 'simple'); 
          setQuoteStatus(q.status || QuoteStatus.DRAFT);
          
          let qData = q.data;
          if (typeof q.data === 'string') {
              try { qData = JSON.parse(q.data); } catch(e) { qData = {}; }
          }
          
          setOriginRequestId(qData.originRequestId || null);

          if (q.type === 'simple') {
              setQuoteSimple({
                  clientName: q.clientName || '',
                  clientId: q.clientId ? String(q.clientId) : '',
                  desc: qData.desc || '',
                  val: qData.val || 0,
                  hasIva: !!q.hasIva,
                  includeProducts: !!qData.includeProducts,
                  discount: qData.discount || 0,
                  validUntil: qData.validUntil || new Date().toISOString().split('T')[0]
              });
          } else if (q.type === 'itemized') {
              setQuoteItemized({
                  clientName: q.clientName || '',
                  clientId: q.clientId ? String(q.clientId) : '',
                  items: qData.items || [],
                  hasIva: !!q.hasIva,
                  includeProducts: !!qData.includeProducts,
                  discount: qData.discount || 0,
                  validUntil: qData.validUntil || new Date().toISOString().split('T')[0]
              });
          } else {
              setQuoteDetail({ 
                  clientName: q.clientName || '',
                  clientId: q.clientId ? String(q.clientId) : '',
                  hours: qData.hours || 0,
                  rate: qData.rate || 0,
                  staff: qData.staff || 1,
                  difficulty: qData.difficulty ?? 1.0, 
                  profitMargin: qData.profitMargin ?? 0, 
                  urgency: qData.urgency || 0,
                  productsValue: qData.productsValue ?? 0,
                  hasIva: !!q.hasIva,
                  includeProducts: !!qData.includeProducts,
                  discount: qData.discount || 0,
                  validUntil: qData.validUntil || new Date().toISOString().split('T')[0]
              });
          }
      } catch (err) { console.error(err); addToast("Erro", "Erro ao carregar dados.", "error"); }
  };

  const renderPrintTemplate = () => {
    const current = quoteType === 'simple' ? quoteSimple : (quoteType === 'itemized' ? quoteItemized : quoteDetail);
    const subtotal = calculateSubtotal();
    const discountPercent = Number(current.discount || 0);
    const discountAmount = subtotal * (discountPercent / 100);
    const baseAfterDiscount = subtotal - discountAmount;
    const total = calculateTotal();
    const hasIva = current.hasIva;
    
    return (
        <div id="print-container" className="bg-white w-[210mm] min-h-[297mm] p-16 text-slate-900 font-sans mx-auto border-none">
            <div className="flex justify-between items-start border-b-4 border-slate-900 pb-8 mb-12">
                <div className="flex items-center h-20">
                    <img src={LOGO_RS_CLEANING} alt="Logo RS Cleaning" className="h-full w-auto object-contain" />
                </div>
                <div className="text-right">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Documento Nº</p><p className="text-sm font-black uppercase">QUO-{activeQuoteId?.substring(0,8) || 'NOVO'}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Data Emissão</p><p className="text-sm font-black">{new Date().toLocaleDateString()}</p>
                </div>
            </div>
            
            <div className="grid grid-cols-2 gap-12 mb-12">
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100"><p className="text-[10px] font-black text-slate-400 uppercase mb-2">Destinatário</p><p className="text-xl font-black text-slate-800">{current.clientName || 'Cliente'}</p></div>
                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-right"><p className="text-[10px] font-black text-slate-400 uppercase mb-2">Válido Até</p><p className="text-xl font-black text-rose-600">{current.validUntil}</p></div>
            </div>

            <div className="flex-1 space-y-10">
                <div>
                    <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4 border-b pb-2">Discriminação dos Serviços</h3>
                    {quoteType === 'simple' ? (
                        <div className="text-sm leading-relaxed whitespace-pre-wrap text-slate-700 p-6 bg-slate-50/30 rounded-2xl border border-slate-50 italic">
                            {quoteSimple.desc}
                        </div>
                    ) : quoteType === 'itemized' ? (
                        <table className="w-full text-sm border-collapse">
                            <thead>
                                <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-400">
                                    <th className="border-b p-4 text-left">Tópico / Serviço</th>
                                    <th className="border-b p-4 text-right">Valor Unit.</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(quoteItemized.items || []).map(item => (
                                    <tr key={item.id} className="border-b border-slate-100">
                                        <td className="p-4 font-medium text-slate-700">{item.description}</td>
                                        <td className="p-4 text-right font-bold text-slate-900">€ {Number(item.value || 0).toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="text-sm leading-relaxed whitespace-pre-wrap text-slate-700 p-6 bg-slate-50/30 rounded-2xl border border-slate-50 italic">
                            Serviço técnico especializado de limpeza profunda e tratamento de superfícies RS Cleaning.
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    {current.includeProducts && (
                        <div className="bg-emerald-50/50 border border-emerald-100 p-6 rounded-2xl">
                            <div className="flex items-center text-emerald-700 font-bold text-sm">
                                <CheckCircle2 size={18} className="mr-3 text-emerald-600" />
                                Este orçamento inclui todos os produtos e equipamentos necessários.
                            </div>
                        </div>
                    )}

                    <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl">
                        <div className="flex gap-3">
                            <ShieldAlert size={20} className="text-slate-400 shrink-0" />
                            <p className="text-[10px] text-slate-500 text-justify leading-relaxed italic uppercase font-bold">
                                A aceitação deste orçamento implica a aceitação dos termos e condições gerais da empresa.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-20 border-t-4 border-slate-900 pt-8 flex justify-end">
                <div className="w-80 space-y-3">
                    <div className="flex justify-between text-xs font-bold uppercase text-slate-500 px-2"><span>Subtotal:</span><span>€ {subtotal.toFixed(2)}</span></div>
                    {discountPercent > 0 && <div className="flex justify-between text-xs font-black uppercase text-rose-600 px-2"><span>Desconto ({discountPercent}%):</span><span>- € {discountAmount.toFixed(2)}</span></div>}
                    <div className="flex justify-between text-xs font-bold uppercase text-slate-500 px-2"><span>Base Tributável:</span><span>€ {baseAfterDiscount.toFixed(2)}</span></div>
                    {hasIva && <div className="flex justify-between text-xs font-bold uppercase text-slate-500 px-2"><span>IVA (23%):</span><span>€ {(total - baseAfterDiscount).toFixed(2)}</span></div>}
                    <div className="flex justify-between bg-slate-900 text-white p-5 rounded-2xl shadow-xl">
                        <div>
                            <span className="font-black uppercase tracking-widest text-sm">Total Final:</span>
                            <p className="text-[9px] font-bold text-slate-400 uppercase leading-none mt-1">{hasIva ? 'IVA INCLUÍDO' : 'IVA NÃO INCLUÍDO'}</p>
                        </div>
                        <span className="text-2xl font-black">€ {total.toFixed(2)}</span>
                    </div>
                </div>
            </div>
        </div>
    );
  };

  if (showPrintMode) {
      return (
          <div className="fixed inset-0 bg-slate-950 z-[300] flex flex-col">
              <div className="bg-slate-900 p-4 flex justify-between items-center border-b border-white/10 no-print">
                  <button type="button" onClick={() => setShowPrintMode(false)} className="text-slate-300 flex items-center hover:text-white font-black text-xs uppercase tracking-widest"><ArrowLeft className="mr-2" size={16}/> Voltar</button>
                  <button type="button" onClick={() => window.print()} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-black uppercase text-xs shadow-xl flex items-center"><Printer size={18} className="mr-2"/> Imprimir Orçamento</button>
              </div>
              <div className="flex-1 overflow-auto p-12 flex justify-center items-start bg-slate-800/50 backdrop-blur-md no-print">
                  <div className="scale-75 origin-top">{renderPrintTemplate()}</div>
              </div>
              <div className="hidden print:block">
                  {renderPrintTemplate()}
              </div>
          </div>
      );
  }

  return (
    <div className="flex flex-col h-full gap-6 pb-20 lg:pb-0 animate-in fade-in duration-500">
      <div className="flex bg-white p-2 rounded-[1.5rem] shadow-soft border border-slate-100">
          <button type="button" onClick={() => setMainView('quotes')} className={`flex-1 py-4 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${mainView === 'quotes' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}>Orçamentos Criados</button>
          <button type="button" onClick={() => setMainView('requests')} className={`flex-1 py-4 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all relative ${mainView === 'requests' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}>
              Pedidos do Portal
              {(quoteRequests || []).filter(r => (r.status || 'PENDING') === 'PENDING').length > 0 && <span className="absolute top-2 right-4 w-5 h-5 bg-rose-500 text-white rounded-full flex items-center justify-center text-[9px] font-black border-2 border-white">{(quoteRequests || []).filter(r => (r.status || 'PENDING') === 'PENDING').length}</span>}
          </button>
      </div>

      {mainView === 'requests' ? (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
           <div className="xl:col-span-2 space-y-4 overflow-y-auto max-h-[calc(100vh-250px)] pr-2 custom-scrollbar">
               {(quoteRequests || []).filter(r => (r.status || 'PENDING') === 'PENDING').map(req => (
                   <div key={req.id} onClick={() => setSelectedRequest(req)} className={`bg-white p-6 rounded-[2rem] border transition-all flex items-center gap-6 cursor-pointer hover:border-blue-400 group ${selectedRequest?.id === req.id ? 'border-blue-600 shadow-xl' : 'border-slate-100 shadow-soft'}`}>
                       <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-black bg-blue-50 text-blue-600">{(req.name || '?').charAt(0)}</div>
                       <div className="flex-1">
                           <h4 className="font-black text-slate-800 uppercase text-sm tracking-tight">{req.name || 'Sem Nome'}</h4>
                           <p className="text-[10px] text-slate-500 font-bold flex items-center mt-1 uppercase tracking-widest"><MapPin size={12} className="mr-1" /> {req.address || 'Sem Morada'}</p>
                       </div>
                       <div className="flex items-center gap-4">
                           {req.photos && req.photos.length > 0 && <span className="flex items-center text-blue-500 font-black text-[10px] uppercase bg-blue-50 px-2 py-1 rounded-lg"><ImageIcon size={14} className="mr-1.5"/> {req.photos.length} Fotos</span>}
                           <button onClick={(e) => { e.stopPropagation(); if(window.confirm("Eliminar este pedido?")) deleteQuoteRequest(req.id); }} className="p-3 text-slate-200 hover:text-rose-500 transition-all"><Trash2 size={20}/></button>
                       </div>
                   </div>
               ))}
               {(quoteRequests || []).filter(r => (r.status || 'PENDING') === 'PENDING').length === 0 && <div className="p-20 text-center bg-white rounded-[3rem] border border-dashed border-slate-200 text-slate-300 font-bold uppercase text-xs">Sem pedidos pendentes</div>}
           </div>
           
           {selectedRequest && (
               <div className="bg-white rounded-[2.5rem] p-10 text-slate-900 h-fit sticky top-6 shadow-premium border border-slate-200 overflow-hidden">
                   <div className="flex justify-between items-start mb-6">
                       <div>
                           <h3 className="text-2xl font-black uppercase tracking-tighter text-slate-800">{selectedRequest.name}</h3>
                           <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-1">Pedido Recebido via Portal</p>
                       </div>
                       <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100"><Clock size={20} className="text-slate-400" /></div>
                   </div>

                   <div className="space-y-8 mb-10">
                       <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                           <h4 className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">Descrição do Pedido</h4>
                           <p className="text-sm text-slate-600 italic leading-relaxed">"{selectedRequest.description || 'Sem detalhes'}"</p>
                       </div>

                       <div className="grid grid-cols-2 gap-4">
                           <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                               <p className="text-[9px] font-black text-slate-400 uppercase mb-1 flex items-center"><DoorClosed size={10} className="mr-1" /> Divisões</p>
                               <p className="text-xs font-black text-slate-800">{selectedRequest.rooms || '---'}</p>
                           </div>
                           <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                               <p className="text-[9px] font-black text-slate-400 uppercase mb-1 flex items-center"><Bath size={10} className="mr-1" /> WCs</p>
                               <p className="text-xs font-black text-slate-800">{selectedRequest.wcs || '---'}</p>
                           </div>
                       </div>

                       {selectedRequest.photos && selectedRequest.photos.length > 0 && (
                           <div className="space-y-4">
                               <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center"><ImageIcon size={14} className="mr-2" /> Fotos Anexadas</h4>
                               <div className="grid grid-cols-3 gap-2">
                                   {selectedRequest.photos.map((photo, i) => (
                                       <div key={i} onClick={() => setSelectedPhoto(photo)} className="aspect-square rounded-xl overflow-hidden border border-slate-200 cursor-zoom-in group relative shadow-sm">
                                           <img src={photo} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                                           <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"><ZoomIn size={16}/></div>
                                       </div>
                                   ))}
                               </div>
                           </div>
                       )}

                       <div className="pt-8 border-t border-slate-100">
                           <button 
                             onClick={() => {
                               setMainView('quotes');
                               setQuoteType('simple');
                               setQuoteStatus(QuoteStatus.SENT);
                               setOriginRequestId(selectedRequest.id); 
                               const techInfo = `TIPO: ${selectedRequest.cleaningType}\nDIVISÕES: ${selectedRequest.rooms || '?'}\nWCs: ${selectedRequest.wcs || '?'}\n\nDETALHES:\n${selectedRequest.description}`;
                               setQuoteSimple({ ...quoteSimple, clientName: selectedRequest.name, clientId: selectedRequest.clientId || '', desc: techInfo });
                               setQuoteItemized({ ...quoteItemized, clientName: selectedRequest.name, clientId: selectedRequest.clientId || '', items: [] });
                               setQuoteDetail({ ...quoteDetail, clientName: selectedRequest.name, clientId: selectedRequest.clientId || '' });
                               setSelectedRequest(null);
                               addToast("Preparado", "Iniciando orçamentação para o pedido.", "info");
                             }}
                             className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center shadow-xl hover:bg-blue-700 transition-all"
                           >
                               <SendHorizonal size={18} className="mr-2" /> GERAR PROPOSTA
                           </button>
                       </div>
                   </div>
               </div>
           )}
        </div>
      ) : (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              <div className="space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto pr-2 custom-scrollbar">
                  <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-soft flex items-center gap-3 mb-6">
                      <Search size={18} className="text-slate-300" />
                      <input type="text" placeholder="Filtrar orçamentos..." className="flex-1 bg-transparent border-none text-xs font-bold outline-none" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                      <button onClick={handleNewQuote} className="p-2 bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-all"><Plus size={20}/></button>
                  </div>
                  
                  {(quotes || []).filter(q => (q.clientName || '').toLowerCase().includes(searchTerm.toLowerCase())).sort((a,b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime()).map(q => (
                      <div key={q.id} onClick={() => handleLoadQuote(q)} className={`bg-white p-6 rounded-[2rem] border transition-all flex flex-col gap-4 cursor-pointer hover:border-blue-300 group ${activeQuoteId === q.id ? 'border-blue-600 shadow-xl' : 'border-slate-100 shadow-soft'}`}>
                          <div className="flex justify-between items-start">
                              <div className="flex items-center gap-3">
                                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${activeQuoteId === q.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>Q</div>
                                  <div>
                                      <h4 className="font-black text-slate-800 uppercase text-xs tracking-tight">{q.clientName || 'Sem Cliente'}</h4>
                                      <p className="text-[9px] text-slate-400 font-bold uppercase">{q.date || 'Sem Data'}</p>
                                  </div>
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                  <span className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest shadow-sm flex items-center gap-1 ${
                                      q.status === QuoteStatus.ACCEPTED ? 'bg-emerald-100 text-emerald-700' : 
                                      q.status === QuoteStatus.SENT ? 'bg-blue-100 text-blue-700' : 
                                      q.status === QuoteStatus.DECLINED ? 'bg-rose-100 text-rose-700' : 
                                      'bg-slate-100 text-slate-500'}`}>
                                      {q.status === QuoteStatus.ACCEPTED && <CheckCircle2 size={10}/>}
                                      {q.status === QuoteStatus.DECLINED && <Ban size={10}/>}
                                      {q.status === QuoteStatus.SENT ? 'Enviado' : (q.status === QuoteStatus.ACCEPTED ? 'Aceite' : (q.status === QuoteStatus.DECLINED ? 'Recusado' : 'Draft'))}
                                  </span>
                                  <span className={`text-[7px] font-black uppercase tracking-tighter ${q.hasIva ? 'text-emerald-500' : 'text-slate-300'}`}>
                                      {q.hasIva ? 'IVA Incluído' : 'Sem IVA'}
                                  </span>
                              </div>
                          </div>
                          <div className="flex justify-between items-center pt-2 border-t border-slate-50">
                              <p className="text-lg font-black text-slate-900">€ {Number(q.total || 0).toFixed(2)}</p>
                              <div className="flex gap-2">
                                  <button onClick={(e) => { e.stopPropagation(); handleLoadQuote(q); setShowPrintMode(true); }} className="p-2 text-slate-400 hover:text-blue-600 transition-all"><Printer size={16}/></button>
                                  <button onClick={(e) => { e.stopPropagation(); if(window.confirm("Apagar orçamento?")) deleteQuote(q.id); }} className="p-2 text-slate-200 hover:text-rose-500 transition-all"><Trash2 size={16}/></button>
                              </div>
                          </div>
                      </div>
                  ))}
              </div>

              <div className="xl:col-span-2 bg-white rounded-[3rem] p-10 shadow-premium border border-slate-200 h-fit">
                  <div className="flex justify-between items-center mb-10">
                      <div className="flex items-center gap-4">
                          <h3 className="text-2xl font-black uppercase tracking-tighter text-slate-800">{activeQuoteId ? 'Editar Orçamento' : 'Novo Orçamento'}</h3>
                          <div className="flex bg-slate-100 p-1 rounded-xl">
                              <button onClick={() => setQuoteType('simple')} className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${quoteType === 'simple' ? 'bg-white shadow text-slate-900' : 'text-slate-400'}`}>Simples</button>
                              <button onClick={() => setQuoteType('itemized')} className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${quoteType === 'itemized' ? 'bg-white shadow text-slate-900' : 'text-slate-400'}`}>Detalhado</button>
                              <button onClick={() => setQuoteType('detailed')} className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${quoteType === 'detailed' ? 'bg-white shadow text-slate-900' : 'text-slate-400'}`}>Técnico</button>
                          </div>
                      </div>
                      <div className="flex gap-2">
                          <button onClick={() => handleSaveQuote(QuoteStatus.SENT)} disabled={isSubmitting} className="px-6 py-3 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 transition-all flex items-center">
                              <SendHorizonal size={16} className="mr-2" /> ENVIAR PROPOSTA
                          </button>
                          <button onClick={() => handleSaveQuote()} disabled={isSubmitting} className="px-6 py-3 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase shadow-xl shadow-blue-600/20 hover:bg-blue-700 transition-all">
                              {isSubmitting ? '...' : 'Guardar Rascunho'}
                          </button>
                      </div>
                  </div>

                  <div className="space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100">
                          <div>
                              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest flex items-center"><User size={12} className="mr-1" /> Cliente Registado</label>
                              <select 
                                className="w-full border border-slate-200 rounded-xl p-3 bg-white font-bold text-xs outline-none focus:ring-2 focus:ring-blue-500"
                                value={quoteType === 'simple' ? quoteSimple.clientId : (quoteType === 'itemized' ? quoteItemized.clientId : quoteDetail.clientId)}
                                onChange={e => {
                                    const userId = e.target.value;
                                    const userName = registeredClients.find(u => u.id === userId)?.name || '';
                                    if (quoteType === 'simple') setQuoteSimple({...quoteSimple, clientId: userId, clientName: userName || quoteSimple.clientName});
                                    else if (quoteType === 'itemized') setQuoteItemized({...quoteItemized, clientId: userId, clientName: userName || quoteItemized.clientName});
                                    else setQuoteDetail({...quoteDetail, clientId: userId, clientName: userName || quoteDetail.clientName});
                                }}
                              >
                                  <option value="">-- Cliente Externo --</option>
                                  {registeredClients.map(u => (<option key={u.id} value={u.id}>{u.name}</option>))}
                              </select>
                          </div>
                          <div>
                              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">Nome Documento</label>
                              <input type="text" className="w-full border border-slate-200 rounded-xl p-3 bg-white font-bold" 
                                value={quoteType === 'simple' ? quoteSimple.clientName : (quoteType === 'itemized' ? quoteItemized.clientName : quoteDetail.clientName)} 
                                onChange={e => {
                                    if (quoteType === 'simple') setQuoteSimple({...quoteSimple, clientName: e.target.value});
                                    else if (quoteType === 'itemized') setQuoteItemized({...quoteItemized, clientName: e.target.value});
                                    else setQuoteDetail({...quoteDetail, clientName: e.target.value});
                                }} 
                                placeholder="Nome que aparecerá..." />
                          </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          <div>
                              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">Validade</label>
                              <input type="date" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" 
                                value={quoteType === 'simple' ? quoteSimple.validUntil : (quoteType === 'itemized' ? quoteItemized.validUntil : quoteDetail.validUntil)} 
                                onChange={e => {
                                    if (quoteType === 'simple') setQuoteSimple({...quoteSimple, validUntil: e.target.value});
                                    else if (quoteType === 'itemized') setQuoteItemized({...quoteItemized, validUntil: e.target.value});
                                    else setQuoteDetail({...quoteDetail, validUntil: e.target.value});
                                }} />
                          </div>
                          <div>
                              <label className="block text-[10px] font-black uppercase text-rose-600 mb-1 tracking-widest flex items-center"><Tag size={12} className="mr-1" /> Desconto (%)</label>
                              <input 
                                type="number" 
                                min="0" 
                                max="100"
                                className="w-full border border-rose-200 rounded-xl p-3 bg-rose-50/50 font-black text-rose-600" 
                                value={quoteType === 'simple' ? quoteSimple.discount : (quoteType === 'itemized' ? quoteItemized.discount : quoteDetail.discount)} 
                                onChange={e => {
                                    const val = parseFloat(e.target.value) || 0;
                                    if (quoteType === 'simple') setQuoteSimple({...quoteSimple, discount: val});
                                    else if (quoteType === 'itemized') setQuoteItemized({...quoteItemized, discount: val});
                                    else setQuoteDetail({...quoteDetail, discount: val});
                                }} 
                              />
                          </div>
                          <div className="flex items-center">
                              <label className="flex items-center gap-3 cursor-pointer group bg-slate-50 p-4 rounded-2xl border border-slate-100 hover:border-blue-300 transition-all w-full h-full">
                                  <input type="checkbox" className="w-6 h-6 accent-blue-600 rounded cursor-pointer" 
                                    checked={quoteType === 'simple' ? quoteSimple.hasIva : (quoteType === 'itemized' ? quoteItemized.hasIva : quoteDetail.hasIva)} 
                                    onChange={e => {
                                        if (quoteType === 'simple') setQuoteSimple({...quoteSimple, hasIva: e.target.checked});
                                        else if (quoteType === 'itemized') setQuoteItemized({...quoteItemized, hasIva: e.target.checked});
                                        else setQuoteDetail({...quoteDetail, hasIva: e.target.checked});
                                    }} />
                                  <span className="text-[11px] font-black uppercase text-slate-600">IVA (23%)</span>
                              </label>
                          </div>
                      </div>

                      {quoteType === 'simple' ? (
                          <div className="space-y-6">
                              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">Serviços e Valores</label>
                              <textarea className="w-full border border-slate-200 rounded-xl p-4 bg-slate-50 font-medium h-48 focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none" value={quoteSimple.desc} onChange={e => setQuoteSimple({...quoteSimple, desc: e.target.value})} placeholder="Descrição do serviço..." />
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div><label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Preço Base (€)</label><input type="number" step="0.01" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-black text-lg" value={quoteSimple.val} onChange={e => setQuoteSimple({...quoteSimple, val: parseFloat(e.target.value) || 0})} /></div>
                                  <div className="flex items-center">
                                      <label className="flex items-center gap-3 cursor-pointer group bg-emerald-50 p-4 rounded-2xl border border-emerald-100 hover:border-emerald-300 transition-all w-full h-full">
                                          <input type="checkbox" className="w-6 h-6 accent-emerald-600 rounded cursor-pointer" checked={quoteSimple.includeProducts} onChange={e => setQuoteSimple({...quoteSimple, includeProducts: e.target.checked})} />
                                          <span className="text-[10px] font-black uppercase text-emerald-700">Incluir Materiais no Orçamento</span>
                                      </label>
                                  </div>
                              </div>
                          </div>
                      ) : quoteType === 'itemized' ? (
                        <div className="space-y-6">
                            <div className="flex justify-between items-center mb-2">
                                <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest">Tópicos Descritivos</label>
                                <button type="button" onClick={addItemToItemized} className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase hover:bg-black transition-all">
                                    <Plus size={14}/> Adicionar Item
                                </button>
                            </div>
                            
                            <div className="space-y-3 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                                {(quoteItemized.items || []).map((item, idx) => (
                                    <div key={item.id} className="flex gap-4 items-start p-4 bg-slate-50 rounded-2xl border border-slate-100 group animate-in slide-in-from-left-2">
                                        <div className="flex-1">
                                            <input 
                                                type="text" 
                                                className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500" 
                                                placeholder="Descrição do tópico (ex: Limpeza de janelas exteriores)" 
                                                value={item.description}
                                                onChange={e => updateItemInItemized(item.id, 'description', e.target.value)}
                                            />
                                        </div>
                                        <div className="w-32">
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">€</span>
                                                <input 
                                                    type="number" 
                                                    step="0.01" 
                                                    className="w-full bg-white border border-slate-200 rounded-xl p-3 pl-7 text-xs font-black text-slate-900 outline-none focus:ring-2 focus:ring-blue-500" 
                                                    placeholder="0.00"
                                                    value={item.value || ''}
                                                    onChange={e => updateItemInItemized(item.id, 'value', parseFloat(e.target.value) || 0)}
                                                />
                                            </div>
                                        </div>
                                        <button onClick={() => removeItemFromItemized(item.id)} className="p-3 text-slate-300 hover:text-rose-500 transition-colors">
                                            <Trash2 size={18}/>
                                        </button>
                                    </div>
                                ))}
                                {(!quoteItemized.items || quoteItemized.items.length === 0) && (
                                    <div className="py-10 text-center border-2 border-dashed border-slate-200 rounded-3xl text-slate-300 font-bold uppercase text-[10px]">Nenhum tópico adicionado</div>
                                )}
                            </div>
                            
                            <div className="flex items-center">
                                <label className="flex items-center gap-3 cursor-pointer group bg-emerald-50 p-4 rounded-2xl border border-emerald-100 hover:border-emerald-300 transition-all w-full">
                                    <input type="checkbox" className="w-6 h-6 accent-emerald-600 rounded cursor-pointer" checked={quoteItemized.includeProducts} onChange={e => setQuoteItemized({...quoteItemized, includeProducts: e.target.checked})} />
                                    <span className="text-[10px] font-black uppercase text-emerald-700">Este detalhamento inclui todos os consumíveis</span>
                                </label>
                            </div>
                        </div>
                      ) : (
                          <div className="space-y-6">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                  <div><label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Horas Est.</label><input type="number" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={quoteDetail.hours} onChange={e => setQuoteDetail({...quoteDetail, hours: parseFloat(e.target.value) || 0})} /></div>
                                  <div><label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Taxa/h (€)</label><input type="number" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={quoteDetail.rate} onChange={e => setQuoteDetail({...quoteDetail, rate: parseFloat(e.target.value) || 0})} /></div>
                                  <div><label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Staff</label><input type="number" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={quoteDetail.staff} onChange={e => setQuoteDetail({...quoteDetail, staff: parseInt(e.target.value) || 1})} /></div>
                                  <div><label className="text-[9px] font-black text-slate-400 uppercase block mb-1">Produtos (€)</label><input type="number" className="w-full border border-slate-200 rounded-xl p-3 bg-slate-50 font-bold" value={quoteDetail.productsValue} onChange={e => setQuoteDetail({...quoteDetail, productsValue: parseFloat(e.target.value) || 0})} /></div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                                    <div>
                                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-2">Margem Lucro ({quoteDetail.profitMargin}%)</label>
                                        <input type="range" min="0" max="100" className="w-full accent-blue-600" value={quoteDetail.profitMargin} onChange={e => setQuoteDetail({...quoteDetail, profitMargin: parseInt(e.target.value)})} />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase text-slate-400 mb-2">Multiplicador Dificuldade</label>
                                        <select className="w-full border border-slate-200 bg-white rounded-xl p-2 text-xs font-bold" value={quoteDetail.difficulty} onChange={e => setQuoteDetail({...quoteDetail, difficulty: parseFloat(e.target.value)})}>
                                            <option value="1.0">Normal (1.0x)</option>
                                            <option value="1.2">Alta (1.2x)</option>
                                            <option value="1.5">Crítica (1.5x)</option>
                                        </select>
                                    </div>
                              </div>
                              <label className="flex items-center gap-3 cursor-pointer group bg-emerald-50 p-4 rounded-2xl border border-emerald-100 hover:border-emerald-300 transition-all w-full">
                                  <input type="checkbox" className="w-6 h-6 accent-emerald-600 rounded cursor-pointer" checked={quoteDetail.includeProducts} onChange={e => setQuoteDetail({...quoteDetail, includeProducts: e.target.checked})} />
                                  <span className="text-[10px] font-black uppercase text-emerald-700">O valor total inclui materiais técnicos</span>
                              </label>
                          </div>
                      )}

                      <div className="bg-slate-900 text-white p-8 rounded-[2.5rem] shadow-xl flex justify-between items-center mt-6">
                          <div>
                              <p className="text-[10px] font-black uppercase tracking-widest opacity-60 flex items-center gap-2"><Calculator size={14} className="text-blue-400" /> Total Calculado</p>
                              <p className="text-4xl font-black tabular-nums">€ {calculateTotal().toFixed(2)}</p>
                              <p className={`text-[9px] font-black uppercase tracking-widest mt-1 text-slate-400`}>
                                    {((quoteType === 'simple' ? quoteSimple.hasIva : (quoteType === 'itemized' ? quoteItemized.hasIva : quoteDetail.hasIva))) ? 'Este valor inclui IVA (23%)' : 'IVA não incluído neste valor'}
                              </p>
                          </div>
                          {quoteType === 'itemized' ? <ListOrdered size={48} className="opacity-20" /> : <PackageCheck size={48} className="opacity-20" />}
                      </div>
                  </div>
              </div>
          </div>
      )}

      {selectedPhoto && (
          <div className="fixed inset-0 z-[500] bg-black/95 flex items-center justify-center p-4" onClick={() => setSelectedPhoto(null)}>
              <div className="relative max-w-5xl w-full h-full flex items-center justify-center">
                  <img src={selectedPhoto} className="max-w-full max-h-full object-contain rounded-lg shadow-2xl animate-in zoom-in duration-300" />
                  <button onClick={() => setSelectedPhoto(null)} className="absolute top-4 right-4 text-white hover:bg-white/10 p-2 rounded-full"><X size={32}/></button>
              </div>
          </div>
      )}
    </div>
  );
};

export default AdminQuotes;
