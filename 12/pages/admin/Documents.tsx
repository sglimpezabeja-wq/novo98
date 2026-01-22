
import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { LOGO_RS_CLEANING } from '../../constants/brand';
import { Printer, Mail, Download, Send, Eraser, MoveHorizontal, MoveVertical, ZoomIn, RotateCcw, X, Eye, ArrowLeft, FileText, Table, Plus, Trash2, ShieldAlert, User as UserIcon, Loader2, MessageSquarePlus, ListPlus } from 'lucide-react';
import html2canvas from 'html2canvas';

type DocType = 'termo' | 'recibo_cliente' | 'recibo_func' | 'despesa' | 'contrato_cliente' | 'contrato_func';

interface AnnexItem {
    id: string;
    service: string;
    unit: string;
    value: string;
}

interface ExtraClause {
    id: string;
    title: string;
    content: string;
}

const SignaturePad: React.FC<{ 
    label: string; 
    onSave: (data: string | null) => void;
    onClear: () => void;
}> = ({ label, onSave, onClear }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const isDrawingRef = useRef(false);

    const initCanvas = (canvas: HTMLCanvasElement) => {
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
    };

    const getCoordinates = (e: MouseEvent | TouchEvent, canvas: HTMLCanvasElement) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        let clientX, clientY;
        if (window.TouchEvent && e instanceof TouchEvent) {
             if (e.touches && e.touches.length > 0) {
                clientX = e.touches[0].clientX;
                clientY = e.touches[0].clientY;
             } else if (e.changedTouches && e.changedTouches.length > 0) {
                clientX = e.changedTouches[0].clientX;
                clientY = e.changedTouches[0].clientY;
             } else return null;
        } else {
            clientX = (e as MouseEvent).clientX;
            clientY = (e as MouseEvent).clientY;
        }
        return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        initCanvas(canvas);
        const handleStart = (e: MouseEvent | TouchEvent) => {
            if (e.cancelable) e.preventDefault();
            isDrawingRef.current = true;
            setIsDrawing(true);
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000000';
            const coords = getCoordinates(e, canvas);
            if (coords) { ctx.beginPath(); ctx.moveTo(coords.x, coords.y); }
        };
        const handleMove = (e: MouseEvent | TouchEvent) => {
            if (e.cancelable) e.preventDefault();
            if (!isDrawingRef.current) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            const coords = getCoordinates(e, canvas);
            if (coords) { ctx.lineTo(coords.x, coords.y); ctx.stroke(); }
        };
        const handleEnd = () => { isDrawingRef.current = false; setIsDrawing(false); onSave(canvas.toDataURL('image/png')); };
        canvas.addEventListener('mousedown', handleStart);
        canvas.addEventListener('touchstart', handleStart, { passive: false });
        canvas.addEventListener('mousemove', handleMove);
        canvas.addEventListener('touchmove', handleMove, { passive: false });
        canvas.addEventListener('mouseup', handleEnd);
        canvas.addEventListener('touchend', handleEnd);
        return () => {
            canvas.removeEventListener('mousedown', handleStart);
            canvas.removeEventListener('touchstart', handleStart);
            canvas.removeEventListener('mousemove', handleMove);
            canvas.removeEventListener('touchmove', handleMove);
            canvas.removeEventListener('mouseup', handleEnd);
            canvas.removeEventListener('touchend', handleEnd);
        };
    }, [onSave]);

    return (
        <div className="mb-4">
            <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-medium text-slate-700">{label}</label>
                <button onClick={() => { initCanvas(canvasRef.current!); onSave(null); onClear(); }} type="button" className="text-red-500 text-xs flex items-center hover:bg-red-50 px-2 py-1 rounded"><Eraser size={12} className="mr-1" /> Limpar</button>
            </div>
            <div className="border border-slate-300 rounded bg-white overflow-hidden" style={{ touchAction: 'none' }}>
                <canvas ref={canvasRef} width={500} height={150} className="w-full h-24 cursor-crosshair block" style={{ touchAction: 'none' }} />
            </div>
        </div>
    );
};

