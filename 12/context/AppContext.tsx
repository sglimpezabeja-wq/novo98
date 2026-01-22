import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { User, Appointment, Transaction, TimeEntry, UserRole, AppointmentStatus, TransactionType, ChatMessage, Notification, AppDocument, DailyNote, Quote, QuoteStatus, QuoteRequest, VacationRequest, EmployeeBalance, VacationStatus } from '../types';
import { supabase } from '../lib/supabase';
import { addDays, differenceInMinutes, format } from 'date-fns';
import ICAL from 'ical.js';

interface AppContextType {
  currentUser: User | null;
  users: User[];
  appointments: Appointment[];
  finance: Transaction[];
  quotes: Quote[];
  quoteRequests: QuoteRequest[];
  timeEntries: TimeEntry[];
  messages: ChatMessage[];
  notifications: Notification[];
  documents: AppDocument[];
  dailyNotes: DailyNote[];
  vacationRequests: VacationRequest[];
  employeeBalances: EmployeeBalance[];
  alProperties: any[];
  alCheckouts: any[];
  alLaundry: any[];
  alRates: any[];
  toasts: any[];
  icalEvents: any[];
  icalCancellations: any[];
  login: (email: string, pass: string, remember?: boolean) => Promise<{success: boolean, error?: string}>;
  logout: () => void;
  addUser: (user: Partial<User>) => Promise<{success: boolean, error?: string}>;
  updateUser: (user: User) => Promise<{success: boolean, error?: string}>;
  deleteUser: (id: string) => Promise<void>;
  toggleUserStatus: (id: string, active: boolean) => Promise<boolean>;
  addAppointment: (appt: Appointment) => Promise<boolean>;
  updateAppointment: (appt: Appointment) => Promise<boolean>;
  updateAppointmentSeries: (appt: Appointment, mode: 'SINGLE' | 'ALL' | 'FUTURE', referenceDate?: string) => Promise<boolean>;
  deleteAppointment: (id: string, seriesMode?: 'SINGLE' | 'ALL' | 'FUTURE') => Promise<boolean>;
  addTransaction: (trans: Transaction) => Promise<boolean>;
  updateTransaction: (trans: Transaction) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<void>;
  addQuote: (quote: Quote) => Promise<boolean>;
  updateQuote: (quote: Quote) => Promise<boolean>;
  acceptQuote: (quote: Quote) => Promise<boolean>;
  declineQuote: (quote: Quote) => Promise<boolean>;
  deleteQuote: (id: string) => Promise<boolean>;
  addQuoteRequest: (req: QuoteRequest) => Promise<boolean>;
  deleteQuoteRequest: (id: string) => Promise<boolean>;
  updateQuoteRequest: (req: QuoteRequest) => Promise<boolean>;
  addVacationRequest: (req: Partial<VacationRequest>) => Promise<boolean>;
  updateVacationRequest: (req: VacationRequest) => Promise<boolean>;
  deleteVacationRequest: (id: string) => Promise<boolean>;
  updateEmployeeBalance: (bal: EmployeeBalance) => Promise<boolean>;
  clockIn: (employeeId: string, serviceType?: 'REGULAR' | 'AL' | 'LAUNDRY', propertyName?: string, lat?: number, lng?: number, appointmentId?: string) => Promise<{success: boolean, error?: string, offline?: boolean}>;
  clockOut: (employeeId: string, data: { notes?: string, rooms?: number, lat?: number, lng?: number, photos?: string[], alData?: any, additionalAppointmentIds?: string[] }) => Promise<{success: boolean, error?: string, offline?: boolean}>;
  addTimeEntry: (entry: Partial<TimeEntry>) => Promise<boolean>;
  updateTimeEntry: (entry: TimeEntry) => Promise<boolean>;
  deleteTimeEntry: (id: string) => Promise<boolean>;
  addMessage: (text: string, receiverId: string, image?: string) => Promise<void>;
  deleteMessage: (id: string) => Promise<boolean>;
  markMessagesAsRead: (senderId: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  addDocument: (doc: AppDocument) => Promise<boolean>;
  deleteDocument: (id: string) => Promise<void>;
  addDailyNote: (note: DailyNote) => Promise<boolean>;
  updateDailyNote: (note: DailyNote) => Promise<boolean>;
  deleteDailyNote: (id: string) => Promise<boolean>;
  updateProperty: (id: string, updates: any) => Promise<boolean>;
  refreshALData: () => Promise<void>;
  syncIcal: (propertyName: string, links: any[]) => Promise<{success: boolean, imported: number, canceled: number, error?: string}>;
  syncAllCalendars: () => Promise<{success: boolean, totalImported: number, totalCanceled: number}>;
  dismissIcalEvent: (uid: string) => void;
  dismissIcalCancellation: (uid: string) => void;
  addToast: (title: string, message: any, type?: string) => void;
  removeToast: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const idToStr = (id: any): string => {
    if (id === null || id === undefined) return '';
    const s = String(id).trim();
    return (s === 'null' || s === 'undefined' || s === '') ? '' : s;
};

const mapStatus = (s: string): AppointmentStatus => {
    const val = (s || '').toLowerCase();
    if (val === 'pendente' || val === 'pending') return AppointmentStatus.PENDING;
    if (val === 'aprovado' || val === 'approved') return AppointmentStatus.APPROVED;
    if (val === 'concluido' || val === 'completed') return AppointmentStatus.COMPLETED;
    if (val === 'cancelado' || val === 'cancelled') return AppointmentStatus.CANCELLED;
    return AppointmentStatus.PENDING;
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => { 
      try { 
          const stored = localStorage.getItem('rs_cleaning_session'); 
          return stored ? JSON.parse(stored) : null; 
      } catch { return null; } 
  });
  const [users, setUsers] = useState<User[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [finance, setFinance] = useState<Transaction[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [quoteRequests, setQuoteRequests] = useState<QuoteRequest[]>([]);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [documents, setDocuments] = useState<AppDocument[]>([]);
  const [dailyNotes, setDailyNotes] = useState<DailyNote[]>([]);
  const [vacationRequests, setVacationRequests] = useState<VacationRequest[]>([]);
  const [employeeBalances, setEmployeeBalances] = useState<EmployeeBalance[]>([]);
  const [toasts, setToasts] = useState<any[]>([]);
  const [icalEvents, setIcalEvents] = useState<any[]>([]);
  const [icalCancellations, setIcalCancellations] = useState<any[]>([]);
  const [alProperties, setAlProperties] = useState<any[]>([]);
  const [alCheckouts, setAlCheckouts] = useState<any[]>([]);
  const [alLaundry, setAlLaundry] = useState<any[]>([]);
  const [alRates, setAlRates] = useState<any[]>([]);

  const [dismissedUids, setDismissedUids] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem('seagora_dismissed_uids');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch { return new Set(); }
  });

  const addToast = (title: string, message: any, type: string = 'info') => { 
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(p => [...p, { id, title, message: String(message), type }]); 
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 6000); 
  };
  const removeToast = (id: string) => setToasts(p => p.filter(t => t.id !== id));

