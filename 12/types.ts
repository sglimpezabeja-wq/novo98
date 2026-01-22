
export enum UserRole {
  ADMIN = 'ADMIN',
  CLIENT = 'CLIENT',
  EMPLOYEE = 'EMPLOYEE'
}

export enum AppointmentStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum QuoteStatus {
  DRAFT = 'DRAFT',
  SENT = 'SENT',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED'
}

export enum VacationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE'
}

export enum PaymentMethod {
  CASH = 'Dinheiro',
  TRANSFER = 'Transferência',
  MBWAY = 'MBWay',
  CARD = 'Cartão',
  OTHER = 'Outro'
}

export enum ExpenseCategory {
  SALARY = 'Funcionário',
  FUEL = 'Combustível',
  PRODUCTS = 'Produtos',
  EQUIPMENT = 'Equipamentos',
  OFFICE = 'Material de Escritório',
  TAXES = 'Impostos',
  SOFTWARE = 'Programas',
  OTHER = 'Outros'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string;
  hourlyRate?: number;
  phone?: string;
  address?: string;
  nif?: string;
  color?: string;
  isAL?: boolean; 
  active: boolean;
}

export interface Appointment {
  id: string;
  seriesId?: string;
  uid?: string;
  clientId?: string;
  clientName?: string;
  employeeId?: string;
  secondEmployeeId?: string;
  thirdEmployeeId?: string;
  fourthEmployeeId?: string;
  title: string;
  description?: string;
  date: string;
  checkInDate?: string;
  stayType?: 'SIMPLE' | 'COMPLETE';
  intermediateCleaning?: boolean;
  cleaningFrequency?: number;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  value: number;
  recurring?: boolean;
  recurrenceType?: 'DAILY' | 'WEEKLY' | 'CUSTOM_INTERVAL' | 'SPECIFIC_WEEKDAYS';
  recurrenceInterval?: number;
  recurrenceDays?: number[];
  recurringEndDate?: string;
  location: string;
  address?: string;
  notes?: string;
  isALService?: boolean; 
  propertyName?: string;
  rooms?: number;
}

export interface VacationRequest {
  id: string;
  employeeId: string;
  employeeName?: string;
  startDate: string;
  endDate: string;
  type: 'VACATION' | 'DAY_OFF' | 'SICK' | 'OTHER';
  status: VacationStatus;
  notes?: string;
  adminNotes?: string;
  createdAt: string;
}

export interface EmployeeBalance {
  id: string;
  employeeId: string;
  year: number;
  totalDays: number;
  usedDays: number;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  category?: ExpenseCategory | string;
  relatedAppointmentId?: string;
  relatedUserId?: string;
  paymentMethod?: PaymentMethod | string;
  status?: 'PAID' | 'PENDING';
  attachment?: string;
  attachmentType?: string;
}

export interface Quote {
  id: string;
  clientId?: string;
  clientName: string;
  date: string;
  type: 'simple' | 'detailed' | 'itemized'; 
  status: QuoteStatus;
  total: number;
  hasIva: boolean;
  data: any; 
}

export interface QuoteRequest {
  id: string;
  clientId: string;
  name: string;
  address: string;
  contact: string;
  description: string;
  cleaningType: string;
  rooms?: number;
  wcs?: number;
  provisionalDate1?: string;
  provisionalDate2?: string;
  photos: string[];
  status: 'PENDING' | 'PROCESSED';
  createdAt: string;
}

export interface TimeEntry {
  id: string;
  employeeId: string;
  appointmentId?: string;
  startTime: string;
  endTime?: string;
  totalHours?: number;
  status: 'OPEN' | 'CLOSED';
  notes?: string;
  serviceType?: 'REGULAR' | 'AL' | 'LAUNDRY';
  propertyName?: string;
  rooms?: number;
  lat_in?: number;
  lng_in?: number;
  lat_out?: number;
  lng_out?: number;
  photos?: string[];
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string; 
  text: string;
  image?: string; 
  timestamp: string;
  read: boolean;
}

export interface Notification {
  id: string;
  userId?: string; 
  title: string;
  message: string;
  date: string;
  read: boolean;
}

export interface AppDocument {
  id: string;
  title: string;
  receiverId: string;
  senderId: string;
  date: string;
  fileData: string; 
  fileName: string;
  fileType: string;
}

export interface DailyNote {
  id: string;
  date: string;
  textContent: string;
  sketchContent: string | null; 
  clientId?: string | null;
  attachments: { name: string; type: string; data: string }[];
}
