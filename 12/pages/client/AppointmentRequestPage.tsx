
import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { AppointmentStatus, Appointment } from '../../types';
import { Home, User, Clock, CalendarCheck, Loader2, MapPin, BedDouble, ChevronLeft, Sparkles, Repeat, CheckCircle2, CalendarRange } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { format } from 'date-fns';

const AppointmentRequestPage: React.FC = () => {
  const { currentUser, addAppointment, addToast, alProperties } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const isALOwner = !!currentUser?.isAL;
  const [mode, setMode] = useState<'AL' | 'REGULAR'>(isALOwner ? 'AL' : 'REGULAR');

  const [formData, setFormData] = useState({ 
    title: '', 
    address: currentUser?.address || '', 
    propertyName: '',
    date: '', // Check-out
    checkInDate: format(new Date(), 'yyyy-MM-dd'),
    stayType: 'SIMPLE' as 'SIMPLE' | 'COMPLETE',
    intermediateCleaning: false,
    cleaningFrequency: 3,
    startTime: '09:00',
    endTime: '13:00',
    rooms: 0,
    notes: '',
    recurring: false,
    recurrenceType: 'WEEKLY' as 'DAILY' | 'WEEKLY' | 'CUSTOM_INTERVAL' | 'SPECIFIC_WEEKDAYS',
    recurringEndDate: ''
  });

  useEffect(() => {
      if (location.state?.title) {
          setFormData(prev => ({ 
              ...prev, 
              title: `Execução Orç.: ${location.state.title}`,
              notes: `Agendamento automático referente ao orçamento aceite.`
          }));
          setMode('REGULAR');
      }
  }, [location.state]);

  const [selectedRooms, setSelectedRooms] = useState<string[]>([]);

  const myProperties = useMemo(() => {
    return alProperties.filter(p => String(p.clientId) === String(currentUser?.id));
  }, [alProperties, currentUser]);

  const selectedPropObj = useMemo(() => {
    return myProperties.find(p => p.name === formData.propertyName);
  }, [myProperties, formData.propertyName]);

  const isHospedaria = selectedPropObj?.propertyType === 'HOSPEDARIA';
  const availableRooms = useMemo(() => {
    return selectedPropObj?.definedRooms ? selectedPropObj.definedRooms.split(',').map((r: string) => r.trim()) : [];
  }, [selectedPropObj]);

  useEffect(() => {
    if (!isALOwner && !location.state?.title) setMode('REGULAR');
  }, [isALOwner, location.state]);

  useEffect(() => {
    setSelectedRooms([]);
  }, [formData.propertyName]);

  const toggleRoom = (room: string) => {
    setSelectedRooms(prev => prev.includes(room) ? prev.filter(r => r !== room) : [...prev, room]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!currentUser?.id || !formData.date) {
          addToast("Atenção", "Preencha a data pretendida.", "warning");
          return;
      }

      if (mode === 'AL' && !formData.propertyName) {
          addToast("Atenção", "Selecione a propriedade.", "warning");
          return;
      }

      setIsSubmitting(true);
      try {
          let finalTitle = '';
          if (mode === 'AL') {
              if (isHospedaria && formData.stayType === 'SIMPLE') {
                  finalTitle = `${formData.propertyName} [${selectedRooms.join(', ')}]`;
              } else {
                  finalTitle = `Check-out: ${formData.propertyName}`;
              }
          } else {
              finalTitle = formData.title;
          }

          const finalAddress = mode === 'AL' ? `Propriedade ${formData.propertyName}` : formData.address;

          const appt: Appointment = {
              id: '',
              clientId: currentUser.id,
              clientName: currentUser.name,
              title: finalTitle,
              date: formData.date,
              checkInDate: formData.stayType === 'COMPLETE' ? formData.checkInDate : undefined,
              stayType: formData.stayType,
              intermediateCleaning: formData.intermediateCleaning,
              cleaningFrequency: formData.cleaningFrequency,
              startTime: formData.startTime,
              endTime: formData.endTime,
              status: AppointmentStatus.PENDING,
              value: 0,
              location: finalAddress,
              isALService: mode === 'AL',
              propertyName: formData.propertyName || undefined,
              rooms: mode === 'AL' && isHospedaria ? selectedRooms.length : (formData.rooms || undefined),
              notes: mode === 'AL' && isHospedaria ? `Quartos: ${selectedRooms.join(', ')}. ${formData.notes}` : formData.notes,
              recurring: formData.recurring,
              recurrenceType: formData.recurrenceType,
              recurringEndDate: formData.recurringEndDate || undefined
          };

          const success = await addAppointment(appt);
          if (success) { 
              addToast("Pedido Enviado", "O serviço foi agendado e aguarda aprovação da Seagora.", "success"); 
              navigate('/dashboard');
          } else {
              addToast("Erro no Servidor", "Não foi possível gravar o agendamento. Verifique a sua ligação.", "error");
          }
      } catch (err) { 
          addToast("Erro", "Falha ao processar o pedido. Tente novamente.", "error"); 
      } finally { 
          setIsSubmitting(false); 
      }
  };

  return (
    <div className="max-w-4xl mx-auto pb-20 animate-in slide-in-from-bottom-4 duration-500">
      <button onClick={() => navigate('/dashboard')} className="flex items-center text-slate-400 hover:text-slate-600 font-black text-[10px] uppercase tracking-widest mb-8 transition-colors group">
          <ChevronLeft size={16} className="mr-1 group-hover:-translate-x-1 transition-transform" /> Painel de Cliente
      </button>

      <form onSubmit={handleSubmit} className="bg-white rounded-[3rem] shadow-premium border border-slate-100 overflow-hidden">
          <div className="bg-slate-900 p-12 text-center text-white relative">
              <div className="absolute top-0 left-0 w-full h-full bg-blue-600/10 backdrop-blur-3xl"></div>
              <div className="relative z-10">
                  <div className="w-16 h-16 bg-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl ring-8 ring-blue-600/20"><CalendarCheck size={32} /></div>
                  <h2 className="text-3xl font-black uppercase tracking-tight">Novo Agendamento</h2>
                  <p className="text-blue-400 text-[10px] uppercase font-black tracking-[0.2em] mt-2">
                    {currentUser?.name.toUpperCase()}
                  </p>
              </div>
          </div>

          <div className="p-8 md:p-12 space-y-10">
              {isALOwner && !location.state?.title && (
                <div className="flex justify-center">
                    <div className="bg-slate-100 p-1.5 rounded-2xl flex w-full max-w-sm border border-slate-200 shadow-inner">
                        <button type="button" onClick={() => setMode('AL')} className={`flex-1 py-3.5 rounded-xl font-black text-[10px] uppercase transition-all flex items-center justify-center gap-2 ${mode === 'AL' ? 'bg-white text-amber-600 shadow-md ring-1 ring-amber-100' : 'text-slate-400 hover:text-slate-600'}`}>
                            <Home size={14}/> AL
                        </button>
                        <button type="button" onClick={() => setMode('REGULAR')} className={`flex-1 py-3.5 rounded-xl font-black text-[10px] uppercase transition-all flex items-center justify-center gap-2 ${mode === 'REGULAR' ? 'bg-white text-blue-600 shadow-md ring-1 ring-blue-100' : 'text-slate-400'}`}>
                            <User size={14}/> Particular
                        </button>
                    </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-8">
                      <h3 className={`text-[10px] font-black uppercase border-b pb-2 flex items-center ${mode === 'AL' ? 'text-amber-600 border-amber-100' : 'text-blue-600 border-blue-100'}`}>
                        <MapPin size={14} className="mr-2" /> Onde e O Quê?
                      </h3>
                      
                      {mode === 'AL' ? (
                          <div className="space-y-6 animate-in slide-in-from-left-2">
                              <div>
                                  <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-1 tracking-widest">Escolher Propriedade AL</label>
                                  <select className="w-full border border-slate-200 rounded-2xl p-4 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-amber-500 transition-all" value={formData.propertyName} onChange={e => setFormData({...formData, propertyName: e.target.value})} required>
                                      <option value="">-- Selecione a Casa --</option>
                                      {myProperties.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                                  </select>
                              </div>

                              <div className="bg-amber-50 p-6 rounded-[2rem] border-2 border-amber-100 space-y-6">
                                  <div className="flex items-center gap-3 border-b border-amber-100 pb-3">
                                      <CalendarRange className="text-amber-600" size={18}/>
                                      <h4 className="text-[9px] font-black uppercase text-amber-800 tracking-widest">Modelo de Estadia</h4>
                                  </div>
                                  
                                  <div className="grid grid-cols-2 gap-2">
                                      <button type="button" onClick={() => setFormData({...formData, stayType: 'SIMPLE'})} className={`py-3 rounded-xl text-[9px] font-black uppercase transition-all border ${formData.stayType === 'SIMPLE' ? 'bg-amber-600 text-white border-amber-600 shadow-md' : 'bg-white text-amber-600 border-amber-200'}`}>Apenas Check-out</button>
                                      <button type="button" onClick={() => setFormData({...formData, stayType: 'COMPLETE'})} className={`py-3 rounded-xl text-[9px] font-black uppercase transition-all border ${formData.stayType === 'COMPLETE' ? 'bg-amber-600 text-white border-amber-600 shadow-md' : 'bg-white text-amber-600 border-amber-200'}`}>Check-in e Out</button>
                                  </div>

                                  {formData.stayType === 'COMPLETE' && (
                                      <div className="space-y-5 animate-in slide-in-from-top-2">
                                          <div>
                                              <label className="block text-[8px] font-black uppercase text-amber-600 mb-1">Data de Check-in</label>
                                              <input type="date" className="w-full border border-amber-200 rounded-xl p-3 bg-white font-bold" value={formData.checkInDate} onChange={e => setFormData({...formData, checkInDate: e.target.value})} />
                                          </div>

                                          <label className="flex items-center gap-3 cursor-pointer group bg-white p-4 rounded-xl border border-amber-200">
                                              <input type="checkbox" checked={formData.intermediateCleaning} onChange={e => setFormData({...formData, intermediateCleaning: e.target.checked})} className="w-5 h-5 accent-amber-600" />
                                              <div>
                                                  <p className="text-[9px] font-black uppercase text-slate-800">Limpezas Intermédias</p>
                                                  <p className="text-[8px] text-slate-400 font-bold uppercase">Gerar limpezas automáticas</p>
                                              </div>
                                          </label>

                                          {formData.intermediateCleaning && (
                                              <div className="bg-white/50 p-4 rounded-xl border border-amber-100">
                                                  <label className="block text-[8px] font-black uppercase text-amber-600 mb-2">Frequência (Dias)</label>
                                                  <input type="range" min="1" max="15" step="1" className="w-full accent-amber-600" value={formData.cleaningFrequency} onChange={e => setFormData({...formData, cleaningFrequency: parseInt(e.target.value)})} />
                                                  <p className="text-center font-black text-amber-600 text-xs mt-2">A cada {formData.cleaningFrequency} dias</p>
                                              </div>
                                          )}
                                      </div>
                                  )}
                              </div>

                              {isHospedaria && formData.stayType === 'SIMPLE' && availableRooms.length > 0 && (
                                  <div className="bg-amber-50/50 p-6 rounded-[2rem] border-2 border-amber-100 space-y-4 animate-in zoom-in-95 duration-300">
                                      <label className="text-[10px] font-black uppercase text-amber-600 tracking-widest flex items-center gap-2"><BedDouble size={16}/> Quartos a Limpar</label>
                                      <div className="flex flex-wrap gap-2">
                                          {availableRooms.map((room: string) => (
                                              <button 
                                                key={room} 
                                                type="button" 
                                                onClick={() => toggleRoom(room)} 
                                                className={`px-4 py-2.5 rounded-xl border-2 font-black text-[9px] uppercase transition-all flex items-center gap-2 ${selectedRooms.includes(room) ? 'bg-amber-500 text-white border-amber-500 shadow-md' : 'bg-white text-slate-400 border-slate-200 hover:border-amber-300'}`}
                                              >
                                                  {selectedRooms.includes(room) && <CheckCircle2 size={12}/>} {room}
                                              </button>
                                          ))}
                                      </div>
                                  </div>
                              )}
                          </div>
                      ) : (
                          <div className="space-y-4 animate-in slide-in-from-left-2">
                              <div>
                                  <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-1 tracking-widest">Título do Serviço</label>
                                  <input type="text" required placeholder="Ex: Limpeza Semanal" className="w-full border border-slate-200 rounded-2xl p-4 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
                              </div>
                              <div>
                                  <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-1 tracking-widest">Morada do Local</label>
                                  <input type="text" required className="w-full border border-slate-200 rounded-2xl p-4 bg-slate-50 font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
                              </div>
                          </div>
                      )}
                  </div>

                  <div className="space-y-6">
                      <h3 className="text-[10px] font-black uppercase text-slate-400 border-b pb-2 flex items-center mb-4"><Clock size={14} className="mr-2" /> Quando?</h3>
                      <div className="space-y-4">
                          <div>
                              <label className="block text-[9px] font-black uppercase text-slate-400 mb-2 ml-1 tracking-widest">Data {formData.stayType === 'COMPLETE' ? 'de Saída' : 'do Serviço'}</label>
                              <input type="date" required className="w-full border border-slate-200 rounded-2xl p-4 bg-white font-black text-blue-600 text-lg shadow-sm focus:ring-2 focus:ring-blue-500 outline-none" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="text-[9px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Hora Início</label>
                                  <input type="time" className="w-full border border-slate-200 rounded-2xl p-4 bg-slate-50 font-bold focus:ring-2 focus:ring-blue-500 outline-none" value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})} />
                              </div>
                              <div>
                                  <label className="text-[9px] font-black text-slate-400 uppercase mb-2 block tracking-widest">Previsão Fim</label>
                                  <input type="time" className="w-full border border-slate-200 rounded-2xl p-4 bg-slate-50 font-bold focus:ring-2 focus:ring-blue-500 outline-none" value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})} />
                              </div>
                          </div>
                      </div>

                      <div className="pt-6 border-t border-slate-100">
                          <div className="flex items-center gap-2 mb-3">
                              <Sparkles size={14} className="text-blue-500" />
                              <label className="block text-[9px] font-black uppercase text-slate-400 tracking-widest">Notas Extras</label>
                          </div>
                          <textarea 
                            className="w-full border border-slate-200 rounded-2xl p-6 bg-slate-50 font-medium h-32 resize-none focus:ring-2 focus:ring-blue-500 outline-none transition-all shadow-inner" 
                            value={formData.notes} 
                            onChange={e => setFormData({...formData, notes: e.target.value})} 
                            placeholder="Chaves, acessos, animais ou focos de limpeza..." 
                          />
                      </div>
                  </div>
              </div>

              <div className="pt-10">
                  <button type="submit" disabled={isSubmitting} className={`w-full py-5 text-white rounded-2xl font-black text-xs uppercase shadow-xl transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-50 ${mode === 'AL' ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'}`}>
                      {isSubmitting ? <Loader2 className="animate-spin" size={20}/> : <CalendarCheck size={20}/>}
                      {isSubmitting ? 'A GUARDAR PEDIDO...' : 'SUBMETER AGENDAMENTO'}
                  </button>
              </div>
          </div>
      </form>
    </div>
  );
};

export default AppointmentRequestPage;