const AdminDocuments: React.FC = () => {
  const { users, currentUser, addDocument, addToast } = useApp();
  const [docType, setDocType] = useState<DocType>('termo');
  const [showPreview, setShowPreview] = useState(false);
  const [companySignature, setCompanySignature] = useState<string | null>(null);
  const [secondSignature, setSecondSignature] = useState<string | null>(null);
  
  const [printScale, setPrintScale] = useState(1);
  const [marginTop, setMarginTop] = useState(0);
  const [marginLeft, setMarginLeft] = useState(0);
  const [isSending, setIsSending] = useState(false);

  const [formData, setFormData] = useState({
    clientName: '', 
    employeeName: '', 
    serviceDesc: '', 
    date: new Date().toISOString().split('T')[0], 
    amount: 0, 
    category: '', 
    responsible: '', 
    nif: '',
    address: '',
    extraClauses: [] as ExtraClause[], // Agora é um array de cláusulas
    
    portalTargetId: '',

    companyName: 'RS Cleaning Services',
    companyPhone: '938014028',
    companyEmail: 'geral@rscleaning.pt',
    companyNif: '512 345 678',
    companyAddress: 'Beja, Portugal',

    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
    
    employeeRate: '6.50',
    employeeUnit: 'Hora',

    annexItems: [
        { id: '1', service: 'Limpeza geral', unit: 'Hora', value: '15.00' },
        { id: '2', service: 'Limpeza pós-obra', unit: 'm²', value: '4.50' },
        { id: '3', service: 'Limpeza de vidros', unit: 'm²', value: '2.50' },
        { id: '4', service: 'Limpeza profunda cozinha', unit: 'Serviço', value: '85.00' },
        { id: '5', service: 'Limpeza profunda WC', unit: 'Serviço', value: '45.00' },
        { id: '6', service: 'Trabalhos adicionais', unit: 'Hora', value: '18.00' },
    ] as AnnexItem[]
  });

  useEffect(() => {
    document.documentElement.style.setProperty('--print-scale', printScale.toString());
    document.documentElement.style.setProperty('--print-margin-top', `${marginTop}mm`);
    document.documentElement.style.setProperty('--print-margin-left', `${marginLeft}mm`);
  }, [printScale, marginTop, marginLeft]);

  const addAnnexItem = () => {
    const newItem = { id: Math.random().toString(36).substr(2, 9), service: '', unit: '', value: '0.00' };
    setFormData({ ...formData, annexItems: [...formData.annexItems, newItem] });
  };

  const removeAnnexItem = (id: string) => {
    setFormData({ ...formData, annexItems: formData.annexItems.filter(i => i.id !== id) });
  };

  const updateAnnexItem = (id: string, field: keyof AnnexItem, val: string) => {
    const updated = formData.annexItems.map(item => item.id === id ? { ...item, [field]: val } : item);
    setFormData({ ...formData, annexItems: updated });
  };

  const addExtraClause = () => {
    const newClause: ExtraClause = { id: Math.random().toString(36).substr(2, 9), title: 'Nova Cláusula', content: '' };
    setFormData({ ...formData, extraClauses: [...formData.extraClauses, newClause] });
  };

  const removeExtraClause = (id: string) => {
    setFormData({ ...formData, extraClauses: formData.extraClauses.filter(c => c.id !== id) });
  };

  const updateExtraClause = (id: string, field: keyof ExtraClause, val: string) => {
    const updated = formData.extraClauses.map(c => c.id === id ? { ...c, [field]: val } : c);
    setFormData({ ...formData, extraClauses: updated });
  };

  const generateUUID = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16); });

  const handleSendToPortal = async () => {
      if (!formData.portalTargetId) {
          addToast("Atenção", "Selecione primeiro o destinatário do portal no formulário.", "warning");
          return;
      }
      if (!currentUser) return;

      setIsSending(true);
      try {
          const element = document.getElementById('print-container');
          if (!element) throw new Error("Elemento não encontrado");

          const canvas = await html2canvas(element, {
              scale: 2,
              useCORS: true,
              logging: false,
              backgroundColor: "#ffffff"
          });

          const dataUrl = canvas.toDataURL('image/png');
          
          let docTitle = '';
          switch(docType) {
              case 'termo': docTitle = 'Termo de Conclusão - ' + formData.clientName; break;
              case 'recibo_cliente': docTitle = 'Recibo de Pagamento - ' + formData.clientName; break;
              case 'recibo_func': docTitle = 'Recibo de Vencimento - ' + formData.employeeName; break;
              case 'contrato_cliente': docTitle = 'Contrato de Prestação - ' + formData.clientName; break;
              case 'contrato_func': docTitle = 'Contrato de Colaboração - ' + formData.employeeName; break;
              case 'despesa': docTitle = 'Despesa - ' + formData.responsible; break;
          }

          const success = await addDocument({
              id: generateUUID(),
              title: docTitle.toUpperCase(),
              receiverId: formData.portalTargetId,
              senderId: currentUser.id,
              date: new Date().toISOString(),
              fileName: docType + '_' + Date.now() + '.png',
              fileType: 'image/png',
              fileData: dataUrl
          });

          if (success) {
              addToast("Enviado", "Documento enviado com sucesso para o portal do destinatário.", "success");
              setShowPreview(false);
          } else {
              addToast("Erro", "Falha ao enviar documento.", "error");
          }
      } catch (err) {
          console.error(err);
          addToast("Erro", "Ocorreu um erro ao processar o documento.", "error");
      } finally {
          setIsSending(false);
      }
  };

  const renderForm = () => {
    const commonInputClass = "w-full border border-slate-300 rounded p-2 text-sm bg-white text-black mb-3";
    const labelClass = "block text-xs font-medium text-slate-700 mb-1";
    
    return (
      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
        <div className="bg-blue-600 p-4 rounded-xl border border-blue-500 mb-4 text-white shadow-lg">
            <p className="text-[10px] font-black uppercase text-blue-100 mb-3 tracking-widest flex items-center">
               <Send size={12} className="mr-2"/> Destinatário do Portal
            </p>
            <div>
                <label className="block text-[9px] font-bold text-blue-100 uppercase mb-1">Utilizador que receberá o ficheiro</label>
                <select 
                    className="w-full border-none rounded p-2 text-sm bg-blue-500 text-white font-bold outline-none focus:ring-2 focus:ring-white" 
                    value={formData.portalTargetId} 
                    onChange={e => setFormData({...formData, portalTargetId: e.target.value})}
                >
                    <option value="">-- Não enviar para portal --</option>
                    <optgroup label="Clientes" className="bg-white text-slate-900">
                        {users.filter(u => u.role === UserRole.CLIENT).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </optgroup>
                    <optgroup label="Funcionários" className="bg-white text-slate-900">
                        {users.filter(u => u.role === UserRole.EMPLOYEE).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </optgroup>
                </select>
            </div>
        </div>

        {(docType === 'contrato_cliente' || docType === 'contrato_func') && (
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 mb-4 text-white">
                <p className="text-[10px] font-black uppercase text-blue-400 mb-3 tracking-widest">Meus Dados (Empresa)</p>
                <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Nome da Empresa</label>
                    <input className="w-full border border-slate-700 rounded p-2 text-sm bg-slate-800 text-white mb-2" value={formData.companyName} onChange={e => setFormData({...formData, companyName: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">NIF</label>
                        <input className="w-full border border-slate-700 rounded p-2 text-sm bg-slate-800 text-white mb-2" value={formData.companyNif} onChange={e => setFormData({...formData, companyNif: e.target.value})} />
                    </div>
                    <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Telefone</label>
                        <input className="w-full border border-slate-700 rounded p-2 text-sm bg-slate-800 text-white mb-2" value={formData.companyPhone} onChange={e => setFormData({...formData, companyPhone: e.target.value})} />
                    </div>
                </div>
                <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Email</label>
                    <input className="w-full border border-slate-700 rounded p-2 text-sm bg-slate-800 text-white mb-2" value={formData.companyEmail} onChange={e => setFormData({...formData, companyEmail: e.target.value})} />
                </div>
                <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Morada Sede</label>
                    <input className="w-full border border-slate-700 rounded p-2 text-sm bg-slate-800 text-white" value={formData.companyAddress} onChange={e => setFormData({...formData, companyAddress: e.target.value})} />
                </div>
            </div>
        )}

        {docType === 'termo' && (
          <>
            <div><label className={labelClass}>Nome do Cliente</label><input className={commonInputClass} value={formData.clientName} onChange={e => setFormData({...formData, clientName: e.target.value})} placeholder="Nome completo" /></div>
            <div><label className={labelClass}>Endereço do Serviço</label><textarea className={commonInputClass} value={formData.serviceDesc} onChange={e => setFormData({...formData, serviceDesc: e.target.value})} placeholder="Morada completa..." /></div>
          </>
        )}
        {docType === 'recibo_cliente' && (
          <>
             <div><label className={labelClass}>Nome do Cliente</label><input className={commonInputClass} value={formData.clientName} onChange={e => setFormData({...formData, clientName: e.target.value})} /></div>
             <div><label className={labelClass}>Valor (€)</label><input type="number" className={commonInputClass} value={formData.amount} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})} /></div>
             <div><label className={labelClass}>Descrição</label><input className={commonInputClass} value={formData.serviceDesc} onChange={e => setFormData({...formData, serviceDesc: e.target.value})} /></div>
          </>
        )}
        {docType === 'recibo_func' && (
           <>
             <div><label className={labelClass}>Nome do Funcionário</label><input className={commonInputClass} value={formData.employeeName} onChange={e => setFormData({...formData, employeeName: e.target.value})} /></div>
             <div><label className={labelClass}>Valor (€)</label><input type="number" className={commonInputClass} value={formData.amount} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})} /></div>
             <div><label className={labelClass}>Referente a</label><input className={commonInputClass} value={formData.serviceDesc} onChange={e => setFormData({...formData, serviceDesc: e.target.value})} placeholder="Ex: Salário, Horas Extra..." /></div>
           </>
        )}
        {docType === 'despesa' && (
            <>
              <div><label className={labelClass}>Responsável</label><input className={commonInputClass} value={formData.responsible} onChange={e => setFormData({...formData, responsible: e.target.value})} /></div>
              <div><label className={labelClass}>Categoria</label><input className={commonInputClass} value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} placeholder="Ex: Combustível, Material..." /></div>
              <div><label className={labelClass}>Valor (€)</label><input type="number" className={commonInputClass} value={formData.amount} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})} /></div>
              <div><label className={labelClass}>Descrição</label><textarea className={commonInputClass} value={formData.serviceDesc} onChange={e => setFormData({...formData, serviceDesc: e.target.value})} /></div>
            </>
        )}

        {(docType === 'contrato_cliente' || docType === 'contrato_func') && (
            <>
                <div className="bg-slate-50 p-4 rounded-xl border mb-4 shadow-sm">
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">Dados da Outra Parte</p>
                    <div>
                        <label className={labelClass}>{docType === 'contrato_cliente' ? 'Nome do Cliente' : 'Nome do Funcionário'}</label>
                        <input className={commonInputClass} value={docType === 'contrato_cliente' ? formData.clientName : formData.employeeName} onChange={e => setFormData({...formData, [docType === 'contrato_cliente' ? 'clientName' : 'employeeName']: e.target.value})} />
                    </div>
                    <div>
                        <label className={labelClass}>NIF</label>
                        <input className={commonInputClass} value={formData.nif} onChange={e => setFormData({...formData, nif: e.target.value})} placeholder="999 999 999" />
                    </div>
                    <div>
                        <label className={labelClass}>Morada</label>
                        <input className={commonInputClass} value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                    </div>
                </div>

                <div className="bg-blue-50 p-4 rounded-xl border mb-4 border-blue-100 shadow-sm">
                    <p className="text-[10px] font-black uppercase text-blue-400 mb-3 tracking-widest">Datas de Vigência</p>
                    <div className="grid grid-cols-2 gap-2">
                        <div><label className={labelClass}>Início</label><input type="date" className={commonInputClass} value={formData.startDate} onChange={e => setFormData({...formData, startDate: e.target.value})} /></div>
                        <div><label className={labelClass}>Término</label><input type="date" className={commonInputClass} value={formData.endDate} onChange={e => setFormData({...formData, endDate: e.target.value})} /></div>
                    </div>
                </div>

                {docType === 'contrato_func' && (
                    <div className="bg-rose-50 p-4 rounded-xl border mb-4 border-rose-100 shadow-sm">
                         <p className="text-[10px] font-black uppercase text-rose-600 mb-3 tracking-widest flex items-center"><Table size={12} className="mr-2"/> Valor da Prestação</p>
                         <div className="grid grid-cols-2 gap-2">
                             <div><label className={labelClass}>Valor (€)</label><input className={commonInputClass} value={formData.employeeRate} onChange={e => setFormData({...formData, employeeRate: e.target.value})} /></div>
                             <div><label className={labelClass}>Unidade</label><input className={commonInputClass} value={formData.employeeUnit} onChange={e => setFormData({...formData, employeeUnit: e.target.value})} placeholder="Ex: Hora" /></div>
                         </div>
                    </div>
                )}

                {/* GESTÃO DE CLÁUSULAS ADICIONAIS DINÂMICAS */}
                <div className="bg-amber-50 p-4 rounded-xl border mb-4 border-amber-100 shadow-sm">
                    <div className="flex justify-between items-center mb-3">
                        <p className="text-[10px] font-black uppercase text-amber-600 tracking-widest flex items-center">
                            <ListPlus size={14} className="mr-2"/> Cláusulas Adicionais
                        </p>
                        <button type="button" onClick={addExtraClause} className="bg-amber-600 text-white p-1 rounded hover:bg-amber-700 transition shadow-sm">
                            <Plus size={14}/>
                        </button>
                    </div>
                    
                    <div className="space-y-4">
                        {formData.extraClauses.map((clause, index) => (
                            <div key={clause.id} className="bg-white p-3 rounded-lg border border-amber-200 relative group animate-in slide-in-from-top-2">
                                <button 
                                    onClick={() => removeExtraClause(clause.id)} 
                                    className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition shadow-lg z-10"
                                >
                                    <Trash2 size={10}/>
                                </button>
                                <div className="mb-2">
                                    <label className="text-[8px] font-black uppercase text-slate-400 mb-1 block">Título da Cláusula</label>
                                    <input 
                                        className="w-full border-b text-[10px] font-bold outline-none uppercase text-slate-700" 
                                        placeholder="Ex: Confidencialidade" 
                                        value={clause.title} 
                                        onChange={e => updateExtraClause(clause.id, 'title', e.target.value)} 
                                    />
                                </div>
                                <div>
                                    <label className="text-[8px] font-black uppercase text-slate-400 mb-1 block">Conteúdo</label>
                                    <textarea 
                                        className="w-full border-none p-0 text-[10px] outline-none text-slate-600 resize-none h-16" 
                                        placeholder="Texto da cláusula..." 
                                        value={clause.content} 
                                        onChange={e => updateExtraClause(clause.id, 'content', e.target.value)} 
                                    />
                                </div>
                            </div>
                        ))}
                        {formData.extraClauses.length === 0 && (
                            <p className="text-[9px] text-slate-400 italic text-center py-2">Nenhuma cláusula extra adicionada.</p>
                        )}
                    </div>
                </div>

                {docType === 'contrato_cliente' && (
                    <div className="bg-emerald-50 p-4 rounded-xl border mb-4 border-emerald-100 shadow-sm">
                        <div className="flex justify-between items-center mb-3">
                            <p className="text-[10px] font-black uppercase text-emerald-600 tracking-widest flex items-center"><Table size={12} className="mr-2"/> Tabela Anexo I</p>
                            <button type="button" onClick={addAnnexItem} className="text-emerald-700 bg-white p-1 rounded-lg shadow-sm border border-emerald-200"><Plus size={14}/></button>
                        </div>
                        <div className="space-y-3">
                            {formData.annexItems.map((item, idx) => (
                                <div key={item.id} className="p-3 bg-white rounded-lg border border-emerald-100 shadow-sm relative group">
                                    <button onClick={() => removeAnnexItem(item.id)} className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition shadow-lg z-10"><Trash2 size={10}/></button>
                                    <input className="w-full border-b text-[10px] font-bold mb-1 outline-none uppercase tracking-tighter" placeholder="Nome do Serviço" value={item.service} onChange={e => updateAnnexItem(item.id, 'service', e.target.value)} />
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="flex items-center">
                                            <span className="text-[8px] text-slate-400 uppercase mr-1">Un:</span>
                                            <input className="w-full border-none p-0 text-[10px] outline-none" placeholder="Ex: Hora" value={item.unit} onChange={e => updateAnnexItem(item.id, 'unit', e.target.value)} />
                                        </div>
                                        <div className="flex items-center">
                                            <span className="text-[8px] text-slate-400 uppercase mr-1">€:</span>
                                            <input className="w-full border-none p-0 text-[10px] font-black text-emerald-600 outline-none" placeholder="0.00" value={item.value} onChange={e => updateAnnexItem(item.id, 'value', e.target.value)} />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </>
        )}

        <div><label className={labelClass}>Data do Documento</label><input type="date" className={commonInputClass} value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} /></div>
        
        <div className="border-t pt-4 mt-4 bg-slate-50 p-3 rounded">
            <h4 className="text-sm font-bold text-slate-800 mb-3">Assinaturas</h4>
            <SignaturePad label={formData.companyName} onSave={setCompanySignature} onClear={() => setCompanySignature(null)} />
            {docType !== 'recibo_cliente' && (
                <SignaturePad 
                    label={docType === 'recibo_func' || docType === 'contrato_func' ? 'Assinatura do Funcionário' : (docType === 'contrato_cliente' ? 'Assinatura do Cliente' : 'Assinatura Cliente')} 
                    onSave={setSecondSignature} 
                    onClear={() => setSecondSignature(null)} 
                />
            )}
        </div>
      </div>
    );
  };

  const renderDocument = () => {
     const today = new Date(formData.date).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' });
     let title = '';
     switch(docType) {
        case 'termo': title = 'TERMO DE CONCLUSÃO'; break;
        case 'recibo_cliente': title = 'RECIBO DE PAGAMENTO'; break;
        case 'recibo_func': title = 'RECIBO DE VENCIMENTO'; break;
        case 'despesa': title = 'DESPESA INTERNA'; break;
        case 'contrato_cliente': title = 'CONTRATO DE PRESTAÇÃO DE SERVIÇOS'; break;
        case 'contrato_func': title = 'CONTRATO DE PRESTAÇÃO DE SERVIÇOS'; break;
     }

     if (docType === 'contrato_cliente') {
        return (
            <div id="print-container" className="bg-white w-[210mm] min-h-[297mm] mx-auto relative flex flex-col p-16 text-slate-900 font-sans paper-preview print:p-0 print:border-none print:shadow-none">
                <div className="flex justify-between items-start mb-8 border-b-2 border-slate-800 pb-4">
                    <div className="flex items-center h-20">
                        <img src={LOGO_RS_CLEANING} alt="Logo" className="h-full w-auto object-contain" />
                    </div>
                    <div className="text-right">
                        <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest">{title}</h2>
                        <p className="text-xs font-bold text-blue-600 mt-1">CLIENTE: {formData.clientName.toUpperCase()}</p>
                    </div>
                </div>

                <div className="text-[10px] leading-relaxed text-justify space-y-4 overflow-hidden">
                    <p className="font-bold border-b pb-1 uppercase tracking-widest text-[9px]">IDENTIFICAÇÃO DAS PARTES</p>
                    <p>
                        Entre <strong>{formData.companyName}</strong>, Pessoa Coletiva / Empresário em Nome Individual n.º {formData.companyNif}, com sede em {formData.companyAddress}, telefone {formData.companyPhone}, e-mail {formData.companyEmail}, doravante designada por <strong>“Prestadora”</strong>;
                    </p>
                    <p>
                        E <strong>{formData.clientName || '[Nome do Cliente]'}</strong>, NIF {formData.nif || '[NIF]'}, residente/sede em {formData.address || '[Morada]'}, doravante designado(a) por <strong>“Cliente”</strong>;
                    </p>
                    <p>É celebrado o presente Contrato de Prestação de Serviços de Limpeza Profissional, que se rege pelas cláusulas seguintes:</p>

                    <p><strong>CLÁUSULA 1.ª (Objeto):</strong> O presente contrato tem por objeto a prestação de serviços de limpeza profissional pela Prestadora ao Cliente, executados conforme as necessidades solicitadas e valorizados de acordo com o Anexo I.</p>
                    <p><strong>CLÁUSULA 2.ª (Aceitação):</strong> O Cliente declara que conhece e aceita os Termos e Condições Gerais do Serviço da {formData.companyName}, os quais complementam este contrato.</p>
                    <p><strong>CLÁUSULA 3.ª (Vigência):</strong> O presente contrato tem início em {formData.startDate} e termo em {formData.endDate}, renovando-se automaticamente por iguais períodos, salvo denúncia por escrito com 30 dias de antecedência.</p>
                    <p><strong>CLÁUSULA 4.ª (Deveres do Cliente):</strong> O Cliente obriga-se a assegurar livre acesso ao local, fornecimento de água/eletricidade e condições adequadas à execução dos serviços.</p>
                    <p><strong>CLÁUSULA 5.ª (Preço):</strong> O valor a pagar é apurado mensalmente com base nos serviços realizados e nos valores unitários constantes da tabela em Anexo I.</p>
                    <p><strong>CLÁUSULA 6.ª (Pagamento):</strong> O pagamento deve ser efetuado até ao último dia útil do mês, via Transferência, MB Way ou Numerário.</p>
                    <p><strong>CLÁUSULA 7.ª (Responsabilidade):</strong> A Prestadora não se responsabiliza por danos resultantes de defeitos estruturais ou objetos de valor não comunicados.</p>
                    
                    {/* RENDERIZAÇÃO CLÁUSULAS EXTRAS DINÂMICAS */}
                    {formData.extraClauses.map((clause, index) => (
                        <p key={clause.id}>
                            <strong>CLÁUSULA {8 + index}.ª ({clause.title.toUpperCase()}):</strong> {clause.content}
                        </p>
                    ))}

                    <p><strong>CLÁUSULA {8 + formData.extraClauses.length}.ª (Foro):</strong> Para a resolução de litígios, as partes elegem o Foro da Comarca de Beja.</p>
                    
                    <div className="pt-4 flex justify-between items-center border-t mt-4">
                        <p>Local e Data: Beja, {today}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-12 pt-8">
                        <div className="text-center">
                            <div className="h-12 flex items-end justify-center mb-1">{companySignature && <img src={companySignature} className="max-h-full" />}</div>
                            <div className="border-t border-slate-900 pt-1 font-bold text-[9px] uppercase">A PRESTADORA</div>
                        </div>
                        <div className="text-center">
                            <div className="h-12 flex items-end justify-center mb-1">{secondSignature && <img src={secondSignature} className="max-h-full" />}</div>
                            <div className="border-t border-slate-900 pt-1 font-bold text-[9px] uppercase">O CLIENTE</div>
                        </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-dashed border-slate-300">
                        <p className="font-bold text-center mb-2 uppercase tracking-widest text-xs">Anexo I - Tabela de Valores</p>
                        <table className="w-full border-collapse border border-slate-300">
                            <thead>
                                <tr className="bg-slate-100 text-[9px] font-black uppercase"><th className="border p-2">Serviço</th><th className="border p-2 text-center">Unidade</th><th className="border p-2 text-right">Valor (€)</th></tr>
                            </thead>
                            <tbody>
                                {formData.annexItems.map(item => (
                                    <tr key={item.id} className="text-[10px]">
                                        <td className="border p-2 font-medium uppercase tracking-tighter">{item.service || '---'}</td>
                                        <td className="border p-2 text-center uppercase">{item.unit || '---'}</td>
                                        <td className="border p-2 text-right font-black">€ {item.value || '0.00'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        );
     }

     if (docType === 'contrato_func') {
        return (
            <div id="print-container" className="bg-white w-[210mm] min-h-[297mm] mx-auto relative flex flex-col p-16 text-slate-900 font-sans paper-preview print:p-0 print:border-none print:shadow-none">
                <div className="flex justify-between items-start mb-8 border-b-2 border-slate-800 pb-4">
                    <div className="flex items-center h-20">
                        <img src={LOGO_RS_CLEANING} alt="Logo" className="h-full w-auto object-contain" />
                    </div>
                    <div className="text-right">
                        <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest">CONTRATO DE COLABORAÇÃO</h2>
                        <p className="text-xs font-bold text-blue-600 mt-1">COLABORADOR: {formData.employeeName.toUpperCase()}</p>
                    </div>
                </div>

                <div className="text-[10px] leading-relaxed text-justify space-y-4">
                    <p className="font-bold border-b pb-1 uppercase tracking-widest text-[9px]">IDENTIFICAÇÃO DAS PARTES</p>
                    <p>
                        Entre <strong>{formData.companyName}</strong>, com sede em {formData.companyAddress}, NIF {formData.companyNif}, doravante designada por <strong>“Primeira Outorgante”</strong> ou <strong>"Empresa"</strong>;
                    </p>
                    <p>
                        E <strong>{formData.employeeName || '[Nome do Funcionário]'}</strong>, NIF {formData.nif || '[NIF]'}, residente em {formData.address || '[Morada]'}, doravante designado(a) por <strong>“Segundo Outorgante”</strong> ou <strong>"Colaborador"</strong>;
                    </p>
                    
                    <p><strong>CLÁUSULA 1.ª (Objeto e Funções):</strong> O Segundo Outorgante compromete-se a prestar serviços de limpeza profissional e manutenção de espaços, sob solicitação da Primeira Outorgante.</p>
                    
                    <p><strong>CLÁUSULA 2.ª (Duração):</strong> O presente contrato tem início em {formData.startDate} e termo em {formData.endDate}.</p>
                    
                    <p><strong>CLÁUSULA 3.ª (Do Valor):</strong> Pela prestação dos serviços referidos, a Primeira Outorgante pagará ao Segundo Outorgante o valor de <strong>€ {formData.employeeRate} por {formData.employeeUnit}</strong> efetivamente trabalhada e registada no sistema de gestão da empresa.</p>

                    <p><strong>CLÁUSULA 4.ª (Natureza Jurídica do Vínculo):</strong> O presente contrato é de <strong>prestação de serviços</strong>, não existindo qualquer relação de hierarquia ou subordinação entre as partes. Como tal:
                        <br/>a) Não há lugar ao pagamento de subsídio de férias ou de Natal;
                        <br/>b) O Colaborador não goza de férias remuneradas pela Empresa;
                        <br/>c) A Empresa não efetuará descontos para a Segurança Social, sendo essa responsabilidade exclusiva do Segundo Outorgante nos termos da lei.
                    </p>

                    <p><strong>CLÁUSULA 5.ª (Faturação):</strong> O Segundo Outorgante obriga-se a emitir a respetiva fatura ou recibo-fatura referente aos valores apurados no final de cada período de pagamento, sendo este documento indispensável para a liquidação do valor.</p>

                    <p><strong>CLÁUSULA 6.ª (Deveres):</strong> O Segundo Outorgante obriga-se a zelar pelo material, cumprir com os horários acordados com o cliente final e manter sigilo profissional absoluto.</p>

                    {/* RENDERIZAÇÃO CLÁUSULAS EXTRAS DINÂMICAS */}
                    {formData.extraClauses.map((clause, index) => (
                        <p key={clause.id}>
                            <strong>CLÁUSULA {7 + index}.ª ({clause.title.toUpperCase()}):</strong> {clause.content}
                        </p>
                    ))}

                    <p><strong>CLÁUSULA {7 + formData.extraClauses.length}.ª (Denúncia do Contrato):</strong> Qualquer uma das partes poderá denunciar o presente contrato mediante comunicação por escrito (e-mail ou carta), com uma <strong>antecedência mínima de 1 (um) mês (30 dias)</strong> relativamente à data pretendida para a cessação.</p>
                    
                    <div className="pt-8 flex justify-between items-center border-t mt-4">
                        <p>Beja, {today}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-12 pt-10">
                        <div className="text-center">
                            <div className="h-16 flex items-end justify-center mb-2">{companySignature && <img src={companySignature} className="max-h-full" />}</div>
                            <div className="border-t border-slate-900 pt-2 font-bold text-[9px] uppercase">PELA EMPRESA</div>
                        </div>
                        <div className="text-center">
                            <div className="h-16 flex items-end justify-center mb-2">{secondSignature && <img src={secondSignature} className="max-h-full" />}</div>
                            <div className="border-t border-slate-900 pt-2 font-bold text-[9px] uppercase">O COLABORADOR</div>
                        </div>
                    </div>
                </div>
            </div>
        );
     }

     return (
        <div id="print-container" className="bg-white w-[210mm] min-h-[297mm] mx-auto relative flex flex-col p-20 text-slate-900 font-sans paper-preview print:p-0 print:border-none print:shadow-none">
            <div className="flex justify-between items-start mb-12 border-b-2 border-slate-800 pb-4">
                <div className="flex items-center h-20">
                    <img src={LOGO_RS_CLEANING} alt="Logo RS Cleaning" className="h-full w-auto object-contain" />
                </div>
                <div className="text-right pt-4">
                    <h2 className="text-xl font-medium text-slate-800 uppercase tracking-widest">{title}</h2>
                    <p className="text-sm font-normal text-slate-600 mt-1">{today}</p>
                </div>
            </div>

            <div className="flex-1">
                {docType === 'termo' ? (
                    <div className="space-y-8">
                        <div className="grid grid-cols-2 gap-8 mb-10">
                            <div className="pl-4 border-l-4 border-slate-900">
                                 <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 tracking-widest">Cliente</p>
                                 <p className="text-lg font-bold text-slate-900">{formData.clientName || '____________________'}</p>
                            </div>
                            <div className="pl-4 border-l-4 border-slate-900">
                                 <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 tracking-widest">Local do Serviço</p>
                                 <p className="text-sm font-medium text-slate-700 leading-tight">{formData.serviceDesc || '____________________'}</p>
                            </div>
                        </div>

                        <div className="space-y-6 text-justify text-sm leading-relaxed text-slate-700">
                            <p>Declaro, para os devidos fins, que o serviço de limpeza contratado foi devidamente executado e concluído no endereço acima indicado, em conformidade com as condições, prazos e padrões de qualidade previamente acordados entre as partes.</p>
                            <p>Após vistoria, atesto que os serviços foram realizados de forma satisfatória, encontrando-se o local em condições adequadas de uso, não havendo, até o presente momento, qualquer obieção quanto à execução do serviço.</p>
                            <p>O contratante declara estar ciente de que quaisquer apontamentos, ressalvas ou solicitações de ajustes deverão ser realizados exclusivamente no ato da entrega do serviço, sendo que a assinatura desta declaração caracteriza o aceite pleno, irrevogável e irretratável do serviço prestado, não cabendo reclamações posteriores.</p>
                            <p className="font-bold pt-4">Por meio desta declaração, confirmo o aceite definitivo do serviço prestado.</p>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-10">
                         <div className="flex justify-between items-end pb-4 border-b border-slate-200">
                             <div><p className="text-xs font-bold text-slate-400 uppercase mb-2">Entidade</p><p className="text-2xl font-semibold">{docType === 'recibo_cliente' ? formData.clientName : formData.employeeName}</p></div>
                             <div className="text-right"><p className="text-xs font-bold text-slate-400 uppercase">Valor</p><p className="text-4xl font-light">€ {formData.amount.toFixed(2)}</p></div>
                         </div>
                         <div className="space-y-4">
                            <p className="text-sm font-medium text-slate-600 uppercase tracking-widest text-xs">Descrição do Pagamento</p>
                            <p className="text-base text-slate-800 italic border-l-2 border-slate-200 pl-4">{formData.serviceDesc || '...'}</p>
                         </div>
                    </div>
                )}
            </div>

            <div className="mt-12 grid grid-cols-2 gap-16">
                 <div>
                     <div className="h-16 mb-2 flex items-end">{companySignature && <img src={companySignature} className="max-h-full" />}</div>
                     <div className="border-t border-slate-800 pt-2 font-bold text-xs uppercase">{formData.companyName}</div>
                 </div>
                 {docType !== 'recibo_cliente' && (
                     <div>
                         <div className="h-16 mb-2 flex items-end">{secondSignature && <img src={secondSignature} className="max-h-full" />}</div>
                         <div className="border-t border-slate-800 pt-2 font-bold text-xs uppercase">{docType === 'recibo_func' ? 'Assinatura Funcionário' : 'Assinatura Cliente'}</div>
                     </div>
                 )}
            </div>
            
            <div className="mt-auto text-center pt-8 text-[10px] text-slate-400 border-t border-slate-100">
                <p>{formData.companyName} • Contacto: {formData.companyPhone} • {formData.companyAddress}</p>
                <p className="mt-1 uppercase tracking-tighter">Este documento é um comprovativo de serviço para uso interno e informativo.</p>
            </div>
        </div>
     );
  };

  if (showPreview) {
      return (
          <div className="fixed inset-0 bg-slate-900 z-[300] flex flex-col">
              <div className="bg-slate-800 p-4 flex flex-col md:flex-row justify-between items-center border-b border-slate-700 gap-4 no-print">
                  <button onClick={() => setShowPreview(false)} className="text-slate-300 flex items-center hover:text-white font-bold"><X size={20} className="mr-2"/> SAIR</button>
                  
                  <div className="flex flex-wrap justify-center gap-6">
                      <div className="flex items-center gap-2">
                          <ZoomIn size={16} className="text-blue-400" />
                          <input type="range" min="0.5" max="1.5" step="0.05" value={printScale} onChange={e => setPrintScale(parseFloat(e.target.value))} className="w-24 accent-blue-500" />
                          <span className="text-white text-xs font-bold">{(printScale * 100).toFixed(0)}%</span>
                      </div>
                      <div className="flex items-center gap-2">
                          <MoveVertical size={16} className="text-emerald-400" />
                          <input type="range" min="-50" max="100" value={marginTop} onChange={e => setMarginTop(parseInt(e.target.value))} className="w-24 accent-emerald-500" />
                          <span className="text-white text-xs font-bold">{marginTop}mm</span>
                      </div>
                      <div className="flex items-center gap-2">
                          <MoveHorizontal size={16} className="text-amber-400" />
                          <input type="range" min="-50" max="50" value={marginLeft} onChange={e => setMarginLeft(parseInt(e.target.value))} className="w-24 accent-amber-500" />
                          <span className="text-white text-xs font-bold">{marginLeft}mm</span>
                      </div>
                      <button onClick={() => { setPrintScale(1); setMarginTop(0); setMarginLeft(0); }} className="p-2 text-slate-400 hover:text-white"><RotateCcw size={18}/></button>
                  </div>

                  <div className="flex gap-2">
                      <button 
                        onClick={handleSendToPortal} 
                        disabled={isSending || !formData.portalTargetId}
                        className="bg-emerald-600 text-white px-6 py-2.5 rounded-xl font-black hover:bg-emerald-700 shadow-xl flex items-center disabled:opacity-50"
                      >
                         {isSending ? <Loader2 className="animate-spin mr-2" size={18}/> : <Send size={18} className="mr-2"/>}
                         ENVIAR PORTAL
                      </button>
                      <button onClick={() => window.print()} className="bg-blue-600 text-white px-8 py-2.5 rounded-xl font-black hover:bg-blue-700 shadow-xl flex items-center"><Printer size={20} className="mr-2"/> IMPRIMIR</button>
                  </div>
              </div>
              <div className="flex-1 overflow-auto p-4 md:p-12 flex justify-center items-start">
                  {renderDocument()}
              </div>
          </div>
      );
  }

  return (
    <div className="space-y-6 no-print">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-black text-slate-800">Documentação e Contratos</h2>
        <div className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-[10px] font-black uppercase border border-blue-100 flex items-center gap-2">
            <FileText size={14}/> Gestão de Documentos Seagora
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border shadow-sm h-fit">
            <p className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-widest">Selecionar Modelo</p>
            <div className="grid grid-cols-2 gap-2 mb-8">
                {[
                    {id: 'termo', label: 'Termo'},
                    {id: 'recibo_cliente', label: 'Recibo Cli.'},
                    {id: 'recibo_func', label: 'Recibo Func.'},
                    {id: 'despesa', label: 'Despesa'},
                    {id: 'contrato_cliente', label: 'Contrato Cli.'},
                    {id: 'contrato_func', label: 'Contrato Func.'}
                ].map(type => (
                    <button 
                        key={type.id} 
                        onClick={() => setDocType(type.id as any)} 
                        className={`py-2.5 text-[9px] font-black uppercase rounded-xl border transition-all ${docType === type.id ? 'bg-slate-900 text-white shadow-lg border-slate-900' : 'bg-slate-50 border-slate-100 hover:bg-slate-100'}`}
                    >
                        {type.label}
                    </button>
                ))}
            </div>
            
            <p className="text-[10px] font-black text-slate-400 uppercase mb-4 tracking-widest">Informações Variáveis</p>
            {renderForm()}
            
            <button onClick={() => setShowPreview(true)} className="w-full bg-blue-600 text-white py-4 rounded-2xl mt-8 font-black flex items-center justify-center hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/20 active:scale-95 text-[10px] uppercase tracking-widest">
                <Eye size={18} className="mr-2" /> AJUSTAR E ENVIAR
            </button>
        </div>
        
        <div className="lg:col-span-2 bg-slate-100/50 rounded-[2.5rem] p-8 flex justify-center overflow-hidden h-[800px] shadow-inner border-2 border-dashed border-slate-200">
            <div className="scale-[0.55] origin-top">
                {renderDocument()}
            </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDocuments;
