import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout } from '../components/layout/Layout';
import { HomePage } from '../pages/Home';
import { ReportIssuePage } from '../pages/ReportIssue';
import { TrackReportPage } from '../pages/TrackReport';
import { PublicReportsPage } from '../pages/PublicReports';
import { ReportDetailsPage } from '../pages/ReportDetails';
import { AuthoritiesPage } from '../pages/Authorities';
import { PilotRequestPage } from '../pages/PilotRequest';
import { KnowTheLawPage } from '../pages/KnowTheLaw';
import { AboutPage } from '../pages/About';
import { ContactPage } from '../pages/Contact';
import { PrivacyPage } from '../pages/Privacy';
import { TermsPage } from '../pages/Terms';
import { NotFoundPage } from '../pages/NotFound';

export const App: React.FC = () => {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/report" element={<ReportIssuePage />} />
        <Route path="/track" element={<TrackReportPage />} />
        <Route path="/reports" element={<PublicReportsPage />} />
        <Route path="/reports/:publicId" element={<ReportDetailsPage />} />
        <Route path="/for-authorities" element={<AuthoritiesPage />} />
        <Route path="/authorities" element={<AuthoritiesPage />} />
        <Route path="/pilot-request" element={<PilotRequestPage />} />
        <Route path="/request-pilot" element={<PilotRequestPage />} />
        <Route path="/know-the-law" element={<KnowTheLawPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
};
