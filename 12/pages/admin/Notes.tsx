
import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { DailyNote, UserRole } from '../../types';
import { Plus, Search, Calendar, User, Save, Trash, Image as ImageIcon, Eraser, X, ChevronRight, PenTool, GripHorizontal, Printer, ArrowLeft, Download } from 'lucide-react';
import { LOGO_RS_CLEANING } from '../../constants/brand';

// Canvas Component for Drawing
const NoteCanvas: React.FC<{ 
    initialData: string | null;
    onSave: (data: string | null) => void;
}> = ({ initialData, onSave }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const isDrawingRef = useRef(false);

    // Initialize/Load Canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // White background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Load existing image if any
        if (initialData) {
            const img = new Image();
            img.onload = () => {
                // Draw image stretching to current canvas resolution to fit properly
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            };
            img.src = initialData;
        }
    }, [initialData]);

    const getCoordinates = (e: MouseEvent | TouchEvent, canvas: HTMLCanvasElement) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        let clientX, clientY;

        if (window.TouchEvent && e instanceof TouchEvent) {
             if (e.touches.length > 0) {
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

        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    };

    const startDrawing = (e: any) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        // Prevent scrolling on touch
        if (e.type === 'touchstart') document.body.style.overflow = 'hidden';

        isDrawingRef.current = true;
        setIsDrawing(true);
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#000';
            const coords = getCoordinates(e.nativeEvent || e, canvas);
            if (coords) {
                ctx.beginPath();
                ctx.moveTo(coords.x, coords.y);
            }
        }
    };

    const draw = (e: any) => {
        if (!isDrawingRef.current) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (ctx) {
            const coords = getCoordinates(e.nativeEvent || e, canvas);
            if (coords) {
                ctx.lineTo(coords.x, coords.y);
                ctx.stroke();
            }
        }
    };

    const stopDrawing = () => {
        document.body.style.overflow = 'auto'; // Re-enable scroll
        isDrawingRef.current = false;
        setIsDrawing(false);
        if (canvasRef.current) {
            onSave(canvasRef.current.toDataURL('image/png'));
        }
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            onSave(null);
        }
    };

    return (
        <div 
            className="border border-slate-300 rounded bg-white overflow-hidden relative resize-y shadow-inner" 
            style={{ height: '600px', minHeight: '400px' }}
        >
            <div className="absolute top-2 right-2 z-10">
                <button onClick={clearCanvas} type="button" className="p-2 bg-red-100 text-red-600 rounded-full hover:bg-red-200 shadow-sm transition" title="Limpar desenho">
                    <Eraser size={20} />
                </button>
            </div>
            <canvas
                ref={canvasRef}
                width={800}
                height={1000}
                className="w-full h-full touch-none cursor-crosshair block"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
            />
            {/* Resize Handle Indicator */}
            <div className="absolute bottom-1 right-1 pointer-events-none text-slate-400 bg-white/80 rounded p-1 backdrop-blur-sm">
                <GripHorizontal size={24} />
            </div>
        </div>
    );
};