  const mapUserFromDB = (u: any): User => ({ 
      id: idToStr(u.id), 
      name: u.name || 'Sem Nome', 
      email: (u.email || '').toLowerCase().trim(), 
      role: (u.role ? u.role.toUpperCase() : UserRole.CLIENT) as UserRole, 
      password: u.password, 
      hourlyRate: u.hourly_rate || 0, 
      phone: u.phone || '', 
      address: u.address || '', 
      nif: u.nif || '', 
      color: u.color || '#0ea5e9', 
      isAL: !!u.is_al,
      active: u.hasOwnProperty('active') ? !!u.active : true
  });

  const fetchData = useCallback(async () => {
    try {
      const { data: u, error: uErr } = await supabase.from('users').select('*'); 
      if (uErr) throw uErr;
      const mappedUsers = u ? u.map(mapUserFromDB) : [];
      setUsers(mappedUsers);
      
      const { data: a } = await supabase.from('appointments').select('*'); 
      setAppointments(a ? a.map(item => ({ 
          ...item, 
          id: idToStr(item.id), 
          clientId: idToStr(item.client_id), 
          clientName: item.client_name || mappedUsers.find(user => user.id === idToStr(item.client_id))?.name || 'Cliente Externo',
          employeeId: idToStr(item.employee_id),
          secondEmployeeId: idToStr(item.second_employee_id),
          thirdEmployeeId: idToStr(item.third_employee_id),
          fourthEmployeeId: idToStr(item.fourth_employee_id),
          status: mapStatus(item.status),
          isALService: !!item.is_al_service,
          propertyName: item.property_name,
          startTime: item.start_time,
          endTime: item.end_time,
          seriesId: item.series_id,
          stayType: item.stay_type,
          checkInDate: item.check_in_date,
          intermediateCleaning: !!item.intermediate_cleaning,
          cleaningFrequency: item.cleaning_frequency
      })) : []);

      const { data: q } = await supabase.from('quotes').select('*');
      setQuotes(q ? q.map(item => ({ 
          ...item, 
          id: idToStr(item.id), 
          clientId: idToStr(item.client_id),
          clientName: item.client_name, 
          hasIva: !!item.has_iva,      
          data: typeof item.data === 'string' ? JSON.parse(item.data) : item.data
      })) : []);

      const { data: qr } = await supabase.from('quote_requests').select('*'); 
      setQuoteRequests(qr ? qr.map(item => ({ ...item, id: idToStr(item.id), clientId: idToStr(item.client_id) })) : []);

      const { data: docs } = await supabase.from('documents').select('*');
      setDocuments(docs ? docs.map(d => ({
          id: idToStr(d.id),
          title: d.title,
          receiverId: idToStr(d.receiver_id),
          senderId: idToStr(d.sender_id),
          date: d.date,
          fileData: d.file_data,
          fileName: d.file_name,
          fileType: d.file_type
      })) : []);

      const { data: alp } = await supabase.from('al_properties').select('*'); 
      setAlProperties(alp ? alp.map(p => ({ 
          ...p, 
          id: idToStr(p.id), 
          clientId: idToStr(p.client_id),
          icalUrl: p.ical_url, 
          apiKey: p.api_key,
          propertyType: p.property_type,
          definedRooms: p.defined_rooms
      })) : []);
      
      const { data: t } = await supabase.from('transactions').select('*'); 
      setFinance(t ? t.map(item => ({ 
        ...item, 
        id: idToStr(item.id), 
        relatedUserId: idToStr(item.related_user_id), 
        relatedAppointmentId: idToStr(item.related_appointment_id),
        paymentMethod: item.payment_method,
        attachment: item.attachment,
        attachmentType: item.attachment_type
      })) : []);
      
      const { data: te } = await supabase.from('time_entries').select('*'); 
      setTimeEntries(te ? te.map(item => ({ 
          ...item, 
          id: idToStr(item.id), 
          employeeId: idToStr(item.employee_id), 
          appointmentId: idToStr(item.appointment_id),
          propertyName: item.property_name, 
          startTime: item.start_time, 
          endTime: item.end_time,
          serviceType: item.service_type,
          totalHours: item.total_hours
      })) : []);
      
      const { data: alc } = await supabase.from('al_checkouts').select('*'); 
      setAlCheckouts(alc ? alc.map(item => ({ ...item, id: idToStr(item.id), propertyName: item.property_name, roomsDetail: item.rooms_detail })) : []);
      
      const { data: all } = await supabase.from('al_laundry').select('*'); 
      setAlLaundry(all ? all.map(item => ({ ...item, id: idToStr(item.id), propertyName: item.property_name, unitPrice: item.unit_price })) : []);
      
      const { data: alr } = await supabase.from('al_rates').select('*'); 
      setAlRates(alr ? alr.map(item => ({ ...item, id: idToStr(item.id), propertyName: item.property_name, itemName: item.item_name })) : []);

      const { data: m } = await supabase.from('messages').select('*').order('timestamp', { ascending: true });
      setMessages(m ? m.map(item => ({ 
          ...item,
          id: idToStr(item.id), 
          senderId: idToStr(item.sender_id), 
          receiverId: idToStr(item.receiver_id),
          senderName: mappedUsers.find(u => u.id === idToStr(item.sender_id))?.name || 'Sistema'
      })) : []);

      const { data: dn } = await supabase.from('daily_notes').select('*');
      setDailyNotes(dn ? dn.map(n => ({
          ...n,
          id: idToStr(n.id),
          textContent: n.text_content,
          sketch_content: n.sketch_content,
          clientId: idToStr(n.client_id)
      })) : []);

      const { data: vr } = await supabase.from('vacation_requests').select('*');
      setVacationRequests(vr ? vr.map(v => ({
          ...v,
          id: idToStr(v.id),
          employeeId: idToStr(v.employee_id),
          employeeName: mappedUsers.find(u => u.id === idToStr(v.employee_id))?.name || 'Funcionário',
          startDate: v.start_date,
          endDate: v.end_date,
          adminNotes: v.admin_notes,
          createdAt: v.created_at
      })) : []);

      const { data: eb } = await supabase.from('employee_balances').select('*');
      setEmployeeBalances(eb ? eb.map(b => ({
          ...b,
          id: idToStr(b.id),
          employeeId: idToStr(b.employee_id),
          totalDays: b.total_days,
          usedDays: b.used_days
      })) : []);

    } catch (e) { 
        console.error("Fetch Data failed:", e);
    }
  }, []);

