import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { ErpLayout } from '@/components/layout/ErpLayout';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';

import { HomePage } from '@/pages/public/HomePage';
import {
  AboutPage,
  AdmissionsPage,
  CampusLifePage,
  CampusTourPage,
  ContactPage,
  CoursesPage,
  DepartmentsPage,
  EventsPage,
  FacultyDirectoryPage,
  GalleryPage,
  InfrastructurePage,
  NoticesPublicPage,
  PlacementsPublicPage,
} from '@/pages/public/PublicPages';

import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from '@/pages/auth/AuthPages';

import { DashboardOverview } from '@/pages/erp/DashboardOverview';
import { AttendancePage } from '@/pages/erp/AttendancePage';
import { EvidenceReviewPage } from '@/pages/erp/EvidenceReviewPage';
import { TimetablePage } from '@/pages/erp/TimetablePage';
import { LeaveAndAIPage } from '@/pages/erp/LeaveAndAIPage';
import { AssignmentsPage } from '@/pages/erp/AssignmentsPage';
import { ResultsPage } from '@/pages/erp/ResultsPage';
import { FeesPage } from '@/pages/erp/FeesPage';
import { CertificatesPage } from '@/pages/erp/CertificatesPage';
import { NoticesPage } from '@/pages/erp/NoticesPage';
import { ReportsPage } from '@/pages/erp/ReportsPage';
import { PlacementsErpPage } from '@/pages/erp/PlacementsErpPage';
import { AiAssistantPage } from '@/pages/erp/AiAssistantPage';
import { AdminManagementPage } from '@/pages/erp/AdminManagementPage';
import { ProfileSettingsPage } from '@/pages/erp/ProfileSettingsPage';

function WithPublic({ children }: { children: React.ReactNode }) {
  return <PublicLayout>{children}</PublicLayout>;
}

function WithErp({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: Array<'student' | 'parent' | 'faculty' | 'hod' | 'department_admin' | 'super_admin'>;
}) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <ErpLayout>{children}</ErpLayout>
    </ProtectedRoute>
  );
}

export function App() {
  return (
    <Routes>
      {/* Public YCCE Website */}
      <Route path="/" element={<WithPublic><HomePage /></WithPublic>} />
      <Route path="/about" element={<WithPublic><AboutPage /></WithPublic>} />
      <Route path="/departments" element={<WithPublic><DepartmentsPage /></WithPublic>} />
      <Route path="/courses" element={<WithPublic><CoursesPage /></WithPublic>} />
      <Route path="/faculty" element={<WithPublic><FacultyDirectoryPage /></WithPublic>} />
      <Route path="/admissions" element={<WithPublic><AdmissionsPage /></WithPublic>} />
      <Route path="/campus-life" element={<WithPublic><CampusLifePage /></WithPublic>} />
      <Route path="/infrastructure" element={<WithPublic><InfrastructurePage /></WithPublic>} />
      <Route path="/placements" element={<WithPublic><PlacementsPublicPage /></WithPublic>} />
      <Route path="/events" element={<WithPublic><EventsPage /></WithPublic>} />
      <Route path="/notices" element={<WithPublic><NoticesPublicPage /></WithPublic>} />
      <Route path="/gallery" element={<WithPublic><GalleryPage /></WithPublic>} />
      <Route path="/contact" element={<WithPublic><ContactPage /></WithPublic>} />
      <Route path="/campus-tour" element={<WithPublic><CampusTourPage /></WithPublic>} />

      {/* Authentication */}
      <Route path="/login" element={<WithPublic><LoginPage /></WithPublic>} />
      <Route path="/register" element={<WithPublic><RegisterPage /></WithPublic>} />
      <Route path="/forgot-password" element={<WithPublic><ForgotPasswordPage /></WithPublic>} />
      <Route path="/reset-password" element={<WithPublic><ResetPasswordPage /></WithPublic>} />

      {/* Protected ERP Portal */}
      <Route path="/erp" element={<WithErp><DashboardOverview /></WithErp>} />
      <Route path="/erp/attendance" element={<WithErp><AttendancePage /></WithErp>} />
      <Route
        path="/erp/evidence"
        element={
          <WithErp allowedRoles={['faculty', 'hod', 'department_admin', 'super_admin']}>
            <EvidenceReviewPage />
          </WithErp>
        }
      />
      <Route path="/erp/timetable" element={<WithErp><TimetablePage /></WithErp>} />
      <Route
        path="/erp/leave-ai"
        element={
          <WithErp allowedRoles={['faculty', 'hod', 'department_admin', 'super_admin']}>
            <LeaveAndAIPage />
          </WithErp>
        }
      />
      <Route path="/erp/assignments" element={<WithErp><AssignmentsPage /></WithErp>} />
      <Route path="/erp/results" element={<WithErp><ResultsPage /></WithErp>} />
      <Route
        path="/erp/fees"
        element={
          <WithErp allowedRoles={['student', 'parent', 'department_admin', 'super_admin']}>
            <FeesPage />
          </WithErp>
        }
      />
      <Route
        path="/erp/certificates"
        element={
          <WithErp allowedRoles={['student', 'parent', 'hod', 'department_admin', 'super_admin']}>
            <CertificatesPage />
          </WithErp>
        }
      />
      <Route path="/erp/notices" element={<WithErp><NoticesPage /></WithErp>} />
      <Route path="/erp/reports" element={<WithErp><ReportsPage /></WithErp>} />
      <Route
        path="/erp/placements"
        element={
          <WithErp allowedRoles={['student', 'hod', 'department_admin', 'super_admin']}>
            <PlacementsErpPage />
          </WithErp>
        }
      />
      <Route path="/erp/ai-assistant" element={<WithErp><AiAssistantPage /></WithErp>} />
      <Route
        path="/erp/admin"
        element={
          <WithErp allowedRoles={['hod', 'department_admin', 'super_admin']}>
            <AdminManagementPage />
          </WithErp>
        }
      />
      <Route path="/erp/settings" element={<WithErp><ProfileSettingsPage /></WithErp>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
