import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../context/AuthContext';

// Auth Pages
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';

// Patient Pages
import { PatientDashboard } from '../pages/patient/PatientDashboard';
import { DoctorSearchPage } from '../pages/patient/DoctorSearchPage';
import { DoctorProfilePage } from '../pages/patient/DoctorProfilePage';
import { MyAppointmentsPage } from '../pages/patient/MyAppointmentsPage';
import { MyRecordsPage } from '../pages/patient/MyRecordsPage';

// Doctor Pages
import { DoctorDashboard } from '../pages/doctor/DoctorDashboard';
import { DoctorCalendarPage } from '../pages/doctor/DoctorCalendarPage';
import { AvailabilityManagerPage } from '../pages/doctor/AvailabilityManagerPage';
import { ConsultationPage } from '../pages/doctor/ConsultationPage';

// Admin Pages
import { DoctorVerificationPage } from '../pages/admin/DoctorVerificationPage';
import { UserManagementPage } from '../pages/admin/UserManagementPage';
import { AuditLogsPage } from '../pages/admin/AuditLogsPage';

export const AppRoutes: React.FC = () => {
  const { role, isAuthenticated } = useAuth();

  // Root redirect helper based on role
  const getRootRedirect = () => {
    if (!isAuthenticated) return '/login';
    if (role === 'ADMIN') return '/admin/doctors';
    if (role === 'DOCTOR') return '/doctor/dashboard';
    return '/patient/dashboard';
  };

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Main Authenticated Layout */}
      <Route element={<AppLayout />}>
        {/* Root fallback */}
        <Route path="/" element={<Navigate to={getRootRedirect()} replace />} />

        {/* Patient Portal Routes */}
        <Route element={<ProtectedRoute allowedRoles={['PATIENT']} />}>
          <Route path="/patient/dashboard" element={<PatientDashboard />} />
          <Route path="/patient/doctors" element={<DoctorSearchPage />} />
          <Route path="/patient/doctors/:id" element={<DoctorProfilePage />} />
          <Route path="/patient/appointments" element={<MyAppointmentsPage />} />
          <Route path="/patient/records" element={<MyRecordsPage />} />
        </Route>

        {/* Doctor Portal Routes */}
        <Route element={<ProtectedRoute allowedRoles={['DOCTOR']} />}>
          <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
          <Route path="/doctor/calendar" element={<DoctorCalendarPage />} />
          <Route path="/doctor/availability" element={<AvailabilityManagerPage />} />
          <Route path="/doctor/consultation/:id" element={<ConsultationPage />} />
        </Route>

        {/* Admin Portal Routes */}
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin/doctors" element={<DoctorVerificationPage />} />
          <Route path="/admin/users" element={<UserManagementPage />} />
          <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
        </Route>
      </Route>

      {/* Catch-all redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