  const refreshALData = async () => { await fetchData(); };

  useEffect(() => { 
      fetchData(); 
      const int = setInterval(fetchData, 60000); 
      return () => clearInterval(int);
  }, [fetchData]);

  const login = async (e: string, p: string, r: boolean = false) => {
    try {
      const { data, error } = await supabase.from('users').select('*').ilike('email', e.trim()).eq('password', p.trim()).maybeSingle();
      if (data) { 
          const u = mapUserFromDB(data); 
          if (data.hasOwnProperty('active') && data.active === false) return { success: false, error: "Conta desativada." };
          setCurrentUser(u); 
          if(r) localStorage.setItem('rs_cleaning_session', JSON.stringify(u)); 
          return { success: true }; 
      }
      return { success: false, error: "Credenciais incorretas ou conta inexistente." };
    } catch (err) {
      return { success: false, error: "Falha técnica ao tentar login." };
    }
  };

  const logout = () => { localStorage.removeItem('rs_cleaning_session'); setCurrentUser(null); };

  const addUser = async (u: Partial<User>) => { 
      const { error } = await supabase.from('users').insert([{ 
        name: u.name, email: u.email?.toLowerCase().trim(), role: u.role, password: u.password, hourly_rate: u.hourlyRate || 0, phone: u.phone, address: u.address, nif: u.nif, color: u.color, is_al: !!u.isAL 
      }]); 
      if (!error) await fetchData(); 
      return { success: !error, error: error?.message }; 
  };

