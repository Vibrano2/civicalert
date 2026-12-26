import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { AuthProvider } from '../services/auth';

// Route-level code-splitting: each page (and Leaflet, via the map pages)
// loads on demand instead of in one eager bundle.
const HomePage = lazy(() => import('../pages/Home').then((m) => ({ default: m.HomePage })));
const ReportIssuePage = lazy(() =>
  import('../pages/ReportIssue').then((m) => ({ default: m.ReportIssuePage }))
);
const TrackReportPage = lazy(() =>
  import('../pages/TrackReport').then((m) => ({ default: m.TrackReportPage }))
);
const PublicReportsPage = lazy(() =>
  import('../pages/PublicReports').then((m) => ({ default: m.PublicReportsPage }))
);
const ReportDetailsPage = lazy(() =>
  import('../pages/ReportDetails').then((m) => ({ default: m.ReportDetailsPage }))
);
const AuthoritiesPage = lazy(() =>
  import('../pages/Authorities').then((m) => ({ default: m.AuthoritiesPage }))
);
const PilotRequestPage = lazy(() =>
  import('../pages/PilotRequest').then((m) => ({ default: m.PilotRequestPage }))
);
const KnowTheLawPage = lazy(() =>
  import('../pages/KnowTheLaw').then((m) => ({ default: m.KnowTheLawPage }))
);
const AboutPage = lazy(() => import('../pages/About').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() =>
  import('../pages/Contact').then((m) => ({ default: m.ContactPage }))
);
const PrivacyPage = lazy(() =>
  import('../pages/Privacy').then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() => import('../pages/Terms').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() =>
  import('../pages/NotFound').then((m) => ({ default: m.NotFoundPage }))
);
const LoginPage = lazy(() => import('../pages/Staff').then((m) => ({ default: m.LoginPage })));
const ModerationPage = lazy(() =>
  import('../pages/Staff').then((m) => ({ default: m.ModerationPage }))
);
const AgencyPage = lazy(() => import('../pages/Staff').then((m) => ({ default: m.AgencyPage })));
const AdminPage = lazy(() => import('../pages/Staff').then((m) => ({ default: m.AdminPage })));
const NotificationsPage = lazy(() =>
  import('../pages/Staff').then((m) => ({ default: m.NotificationsPage }))
);
const RegisterPage = lazy(() =>
  import('../pages/Account').then((m) => ({ default: m.RegisterPage }))
);
const MyReportsPage = lazy(() =>
  import('../pages/Account').then((m) => ({ default: m.MyReportsPage }))
);

export const App: React.FC = () => {
  return (
    <AuthProvider>
    <Layout>
      <Suspense
        fallback={
          <div className="py-20 text-center text-sm text-[#475569]" role="status">
            Loading…
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/report" element={<ReportIssuePage />} />
          <Route path="/track" element={<TrackReportPage />} />
          <Route path="/reports" element={<PublicReportsPage />} />
          <Route path="/reports/:publicId" element={<ReportDetailsPage />} />
          <Route path="/for-authorities" element={<AuthoritiesPage />} />
          <Route path="/authorities" element={<Navigate to="/for-authorities" replace />} />
          <Route path="/pilot-request" element={<PilotRequestPage />} />
          <Route path="/request-pilot" element={<Navigate to="/pilot-request" replace />} />
          <Route path="/know-the-law" element={<KnowTheLawPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/my-reports" element={<MyReportsPage />} />
          <Route path="/moderation" element={<ModerationPage />} />
          <Route path="/agency" element={<AgencyPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </Layout>
    </AuthProvider>
  );
};
