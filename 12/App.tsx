import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { UserRole } from './types.ts';
import Layout from './components/Layout.tsx';
import Login from './pages/Login.tsx';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard.tsx';
import AdminSchedule from './pages/admin/Schedule.tsx';
import AdminFinance from './pages/admin/Finance.tsx';
import AdminUsers from './pages/admin/Users.tsx';
import AdminTimesheets from './pages/admin/Timesheets.tsx';
import AdminReports from './pages/admin/Reports.tsx';
import AdminDocuments from './pages/admin/Documents.tsx';
import AdminQuotes from './pages/admin/Quotes.tsx';
import SendDocument from './pages/admin/SendDocument.tsx';
import AdminNotes from './pages/admin/Notes.tsx';
import AdminAlojamentoLocal from './pages/admin/AlojamentoLocal.tsx';

// Client Pages
import ClientDashboard from './pages/client/ClientDashboard.tsx';
import QuoteRequestPage from './pages/client/QuoteRequestPage.tsx';
import AppointmentRequestPage from './pages/client/AppointmentRequestPage.tsx';

// Employee Pages
import EmployeeDashboard from './pages/employee/EmployeeDashboard.tsx';

// Shared Pages
import MyDocuments from './pages/shared/MyDocuments.tsx';
import Vacations from './pages/shared/Vacations.tsx';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: UserRole[] }) {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/" replace />;
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Layout>{children}</Layout>;
}

function DashboardDispatcher() {
  const { currentUser } = useApp();
  if (currentUser?.role === UserRole.ADMIN) return <AdminDashboard />;
  if (currentUser?.role === UserRole.CLIENT) return <ClientDashboard />;
  if (currentUser?.role === UserRole.EMPLOYEE) return <EmployeeDashboard />;
  return <Navigate to="/" />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardDispatcher /></ProtectedRoute>} />
      <Route path="/schedule" element={<ProtectedRoute><AdminSchedule /></ProtectedRoute>} />
      <Route path="/appointments" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]}><AdminSchedule /></ProtectedRoute>} />
      <Route path="/users" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]}><AdminUsers /></ProtectedRoute>} />
      <Route path="/finance" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.CLIENT]}><AdminFinance /></ProtectedRoute>} />
      <Route path="/timesheet" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.EMPLOYEE]}><AdminTimesheets /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]}><AdminReports /></ProtectedRoute>} />
      <Route path="/documents" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]}><AdminDocuments /></ProtectedRoute>} />
      <Route path="/quotes" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]}><AdminQuotes /></ProtectedRoute>} />
      <Route path="/notes" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]}><AdminNotes /></ProtectedRoute>} />
      <Route path="/alojamento-local" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]}><AdminAlojamentoLocal /></ProtectedRoute>} />
      <Route path="/send-document" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN]}><SendDocument /></ProtectedRoute>} />
      <Route path="/vacations" element={<ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.EMPLOYEE]}><Vacations /></ProtectedRoute>} />
      <Route path="/my-documents" element={<ProtectedRoute allowedRoles={[UserRole.CLIENT, UserRole.EMPLOYEE]}><MyDocuments /></ProtectedRoute>} />
      <Route path="/quote-request" element={<ProtectedRoute allowedRoles={[UserRole.CLIENT]}><QuoteRequestPage /></ProtectedRoute>} />
      <Route path="/request-appointment" element={<ProtectedRoute allowedRoles={[UserRole.CLIENT]}><AppointmentRequestPage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AppProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AppProvider>
  );
}

export default App;