  const updateUser = async (u: User) => { 
      const { error } = await supabase.from('users').update({ 
        name: u.name, email: u.email.toLowerCase().trim(), role: u.role, password: u.password, hourly_rate: u.hourlyRate, phone: u.phone, address: u.address, nif: u.nif, color: u.color, is_al: !!u.isAL 
      }).eq('id', u.id); 
      if (!error) await fetchData(); 
      return { success: !error, error: error?.message }; 
  };

  const deleteUser = async (id: string) => { 
      const { error } = await supabase.from('users').delete().eq('id', id); 
      if (error) addToast("Erro Crítico", error.message, "error");
      await fetchData(); 
  };

  const toggleUserStatus = async (id: string, active: boolean) => {
      const { error } = await supabase.from('users').update({ active }).eq('id', id);
      if (!error) await fetchData(); return !error;
  };

  const addVacationRequest = async (req: Partial<VacationRequest>) => {
      const { error } = await supabase.from('vacation_requests').insert([{
          employee_id: req.employeeId,
          start_date: req.startDate,
          end_date: req.endDate,
          type: req.type,
          status: req.status || VacationStatus.PENDING,
          notes: req.notes
      }]);
      if (!error) await fetchData(); return !error;
  };

  const updateVacationRequest = async (req: VacationRequest) => {
      const { error } = await supabase.from('vacation_requests').update({
          status: req.status,
          admin_notes: req.adminNotes,
          start_date: req.startDate,
          end_date: req.endDate,
          type: req.type,
          notes: req.notes
      }).eq('id', req.id);
      if (!error) await fetchData(); return !error;
  };

  const deleteVacationRequest = async (id: string) => {
      const { error } = await supabase.from('vacation_requests').delete().eq('id', id);
      if (!error) await fetchData(); return !error;
  };

  const updateEmployeeBalance = async (bal: EmployeeBalance) => {
      const { error } = await supabase.from('employee_balances').upsert({
          id: bal.id || undefined,
          employee_id: bal.employeeId,
          year: bal.year,
          total_days: bal.totalDays,
          used_days: bal.usedDays
      });
      if (!error) await fetchData(); return !error;
  };

  const addAppointment = async (a: Appointment) => { 
      try {
          const seriesId = (a.recurring || (a.isALService && a.stayType === 'COMPLETE')) 
            ? (a.seriesId || Math.random().toString(36).substring(2, 15)) 
            : null;
          
          const appointmentsToInsert = [];
          const buildPayload = (date: string, customTitle?: string) => ({
              uid: a.uid || null, title: customTitle || a.title, date: date, start_time: a.startTime, end_time: a.endTime, status: a.status, value: Number(a.value || 0), location: a.location, client_id: a.clientId || null, client_name: a.clientName || null, employee_id: a.employeeId || null, second_employee_id: a.secondEmployeeId || null, third_employee_id: a.thirdEmployeeId || null, fourth_employee_id: a.fourthEmployeeId || null, is_al_service: !!a.isALService, property_name: a.propertyName || null, notes: a.notes || null, recurring: !!a.recurring, recurrence_type: a.recurrenceType || 'WEEKLY', recurrence_interval: Number(a.recurrenceInterval || 1), recurring_end_date: a.recurringEndDate || null, series_id: seriesId, stay_type: a.stayType || 'SIMPLE', check_in_date: a.checkInDate || null, intermediate_cleaning: !!a.intermediateCleaning, cleaning_frequency: a.cleaningFrequency || 0, rooms: a.rooms || null
          });

          if (a.isALService && a.stayType === 'COMPLETE' && a.checkInDate) {
              appointmentsToInsert.push(buildPayload(a.checkInDate, `Check-in: ${a.propertyName}`));
              if (a.intermediateCleaning) {
                let current = addDays(new Date(a.checkInDate), Number(a.cleaningFrequency || 3));
                const checkOutLimit = new Date(a.date);
                while (current < checkOutLimit) {
                    appointmentsToInsert.push(buildPayload(format(current, 'yyyy-MM-dd'), `[INT] Limpeza: ${a.propertyName}`));
                    current = addDays(current, Number(a.cleaningFrequency || 3));
                }
              }
              appointmentsToInsert.push(buildPayload(a.date, `Check-out: ${a.propertyName}`));
          } else {
              appointmentsToInsert.push(buildPayload(a.date));
          }

          const { error } = await supabase.from('appointments').insert(appointmentsToInsert);
          if (error) throw error;
          await fetchData(); return true; 
      } catch (err: any) {
          addToast("Erro ao Agendar", err.message, "error");
          return false;
      }
  };