const AdminNotes: React.FC = () => {
  const { dailyNotes, users, addDailyNote, updateDailyNote, deleteDailyNote } = useApp();
  const [view, setView] = useState<'list' | 'editor'>('list');
  const [isPrinting, setIsPrinting] = useState(false);
  
  // Search/Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Editor State
  const [currentNote, setCurrentNote] = useState<Partial<DailyNote>>({
      id: '',
      date: new Date().toISOString().split('T')[0],
      textContent: '',
      sketchContent: null,
      clientId: '',
      attachments: []
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Helper to generate UUID
  const generateUUID = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      try { return crypto.randomUUID(); } catch (e) {}
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
    });
  };

  const handleCreateNew = () => {
      setCurrentNote({
          id: generateUUID(),
          date: new Date().toISOString().split('T')[0],
          textContent: '',
          sketchContent: null,
          clientId: '',
          attachments: []
      });
      setView('editor');
      setIsPrinting(false);
  };

  const handleEdit = (note: DailyNote) => {
      setCurrentNote({ ...note });
      setView('editor');
      setIsPrinting(false);
  };

  const handleSave = async () => {
      setIsSubmitting(true);
      
      const noteToSave = {
          ...currentNote,
          id: currentNote.id || generateUUID(),
          attachments: currentNote.attachments || [],
          clientId: (currentNote.clientId && currentNote.clientId.trim() !== '') ? currentNote.clientId : null
      } as DailyNote;

      // Check if updating or creating
      const exists = dailyNotes.find(n => n.id === noteToSave.id);
      let success = false;
      
      if (exists) {
          success = await updateDailyNote(noteToSave);
      } else {
          success = await addDailyNote(noteToSave);
      }

      setIsSubmitting(false);
      if (success) {
          setView('list');
      }
  };

  const handleDelete = async (id: string, e?: React.MouseEvent) => {
      // Prevent opening the note if clicking delete from list view
      if (e) {
          e.stopPropagation();
      }

      if (window.confirm("ATENÇÃO: Deseja apagar esta nota permanentemente?")) {
          setDeletingId(id);
          // Verify ID
          if (id && id.trim() !== '') {
             const success = await deleteDailyNote(id);
             if (success) {
                 if (view === 'editor') setView('list');
             }
          } else {
              // Just a draft, return to list
              setView('list');
          }
          setDeletingId(null);
      }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          
          if (file.size > 2 * 1024 * 1024) {
              alert("Ficheiro muito grande (Máx 2MB).");
              return;
          }

          const reader = new FileReader();
          reader.onload = (ev) => {
              if (ev.target?.result) {
                  const newAtt = {
                      name: file.name,
                      type: file.type,
                      data: ev.target.result as string
                  };
                  setCurrentNote(prev => ({
                      ...prev,
                      attachments: [...(prev.attachments || []), newAtt]
                  }));
              }
          };
          reader.readAsDataURL(file);
      }
  };

  const removeAttachment = (index: number) => {
      const newAtts = [...(currentNote.attachments || [])];
      newAtts.splice(index, 1);
      setCurrentNote({ ...currentNote, attachments: newAtts });
  };

  const getClientName = (id?: string | null) => {
      if (!id) return '';
      return users.find(u => u.id === id)?.name || '';
  };

  const handlePrint = () => {
      setTimeout(() => {
          window.print();
      }, 300);
      alert("A janela de impressão será aberta.\n\nPara SALVAR COMO PDF:\n1. No campo 'Destino', selecione 'Salvar como PDF'.\n2. Clique em 'Salvar'.");
  };

  // Filter Logic
  const filteredNotes = dailyNotes.filter(n => {
      // Date Filter
      if (filterDate && n.date !== filterDate) return false;
      
      // Text Search (Client or Date Content)
      if (searchTerm) {
          const term = searchTerm.toLowerCase();
          const clientName = getClientName(n.clientId).toLowerCase();
          const dateMatch = n.date.includes(term);
          
          return clientName.includes(term) || dateMatch;
      }
      return true;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // RENDER PRINT VIEW (A4 Layout)
  if (isPrinting) {
      const clientName = getClientName(currentNote.clientId);
      const dateFormatted = new Date(currentNote.date || '').toLocaleDateString('pt-PT', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

      return (
          <div className="bg-slate-200 min-h-screen p-4 flex flex-col items-center">
              <div className="w-full max-w-4xl flex justify-between items-center mb-6 no-print">
                  <button onClick={() => setIsPrinting(false)} className="flex items-center text-slate-700 bg-white px-4 py-2 rounded shadow hover:bg-slate-50">
                      <ArrowLeft size={18} className="mr-2" /> Voltar ao Editor
                  </button>
                  <button onClick={handlePrint} className="flex items-center text-white bg-slate-800 px-6 py-2 rounded shadow hover:bg-slate-700">
                      <Printer size={18} className="mr-2" /> Imprimir / Salvar PDF
                  </button>
              </div>

              {/* A4 Container */}
              <div id="print-container" className="bg-white w-[210mm] min-h-[297mm] p-[20mm] shadow-xl text-slate-900 font-sans print:shadow-none print:m-0 print:w-full">
                  
                  {/* Header */}
                  <div className="flex justify-between items-start border-b-2 border-slate-800 pb-6 mb-8">
                      <div className="h-16">
                          <img src={LOGO_RS_CLEANING} alt="Logo Seagora" className="h-full w-auto object-contain" />
                          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-2">Relatório Diário de Serviço</p>
                      </div>
                      <div className="text-right pt-4">
                          <p className="text-sm font-medium">{dateFormatted}</p>
                          <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-widest">ID: {currentNote.id?.substring(0,8).toUpperCase()}</p>
                      </div>
                  </div>

                  {/* Info Block */}
                  <div className="bg-slate-50 p-4 border border-slate-100 mb-8 flex justify-between">
                      <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Cliente / Local</p>
                          <p className="text-lg font-semibold">{clientName || 'Cliente Geral / Não Especificado'}</p>
                      </div>
                      <div className="text-right">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Data do Registo</p>
                          <p className="text-lg font-semibold">{currentNote.date}</p>
                      </div>
                  </div>

                  {/* Content: Text */}
                  <div className="mb-8">
                      <h3 className="text-xs font-bold text-slate-900 uppercase border-b border-slate-200 pb-2 mb-4 flex items-center">
                          <PenTool size={14} className="mr-2"/> Notas de Texto
                      </h3>
                      <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed text-justify">
                          {currentNote.textContent || 'Nenhuma nota de texto registada.'}
                      </div>
                  </div>

                  {/* Content: Sketch */}
                  {currentNote.sketchContent && (
                      <div className="mb-8 break-inside-avoid">
                          <h3 className="text-xs font-bold text-slate-900 uppercase border-b border-slate-200 pb-2 mb-4 flex items-center">
                              <PenTool size={14} className="mr-2"/> Esboço / Desenho Técnico
                          </h3>
                          <div className="border border-slate-200 p-2 flex justify-center bg-white">
                              <img src={currentNote.sketchContent} alt="Esboço" className="max-w-full max-h-[100mm] object-contain" />
                          </div>
                      </div>
                  )}

                  {/* Content: Attachments */}
                  {currentNote.attachments && currentNote.attachments.length > 0 && (
                      <div className="mb-8 break-inside-avoid">
                          <h3 className="text-xs font-bold text-slate-900 uppercase border-b border-slate-200 pb-2 mb-4 flex items-center">
                              <ImageIcon size={14} className="mr-2"/> Anexos ({currentNote.attachments.length})
                          </h3>
                          <div className="grid grid-cols-2 gap-4">
                              {currentNote.attachments.map((att, idx) => (
                                  <div key={idx} className="border border-slate-100 p-2 break-inside-avoid">
                                      {att.type.startsWith('image/') ? (
                                          <img src={att.data} alt={`Anexo ${idx+1}`} className="w-full h-48 object-cover" />
                                      ) : (
                                          <div className="w-full h-24 bg-slate-50 flex items-center justify-center text-slate-400 text-xs">
                                              Documento PDF (Não pré-visualizável na impressão)
                                          </div>
                                      )}
                                      <p className="text-[10px] text-slate-500 mt-2 truncate">{att.name}</p>
                                  </div>
                              ))}
                          </div>
                      </div>
                  )}

                  {/* Footer */}
                  <div className="mt-auto pt-8 border-t border-slate-200 text-center">
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest">RS Cleaning Services</p>
                  </div>
              </div>
          </div>
      );
  }

  // MAIN EDITOR VIEW
  if (view === 'editor') {
      return (
          <div className="max-w-4xl mx-auto space-y-6 pb-20">
              <div className="flex justify-between items-center sticky top-0 bg-slate-50 py-4 z-20 border-b border-slate-200">
                  <h2 className="text-xl font-bold text-slate-800">
                      {dailyNotes.find(n => n.id === currentNote.id) ? 'Editar Nota' : 'Nova Nota'}
                  </h2>
                  <div className="flex space-x-2">
                      <button onClick={() => { setIsPrinting(true); }} className="px-4 py-2 bg-slate-800 text-white rounded text-sm hover:bg-slate-700 flex items-center">
                          <Printer size={16} className="mr-2" /> Imprimir
                      </button>
                      <button onClick={() => setView('list')} className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded text-sm">Cancelar</button>
                      <button onClick={handleSave} disabled={isSubmitting} className="bg-blue-600 text-white px-6 py-2 rounded flex items-center hover:bg-blue-700 disabled:opacity-50">
                          <Save size={18} className="mr-2" /> Guardar
                      </button>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Data</label>
                      <input 
                        type="date" 
                        className="w-full border border-slate-300 rounded p-2 text-sm bg-white text-black"
                        value={currentNote.date}
                        onChange={e => setCurrentNote({...currentNote, date: e.target.value})}
                      />
                  </div>
                  <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Cliente (Opcional)</label>
                      <select 
                        className="w-full border border-slate-300 rounded p-2 text-sm bg-white text-black"
                        value={currentNote.clientId || ''}
                        onChange={e => setCurrentNote({...currentNote, clientId: e.target.value})}
                      >
                          <option value="">Nenhum / Geral</option>
                          {users.filter(u => u.role === UserRole.CLIENT).map(u => (
                              <option key={u.id} value={u.id}>{u.name}</option>
                          ))}
                      </select>
                  </div>
              </div>

              <div className="bg-white p-4 rounded border border-slate-200 shadow-sm">
                  <label className="block text-xs font-medium text-slate-700 mb-2 flex items-center"><PenTool size={14} className="mr-1"/> Texto</label>
                  <textarea 
                    className="w-full h-40 border border-slate-300 rounded p-3 text-sm bg-slate-50 text-black focus:bg-white transition"
                    placeholder="Escreva as suas notas aqui..."
                    value={currentNote.textContent}
                    onChange={e => setCurrentNote({...currentNote, textContent: e.target.value})}
                  />
              </div>

              <div className="bg-white p-4 rounded border border-slate-200 shadow-sm">
                  <div className="flex justify-between items-center mb-2">
                      <label className="block text-xs font-medium text-slate-700 flex items-center"><PenTool size={14} className="mr-1"/> Desenho / Notas Manuais</label>
                      <span className="text-[10px] text-slate-400">Arraste o canto inferior direito para aumentar a área.</span>
                  </div>
                  <NoteCanvas 
                    initialData={currentNote.sketchContent || null}
                    onSave={(data) => setCurrentNote({...currentNote, sketchContent: data})}
                  />
              </div>

              <div className="bg-white p-4 rounded border border-slate-200 shadow-sm">
                  <div className="flex justify-between items-center mb-3">
                      <label className="block text-xs font-medium text-slate-700 flex items-center"><ImageIcon size={14} className="mr-1"/> Anexos</label>
                      <label className="cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1 rounded text-xs flex items-center">
                          <Plus size={12} className="mr-1" /> Adicionar
                          <input type="file" className="hidden" accept="image/*,.pdf" onChange={handleFileUpload} />
                      </label>
                  </div>
                  
                  {(!currentNote.attachments || currentNote.attachments.length === 0) && (
                      <p className="text-xs text-slate-400 italic text-center py-4">Sem anexos.</p>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {currentNote.attachments?.map((att, idx) => (
                          <div key={idx} className="relative group border border-slate-200 rounded overflow-hidden bg-slate-50">
                              <button onClick={() => removeAttachment(idx)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition z-10">
                                  <X size={12} />
                              </button>
                              {att.type.startsWith('image/') ? (
                                  <img src={att.data} alt="Anexo" className="w-full h-24 object-cover" />
                              ) : (
                                  <div className="w-full h-24 flex items-center justify-center bg-slate-200 text-slate-500 text-xs font-medium">
                                      PDF
                                  </div>
                              )}
                              <p className="text-[10px] p-1 truncate text-slate-600 bg-white border-t border-slate-100">{att.name}</p>
                          </div>
                      ))}
                  </div>
              </div>
              
              <div className="pt-6">
                  <button 
                    type="button" 
                    onClick={() => currentNote.id && handleDelete(currentNote.id)} 
                    className="text-red-500 text-xs flex items-center hover:underline bg-red-50 p-3 rounded w-full justify-center sm:w-auto"
                    disabled={deletingId === currentNote.id}
                  >
                      <Trash size={14} className="mr-2" /> 
                      {deletingId === currentNote.id ? 'A apagar...' : 'Apagar esta nota permanentemente'}
                  </button>
              </div>
          </div>
      );
  }

  // LIST VIEW
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Notas Diárias</h2>
        <button onClick={handleCreateNew} className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700">
          <Plus size={16} className="mr-2" /> Nova Nota
        </button>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search size={18} className="text-slate-400" />
              </div>
              <input 
                  type="text" 
                  placeholder="Pesquisar por cliente..." 
                  className="pl-10 w-full border border-slate-300 rounded-md py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-800"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
              />
          </div>
          <div>
              <input 
                  type="date" 
                  className="w-full border border-slate-300 rounded-md py-2 px-3 text-sm bg-white text-slate-800"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
              />
          </div>
          {(searchTerm || filterDate) && (
              <button onClick={() => { setSearchTerm(''); setFilterDate(''); }} className="text-red-500 text-xs hover:underline whitespace-nowrap">
                  Limpar
              </button>
          )}
      </div>

      <div className="space-y-3">
          {filteredNotes.length === 0 ? (
              <div className="text-center py-12 text-slate-400 bg-white rounded-lg border border-slate-200 border-dashed">
                  <p>Nenhuma nota encontrada.</p>
              </div>
          ) : (
              filteredNotes.map(note => (
                  <div key={note.id} onClick={() => handleEdit(note)} className="bg-white p-4 rounded-lg shadow-sm border border-slate-200 hover:bg-slate-50 cursor-pointer transition flex justify-between items-center group">
                      <div className="flex items-start flex-1 overflow-hidden">
                          <div className="bg-blue-100 text-blue-600 p-3 rounded-lg mr-4 flex flex-col items-center min-w-[60px] flex-shrink-0">
                              <span className="text-xs font-bold uppercase">{new Date(note.date).toLocaleString('default', { month: 'short' })}</span>
                              <span className="text-xl font-bold">{new Date(note.date).getDate()}</span>
                          </div>
                          <div className="min-w-0">
                              <div className="flex items-center space-x-2 mb-1">
                                  {note.clientId ? (
                                      <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold uppercase flex items-center whitespace-nowrap">
                                          <User size={10} className="mr-1" /> {getClientName(note.clientId)}
                                      </span>
                                  ) : (
                                      <span className="bg-slate-50 text-slate-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase whitespace-nowrap">Geral</span>
                                  )}
                                  {note.attachments && note.attachments.length > 0 && (
                                      <span className="text-slate-400 text-[10px] flex items-center whitespace-nowrap">
                                          <ImageIcon size={10} className="mr-1" /> {note.attachments.length}
                                      </span>
                                  )}
                              </div>
                              <p className="text-sm text-slate-600 line-clamp-2 pr-4">
                                  {note.textContent || <span className="italic text-slate-400">Nota desenhada...</span>}
                              </p>
                          </div>
                      </div>
                      
                      <div className="flex items-center flex-shrink-0 pl-2">
                          <button 
                            type="button"
                            onClick={(e) => handleDelete(note.id, e)}
                            disabled={deletingId === note.id}
                            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition mr-2"
                            title="Apagar Nota"
                          >
                              {deletingId === note.id ? <span className="animate-spin">C</span> : <Trash size={16} />}
                          </button>
                          <ChevronRight className="text-slate-300 group-hover:text-slate-500" />
                      </div>
                  </div>
              ))
          )}
      </div>
    </div>
  );
};

export default AdminNotes;