  const updateAppointment = async (a: Appointment) => { 
      try {
          if (!a.id) throw new Error("ID em falta.");
          const idsArray = String(a.id).split(',').map(i => i.trim()).filter(i => i !== '');
          const { error } = await supabase.from('appointments').update({ 
            uid: a.uid || null, title: a.title, date: a.date, start_time: a.startTime, end_time: a.endTime, status: a.status, employee_id: a.employeeId || null, second_employee_id: a.secondEmployeeId || null, third_employee_id: a.thirdEmployeeId || null, fourth_employee_id: a.fourthEmployeeId || null, client_id: a.clientId || null, client_name: a.clientName || null, is_al_service: !!a.isALService, property_name: a.propertyName || null, notes: a.notes || null, value: Number(a.value || 0), recurring: !!a.recurring, recurrence_type: a.recurrenceType || 'WEEKLY', recurrence_interval: Number(a.recurrenceInterval || 1), recurring_end_date: a.recurringEndDate || null, series_id: a.seriesId || null, stay_type: a.stayType || 'SIMPLE', check_in_date: a.checkInDate || null, intermediate_cleaning: !!a.intermediateCleaning, cleaning_frequency: a.cleaningFrequency || 0, rooms: a.rooms || null
          }).in('id', idsArray);
          if (error) throw error;
          await fetchData(); return true;
      } catch (err: any) {
          addToast("Erro na Gravação", err.message, "error");
          return false;
      }
  };

  const updateAppointmentSeries = async (a: Appointment, mode: 'SINGLE' | 'ALL' | 'FUTURE', referenceDate?: string) => {
    try {
        if (mode === 'SINGLE') return await updateAppointment(a);
        if (!a.seriesId) return await updateAppointment(a);
        let query = supabase.from('appointments').update({ 
            title: a.title, date: a.date, start_time: a.startTime, end_time: a.endTime, status: a.status, employee_id: a.employeeId || null, second_employee_id: a.secondEmployeeId || null, third_employee_id: a.thirdEmployeeId || null, fourth_employee_id: a.fourthEmployeeId || null, client_id: a.clientId || null, client_name: a.clientName || null, is_al_service: !!a.isALService, property_name: a.propertyName || null, notes: a.notes || null, value: Number(a.value || 0), recurring: !!a.recurring, recurrence_type: a.recurrenceType || 'WEEKLY', recurrence_interval: Number(a.recurrenceInterval || 1), recurring_end_date: a.recurringEndDate || null, stay_type: a.stayType || 'SIMPLE', check_in_date: a.checkInDate || null, intermediate_cleaning: !!a.intermediateCleaning, cleaning_frequency: a.cleaningFrequency || 0, rooms: a.rooms || null
        }).eq('series_id', a.seriesId);
        if (mode === 'FUTURE' && referenceDate) query = query.gte('date', referenceDate);
        const { error } = await query;
        if (error) throw error;
        await fetchData(); return true;
    } catch (err: any) { addToast("Erro na Série", err.message, "error"); return false; }
  };

  const deleteAppointment = async (id: string, seriesMode?: 'SINGLE' | 'ALL' | 'FUTURE') => { 
    try {
        if (!id) return false;
        const idsArray = String(id).split(',').map(i => i.trim()).filter(i => i !== '');
        if (idsArray.length === 0) return false;

        const firstId = idsArray[0];
        const { data: target, error: findError } = await supabase.from('appointments').select('series_id, date').eq('id', firstId).maybeSingle();
        if (findError) throw findError;

        if (seriesMode && seriesMode !== 'SINGLE' && target?.series_id) {
            let query = supabase.from('appointments').delete().eq('series_id', target.series_id);
            if (seriesMode === 'FUTURE') query = query.gte('date', target.date);
            const { error } = await query;
            if (error) throw error;
        } else {
            const { error = null } = await supabase.from('appointments').delete().in('id', idsArray); 
            if (error) throw error;
        }

        await fetchData(); 
        addToast("Eliminado", "O registo foi removido.", "success");
        return true;
    } catch (err: any) { 
        addToast("Erro ao Eliminar", err.message, "error");
        return false; 
    }
  };

  const addTransaction = async (t: Transaction) => { 
    const { error } = await supabase.from('transactions').insert([{ 
      date: t.date, description: t.description, amount: t.amount, type: t.type, category: t.category, related_user_id: t.relatedUserId || null, related_appointment_id: t.relatedAppointmentId || null, payment_method: t.paymentMethod, status: t.status || 'PAID', attachment: t.attachment, attachment_type: t.attachmentType 
    }]); 
    if (!error) await fetchData(); 
    return !error; 
  };

  const updateTransaction = async (t: Transaction) => { 
    const { error } = await supabase.from('transactions').update({ 
      date: t.date, description: t.description, amount: t.amount, type: t.type, category: t.category, related_user_id: t.relatedUserId || null, related_appointment_id: t.relatedAppointmentId || null, payment_method: t.paymentMethod, status: t.status, attachment: t.attachment, attachment_type: t.attachmentType 
    }).eq('id', t.id); 
    if (!error) await fetchData(); 
    return !error; 
  };

  const deleteTransaction = async (id: string) => { 
    const { error } = await supabase.from('transactions').delete().eq('id', id); 
    if (!error) await fetchData(); 
  };

  const clockIn = async (eid: string, type: 'REGULAR' | 'AL' | 'LAUNDRY' = 'REGULAR', prop?: string, lat?: number, lng?: number, appointmentId?: string) => { 
      const { error } = await supabase.from('time_entries').insert([{ employee_id: eid, appointment_id: idToStr(appointmentId) || null, start_time: new Date().toISOString(), status: 'OPEN', service_type: type, property_name: prop || null, lat_in: lat || null, lng_in: lng || null }]); 
      if (!error) await fetchData(); 
      return { success: !error, error: error?.message }; 
  };

  const clockOut = async (eid: string, data: { notes?: string, rooms?: number, lat?: number, lng?: number, photos?: string[], alData?: any, additionalAppointmentIds?: string[] }) => { 
      const entry = timeEntries.find(t => String(t.employeeId) === String(eid) && t.status === 'OPEN'); 
      if (!entry) return { success: false, error: "Sem turno aberto" }; 
      const end = new Date().toISOString(); 
      const { data: diffData } = await supabase.rpc('calculate_hours', { start: entry.startTime, finish: end });
      const totalHours = Number(diffData || 0);
      const { error: teError } = await supabase.from('time_entries').update({ end_time: end, total_hours: totalHours, status: 'CLOSED', notes: data.notes || null, rooms: data.rooms || null, lat_out: data.lat || null, lng_out: data.lng || null, photos: data.photos || null }).eq('id', entry.id); 
      if (teError) return { success: false, error: teError.message };
      
      if (entry.serviceType === 'AL' && data.alData) {
          const { selectedRates, laundryItems } = data.alData;
          const today = format(new Date(), 'yyyy-MM-dd');
          if (selectedRates?.length) {
              const ch = selectedRates.flatMap((r: any) => Array.from({length: Number(r.qty||1)}).map((_,i) => ({ property_name: entry.propertyName, date: today, type: r.item_name, rooms_detail: Number(r.qty)>1 ? `${r.item_name} (Un. ${i+1})` : (r.item_name), price: Number(r.price), photos: data.photos || [] })));
              await supabase.from('al_checkouts').insert(ch);
          }
          if (laundryItems?.length) await supabase.from('al_laundry').insert(laundryItems.map((i:any) => ({ property_name: entry.propertyName, date: today, description: i.item_name, quantity: i.qty, unit_price: i.price })));
      }
      
      if (entry.serviceType === 'AL' && entry.propertyName) {
          const todayStr = format(new Date(entry.startTime), 'yyyy-MM-dd');
          await supabase.from('appointments').update({ status: 'COMPLETED' }).eq('property_name', entry.propertyName).eq('date', todayStr).eq('status', 'APPROVED');
      } else {
          if (entry.appointmentId) await supabase.from('appointments').update({ status: 'COMPLETED' }).eq('id', entry.appointmentId);
          if (data.additionalAppointmentIds?.length) await supabase.from('appointments').update({ status: 'COMPLETED' }).in('id', data.additionalAppointmentIds);
      }
      
      await fetchData(); return { success: true }; 
  };

  const addTimeEntry = async (entry: Partial<TimeEntry>) => {
    const { error } = await supabase.from('time_entries').insert([{
      employee_id: entry.employeeId, appointment_id: entry.appointmentId || null, start_time: entry.startTime, end_time: entry.endTime, total_hours: entry.totalHours, status: entry.status, notes: entry.notes, service_type: entry.serviceType, property_name: entry.propertyName, rooms: entry.rooms, lat_in: entry.lat_in, lng_in: entry.lng_in, lat_out: entry.lat_out, lng_out: entry.lng_out, photos: entry.photos
    }]);
    if (!error) await fetchData();
    return !error;
  };

  const updateTimeEntry = async (entry: TimeEntry) => {
    const { error } = await supabase.from('time_entries').update({
      employee_id: entry.employeeId, appointment_id: entry.appointmentId || null, start_time: entry.startTime, end_time: entry.endTime, total_hours: entry.totalHours, status: entry.status, notes: entry.notes, service_type: entry.serviceType, property_name: entry.propertyName, rooms: entry.rooms, lat_in: entry.lat_in, lng_in: entry.lng_in, lat_out: entry.lat_out, lng_out: entry.lng_out, photos: entry.photos
    }).eq('id', entry.id);
    if (!error) await fetchData();
    return !error;
  };

  const deleteTimeEntry = async (id: string) => {
    const { error } = await supabase.from('time_entries').delete().eq('id', id);
    if (!error) await fetchData();
    return !error;
  };

  const syncIcal = async (propName: string, links: any[]) => {
      try {
          let detectedEvents: any[] = [];
          for (const linkObj of links) {
              const url = typeof linkObj === 'string' ? linkObj : linkObj.url;
              const icalTitle = typeof linkObj === 'string' ? 'Canal Externo' : (linkObj.title || 'Canal Externo');
              
              if (!url?.trim()) continue;
              let content = "";
              const proxies = [`https://corsproxy.io/?${encodeURIComponent(url.trim())}`, `https://api.allorigins.win/get?url=${encodeURIComponent(url.trim())}`];
              for (const proxyUrl of proxies) {
                  try {
                      const resp = await fetch(proxyUrl); if (!resp.ok) continue;
                      content = proxyUrl.includes('allorigins') ? (await resp.json()).contents : await resp.text();
                      if (content?.includes('BEGIN:VCALENDAR')) break;
                  } catch (e) {}
              }
              if (!content?.includes('BEGIN:VCALENDAR')) continue;
              const vcal = new ICAL.Component(ICAL.parse(content));
              const events = vcal.getAllSubcomponents('vevent');
              for (const vev of events) {
                  const ev = new ICAL.Event(vev); const end = ev.endDate.toJSDate();
                  if (end < addDays(new Date(), -2) || dismissedUids.has(ev.uid)) continue;
                  if (appointments.some(a => a.uid?.includes(ev.uid))) continue;
                  detectedEvents.push({ 
                      uid: ev.uid, 
                      title: `${ev.summary || 'Check-out'} [${icalTitle}]`, 
                      date: format(end, 'yyyy-MM-dd'), 
                      propertyName: propName, 
                      icalTitle: icalTitle,
                      source: url.includes('airbnb') ? 'Airbnb' : (url.includes('booking') ? 'Booking' : 'Externo'), 
                      startTime: "11:00", 
                      endTime: "15:00" 
                  });
              }
          }
          if (detectedEvents.length) setIcalEvents(prev => Array.from(new Map([...prev, ...detectedEvents].map(i => [i.uid, i])).values()));
          return { success: true, imported: detectedEvents.length, canceled: 0 };
      } catch (err: any) { return { success: false, imported: 0, canceled: 0, error: err.message }; }
  };

  const syncAllCalendars = async () => {
      let totalImported = 0; setIcalEvents([]); setIcalCancellations([]);
      for (const p of alProperties) { 
          let links = []; try { links = typeof p.icalUrl === 'string' ? JSON.parse(p.icalUrl) : (p.icalUrl || []); } catch(e) { links = []; }
          if (links.length) { const r = await syncIcal(p.name, links); if (r.success) totalImported += r.imported; }
      }
      return { success: true, totalImported, totalCanceled: 0 };
  };

  const dismissIcalEvent = (uid: string) => { setDismissedUids(prev => { const next = new Set(prev); next.add(uid); localStorage.setItem('seagora_dismissed_uids', JSON.stringify(Array.from(next))); return next; }); setIcalEvents(prev => prev.filter(ev => ev.uid !== uid)); };
  const dismissIcalCancellation = (uid: string) => { setDismissedUids(prev => { const next = new Set(prev); next.add(uid); localStorage.setItem('seagora_dismissed_uids', JSON.stringify(Array.from(next))); return next; }); setIcalCancellations(prev => prev.filter(ev => ev.uid !== uid)); };

  const addQuote = async (q: Quote) => { const { error } = await supabase.from('quotes').insert([{ id: q.id, client_id: q.clientId || null, client_name: q.clientName, date: q.date, type: q.type, status: q.status, total: q.total, has_iva: q.hasIva, data: q.data }]); if (!error) await fetchData(); return !error; };
  const updateQuote = async (q: Quote) => { const { error } = await supabase.from('quotes').update({ client_id: q.clientId || null, client_name: q.clientName, status: q.status, total: q.total, has_iva: q.hasIva, data: q.data }).eq('id', q.id); if (!error) await fetchData(); return !error; };
  const deleteQuote = async (id: string) => { await supabase.from('quotes').delete().eq('id', id); await fetchData(); return true; };
  const acceptQuote = async (q: Quote) => { const { error } = await supabase.from('quotes').update({ status: QuoteStatus.ACCEPTED }).eq('id', q.id); if (!error) await fetchData(); return !error; };
  const declineQuote = async (q: Quote) => { const { error } = await supabase.from('quotes').update({ status: QuoteStatus.DECLINED }).eq('id', q.id); if (!error) await fetchData(); return !error; };
  const addQuoteRequest = async (r: QuoteRequest) => { const { error } = await supabase.from('quote_requests').insert([{ ...r, photos: r.photos }]); if (!error) await fetchData(); return !error; };
  const deleteQuoteRequest = async (id: string) => { await supabase.from('quote_requests').delete().eq('id', id); await fetchData(); return true; };
  const updateQuoteRequest = async (r: QuoteRequest) => { const { error } = await supabase.from('quote_requests').update({ status: r.status }).eq('id', r.id); if (!error) await fetchData(); return !error; };
  
  const addMessage = async (text: string, receiverId: string, image?: string) => { if (!currentUser) return; const { error } = await supabase.from('messages').insert([{ text, sender_id: currentUser.id, receiver_id: receiverId, image: image || null, timestamp: new Date().toISOString(), read: false }]); if (!error) await fetchData(); };
  const deleteMessage = async (id: string) => { await supabase.from('messages').delete().eq('id', id); await fetchData(); return true; };
  const markMessagesAsRead = async (sid: string) => { await supabase.from('messages').update({ read: true }).eq('sender_id', sid).eq('receiver_id', currentUser?.id); await fetchData(); };
  const markNotificationRead = async (id: string) => { await supabase.from('notifications').update({ read: true }).eq('id', id); await fetchData(); };
  const addDocument = async (d: AppDocument) => { const { error } = await supabase.from('documents').insert([{ id: d.id, title: d.title, receiver_id: d.receiverId, sender_id: d.senderId, date: d.date, file_data: d.fileData, file_name: d.fileName, file_type: d.fileType }]); if (!error) await fetchData(); return !error; };
  const deleteDocument = async (id: string) => { const { error } = await supabase.from('documents').delete().eq('id', id); if (!error) await fetchData(); };
  const addDailyNote = async (note: DailyNote) => { const { error } = await supabase.from('daily_notes').insert([{ text_content: note.textContent, sketch_content: note.sketchContent, date: note.date, client_id: note.clientId }]); if (!error) await fetchData(); return !error; };
  const updateDailyNote = async (note: DailyNote) => { const { error } = await supabase.from('daily_notes').update({ text_content: note.textContent, sketch_content: note.sketchContent, date: note.date, client_id: note.clientId }).eq('id', note.id); if (!error) await fetchData(); return !error; };
  const deleteDailyNote = async (id: string) => { const { error } = await supabase.from('daily_notes').delete().eq('id', id); if (!error) await fetchData(); return !error; };
  const updateProperty = async (id: string, updates: any) => { const { error } = await supabase.from('al_properties').update({ name: updates.name, property_type: updates.propertyType, defined_rooms: updates.definedRooms, ical_url: updates.icalUrl, api_key: updates.apiKey }).eq('id', id); if (!error) await fetchData(); return !error; };

  return (
    <AppContext.Provider value={{
      currentUser, users, appointments, finance, quotes, quoteRequests, timeEntries, messages, notifications, documents, dailyNotes, vacationRequests, employeeBalances,
      alProperties, alCheckouts, alLaundry, alRates, toasts, icalEvents, icalCancellations,
      login, logout, addUser, updateUser, deleteUser, toggleUserStatus, addAppointment, updateAppointment, updateAppointmentSeries, deleteAppointment,
      addTransaction, updateTransaction, deleteTransaction, addQuote, updateQuote, acceptQuote, declineQuote, deleteQuote, addQuoteRequest, deleteQuoteRequest, updateQuoteRequest,
      addVacationRequest, updateVacationRequest, deleteVacationRequest, updateEmployeeBalance,
      clockIn, clockOut, addTimeEntry, updateTimeEntry, deleteTimeEntry, addMessage, deleteMessage, markMessagesAsRead, markNotificationRead, updateProperty,
      addDocument, deleteDocument, addDailyNote, updateDailyNote, deleteDailyNote, refreshALData, syncIcal, syncAllCalendars, dismissIcalEvent, dismissIcalCancellation, addToast, removeToast
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
